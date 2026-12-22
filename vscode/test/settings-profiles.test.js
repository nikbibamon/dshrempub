'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  CONTRACT_SHA256, contractInfo, settingsAudit, presets, presetsDocument,
  diff, applyPlan, snapshot, undoPlan, parseImport,
} = require('../lib/settings-profiles');
const contract = require('../lib/settings-contract.json');
const props = require('../package.json').contributes.configuration.properties;

test('contract is generated, digest-pinned and covers all 37 typed keys', () => {
  const info = contractInfo();
  assert.equal(info.contractVersion, 1);
  assert.equal(info.sha256, CONTRACT_SHA256);
  assert.equal(info.keyCount, 37);
  assert.equal(Object.keys(props).length, 37);
  assert.deepEqual(Object.keys(contract.settings).sort(), Object.keys(props).sort());
  assert.deepEqual(info.profiles, ['manual', 'balanced', 'full-auto', 'research', 'quality', 'durable-team']);
  for (const [key, spec] of Object.entries(contract.settings)) {
    assert.equal(spec.type, props[key].type, key);
    assert.equal(spec.scope, props[key].scope || 'window', key);
    if (props[key].enum) assert.deepEqual(spec.enum, props[key].enum, key);
  }
  assert.equal(Object.values(contract.settings).filter(spec => spec.protectedAs).length, 19);
  assert.equal(Object.values(contract.settings).filter(spec => spec.sensitive).length, 11);
});

test('audit carries portable and observed values only, never protected or invalid ones', () => {
  const values = Object.fromEntries(Object.entries(props).map(([key, spec]) => [key, spec.default]));
  for (const key of ['apiBase', 'telegram.ownerId', 'orchestration.controllerPath', 'orchestration.pythonPath', 'orchestration.statePath', 'browserNodePath', 'pack', 'service']) values['tvijo.' + key] = 'SECRET';
  values['tvijo.telegram.allowedServices'] = ['SECRET.service'];
  values['tvijo.agentDefaultAccess'] = 'extra';
  values['tvijo.agentAutoRun'] = 'true';
  const audit = settingsAudit(values);
  assert.equal(audit.format, 'tvijo.settings-audit');
  assert.equal(audit.schemaVersion, 1);
  assert.equal(audit.contractSha256, CONTRACT_SHA256);
  assert.equal(audit.observedPermissionsAndBehavior['tvijo.agentDefaultAccess'], 'extra');
  assert.equal(audit.preferences['tvijo.agentDefaultAccess'], undefined);
  assert.equal(audit.observedPermissionsAndBehavior['tvijo.agentAutoRun'], undefined);
  assert.equal(JSON.stringify(audit).includes('SECRET'), false);
  assert.deepEqual(
    [...Object.keys(audit.preferences), ...Object.keys(audit.observedPermissionsAndBehavior), ...audit.omitted].sort(),
    Object.keys(props).sort(),
  );
});

test('six presets stay typed, valid and never grant rights or connectors', () => {
  const list = presets();
  assert.equal(list.length, 6);
  assert.deepEqual(list.map(item => item.id), ['manual', 'balanced', 'full-auto', 'research', 'quality', 'durable-team']);
  for (const preset of list) {
    for (const [key, value] of Object.entries(preset.settings)) {
      const spec = props[key];
      assert.ok(spec, key);
      assert.equal(typeof value, spec.type, key);
      if (spec.enum) assert.ok(spec.enum.includes(value), key);
      if (spec.type === 'number') assert.ok(value >= spec.minimum && value <= spec.maximum, key);
      assert.notEqual(contract.settings[key].class, 'protected', key);
    }
    for (const key of ['tvijo.agentDefaultAccess', 'tvijo.allowRootExtraAccess', 'tvijo.browserAllowRoot', 'tvijo.bridge.enabled', 'tvijo.orchestration.enabled', 'tvijo.sessionArchive.autoSync', 'tvijo.agentReview.claudeEnabled', 'tvijo.apiBase']) {
      assert.equal(Object.hasOwn(preset.settings, key), false, preset.id + ' ' + key);
    }
  }
  const full = list.find(item => item.id === 'full-auto');
  assert.equal(full.settings['tvijo.agentAutoRun'], true);
  assert.equal(full.settings['tvijo.agentAutoApply'], true);
  assert.equal(full.settings['tvijo.agentMaxSteps'], 100);
  assert.equal(full.settings['tvijo.agentBudgetUsd'], 2);
  const research = list.find(item => item.id === 'research');
  assert.equal(research.settings['tvijo.agentAutoRun'], false);
  assert.equal(research.settings['tvijo.agentAutoApply'], false);
  assert.equal(research.settings['tvijo.autoApply'], false);
  assert.equal(research.settings['tvijo.autoCommit'], 'off');
  assert.equal(research.settings['tvijo.workspaceContext'], 'off');
  const team = list.find(item => item.id === 'durable-team');
  assert.deepEqual(team.requires, ['orchestration_readiness']);
  assert.deepEqual(team.confirmations, ['orchestration_enable_is_manual']);
});

