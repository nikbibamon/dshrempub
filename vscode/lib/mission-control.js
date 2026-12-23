'use strict';
// Read-only Mission Control (global-state/v1) client and HTML renderer for the VS Code extension.
// No vscode import: tested with node --test. The token stays in SecretStorage/env and is never
// written into the rendered page, logs or settings.

const DEFAULT_CONTINUITY_URL = 'http://127.0.0.1:18083';
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const STALE_AFTER_SECONDS = 300;
const SCHEMA = 'global-state/v1';

class MissionControlError extends Error {
  constructor(code, message) { super(message || code); this.code = code; }
}

function continuityBase(value) {
  const raw = (value || '').trim() || DEFAULT_CONTINUITY_URL;
  let parsed;
  try { parsed = new URL(raw); } catch { throw new MissionControlError('bad_url', 'tvijo.continuityUrl must be a URL'); }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
  if (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) {
    throw new MissionControlError('bad_url', 'tvijo.continuityUrl must use https (http only for localhost)');
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new MissionControlError('bad_url', 'tvijo.continuityUrl cannot contain credentials, query or fragment');
  }
  let base = (parsed.origin + parsed.pathname).replace(/\/$/, '');
  if (!base.endsWith('/api/v1/continuity')) base += '/api/v1/continuity';
  return base;
}

