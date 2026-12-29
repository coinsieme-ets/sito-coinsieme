const test=require('node:test'),a=require('node:assert/strict'),{eligible}=require('./recovery-shoulder');
const bot='github-actions[bot]',repo='coinsieme-ets/sito-coinsieme';
const env={GITHUB_EVENT_NAME:'workflow_dispatch',GITHUB_ACTOR:bot,GITHUB_TRIGGERING_ACTOR:bot,GITHUB_REF:'refs/heads/main',GITHUB_REPOSITORY:repo,GITHUB_RUN_ATTEMPT:'1',GITHUB_RUN_ID:'3',GITHUB_SHA:'sha'};
const inputs={origin_request:'1',recovery_run:'2',dry_run:'false',align_only:'false',safety_retry:'0'};
const m={items:[],news:[],homeChanged:true};
const read=id=>({id,repository:{full_name:repo},head_repository:{full_name:repo},head_branch:'main',head_sha:'sha',event:id==='2'?'workflow_run':'workflow_dispatch',actor:{login:bot},triggering_actor:{login:bot},run_attempt:1,conclusion:'success',path:'.github/workflows/'+['','daily-briefing-mail','publication-recovery','sync-rassegna'][id]+'.yml',created_at:'2026-12-29T05:32:00Z',run_started_at:'2026-12-29T05:32:00Z',updated_at:'2026-12-29T05:32:00Z'});
test('Recupero ordinario: origine verificata, nessun dispatch generico o mirato',()=>{
 a(eligible(env,inputs,m,read));
 const suspended={recordId:'rec12345678901234',status:'needs_editorial_correction',error:'Notizia sospesa o da verificare: nessuna promozione automatica'};
 a(eligible(env,inputs,{...m,errors:[suspended]},read));
 a(!eligible(env,inputs,{...m,errors:[{...suspended,error:'Errore diverso'}]},a.fail));
 for(const x of [{dry_run:'true'},{align_only:'true'},{record_id:'rec1'},{recovery_run:''},{safety_retry:'1'}])a(!eligible(env,{...inputs,...x},m,a.fail));
 for(const x of [{GITHUB_ACTOR:'user'},{GITHUB_TRIGGERING_ACTOR:'user'},{GITHUB_RUN_ATTEMPT:'2'},{GITHUB_REF:'refs/heads/other'}])a(!eligible({...env,...x},inputs,m,a.fail));
 for(const x of [{manualNews:{}},{news:[{}]},{items:[{}]},{newsErrors:[{}]},{homeChanged:false}])a(!eligible(env,inputs,{...m,...x},a.fail));
});
test('Origine esterna, scaduta, fallita o incoerente blocca il recupero',()=>{
 for(const change of [{head_repository:{full_name:'fork'}},{head_sha:'old'},{updated_at:'2025-01-01'},{path:'other'},{conclusion:'failure'}])
  a.throws(()=>eligible(env,inputs,m,id=>id==='2'?{...read(id),...change}:read(id)));
});