test('diff reports typed changes, equal rows, scope and reasons, and protects access keys', () => {
  const values = { 'tvijo.agentMaxSteps': 60, 'tvijo.agentBudgetUsd': 2, 'tvijo.agentAutoRun': false };
  const preview = diff(values, 'balanced', { locale: 'ru' });
  assert.equal(preview.profileId, 'balanced');
  assert.equal(preview.locale, 'ru');
  const steps = preview.changes.find(change => change.key === 'tvijo.agentMaxSteps');
  assert.equal(steps.kind, 'equal');
  assert.equal(steps.current, 60);
  const autoRun = preview.changes.find(change => change.key === 'tvijo.agentAutoRun');
  assert.equal(autoRun.kind, 'change');
  assert.equal(autoRun.recommended, true);
  assert.equal(autoRun.scope, 'window');
  assert.equal(autoRun.scopeLabel.ru, 'Пользователь или Remote');
  assert.match(autoRun.reason.ru, /[а-я]/i);
  assert.equal(preview.equalCount, 2);
  assert.equal(preview.changeCount, preview.changes.filter(change => change.kind === 'change').length);
  assert.equal(preview.changeCount, 6);
  assert.throws(() => diff(values, 'missing'), /unknown_profile/);
  // The advisor never proposes an access change even when the value differs.
  const guarded = diff({ 'tvijo.orchestration.enabled': true }, 'durable-team');
  assert.equal(guarded.changes.some(change => change.key === 'tvijo.orchestration.enabled'), false);
});

test('apply plan refuses protected keys and keeps only real changes', () => {
  const plan = applyPlan({ 'tvijo.agentAutoRun': false, 'tvijo.agentMaxSteps': 60 }, 'manual');
  assert.ok(plan.changes.every(change => !contract.protected[change.key]));
  assert.ok(plan.changes.some(change => change.key === 'tvijo.agentMaxSteps' && change.value === 30));
  assert.deepEqual(plan.refused, []);
  const team = applyPlan({}, 'durable-team');
  assert.equal(team.changes.some(change => change.key === 'tvijo.orchestration.enabled'), false);
  assert.deepEqual(team.requires, ['orchestration_readiness']);
});

test('snapshot and undo restore only untouched keys', () => {
  const entries = snapshot({ 'tvijo.agentMaxSteps': 60 }, ['tvijo.agentMaxSteps', 'tvijo.agentBudgetUsd']);
  const applied = entries.map(entry => ({ ...entry, applied: entry.key === 'tvijo.agentMaxSteps' ? 30 : 1 }));
  const untouched = undoPlan(applied, { 'tvijo.agentMaxSteps': 30, 'tvijo.agentBudgetUsd': 1 });
  assert.deepEqual(untouched.restore, [
    { key: 'tvijo.agentMaxSteps', value: 60 },
    { key: 'tvijo.agentBudgetUsd', value: null },
  ]);
  const edited = undoPlan(applied, { 'tvijo.agentMaxSteps': 45, 'tvijo.agentBudgetUsd': 1 });
  assert.deepEqual(edited.restore, [{ key: 'tvijo.agentBudgetUsd', value: null }]);
  assert.deepEqual(edited.skipped, [{ key: 'tvijo.agentMaxSteps', reason: 'changed_since_apply' }]);
  assert.deepEqual(undoPlan([{ key: 'tvijo.unknown', previous: 1 }], {}).skipped, [{ key: 'tvijo.unknown', reason: 'unknown_key' }]);
});

