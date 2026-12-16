'use strict';
const fs=require('node:fs');
function origin(env,event={}){
 const inputs=event.inputs||{};
 const retry=Number(inputs.safety_retry||0);
 if(!Number.isInteger(retry)||retry<0||retry>2)throw Error('Tentativo di recupero non valido');
 return {runId:String(env.GITHUB_RUN_ID||''),runAttempt:Number(env.GITHUB_RUN_ATTEMPT||1),
  event:env.GITHUB_EVENT_NAME||'',sha:env.GITHUB_SHA||'',ref:env.GITHUB_REF||'',
  actor:env.GITHUB_ACTOR||'',retry,root:String(inputs.origin_request||env.GITHUB_RUN_ID||''),
  dryRun:inputs.dry_run===true||inputs.dry_run==='true',recordId:String(inputs.record_id||'')};
}
module.exports={origin};
if(require.main===module){
 const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
 fs.mkdirSync('scratch',{recursive:true});fs.writeFileSync('scratch/publication-origin.json',JSON.stringify(origin(process.env,event),null,2));
}
