'use strict';
// Settings profiles, typed diffs and safe import/undo plans.
//
// One contract (lib/settings-contract.json) is generated from package.json and
// the authored source, packaged into the VSIX and mirrored into AI OS for the
// website advisor. Everything here is pure: the extension host owns I/O and
// writes, so a preview can never change a setting by itself.
const crypto = require('node:crypto');
const contract = require('./settings-contract.json');
const PREFIX = 'tvijo.';
const MAX_IMPORT_BYTES = 64 * 1024;
const MAX_STRING = 512;
const CONTRACT_SHA256 = 'fb3f3e38735c11ae8765528c5b13418b5cef22732c5696d0c1f74b7bd1dd2638';
const SCOPE_LABELS = {
  window: { en: 'User or Remote', ru: 'Пользователь или Remote' },
  machine: { en: 'User or Remote (not Workspace)', ru: 'Пользователь или Remote (не Workspace)' },
  application: { en: 'User only', ru: 'Только пользователь' },
};
const GENERIC_REASON = {
  en: 'Chosen by this profile for one bounded task.',
  ru: 'Выбрано профилем для одной задачи в границах.',
};

function canonical(document) {
  const { sha256, ...rest } = document;
  return crypto.createHash('sha256').update(JSON.stringify(rest)).digest('hex');
}

function contractInfo() {
  if (contract.schema !== 'tvijo.settings-contract/v1' || contract.contractVersion !== 1) {
    throw new Error('settings_contract_unsupported');
  }
  if (canonical(contract) !== contract.sha256 || contract.sha256 !== CONTRACT_SHA256) {
    throw new Error('settings_contract_digest_mismatch');
  }
  if (contract.keyCount !== Object.keys(contract.settings).length) throw new Error('settings_contract_key_count');
  return {
    schema: contract.schema,
    contractVersion: contract.contractVersion,
    sha256: contract.sha256,
    keyCount: contract.keyCount,
    profiles: contract.profiles.map(profile => profile.id),
  };
}

const property = key => (Object.hasOwn(contract.settings, key) ? contract.settings[key] : null);
const isProtected = key => Boolean(property(key)?.protectedAs);
const scopeLabel = key => SCOPE_LABELS[property(key)?.scope] || SCOPE_LABELS.window;

function validValue(key, value) {
  const spec = property(key);
  if (!spec) return false;
  if (spec.type === 'array') return Array.isArray(value) && value.length <= 30 && value.every(item => typeof item === 'string');
  if (typeof value !== spec.type) return false;
  if (spec.type === 'number' && (!Number.isFinite(value) || value < spec.minimum || value > spec.maximum
    || (key !== PREFIX + 'agentBudgetUsd' && !Number.isInteger(value)))) return false;
  if (spec.enum && !spec.enum.includes(value)) return false;
  if (spec.type === 'string' && (value.length > MAX_STRING || /[\x00-\x1f\x7f]/.test(value))) return false;
  return true;
}

function settingsAudit(values) {
  const preferences = {};
  const observedPermissionsAndBehavior = {};
  const omitted = [];
  for (const key of Object.keys(contract.settings)) {
    const spec = contract.settings[key];
    const value = values[key];
    // Sensitive host, endpoint, catalog and credential-bearing values never travel.
    if (spec.sensitive || !validValue(key, value)) { omitted.push(key); continue; }
    (spec.class === 'observed' ? observedPermissionsAndBehavior : preferences)[key] = value;
  }
  return {
    format: 'tvijo.settings-audit',
    schemaVersion: 1,
    contractVersion: contract.contractVersion,
    contractSha256: contract.sha256,
    extensionVersion: require('../package.json').version,
    note: 'Review only; not a settings.json or a grant. No credentials, host paths, endpoint, catalog IDs or owner identifiers. Effective settings may differ from stored user settings.',
    preferences,
    observedPermissionsAndBehavior,
    omitted,
  };
}

function presets() {
  return contract.profiles.map(profile => ({
    id: profile.id,
    label: profile.label,
    summary: profile.summary,
    settings: { ...profile.settings },
    requires: [...profile.requires],
    confirmations: [...profile.confirmations],
  }));
}

function presetsDocument() {
  return {
    format: 'tvijo.settings-presets',
    schemaVersion: 1,
    contractVersion: contract.contractVersion,
    contractSha256: contract.sha256,
    note: 'Plain JSON profiles for audits. Preview only: applying them is a separate, confirmed action in the extension.',
    profiles: presets().map(({ id, label, summary, settings, requires }) => ({ id, label, summary, settings, requires })),
  };
}

function profileById(id) {
  return contract.profiles.find(profile => profile.id === id) || null;
}

function diff(values, profileId, { locale = 'en' } = {}) {
  const profile = profileById(profileId);
  if (!profile) throw new Error('unknown_profile');
  const changes = [];
  for (const key of Object.keys(profile.settings).sort()) {
    const recommended = profile.settings[key];
    const current = values[key];
    const spec = contract.settings[key];
    const base = {
      key,
      label: spec.label,
      current,
      recommended,
      scope: spec.scope,
      scopeLabel: scopeLabel(key),
      reason: contract.why[key] || profile.summary,
    };
    if (isProtected(key)) changes.push({ ...base, kind: 'protected', protectedAs: spec.protectedAs });
    else if (JSON.stringify(current) === JSON.stringify(recommended)) changes.push({ ...base, kind: 'equal' });
    else changes.push({ ...base, kind: 'change' });
  }
  const applyable = changes.filter(change => change.kind === 'change');
  return {
    profileId,
    label: profile.label,
    summary: profile.summary,
    locale: locale === 'ru' ? 'ru' : 'en',
    changes,
    changeCount: applyable.length,
    equalCount: changes.filter(change => change.kind === 'equal').length,
    protectedCount: changes.filter(change => change.kind === 'protected').length,
    requires: [...profile.requires],
    confirmations: [...profile.confirmations],
  };
}