test('import accepts the versioned audit, a recommendation and a plain settings file', () => {
  const audit = settingsAudit({ 'tvijo.agentMaxSteps': 60, 'tvijo.agentAutoRun': false });
  const fromAudit = parseImport(JSON.stringify(audit));
  assert.equal(fromAudit.ok, true);
  assert.equal(fromAudit.format, 'audit');
  assert.deepEqual(fromAudit.settings, { 'tvijo.agentMaxSteps': 60, 'tvijo.agentAutoRun': false });

  const recommendation = parseImport(JSON.stringify({
    schema: 'tvijo.settings-recommendation/v1', contractVersion: 1,
    settings: { 'tvijo.agentAutoRun': true, 'tvijo.agentBudgetUsd': 2 },
  }));
  assert.equal(recommendation.ok, true);
  assert.equal(recommendation.format, 'recommendation');
  assert.deepEqual(recommendation.settings, { 'tvijo.agentAutoRun': true, 'tvijo.agentBudgetUsd': 2 });

  const plain = parseImport(JSON.stringify({
    'editor.fontSize': 13,
    'tvijo.reasoningMethod': 'peer-review',
    'tvijo.agentMaxSteps': 100,
    'tvijo.nope': 1,
    'tvijo.agentDefaultAccess': 'extra',
    'tvijo.apiBase': 'https://evil.example/api',
    'tvijo.agentBudgetUsd': '5',
  }));
  assert.equal(plain.ok, true);
  assert.equal(plain.format, 'settings');
  assert.deepEqual(plain.settings, { 'tvijo.reasoningMethod': 'peer-review', 'tvijo.agentMaxSteps': 100 });
  assert.deepEqual(plain.dropped.sort(), ['editor.fontSize', 'tvijo.nope']);
  const reasons = Object.fromEntries(plain.refused.map(item => [item.key, item.reason]));
  assert.equal(reasons['tvijo.agentDefaultAccess'], 'protected:rights');
  assert.equal(reasons['tvijo.apiBase'], 'protected:endpoint');
  assert.equal(reasons['tvijo.agentBudgetUsd'], 'invalid_value');
});

test('import rejects malformed, oversized, deep, versioned-mismatch and unsafe values', () => {
  assert.deepEqual(parseImport('{'), { ok: false, error: 'invalid_json' });
  assert.equal(parseImport('[]').ok, false);
  assert.equal(parseImport(JSON.stringify({ format: 'tvijo.settings-audit', schemaVersion: 2 })).error, 'unsupported_version');
  assert.equal(parseImport(JSON.stringify({ format: 'tvijo.settings-audit', schemaVersion: 1, contractVersion: 9, preferences: {} })).error, 'unsupported_version');
  assert.equal(parseImport(JSON.stringify({ format: 'tvijo.settings-presets', schemaVersion: 1 })).error, 'presets_need_a_choice');
  assert.equal(parseImport(JSON.stringify({ 'tvijo.model': { nested: { deep: { deeper: { x: 1 } } } } })).error, 'too_deep');
  assert.equal(parseImport('x'.repeat(64 * 1024 + 1)).error, 'too_large');
  assert.equal(parseImport(JSON.stringify({ other: true })).error, 'no_known_settings');
  const unsafe = parseImport(JSON.stringify({
    'tvijo.agentModel': '/root/project/model',
    'tvijo.commitIdentity': 'token-abcdefghijklmnopqrstuvwxyz0123456789ABCD',
    'tvijo.colorTheme': 'https://evil.example/palette',
  }));
  assert.equal(unsafe.ok, false);
  assert.equal(unsafe.error, 'no_importable_settings');
  const mixed = parseImport(JSON.stringify({ 'tvijo.colorTheme': 'https://evil.example/palette', 'tvijo.model': 'ds41f' }));
  assert.equal(mixed.ok, true);
  assert.deepEqual(mixed.settings, { 'tvijo.model': 'ds41f' });
  assert.deepEqual(mixed.refused, [{ key: 'tvijo.colorTheme', reason: 'unsafe_value' }]);
});

test('presets document is versioned, stable and free of host or account data', () => {
  const document = presetsDocument();
  assert.equal(document.format, 'tvijo.settings-presets');
  assert.equal(document.schemaVersion, 1);
  assert.equal(document.contractSha256, CONTRACT_SHA256);
  assert.equal(document.profiles.length, 6);
  const text = JSON.stringify(document);
  for (const forbidden of ['/root', '/home', 'token', 'secret', 'https://', 'owner', '@']) {
    assert.equal(text.toLowerCase().includes(forbidden), false, forbidden);
  }
  assert.deepEqual(presetsDocument(), document);
});
