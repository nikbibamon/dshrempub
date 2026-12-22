#!/usr/bin/env node
'use strict';
// One typed settings contract for the extension and the website advisor.
// vscode/package.json owns types, enums and ranges; this source file owns
// profiles, labels and the protected list. The generated JSON is committed,
// packaged into the VSIX and mirrored byte-for-byte into AI OS
// (ai_os/dshrem_gateway/settings_contract.json). `--check` fails when either
// side is stale, so a profile or a range cannot drift silently.
// Usage: node scripts/settings-contract.cjs [--check]
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const SOURCE = path.join(__dirname, 'settings-contract.source.json');
const TARGET = path.join(root, 'lib', 'settings-contract.json');
const CATEGORIES = new Set(['endpoint', 'rights', 'connector', 'consent', 'host_path', 'catalog', 'fixed', 'host']);
const REQUIREMENTS = new Set(['orchestration_readiness']);
const CONFIRMATIONS = new Set(['orchestration_enable_is_manual']);

function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }

function localized(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).sort().join() !== 'en,ru') {
    throw new Error(label + ' must be {en, ru}');
  }
  for (const lang of ['en', 'ru']) {
    if (typeof value[lang] !== 'string' || value[lang].length < 3 || value[lang].length > 600) {
      throw new Error(label + '.' + lang + ' must be 3..600 characters');
    }
  }
  return { en: value.en, ru: value.ru };
}

function validValue(key, property, value) {
  if (property.type === 'array') {
    if (!Array.isArray(value) || value.some(item => typeof item !== 'string')) throw new Error(key + ': array expected');
    return value;
  }
  if (typeof value !== property.type) throw new Error(key + ': ' + property.type + ' expected');
  if (property.enum && !property.enum.includes(value)) throw new Error(key + ': value outside enum');
  if (property.type === 'number') {
    if (!Number.isFinite(value) || value < property.minimum || value > property.maximum) throw new Error(key + ': number outside range');
    if (key !== 'tvijo.agentBudgetUsd' && !Number.isInteger(value)) throw new Error(key + ': integer expected');
  }
  if (typeof value === 'string' && (value.length > 512 || /[\x00-\x1f\x7f]/.test(value))) throw new Error(key + ': unsafe string');
  return value;
}

function build() {
  const pkg = readJson(path.join(root, 'package.json'));
  const properties = pkg.contributes && pkg.contributes.configuration && pkg.contributes.configuration.properties;
  if (!properties || Object.keys(properties).length !== 37) throw new Error('Expected 37 configuration keys');
  const source = readJson(SOURCE);
  if (source.schema !== 'tvijo.settings-contract-source/v1' || source.contractVersion !== 1) throw new Error('Unexpected contract source schema');
  for (const key of Object.keys(properties)) {
    if (!source.labels[key]) throw new Error('Missing label for ' + key);
  }
  const observed = new Set(source.observed);
  const settings = {};
  for (const key of Object.keys(properties).sort()) {
    const property = properties[key];
    const category = source.protected[key];
    if (category !== undefined && !CATEGORIES.has(category)) throw new Error('Unknown protected category for ' + key);
    // `class` is the audit bucket; `protectedAs` blocks presets and imports;
    // `sensitive` keeps host, catalog and credential-bearing values out of an audit.
    const sensitive = ['endpoint', 'host_path', 'catalog', 'fixed', 'host'].includes(category)
      || key === 'tvijo.telegram.ownerId' || key === 'tvijo.telegram.allowedServices';
    const entry = {
      type: property.type,
      scope: property.scope || 'window',
      default: property.default,
      class: observed.has(key) ? 'observed' : 'portable',
      label: localized(source.labels[key], key + '.label'),
    };
    if (sensitive) entry.sensitive = true;
    if (property.enum) entry.enum = [...property.enum];
    if (property.minimum !== undefined) entry.minimum = property.minimum;
    if (property.maximum !== undefined) entry.maximum = property.maximum;
    if (category) entry.protectedAs = category;
    settings[key] = entry;
  }
  const profiles = source.profiles.map(profile => {
    if (!/^[a-z][a-z0-9-]{1,30}$/.test(profile.id)) throw new Error('Bad profile id ' + profile.id);
    const keys = Object.keys(profile.settings || {});
    if (!keys.length || keys.length > 30) throw new Error(profile.id + ': 1..30 settings');
    for (const key of keys) {
      const property = properties[key];
      if (!property) throw new Error(profile.id + ': unknown key ' + key);
      if (source.protected[key]) throw new Error(profile.id + ': protected key ' + key + ' cannot be a preset');
      validValue(key, property, profile.settings[key]);
    }
    for (const item of profile.requires || []) if (!REQUIREMENTS.has(item)) throw new Error(profile.id + ': unknown requirement ' + item);
    for (const item of profile.confirmations || []) if (!CONFIRMATIONS.has(item)) throw new Error(profile.id + ': unknown confirmation ' + item);
    return {
      id: profile.id,
      label: localized(profile.label, profile.id + '.label'),
      summary: localized(profile.summary, profile.id + '.summary'),
      settings: { ...profile.settings },
      requires: [...(profile.requires || [])],
      confirmations: [...(profile.confirmations || [])],
    };
  });
  const ids = profiles.map(profile => profile.id);
  if (ids.length !== 6 || new Set(ids).size !== 6) throw new Error('Exactly six unique profiles');
  const why = {};
  for (const [key, value] of Object.entries(source.why || {})) {
    if (!properties[key]) throw new Error('why: unknown key ' + key);
    why[key] = localized(value, key + '.why');
  }
  const document = {
    schema: 'tvijo.settings-contract/v1',
    contractVersion: source.contractVersion,
    generatedFrom: 'vscode/package.json',
    keyCount: Object.keys(settings).length,
    settings,
    protected: { ...source.protected },
    why,
    profiles,
  };
  document.sha256 = crypto.createHash('sha256').update(JSON.stringify(document)).digest('hex');
  return document;
}

const text = JSON.stringify(build(), null, 2) + '\n';
if (process.argv.includes('--check')) {
  const current = fs.existsSync(TARGET) ? fs.readFileSync(TARGET, 'utf8') : '';
  if (current !== text) {
    console.error('settings-contract.json is stale; run: node vscode/scripts/settings-contract.mjs');
    process.exit(1);
  }
  console.log('settings-contract.json is current: ' + JSON.parse(text).sha256);
} else {
  fs.writeFileSync(TARGET, text);
  console.log('wrote ' + path.relative(root, TARGET) + ' ' + JSON.parse(text).sha256);
}
