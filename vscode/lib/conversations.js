'use strict';

const { randomUUID } = require('node:crypto');
const { MAX_ARCHIVES, normalizeArchive, questionText, receiptBoundary, titleOf: historyTitle } = require('./conversation-branch');

const MAX_MESSAGES = 40;
const PAGE_SIZE = 10;
const PIN_LIMIT = 3;
const outcomes = new Set(['completed', 'failed', 'partial', 'blocked', 'cancelled']);

function answerText(row) {
  const text = typeof row.content === 'string' ? row.content : '';
  const body = row.receiptText && text.endsWith(row.receiptText) ? text.slice(0, -row.receiptText.length) : text;
  const footer = receiptBoundary(row, body);
  return footer < 0 ? body : body.slice(0, footer);
}

function visibleText(row) {
  if (row?.localRecovery) return '';
  if (row?.role === 'user') return questionText(row);
  return row?.role === 'assistant' ? answerText(row) : '';
}

function titleOf(text) {
  const title = text.replace(/\s+/g, ' ').trim();
  return title.length > 60 ? title.slice(0, 59) + '…' : title;
}

function recordFor(id, history, at = null) {
  const last = history.findLast(row => row?.role === 'assistant');
  return { id, title: historyTitle(history), named: false, createdAt: null, updatedAt: null,
    archivedAt: at, outcome: last?.outcome === 'done' ? 'completed' : last?.outcome, count: history.length,
    measured: history.length ? 'partial' : 'complete', elapsed: null, runs: [], pinRank: null };
}

const dateOf = row => row.updatedAt ?? row.archivedAt ?? -Infinity;
const byDate = (a, b) => dateOf(b) - dateOf(a) || a.id.localeCompare(b.id);
const durationRank = row => row.elapsed === null ? 2 : row.measured === 'complete' ? 0 : 1;
const revoked = (index, hash) => index.commitStats?.[hash] === null;

function statsFor(index, record, history) {
  const entry = record && !revoked(index, record.hash) ? record :
    history.findLast(row => row.autoCommit?.hash && !revoked(index, row.autoCommit.hash))?.autoCommit;
  if (!entry) return undefined;
  const stats = Object.hasOwn(index.commitStats || {}, entry.hash) ? index.commitStats[entry.hash] : entry.stats || entry;
  return { hash: entry.hash, added: stats.added, removed: stats.removed };
}

function matchOf(text, needle, compact = false) {
  if (!needle) return null;
  // Case folding can expand a character. Walk original code points only for
  // strings whose folded length differs, so ranges still address visible text.
  const folded = text.toLowerCase();
  const at = folded.indexOf(needle);
  if (at < 0) return null;
  let start = at, end = at + needle.length;
  if (folded.length !== text.length) {
    let original = 0, offset = 0;
    for (const char of text) {
      const next = offset + char.toLowerCase().length;
      if (offset <= at && at < next) start = original;
      original += char.length;
      if (offset < at + needle.length && at + needle.length <= next) { end = original; break; }
      offset = next;
    }
  }
  const left = compact ? Math.max(0, start - 32) : 0;
  const right = compact ? Math.min(text.length, end + 44) : text.length;
  return {
    before: (left ? '…' : '') + text.slice(left, start),
    match: text.slice(start, end),
    after: text.slice(end, right) + (right < text.length ? '…' : '')
  };
}

