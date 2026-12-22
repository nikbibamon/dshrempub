'use strict';
// A shareable audit is deliberately not a VS Code settings.json. Only fixed-schema
// values travel; host identity, paths, credentials and arbitrary catalog IDs never do.
const pkg = require('../package.json');
const properties = pkg.contributes.configuration.properties;
const PORTABLE = Object.freeze([
 'model','agentModel','agentMode','reasoningMethod','workspaceContextMaxBytes',
 'agentMaxSteps','agentBudgetUsd','colorTheme','commitIdentity','agentDetails',
 'orchestration.workerPolicy','orchestration.agentCount','orchestration.reportFormat'
]);
const OBSERVED = Object.freeze([
 'workspaceContext','autoApply','agentAutoRun','agentAutoApply','autoCommit',
 'orchestration.enabled','agentReview.claudeEnabled','agentDefaultAccess',
 'allowRootExtraAccess','browserAllowRoot','bridge.enabled','telegram.enabled',
 'sessionArchive.autoSync'
]);
const key = name => 'tvijo.'+name;
function validated(name,value) {
 const prop=properties[key(name)];
 if(!prop || typeof value!==prop.type) return false;
 if(prop.enum) return prop.enum.includes(value);
 if(prop.type==='boolean') return true;
 if(prop.type==='number') return Number.isFinite(value) &&
   value >= prop.minimum && value <= prop.maximum &&
   (name==='agentBudgetUsd' || Number.isInteger(value));
 return false; // no unrestricted strings, arrays or objects
}
function settingsAudit(values) {
 const preferences={}, observedPermissionsAndBehavior={}, omitted=[];
 for(const [names,out] of [[PORTABLE,preferences],[OBSERVED,observedPermissionsAndBehavior]]) {
  for(const name of names) if(validated(name,values[key(name)])) out[key(name)]=values[key(name)];
 }
 for(const name of Object.keys(properties)) if(!Object.hasOwn(preferences,name)&&!Object.hasOwn(observedPermissionsAndBehavior,name)) omitted.push(name);
 return {format:'tvijo.settings-audit',schemaVersion:1,extensionVersion:pkg.version,
   note:'Review only; not a settings.json or a grant. No credentials, host paths, endpoint, catalog IDs or owner identifiers. Effective settings may differ from stored user settings.',
   preferences,observedPermissionsAndBehavior,omitted};
}
const baseline = {
 'tvijo.model':'ds41f','tvijo.agentModel':'ds41f','tvijo.agentMode':'single','tvijo.reasoningMethod':'plan-check',
 'tvijo.workspaceContext':'ask','tvijo.workspaceContextMaxBytes':200000,'tvijo.agentBudgetUsd':2,'tvijo.agentMaxSteps':60,
 'tvijo.autoApply':false,'tvijo.agentAutoRun':false,'tvijo.agentAutoApply':false,'tvijo.autoCommit':'off',
 'tvijo.agentDefaultAccess':'ask','tvijo.allowRootExtraAccess':false,'tvijo.browserAllowRoot':false,
 'tvijo.bridge.enabled':false,'tvijo.sessionArchive.autoSync':false,'tvijo.agentReview.claudeEnabled':false,
 'tvijo.orchestration.enabled':false
};
const auto={'tvijo.agentAutoRun':true,'tvijo.agentAutoApply':true,'tvijo.autoApply':true};
const entries=[
 ['manual','Manual / supervised','Ручной / обучение','Review every edit and command','Проверка каждой правки и команды',{'tvijo.agentMaxSteps':30,'tvijo.agentBudgetUsd':1}],
 ['balanced','Balanced','Сбалансированный','Approved commands auto; review edits','Разрешённые команды авто; правки на проверку',{'tvijo.agentAutoRun':true}],
 ['full-auto','Bounded full auto','Полный автомат в границах','Automatic approved commands and edits; one task, no access escalation','Авто разрешённых команд и правок; одна задача без расширения прав',{...auto,'tvijo.agentMaxSteps':100,'tvijo.agentDetails':'compact'}],
 ['research','Research / audit','Исследование / аудит','Read-only Plan or Chat; evidence first','Режим Plan или Chat без записи; сначала факты',{'tvijo.reasoningMethod':'evidence-first','tvijo.agentMode':'council','tvijo.workspaceContextMaxBytes':200000}],
 ['quality','Quality / complex change','Качество / сложный рефакторинг','Plan, verify, review diffs; model and budget chosen after checking availability','План, проверки, diff; модель и бюджет после проверки доступности',{'tvijo.reasoningMethod':'peer-review','tvijo.agentMode':'council','tvijo.agentMaxSteps':100,'tvijo.agentBudgetUsd':5}],
 ['durable-team','Durable team / setup required','Долгая задача / нужна настройка','Preview only: run host worker check, then enable Harness explicitly','Предпросмотр: проверьте исполнителей, затем отдельно включите Harness',{'tvijo.orchestration.workerPolicy':'sol','tvijo.orchestration.agentCount':3,'tvijo.orchestration.reportFormat':'both','tvijo.orchestration.enabled':false}]
];
const presets=Object.freeze(entries.map(([id,en,ru,descriptionEn,descriptionRu,overrides])=>Object.freeze({
 id,en,ru,descriptionEn,descriptionRu,settings:Object.freeze({...baseline,...overrides})
})));
module.exports={settingsAudit,presets};