function applyPlan(values, profileId) {
  const preview = diff(values, profileId);
  const changes = [];
  const refused = [];
  for (const change of preview.changes) {
    if (change.kind === 'change') {
      changes.push({ key: change.key, value: change.recommended, previous: change.current, scope: change.scope });
    } else if (change.kind === 'protected') {
      refused.push({ key: change.key, reason: 'protected:' + change.protectedAs });
    }
  }
  return { profileId, changes, refused, requires: preview.requires, confirmations: preview.confirmations };
}

// Explicit (stored) values, not effective ones: undo must not invent overrides.
function snapshot(explicitValues, keys) {
  return keys.map(key => ({ key, previous: explicitValues[key] }));
}

function undoPlan(entries, explicitValues) {
  const restore = [];
  const skipped = [];
  for (const entry of Array.isArray(entries) ? entries : []) {
    if (!entry || typeof entry.key !== 'string' || !property(entry.key)) { skipped.push({ key: String(entry && entry.key), reason: 'unknown_key' }); continue; }
    if (JSON.stringify(explicitValues[entry.key]) !== JSON.stringify(entry.applied)) { skipped.push({ key: entry.key, reason: 'changed_since_apply' }); continue; }
    restore.push({ key: entry.key, value: entry.previous === undefined ? null : entry.previous });
  }
  return { restore, skipped };
}

const UNSAFE = [
  /^[a-z][a-z0-9+.-]*:\/\//i, // arbitrary URLs and file/ssh endpoints
  /(?:^|[\\/])(?:etc|root|home|Users|srv|var|mnt|opt|tmp)(?:[\\/]|$)/, // machine paths
  /\b(?:token|secret|password|passwd|api[_-]?key|authorization|bearer)\b/i,
  /^[A-Za-z0-9_\-+/=]{40,}$/, // credential-shaped strings
];
const unsafeString = value => typeof value === 'string' && UNSAFE.some(pattern => pattern.test(value));

function depth(value, level = 0) {
  if (level > 4) return level;
  if (!value || typeof value !== 'object') return level;
  let deepest = level;
  for (const item of Object.values(value)) deepest = Math.max(deepest, depth(item, level + 1));
  return deepest;
}

function parseImport(text) {
  if (typeof text !== 'string') return { ok: false, error: 'not_text' };
  if (Buffer.byteLength(text, 'utf8') > MAX_IMPORT_BYTES) return { ok: false, error: 'too_large' };
  let data;
  try { data = JSON.parse(text); } catch { return { ok: false, error: 'invalid_json' }; }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'not_object' };
  if (depth(data) > 4) return { ok: false, error: 'too_deep' };
  let format = 'settings';
  let candidates = {};
  if (data.format === 'tvijo.settings-audit') {
    format = 'audit';
    if (data.schemaVersion !== 1 || (data.contractVersion !== undefined && data.contractVersion !== contract.contractVersion)) {
      return { ok: false, error: 'unsupported_version' };
    }
    for (const part of [data.preferences, data.observedPermissionsAndBehavior]) {
      if (part === undefined) continue;
      if (!part || typeof part !== 'object' || Array.isArray(part)) return { ok: false, error: 'invalid_shape' };
      Object.assign(candidates, part);
    }
  } else if (data.format === 'tvijo.settings-presets') {
    return { ok: false, error: 'presets_need_a_choice' };
  } else if (data.schema === 'tvijo.settings-recommendation/v1') {
    format = 'recommendation';
    if (data.contractVersion !== contract.contractVersion || !data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings)) {
      return { ok: false, error: 'unsupported_version' };
    }
    candidates = data.settings;
  } else {
    candidates = data;
  }
  const settings = {};
  const dropped = [];
  const refused = [];
  for (const [key, value] of Object.entries(candidates)) {
    if (!key.startsWith(PREFIX)) { dropped.push(key); continue; }
    const spec = property(key);
    if (!spec) { dropped.push(key); continue; }
    if (spec.protectedAs) { refused.push({ key, reason: 'protected:' + spec.protectedAs }); continue; }
    if (unsafeString(value)) { refused.push({ key, reason: 'unsafe_value' }); continue; }
    if (!validValue(key, value)) { refused.push({ key, reason: 'invalid_value' }); continue; }
    settings[key] = value;
  }
  if (!Object.keys(settings).length) return { ok: false, error: refused.length ? 'no_importable_settings' : 'no_known_settings' };
  return { ok: true, format, contractVersion: contract.contractVersion, settings, dropped, refused };
}

module.exports = {
  CONTRACT_SHA256,
  contractInfo,
  settingsAudit,
  presets,
  presetsDocument,
  diff,
  applyPlan,
  snapshot,
  undoPlan,
  parseImport,
  validValue,
  isProtected,
};