async function readBounded(response, maxBytes = MAX_RESPONSE_BYTES) {
  const declared = Number(response.headers?.get?.('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) throw new MissionControlError('oversized', 'Mission Control response exceeded its size limit');
  if (!response.body) return null;
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new MissionControlError('oversized', 'Mission Control response exceeded its size limit');
      }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  const text = Buffer.concat(chunks, size).toString('utf8');
  if (!text) return null;
  try { return JSON.parse(text); } catch { throw new MissionControlError('contract_mismatch', 'Mission Control returned invalid JSON'); }
}

async function fetchGlobal({ base, token, fetchImpl = globalThis.fetch, timeoutMs = 15000, now = () => Date.now() } = {}) {
  if (!token || !String(token).trim()) throw new MissionControlError('auth_denied', 'AI OS continuity token is required');
  const root = continuityBase(base);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetchImpl(root + '/global', {
      method: 'GET',
      headers: { accept: 'application/json', 'x-continuity-token': String(token).trim() },
      signal: controller.signal,
      redirect: 'error'
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw new MissionControlError('network', 'Mission Control request timed out');
    throw new MissionControlError('network', 'Could not reach Mission Control');
  } finally { clearTimeout(timer); }
  if (!response.ok) {
    if (response.status === 401) throw new MissionControlError('auth_denied', 'Mission Control rejected the token');
    if (response.status === 502) throw new MissionControlError('contract_mismatch', 'Mission Control answered an unsupported contract');
    if (response.status === 503) throw new MissionControlError('global_unavailable', 'Mission Control is not configured or unavailable');
    throw new MissionControlError('http_' + response.status, `Mission Control returned HTTP ${response.status}`);
  }
  const raw = await readBounded(response);
  if (!raw || raw.schema_version !== SCHEMA) throw new MissionControlError('contract_mismatch', 'Mission Control answered an unsupported contract');
  return normalize(raw, now());
}

const str = (value, max = 2000) => (typeof value === 'string' ? value.slice(0, max) : '');
const arr = (value, max = 200) => (Array.isArray(value) ? value.slice(0, max) : []);
const num = (value) => (Number.isFinite(value) ? value : 0);

function normalize(raw, nowMillis = Date.now()) {
  const generatedAt = str(raw?.generated_at, 80);
  const parsedAt = Date.parse(generatedAt);
  const ageSeconds = Number.isFinite(parsedAt) ? Math.max(0, Math.round((nowMillis - parsedAt) / 1000)) : null;
  const nodes = {};
  for (const node of arr(raw?.task_graph?.nodes, 500)) nodes[str(node?.id, 160)] = str(node?.status, 60);
  return {
    schemaVersion: SCHEMA,
    generatedAt,
    host: str(raw?.host, 160),
    ageSeconds,
    stale: ageSeconds !== null && ageSeconds > STALE_AFTER_SECONDS,
    stop: {
      stopped: raw?.stop?.stopped === true,
      sources: arr(raw?.stop?.sources, 20).map(s => str(s?.reason || s?.path || s?.kind, 240)).filter(Boolean)
    },
    tasks: arr(raw?.tasks).map(t => ({
      taskId: str(t?.task_id, 160), workId: str(t?.work_id, 160), project: str(t?.project, 160),
      goal: str(t?.goal, 500), owner: str(t?.owner, 160), agent: str(t?.agent, 120),
      model: str(t?.model, 200), state: str(t?.state, 60), verification: str(t?.verification, 60),
      delivery: str(t?.delivery, 60), verifiedSuccess: t?.verified_success === true,
      stale: t?.stale === true, stopActive: t?.stop_active === true,
      dependsOn: arr(t?.depends_on, 50).map(x => str(x, 160)).filter(Boolean),
      checkpoint: str(t?.latest_checkpoint?.phase, 120), sessionId: str(t?.session_id, 160),
      evidenceCount: num(t?.evidence_count), verifiedEvidenceCount: num(t?.verified_evidence_count),
      unknownReason: str(t?.unknown_reason, 300), schedule: nodes[str(t?.task_id, 160)] || ''
    })),
    sessions: arr(raw?.sessions).map(s => ({
      sessionId: str(s?.session_id, 160), source: str(s?.source, 60), agent: str(s?.agent, 120),
      model: str(s?.model, 200), state: str(s?.state, 60), title: str(s?.title, 500),
      cwd: str(s?.cwd, 400), taskIds: arr(s?.task_ids, 50).map(x => str(x, 160)).filter(Boolean)
    })),
    conflicts: arr(raw?.conflicts).map(c => ({
      kind: str(c?.kind, 80), severity: str(c?.severity, 40), resource: str(c?.resource, 400),
      items: arr(c?.items, 50).map(x => str(x, 160)), detail: str(c?.detail, 600),
      resolution: str(c?.resolution, 400)
    })),
    blockers: arr(raw?.blockers).map(b => ({
      kind: str(b?.kind, 80), severity: str(b?.severity, 40), taskId: str(b?.task_id, 160),
      detail: str(b?.detail, 600), nextAction: str(b?.next_action, 500)
    })),
    decisions: arr(raw?.decisions_required).map(d => ({
      owner: str(d?.owner, 120), taskId: str(d?.task_id, 160), question: str(d?.question, 600),
      nextAction: str(d?.next_action, 500)
    })),
    nextActions: arr(raw?.next_actions).map(a => ({
      priority: num(a?.priority), action: str(a?.action, 80), target: str(a?.target, 200),
      reason: str(a?.reason, 600)
    })),
    ready: arr(raw?.task_graph?.ready, 500).map(x => str(x, 160)).filter(Boolean),
    rules: arr(raw?.rules, 20).map(x => str(x, 400)),
    limitations: arr(raw?.limitations, 20).map(x => str(x, 400))
  };
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

const LABELS = {
  en: {
    title: 'Mission Control', updated: 'Updated', host: 'host', stale: 'Snapshot is stale. Run the command again for the current state.',
    stop: 'STOP active — launch and self-healing are paused. Only the operator can clear it.',
    sessions: 'Sessions', tasks: 'Tasks', blockers: 'Blockers & decisions', conflicts: 'Conflicts', next: 'Next actions',
    ready: 'Ready', none: 'None.', verify: 'verify', schedule: 'schedule', depends: 'Depends on', checkpoint: 'Checkpoint',
    evidence: 'Evidence', verified: 'Verified result', staleTask: 'Heartbeat is stale — recover from checkpoint.',
    source: 'source', owner: 'Owner', nextLine: 'Next'
  },
  ru: {
    title: 'Центр управления', updated: 'Обновлено', host: 'хост', stale: 'Снимок устарел. Запустите команду снова для актуального состояния.',
    stop: 'STOP активен — запуск и самовосстановление остановлены. Снять может только оператор.',
    sessions: 'Сессии', tasks: 'Задачи', blockers: 'Блокеры и решения', conflicts: 'Конфликты', next: 'Следующие действия',
    ready: 'Готовы', none: 'Нет.', verify: 'проверка', schedule: 'план', depends: 'Зависит от', checkpoint: 'Чекпоинт',
    evidence: 'Доказательства', verified: 'Подтверждённый результат', staleTask: 'Heartbeat устарел — восстановите с чекпоинта.',
    source: 'источник', owner: 'Владелец', nextLine: 'Далее'
  },
  uk: {
    title: 'Центр керування', updated: 'Оновлено', host: 'хост', stale: 'Знімок застарів. Запустіть команду знову для актуального стану.',
    stop: 'STOP активний — запуск і самовідновлення зупинені. Зняти може лише оператор.',
    sessions: 'Сесії', tasks: 'Задачі', blockers: 'Блокери та рішення', conflicts: 'Конфлікти', next: 'Наступні дії',
    ready: 'Готові', none: 'Немає.', verify: 'перевірка', schedule: 'план', depends: 'Залежить від', checkpoint: 'Чекпоінт',
    evidence: 'Докази', verified: 'Підтверджений результат', staleTask: 'Heartbeat застарів — відновіть із чекпоінта.',
    source: 'джерело', owner: 'Власник', nextLine: 'Далі'
  }
};

function renderHtml(view, { lang = 'en', nonce = '' } = {}) {
  const t = LABELS[lang] || LABELS.en;
  const safeNonce = String(nonce).replace(/[^A-Za-z0-9_-]/g, '');
  const sections = [];
  if (view.stop.stopped) {
    const sources = view.stop.sources.length ? `<p>${esc(view.stop.sources.join(' · '))}</p>` : '';
    sections.push(`<section class="stop"><strong>${esc(t.stop)}</strong>${sources}</section>`);
  }
  const updated = view.ageSeconds === null ? view.generatedAt
    : (view.ageSeconds < 60 ? `${view.ageSeconds}s` : Math.round(view.ageSeconds / 60) + 'm');
  sections.push(`<p class="meta">${esc(t.updated)}: ${esc(updated)} · ${esc(t.host)}: ${esc(view.host || 'UNKNOWN')}</p>`);
  if (view.stale) sections.push(`<p class="warn">${esc(t.stale)}</p>`);
  sections.push(`<p class="meta">${esc(t.sessions)}: ${view.sessions.length} · ${esc(t.tasks)}: ${view.tasks.length} · ${esc(t.ready)}: ${view.ready.length} · ${esc(t.conflicts)}: ${view.conflicts.length}</p>`);

  const cards = (items, render) => items.length ? items.map(render).join('') : `<p class="empty">${esc(t.none)}</p>`;
  sections.push(`<h2>${esc(t.blockers)}</h2>`);
  sections.push(cards(view.blockers, b => `<article class="card"><h3>${esc(b.kind)} <span class="sev">${esc(b.severity)}</span></h3><p>${esc(b.detail)}</p>${b.taskId ? `<p class="meta">${esc(b.taskId)}</p>` : ''}${b.nextAction ? `<p class="meta">${esc(t.nextLine)}: ${esc(b.nextAction)}</p>` : ''}</article>`));
  sections.push(cards(view.decisions, d => `<article class="card"><h3>${esc(d.question)}</h3><p class="meta">${esc(t.owner)}: ${esc(d.owner || 'UNKNOWN')}</p>${d.nextAction ? `<p class="meta">${esc(t.nextLine)}: ${esc(d.nextAction)}</p>` : ''}</article>`));

  sections.push(`<h2>${esc(t.tasks)}</h2>`);
  sections.push(cards(view.tasks, task => {
    const title = task.goal && task.goal !== 'UNKNOWN' ? task.goal : (task.workId || task.taskId);
    const meta = [task.project, task.owner, `${task.agent || 'UNKNOWN'} / ${task.model || 'UNKNOWN'}`].filter(Boolean).join(' · ');
    const badges = [task.state, `${t.verify}: ${task.verification || 'not_run'}`];
    if (task.schedule) badges.push(`${t.schedule}: ${task.schedule}`);
    const lines = [];
    if (task.verifiedSuccess) lines.push(t.verified);
    if (task.dependsOn.length) lines.push(`${t.depends}: ${task.dependsOn.join(', ')}`);
    if (task.checkpoint) lines.push(`${t.checkpoint}: ${task.checkpoint}`);
    lines.push(`${t.evidence}: ${task.verifiedEvidenceCount}/${task.evidenceCount}`);
    if (task.stale) lines.push(t.staleTask);
    if (task.unknownReason) lines.push(`UNKNOWN: ${task.unknownReason}`);
    return `<article class="card"><h3>${esc(title)}</h3><p class="meta">${esc(meta)}</p><p class="badges">${badges.map(esc).join(' · ')}</p>${lines.map(line => `<p class="meta">${esc(line)}</p>`).join('')}</article>`;
  }));

  sections.push(`<h2>${esc(t.sessions)}</h2>`);
  sections.push(cards(view.sessions, s => `<article class="card"><h3>${esc(s.title || s.sessionId)}</h3><p class="meta">${esc([s.agent, s.model, s.state, s.cwd].filter(v => v && v !== 'UNKNOWN').join(' · '))}</p><p class="badges">${esc(t.source)}: ${esc(s.source)}${s.taskIds.length ? ` · ${esc(s.taskIds.length)} task(s)` : ''}</p></article>`));

  sections.push(`<h2>${esc(t.conflicts)}</h2>`);
  sections.push(cards(view.conflicts, c => `<article class="card"><h3>${esc(c.kind)} <span class="sev">${esc(c.severity)}</span></h3><p>${esc(c.resource)}</p><p class="meta">${esc(c.items.join(', '))}</p><p>${esc(c.detail)}</p>${c.resolution ? `<p class="meta">${esc(t.nextLine)}: ${esc(c.resolution)}</p>` : ''}</article>`));

  sections.push(`<h2>${esc(t.next)}</h2>`);
  sections.push(view.nextActions.length
    ? `<ol>${view.nextActions.map(a => `<li>${esc(a.action)} → ${esc(a.target)} — ${esc(a.reason)}</li>`).join('')}</ol>`
    : `<p class="empty">${esc(t.none)}</p>`);
  if (view.limitations.length) sections.push(`<p class="meta">${esc(view.limitations.join(' '))}</p>`);

  return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${safeNonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style nonce="${safeNonce}">
body { font-family: var(--vscode-font-family, sans-serif); color: var(--vscode-foreground, #ddd); background: var(--vscode-editor-background, #1e1e1e); padding: 16px; line-height: 1.45; }
h1 { font-size: 1.4rem; margin: 0 0 8px; } h2 { font-size: 1.1rem; margin: 20px 0 8px; } h3 { font-size: 1rem; margin: 0 0 4px; }
.meta { color: var(--vscode-descriptionForeground, #999); font-size: 0.9rem; margin: 2px 0; }
.badges { font-size: 0.85rem; margin: 4px 0; } .sev { font-size: 0.8rem; opacity: 0.8; }
.card { border: 1px solid var(--vscode-panel-border, #444); border-radius: 8px; padding: 10px 12px; margin: 8px 0; }
.stop { border: 1px solid var(--vscode-errorForeground, #f66); color: var(--vscode-errorForeground, #f66); border-radius: 8px; padding: 10px 12px; margin: 10px 0; }
.warn { color: var(--vscode-editorWarning-foreground, #fc6); } .empty { opacity: 0.7; }
</style>
</head>
<body>
<h1>${esc(t.title)}</h1>
${sections.join('\n')}
</body>
</html>`;
}

module.exports = {
  DEFAULT_CONTINUITY_URL, STALE_AFTER_SECONDS, MissionControlError,
  continuityBase, fetchGlobal, normalize, renderHtml
};
