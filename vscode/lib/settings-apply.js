'use strict';
// Confirmed settings writes with rollback. The extension host supplies the
// configuration adapter, so this file stays testable without VS Code.
function blockedByWorkspace(changes, inspect) {
  return changes
    .filter(change => {
      const value = inspect(change.key);
      return value?.workspaceValue !== undefined || value?.workspaceFolderValue !== undefined;
    })
    .map(change => change.key);
}

// A value edited between preview and apply aborts the whole plan.
function drifted(changes, explicit) {
  return changes
    .filter(change => Object.hasOwn(explicit, change.key) && JSON.stringify(explicit[change.key]) !== JSON.stringify(change.previous))
    .map(change => change.key);
}

async function applyWithRollback(changes, { update, serialize = work => work() }) {
  const applied = [];
  try {
    for (const change of changes) {
      await serialize(() => update(change.key, change.value));
      applied.push({ key: change.key, previous: change.previous, applied: change.value });
    }
  } catch (error) {
    // Best effort: a failed write never leaves a half-applied profile.
    for (const entry of applied.reverse()) {
      try { await update(entry.key, entry.previous); } catch {}
    }
    error.rolledBack = applied.length;
    throw error;
  }
  return applied;
}

module.exports = { blockedByWorkspace, drifted, applyWithRollback };
