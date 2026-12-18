'use strict';
const fs=require('node:fs');
const data=require('../anteprima-sportello/app/turismo-offerte-data');
async function checkSource(url,fetcher=fetch){
 for(let attempt=0;attempt<3;attempt++){
  try{const response=await fetcher(url,{signal:AbortSignal.timeout(25000),headers:{'User-Agent':'COINSIEME-Turismo-Review/1.0'}});const body=await response.text();
   if([429,502,503,504].includes(response.status)&&attempt<2){await new Promise(r=>setTimeout(r,1500));continue;}
   return {url,status:response.status,reachable:response.ok&&body.length>200,manualReview:true};
  }catch(error){if(attempt===2)return {url,status:null,reachable:false,error:error.name,manualReview:true};}
 }
}
function reviewState(now=new Date()){
 const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(now);
 return {day,checkedAt:data.checkedAt,reviewBy:data.reviewBy,overdue:day>data.reviewBy,expired:data.offers.filter(o=>o.start<day).map(o=>o.id)};
}
async function main(){
 const state=reviewState(),sources=[];
 for(const url of new Set(data.offers.flatMap(o=>o.sources.map(s=>s.url))))sources.push(await checkSource(url));
 const report={...state,sources,requiresEditorialReview:true,note:'HTTP 200 non conferma prezzi, posti o accessibilita. Nessun aggiornamento automatico delle date di verifica.'};
 fs.mkdirSync('scratch',{recursive:true});fs.writeFileSync('scratch/turismo-monitor.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));
 if(process.argv.includes('--no-issue'))return;
 const repo=process.env.GITHUB_REPOSITORY,token=process.env.GH_TOKEN;if(!repo||!token)throw Error('Credenziali GitHub mancanti');
 async function api(endpoint,method='GET',payload){const r=await fetch('https://api.github.com/repos/'+repo+'/'+endpoint,{method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},body:payload?JSON.stringify(payload):undefined});if(!r.ok)throw Error('GitHub HTTP '+r.status);return r.json();}
 const title='Turismo accessibile: revisione editoriale '+state.day.slice(0,7);
 const body=['Verifica mensile indipendente dal PC. Nessun deploy o modifica editoriale eseguiti.','',
  'Ultima verifica editoriale: '+state.checkedAt+'. Rivedere entro '+state.reviewBy+'.',
  state.overdue?'ATTENZIONE: verifica scaduta; proposte sospese dal sito.':'Verifica fonti, prezzi, posti e adeguatezza prima della scadenza.',
  'Programmi trascorsi: '+(state.expired.join(', ')||'nessuno')+'.','',
  ...sources.map(s=>'- '+(s.reachable?'Risponde':'DA VERIFICARE')+' (HTTP '+s.status+'): '+s.url),'',
  'Azioni: cercare proposte attuali con priorita Roma e Civitavecchia; confermare prezzi totali e supplementi; distinguere cabine ordinarie/adattate, transfer, ausili, assistenza e sbarchi. Presentare aggiornamenti alla Presidenza prima della pubblicazione. Non rinnovare reviewBy senza revisione effettiva.',
  'HTTP 200 non prova disponibilita ne conferma il contenuto. Consultare anche eventuali issue dei mesi precedenti ancora aperte.',
  'Esecuzione: https://github.com/'+repo+'/actions/runs/'+process.env.GITHUB_RUN_ID].join('\n');
 const issues=await api('issues?state=all&per_page=100');const existing=issues.find(i=>!i.pull_request&&i.title===title);
 if(existing){if(existing.state==='open')await api('issues/'+existing.number,'PATCH',{body});console.log('Revisione gia registrata: #'+existing.number);}
 else {const issue=await api('issues','POST',{title,body});console.log('Revisione aperta: '+issue.html_url);}
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exit(1);});
module.exports={checkSource,reviewState};
