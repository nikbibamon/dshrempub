'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {settingsAudit,presets}=require('../lib/settings-profiles');
const props=require('../package.json').contributes.configuration.properties;
test('audit covers schema without leaking unrestricted values',()=>{
 const values=Object.fromEntries(Object.entries(props).map(([k,p])=>[k,p.default]));
 for(const k of ['apiBase','telegram.ownerId','orchestration.controllerPath','orchestration.pythonPath','orchestration.statePath','browserNodePath','pack','service'])values['tvijo.'+k]='SECRET';
 values['tvijo.telegram.allowedServices']=['SECRET.service'];
 values['tvijo.agentDefaultAccess']='extra';
 const audit=settingsAudit(values);
 assert.equal(audit.observedPermissionsAndBehavior['tvijo.agentDefaultAccess'],'extra');
 assert.equal(audit.preferences['tvijo.agentDefaultAccess'],undefined);
 assert.equal(JSON.stringify(audit).includes('SECRET'),false);
 assert.deepEqual([...Object.keys(audit.preferences),...Object.keys(audit.observedPermissionsAndBehavior),...audit.omitted].sort(),Object.keys(props).sort());
});
test('invalid values and unexpected keys do not leave the host',()=>{
 const audit=settingsAudit({'tvijo.model':'bad-secret','tvijo.agentBudgetUsd':Infinity,'tvijo.agentMaxSteps':3.5,'tvijo.apiKey':'SECRET','tvijo.agentAutoRun':'true'});
 assert.deepEqual(audit.preferences,{});assert.deepEqual(audit.observedPermissionsAndBehavior,{});assert.equal(JSON.stringify(audit).includes('SECRET'),false);
});
test('presets use known valid keys, do not escalate access or enable connectors',()=>{
 assert.equal(presets.length,6);
 for(const p of presets){
  for(const [key,value] of Object.entries(p.settings)){
   const prop=props[key];assert.ok(prop,key);assert.equal(typeof value,prop.type,key);
   if(prop.enum)assert.ok(prop.enum.includes(value),key);
   if(prop.type==='number')assert.ok(value>=prop.minimum&&value<=prop.maximum,key);
  }
  assert.equal(p.settings['tvijo.agentDefaultAccess'],'ask');
  for(const key of ['tvijo.allowRootExtraAccess','tvijo.browserAllowRoot','tvijo.bridge.enabled','tvijo.orchestration.enabled','tvijo.sessionArchive.autoSync','tvijo.agentReview.claudeEnabled'])assert.equal(p.settings[key],false,key);
 }
 assert.equal(presets.find(p=>p.id==='full-auto').settings['tvijo.agentAutoRun'],true);
});