function createConversations(storage, { now = Date.now, newId = randomUUID } = {}) {
  let tail = Promise.resolve();
  const cache = new Map();
  const read = scope => storage.sessionIndex(scope) || { activeId: scope, revision: 0, sort: 'date', records: {} };
  const invalidate = () => { cache.clear(); };
  const write = async (scope, index) => {
    const next = { ...index, revision: index.revision + 1 };
    await storage.saveSessionIndex(scope, next);
    invalidate();
    return next;
  };

  function rows(scope, legacyScope, legacy = false) {
    const index = read(scope);
    const key = JSON.stringify([scope, legacyScope, legacy]);
    const cached = cache.get(key);
    if (cached?.revision === index.revision) return cached.rows;
    const archives = legacy && legacyScope !== scope ? [legacyScope] : [scope];
    const entries = [];
    if (!legacy) {
      const history = storage.history(scope);
      const meta = index.records[index.activeId] || recordFor(index.activeId, history);
      if (history.length || meta.createdAt !== null || meta.title || meta.pinRank !== null) entries.push({ ...meta, history, active: true });
    }
    if (legacy && legacyScope !== scope) {
      const id = 'legacy-current:' + legacyScope;
      const history = storage.history(legacyScope);
      if (history.length && !index.records[id]) entries.push({ ...recordFor(id, history), history, source: legacyScope, legacyCurrent: true });
    }
    for (const source of archives) for (const { id, raw } of storage.archives(source)) {
      const archive = normalizeArchive(id, raw);
      if (!archive || (source === scope && id === index.activeId)) continue;
      const sessionId = source === scope ? id : 'legacy:' + source + ':' + id;
      const meta = index.records[sessionId] || recordFor(sessionId, archive.history, archive.at);
      entries.push({ ...meta, history: archive.history, source, archiveId: id, reason: archive.reason });
    }
    for (const row of entries) {
      row.count = row.history.length;
      row.search = row.history.map(visibleText).filter(Boolean);
    }
    if (cache.size >= 4) cache.clear();
    cache.set(key, { revision: index.revision, rows: entries });
    return entries;
  }

  function page(scope, legacyScope, { legacy = false, archived = false, query = '', limit = PAGE_SIZE } = {}) {
    const index = read(scope);
    const { sort, activeId, revision } = index;
    const needle = query.trim().slice(0, 200).toLowerCase();
    const matches = [];
    for (const { history, search, runs, openRun, source, archiveId, ...row } of rows(scope, legacyScope, legacy)) {
      if (!legacy && !!row.filedAt !== archived) continue;
      const titleMatch = matchOf(row.title, needle);
      const snippet = needle && !titleMatch ? search.map(text => matchOf(text, needle, true)).find(Boolean) : null;
      if (!needle || titleMatch || snippet) matches.push({ ...row, outcome: openRun ? 'interrupted' : row.outcome,
        measured: openRun ? 'partial' : row.measured, commit: statsFor(index, row.commit, history), pendingUpload: !!index.outbox?.[row.archiveKey],
        archiveIssue: index.archiveIssues?.[row.archiveKey], titleMatch, snippet });
    }
    matches.sort((a, b) => (a.pinRank ?? Infinity) - (b.pinRank ?? Infinity) ||
      (sort === 'duration' ? durationRank(a) - durationRank(b) || (b.elapsed ?? 0) - (a.elapsed ?? 0) : 0) || byDate(a, b));
    const visible = matches.slice(0, Math.max(1, Math.min(limit || PAGE_SIZE, 2000)));
    return { rows: visible, total: matches.length, remaining: matches.length - visible.length, sort, activeId, revision, archived,
      hasLegacy: legacy || (legacyScope !== scope && rows(scope, legacyScope, true).length > 0) };
  }

  async function recover(scope) {
    let index = read(scope);
    let tx = index.transition;
    if (!tx) return index;
    if (tx.phase === 'remove') {
      await storage.removeArchive(scope, tx.from);
      return write(scope, { ...index, transition: undefined });
    }
    // Each write is replayable. The source copy precedes replacing conversation.
    if (tx.phase === 'archive') {
      if (tx.archive) await storage.archiveHistory(scope, tx.from, storage.history(scope), { reason: tx.reason, at: tx.at, session: true });
      index = await write(scope, { ...index, transition: { ...tx, phase: 'load' } });
      tx = index.transition;
    }
    if (tx.phase === 'load') {
      const target = tx.target && (tx.target.legacyCurrent ? { history: storage.history(tx.target.scope) } :
        normalizeArchive(tx.target.id, storage.archive(tx.target.scope, tx.target.id)));
      if (tx.target && !target) throw new Error('The conversation selected for this transition is missing.');
      const source = tx.reason === 'fork' && normalizeArchive(tx.from, storage.archive(scope, tx.from));
      const history = target ? target.history : source ? source.history.slice(0, tx.keep) : [];
      await storage.saveHistory(scope, history);
      index = await write(scope, { ...index, activeId: tx.to, transition: { ...tx, phase: 'cleanup' } });
      tx = index.transition;
    }
    if (tx.target && !tx.target.legacyCurrent && tx.reason === 'switch') await storage.removeArchive(tx.target.scope, tx.target.id);
    const records = { ...index.records };
    if (!tx.archive) delete records[tx.from];
    const archives = storage.archives(scope).map(({ id, raw }) => normalizeArchive(id, raw)).filter(Boolean);
    const rolling = archives.filter(row => !records[row.id]?.filedAt);
    const excess = Math.max(0, rolling.length - MAX_ARCHIVES);
    const oldest = rolling.filter(row => records[row.id]?.pinRank == null).sort((a, b) =>
      byDate(records[b.id] || { id: b.id, archivedAt: b.at }, records[a.id] || { id: a.id, archivedAt: a.at }));
    for (const row of oldest.slice(0, excess)) await storage.removeArchive(scope, row.id);
    const kept = new Set(storage.archives(scope).map(row => row.id));
    for (const id of Object.keys(records)) if (id !== index.activeId && !kept.has(id)) delete records[id];
    return write(scope, { ...index, records, transition: undefined });
  }

  function transact(scope, operation, guard) {
    const pending = tail.then(async () => {
      if (guard) await guard();
      const index = await recover(scope);
      if (guard) await guard();
      return operation(index);
    });
    tail = pending.catch(() => {});
    return pending;
  }

  function change(scope, legacyScope, action, { id, name, pin, sort, legacy = false, keep, hasDraft = false, upload } = {}, guard) {
    return transact(scope, async index => {
      const row = id && rows(scope, legacyScope, legacy).find(entry => entry.id === id);
      if (id && !row) return 'missing';
      const records = { ...index.records };
      if (action === 'sort') {
        if (['date', 'duration'].includes(sort) && sort !== index.sort) await write(scope, { ...index, sort });
        return;
      }
      if (action === 'pin' || action === 'rename') {
        if (!row || row.source === legacyScope) return 'missing';
        const record = records[id] || recordFor(id, row.history, row.archivedAt);
        if (action === 'pin') {
          if ((record.pinRank !== null) === pin) return;
          const ranks = Object.values(records).map(entry => entry.pinRank).filter(Number.isFinite);
          if (pin && ranks.length >= PIN_LIMIT) return 'pin-limit';
          records[id] = { ...record, pinRank: pin ? Math.max(0, ...ranks) + 1 : null };
        } else {
          const title = titleOf(name || '');
          if (!title) return;
          records[id] = { ...record, title, named: true };
        }
        await write(scope, { ...index, records });
        return;
      }
      if (action === 'unarchive' && row?.filedAt) {
        records[id] = { ...records[id], filedAt: null };
        await write(scope, { ...index, records });
        return;
      }
      if (action === 'archive') {
        if (!row || legacy || row.filedAt || !upload) return 'missing';
        records[id] = { ...(records[id] || recordFor(id, row.history, row.archivedAt)), filedAt: now(), archiveKey: upload.id, pinRank: null };
        index = { ...index, outbox: { ...index.outbox, [upload.id]: upload.body } };
        if (!row.active) {
          await write(scope, { ...index, records });
          return;
        }
      }
      if (action === 'delete' && row && !row.active) {
        if (legacy) return 'missing';
        delete records[id];
        await write(scope, { ...index, records, transition: { phase: 'remove', from: row.archiveId } });
        await recover(scope);
        return;
      }
      if (action === 'switch' && (!row || row.active || row.filedAt)) return;
      const history = storage.history(scope);
      const from = index.activeId;
      const to = row && action === 'switch' ? row.id : newId();
      const previous = records[from] || recordFor(from, history);
      const at = now();
      const archive = action !== 'delete' && !!(action === 'duplicate' && row.active || history.length || hasDraft || previous.createdAt !== null || previous.title || previous.pinRank !== null || previous.filedAt);
      if (archive) records[from] = { ...previous, archivedAt: previous.archivedAt ?? at, count: history.length };
      if (action === 'switch') {
        records[to] = index.records[to] || recordFor(to, row.history, row.archivedAt);
      } else if (action === 'duplicate') {
        records[to] = { ...recordFor(to, row.history), title: titleOf(name), named: true, createdAt: at, updatedAt: at };
      } else if (action === 'fork' && keep) {
        records[to] = { ...recordFor(to, history.slice(0, keep)), createdAt: at, updatedAt: at };
      }
      await write(scope, { ...index, records, transition: { phase: 'archive', reason: action, at, from, to, archive, keep,
        target: action === 'duplicate' && row.active ? { scope, id: from } :
          action === 'switch' || action === 'duplicate' ? { scope: row.source, id: row.archiveId, legacyCurrent: row.legacyCurrent } : null } });
      await recover(scope);
      return 'changed';
    }, guard);
  }

  function saveHistory(scope, id, history, guard) {
    return transact(scope, async index => {
      if (index.activeId !== id) return false;
      const bounded = history.slice(-MAX_MESSAGES);
      const row = index.records[id] || recordFor(id, bounded);
      await storage.saveHistory(scope, bounded);
      await write(scope, { ...index, records: { ...index.records, [id]: { ...row, count: bounded.length } } });
      invalidate();
      return true;
    }, guard);
  }

  function beginRun(scope, text, runId, startedAt = now()) {
    return transact(scope, async index => {
      const id = index.activeId;
      const row = index.records[id] || recordFor(id, storage.history(scope));
      const next = { ...row, title: row.title || titleOf(text), createdAt: row.createdAt ?? startedAt, updatedAt: startedAt,
        measured: row.openRun && row.openRun !== runId ? 'partial' : row.measured, openRun: runId };
      await write(scope, { ...index, records: { ...index.records, [id]: next } });
      return { scope, id, runId, startedAt };
    });
  }

  function finishRun(run, outcome, commit) {
    return transact(run.scope, async index => {
      const row = index.records[run.id];
      if (!row || row.runs.includes(run.runId)) return;
      const finishedAt = now();
      const next = { ...row, openRun: row.openRun === run.runId ? undefined : row.openRun, updatedAt: finishedAt, outcome: outcome === 'done' ? 'completed' : outcomes.has(outcome) ? outcome : 'unknown',
        elapsed: (row.elapsed ?? 0) + Math.max(0, finishedAt - run.startedAt), runs: [...row.runs, run.runId],
        commit: commit?.hash ? { hash: commit.hash } : row.commit };
      const commitStats = commit?.hash && !revoked(index, commit.hash) && !Object.hasOwn(index.commitStats || {}, commit.hash)
        ? { ...index.commitStats, [commit.hash]: commit.stats || {} } : index.commitStats;
      await write(run.scope, { ...index, commitStats, records: { ...index.records, [run.id]: next } });
    });
  }

  function undoCommit(scope, id, hash, history) {
    return transact(scope, async index => {
      if (index.activeId !== id) return;
      const row = index.records[id];
      const commitStats = { ...index.commitStats, [hash]: null };
      // Persist the revocation first: Git already applied the undo.
      await write(scope, { ...index, commitStats, records: row?.commit?.hash === hash
        ? { ...index.records, [id]: { ...row, commit: undefined } } : index.records });
      await storage.saveHistory(scope, history);
      invalidate();
    });
  }

  // Automatic sync: replace the queued body of one session in place (no filing away).
  function queueArchive(scope, key, body) {
    return transact(scope, async index => {
      if (JSON.stringify(index.outbox?.[key]) === JSON.stringify(body)) return;
      const archiveIssues = { ...index.archiveIssues };
      delete archiveIssues[key];
      await write(scope, { ...index, outbox: { ...index.outbox, [key]: body }, archiveIssues });
    });
  }

  // `sent` is the body that was uploaded: a newer body queued meanwhile under the same key must
  // stay queued, or the latest run would never reach the server.
  function recordArchiveResult(scope, key, issue = null, sent) {
    return transact(scope, async index => {
      if (!Object.hasOwn(index.outbox || {}, key)) return;
      if (sent !== undefined && JSON.stringify(index.outbox[key]) !== JSON.stringify(sent)) return;
      const archiveIssues = { ...index.archiveIssues };
      if (issue) {
        if (archiveIssues[key] !== issue) await write(scope, { ...index, archiveIssues: { ...archiveIssues, [key]: issue } });
      } else {
        const outbox = { ...index.outbox };
        delete outbox[key];
        delete archiveIssues[key];
        await write(scope, { ...index, outbox, archiveIssues });
      }
    });
  }

  return { read, rows, page, change, saveHistory, beginRun, finishRun, undoCommit, invalidate, recordArchiveResult, queueArchive,
    commitRevoked: (scope, hash) => revoked(read(scope), hash),
    resume: scope => transact(scope, index => {
      if (index.revision) return index;
      const records = {};
      const history = storage.history(scope);
      if (history.length) records[index.activeId] = recordFor(index.activeId, history);
      for (const { id, raw } of storage.archives(scope)) {
        const archive = normalizeArchive(id, raw);
        if (archive && id !== index.activeId) records[id] = recordFor(id, archive.history, archive.at);
      }
      return Object.keys(records).length ? write(scope, { ...index, records }) : index;
    }) };
}

module.exports = { createConversations, PAGE_SIZE, visibleText };
