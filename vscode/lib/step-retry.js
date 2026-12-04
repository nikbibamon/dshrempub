'use strict';
const {taskStateOf}=require('./client');
const {measuredCost}=require('./task-receipt');
function assessment(snapshot){
 const state=taskStateOf(snapshot),reason=snapshot?.reason;
 const cost=measuredCost({cost:snapshot?.budget || snapshot});
 const uncertain=snapshot?.uncertain===true||snapshot?.charge_pending===true||(snapshot?.usage?.completeness!==undefined&&snapshot.usage.completeness!=='complete')||!state.costKnown;
 const r=snapshot?.receipt;
 const financialReceipt=r&&['reserved_micro_tvijo','debited_micro_tvijo','held_micro_tvijo','released_micro_tvijo'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0)
   &&r.held_micro_tvijo===0&&Number.isSafeInteger(r.debited_micro_tvijo+r.released_micro_tvijo)
   &&r.reserved_micro_tvijo===r.debited_micro_tvijo+r.released_micro_tvijo&&snapshot?.usage?.completeness==='complete';
 const stamp=snapshot?.settled_at ?? snapshot?.settled;
 const explicit=stamp===true||(typeof stamp==='number'&&Number.isFinite(stamp)&&stamp>0)||(typeof stamp==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(stamp)&&Number.isFinite(Date.parse(stamp)));
 const settled=!!(state.status==='failed'&&state.terminal&&state.held===0&&!uncertain&&cost!==null&&(explicit||financialReceipt));
 const confirmedReason=reason==='model_output_unavailable'||reason==='provider_rejected'||/^provider_http_(?:400|401|402|403|404|422|429|5\d\d|5xx)$/.test(reason||'');
 return {settled,cost:settled?cost:null,eligible:settled&&confirmedReason,reason:reason||'unknown',settlement_evidence:explicit?'explicit_final_settlement':financialReceipt?'conserved_service_receipt_and_complete_usage':'missing'};
}
// A pause before a retry gives a provider that returned no output time to recover.
// It is abortable: Stop must not wait for the backoff to end.
function pause(ms,signal){
 if(!(ms>0))return Promise.resolve();
 return new Promise(resolve=>{
  const timer=setTimeout(done,ms);
  function done(){clearTimeout(timer);signal?.removeEventListener?.('abort',done);resolve();}
  signal?.addEventListener?.('abort',done,{once:true});
 });
}
async function askWithRetry({invoke,lookup,beforeRetry=async()=>{},onAttempt=()=>{},step,signal,maxAttempts=2,retryDelayMs=()=>0}){
 let retryOf=null,knownFailedCost=0;
 // Only settled, confirmed provider failures are retried, so every extra attempt has a known cost.
 const attempts=Math.min(Math.max(Number.isSafeInteger(maxAttempts)?maxAttempts:2,1),6),last=attempts-1;
 for(let attempt=0;attempt<attempts;attempt++){
  if(signal?.aborted)throw Object.assign(Error('Agent stopped'),{code:'agent_stopped'});
  try{
   const answer=await invoke({attempt,retry_of:retryOf});
   const cost=measuredCost(answer);
   // Let the ordinary host unknown-cost guard retain its billing recovery
   // marker. An answer without a cost receipt is never retried here.
   return {...answer,...(cost===null?{}:{stepSpentUsd:knownFailedCost+cost}),stepAttempt:{step,attempt:attempt+1,taskId:answer.taskId,retry_of:retryOf,status:cost===null?'unknown':'completed',spent_usd:cost}};
  }catch(error){
   // A refused/lost grant is handled by the existing idempotency recovery.
   // Without a task identity there is no failed provider step to retry.
   if(!error?.taskId){error.retryAllowed=false;throw error;}
   let snapshot=null;
   if(error?.taskId)try{snapshot=await lookup(error.taskId);}catch{/* Missing authoritative evidence refuses retry. */}
   if(snapshot?.id!==error?.taskId)snapshot=null;
   const checked=assessment(snapshot);
   const hit=snapshot?.usage?.prompt_cache_hit_tokens,miss=snapshot?.usage?.prompt_cache_miss_tokens;
   await onAttempt({step,attempt:attempt+1,taskId:error?.taskId||null,retry_of:retryOf,status:'failed',spent_usd:checked.cost,settled:checked.settled,reason:checked.reason,settlement_evidence:checked.settlement_evidence,prompt_cache_hit_tokens:Number.isSafeInteger(hit)&&hit>=0?hit:'unknown',prompt_cache_miss_tokens:Number.isSafeInteger(miss)&&miss>=0?miss:'unknown'});
   if(!checked.eligible||attempt===last||signal?.aborted){
    error.retryAllowed=checked.eligible&&!signal?.aborted;
    error.retryDisposition=checked.settled?(checked.eligible&&attempt===last?'confirmed_failure':'retry_unavailable'):'reconciliation_required';
    error.retryAttempts=attempt+1;
    throw error;
   }
   knownFailedCost+=checked.cost;
   await beforeRetry({failedTaskId:error.taskId,spent_usd:checked.cost});
   retryOf=error.taskId;
   await pause(Number(retryDelayMs(attempt+1))||0,signal);
  }
 }
}
function retryNotice(error,locale='en'){
 const ru=locale==='ru';
 if(error?.retryDisposition==='retry_unavailable')return ru?'Шаг не завершён. Стоимость подтверждена, но квитанция не разрешает повтор. Правки и журнал сохранены.':'The step failed. Its cost is confirmed, but the receipt does not permit retry. Saved edits and the journal are preserved.';
 return error?.retryDisposition==='reconciliation_required'
  ? (ru?'Стоимость шага ещё не подтверждена. Ожидается сверка; повтор недоступен. Сделанные правки сохранены.':'The step cost is not confirmed. Reconciliation is pending; retry is unavailable. Saved edits are preserved.')
  : (Number.isSafeInteger(error?.retryAttempts)&&error.retryAttempts>2
   ? (ru?'Модель не ответила на этом шаге '+error.retryAttempts+' раза подряд. Все попытки и их стоимость сохранены, правки на месте. Можно повторить шаг в пределах оставшегося бюджета.':'The model returned no answer for this step '+error.retryAttempts+' times in a row. Every attempt and its cost are recorded, and edits are kept. You can retry the step within the remaining budget.')
   : (ru?'Шаг не завершён после одного повтора. Обе задачи и их стоимость сохранены. Можно повторить шаг в пределах оставшегося бюджета.':'The step failed after one retry. Both tasks and their costs are recorded. You can retry the step within the remaining budget.'));
}
module.exports={assessment,askWithRetry,retryNotice};
