'use strict';
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const sync='.github/workflows/sync-rassegna.yml';
const repo='coinsieme-ets/sito-coinsieme';
const bot='github-actions[bot]';
function eligible(env,inputs,m,read){
 if(env.GITHUB_EVENT_NAME!=='workflow_dispatch'||!inputs.recovery_run||
    env.GITHUB_ACTOR!==bot||env.GITHUB_TRIGGERING_ACTOR!==bot||
    env.GITHUB_REF!=='refs/heads/main'||env.GITHUB_REPOSITORY!==repo||
    env.GITHUB_RUN_ATTEMPT!=='1'||env.SEGNALAZIONE_RECORD_ID||inputs.record_id||
    env.ALIGN_ONLY==='true'||inputs.align_only!=='false'||inputs.dry_run!=='false'||
    inputs.safety_retry!=='0'||m.manualNews||m.items.length||m.news.length||
    m.newsErrors?.length||m.errors?.some(e=>e.status!=='needs_editorial_correction'||
      e.error!=='Notizia sospesa o da verificare: nessuna promozione automatica'||!/^rec[A-Za-z0-9]{14}$/.test(e.recordId))||!m.homeChanged)return false;
 const ids=[env.GITHUB_RUN_ID,inputs.recovery_run,inputs.origin_request];
 assert(ids.every(id=>typeof id==='string'&&/^[1-9]\d*$/.test(id))&&new Set(ids).size===3);
 const [current,recovery,source]=ids.map(id=>{
  const r=read(id);
  assert(String(r.id)===id&&r.head_branch==='main'&&r.repository.full_name===repo&&r.head_repository.full_name===repo);
  return r;
 });
 assert(current.path===sync&&current.event==='workflow_dispatch'&&current.run_attempt===1&&
  current.actor.login===bot&&current.triggering_actor.login===bot&&current.head_sha===env.GITHUB_SHA);
 assert(recovery.path==='.github/workflows/publication-recovery.yml'&&recovery.event==='workflow_run'&&
  recovery.head_sha===env.GITHUB_SHA&&recovery.conclusion==='success');
 assert(['.github/workflows/rss-candidates.yml','.github/workflows/daily-briefing-mail.yml'].includes(source.path)&&
  ['workflow_dispatch','schedule','repository_dispatch'].includes(source.event)&&source.conclusion==='success');
 assert(Date.parse(source.updated_at)<=Date.parse(recovery.created_at)&&
  Date.parse(recovery.run_started_at)<=Date.parse(current.created_at)&&Date.parse(current.created_at)<=Date.parse(recovery.updated_at));
 return true;
}
function automatic(m,env=process.env){
 if(env.GITHUB_EVENT_NAME!=='workflow_dispatch'||!env.GITHUB_EVENT_PATH)return false;
 const inputs=JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH,'utf8')).inputs||{};
 return eligible(env,inputs,m,id=>JSON.parse(execFileSync('gh',['api','repos/'+repo+'/actions/runs/'+id],{encoding:'utf8',timeout:30000})));
}
module.exports={eligible,automatic};
