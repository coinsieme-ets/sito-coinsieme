'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {createApi}=require('./publish-segnalazioni');
test('Airtable: GET transitori recuperati, nessun bypass di 401 o 404',async()=>{
 for(const code of [429,500,502,503,504,'network']){
  let calls=0;const api=createApi('secret',async()=>{if(++calls===1){if(code==='network')throw Error('fetch failed');return {status:code,ok:false};}return {status:200,ok:true,json:async()=>({ok:true})};},{sleep:async()=>{}});
  assert.deepEqual(await api('table'),{ok:true});assert.equal(calls,2);
 }
 for(const code of [401,403,404]){let calls=0;const api=createApi('secret',async()=>{calls++;return {status:code,ok:false};},{sleep:async()=>{}});await assert.rejects(api('table'),new RegExp('HTTP '+code));assert.equal(calls,1);}
});
test('Airtable: limite quattro letture, mai ripetere scritture dopo 5xx o rete incerta',async()=>{
 let calls=0;const api=createApi('secret',async()=>{calls++;return {status:503,ok:false};},{sleep:async()=>{}});
 await assert.rejects(api('table'),/503/);assert.equal(calls,4);
 for(const method of ['POST','PATCH']){calls=0;await assert.rejects(api('table',method,{records:[]}),/503/);assert.equal(calls,1);}
});
test('Origine: solo metadati ammessi, dry run e retry preservati, nessun segreto',()=>{
 const {origin}=require('./publication-origin');
 const x=origin({GITHUB_RUN_ID:'123',GITHUB_RUN_ATTEMPT:'2',GITHUB_EVENT_NAME:'workflow_dispatch',GITHUB_SHA:'abc',GITHUB_REF:'refs/heads/main',AIRTABLE_PERSONAL_ACCESS_TOKEN:'NOT_PUBLIC'},{inputs:{dry_run:'true',safety_retry:'1',origin_request:'100'}});
 assert.equal(x.retry,1);assert.equal(x.root,'100');assert.equal(x.dryRun,true);assert(!JSON.stringify(x).includes('NOT_PUBLIC'));
 for(const value of ['-1','3','NaN'])assert.throws(()=>origin({}, {inputs:{safety_retry:value}}));
});
test('Recupero: rete soltanto nel passo fallito; integrita, test e origini estranee restano bloccati',()=>{
 const script=`import importlib.util
s=importlib.util.spec_from_file_location('r','scripts/publication-recovery.py');r=importlib.util.module_from_spec(s);s.loader.exec_module(r)
step={'name':'Acquisisci il pacchetto pubblico corrente e verifica tutti i file','started_at':'2026-12-16T08:00:00Z','completed_at':'2026-12-16T08:00:10Z'}
assert r.retryable(step,'2026-12-16T08:00:05Z HTTP Error 503: Service Unavailable')
assert not r.retryable(step,'2026-12-16T07:59:05Z HTTP 503')
assert not r.retryable(step,'2026-12-16T08:00:05Z Contenuto pubblico differente: HTTP 503')
assert not r.retryable({**step,'name':'Test regole di pubblicazione e isolamento RSS'},'2026-12-16T08:00:05Z HTTP 503')
assert not r.retryable(step,'2026-12-16T08:00:05Z HTTP 401')
from unittest.mock import patch
from types import SimpleNamespace
import subprocess
with patch.object(r.subprocess,'run',return_value=SimpleNamespace(stdout=b'2026-12-16T08:00:05Z \\x1b[31mHTTP 503\\x1b[0m')) as call:
 logs=r.read_job_logs('coinsieme-ets/sito-coinsieme',123)
 assert '\\x1b' not in logs and r.retryable(step,logs)
 assert call.call_args.args[0][-1]=='--allow-escape-sequences'
 assert call.call_args.kwargs['stdout']==subprocess.PIPE
 assert call.call_args.kwargs['check'] and call.call_args.kwargs['timeout']==120
with patch.object(r.subprocess,'run',return_value=SimpleNamespace(stdout=b'2026-12-16T08:00:05Z \\x1b[31mContenuto pubblico differente: HTTP 503\\x1b[0m')):
 assert not r.retryable(step,r.read_job_logs('coinsieme-ets/sito-coinsieme',123))
with patch.object(r.subprocess,'run',side_effect=subprocess.CalledProcessError(1,['gh'])):
 try:r.read_job_logs('coinsieme-ets/sito-coinsieme',123);assert False
 except subprocess.CalledProcessError:pass
repo='coinsieme-ets/sito-coinsieme'
run={'head_branch':'main','repository':{'full_name':repo},'head_repository':{'full_name':repo},'event':'workflow_dispatch'}
assert r.trusted(run,repo)
assert not r.trusted({**run,'head_branch':'other'},repo)
assert not r.trusted({**run,'head_repository':{'full_name':'other/repo'}},repo)
assert r.inputs({'retry':0,'runId':'123','root':'123','dryRun':True})['dry_run'] is True
try:r.inputs({'retry':2,'runId':'123','root':'123','dryRun':False});assert False
except ValueError:pass
`;
 require('node:child_process').execFileSync(process.platform==='win32'?'python':'python3',['-c',script]);
});
test('Attese: soltanto autorizzate valide, niente bozze, duplicati o date future',()=>{
 const {pending}=require('./pending-news');
 const f={stato:'pubblica',titolo_editoriale:'Notizia valida per autonomia',fonte:'Fonte',url_fonte:'https://example.org/news',data_fonte:'2026-12-15',data_pubblicazione:'2026-12-16',categoria:'Welfare e autonomia',sintesi_editoriale:'Una sintesi verificata.'};
 const row={id:'rec12345678901234',fields:f};assert.deepEqual(pending([row],'2026-12-16'),[row.id]);
 for(const fields of [{...f,stato:'proposta'},{...f,stato:'pubblicata'},{...f,data_pubblicazione:'2026-12-17'},{...f,titolo_editoriale:'Page expired'}])assert.deepEqual(pending([{...row,fields}],'2026-12-16'),[]);
 assert.deepEqual(pending([row,{...row,id:'rec98765432109876'}],'2026-12-16'),[]);
});
test('Data portale distinta dalla fonte; salvata solo dopo verifica pubblica',async()=>{
 const pub=require('./publish-rassegna'),fields={stato:'pubblica',titolo_editoriale:'Notizia valida per autonomia',fonte:'Fonte',url_fonte:'https://example.org/news',data_fonte:'2026-12-01',posizione_sito:'home_normale'};
 const row={id:'rec12345678901234',fields};let dataset=[];
 const build=async(records)=>pub.prepare(async()=>({records}),{today:'2026-12-16',pages:[],prepareSegments:async()=>({items:[],errors:[]}),read:()=>dataset,write:x=>{dataset=x;}});
 let manifest=await build([row]);assert.equal(dataset[0].data_pubblicazione,'2026-12-16');assert.equal(dataset[0].data_fonte,'2026-12-01');assert.equal(manifest.news[0].portalDate,'2026-12-16');
 manifest=await build([{...row,fields:{...fields,data_pubblicazione:'2026-12-15'}}]);assert.equal(dataset[0].data_pubblicazione,'2026-12-15');
 let current={...fields},writes=0;const api=async(p,m,b)=>{if(m==='PATCH'){writes++;current={...current,...b.fields};}return {id:row.id,fields:{...current}};};
 const item={recordId:row.id,title:fields.titolo_editoriale,source:fields.url_fonte,portalDate:'2026-12-16',publicUrl:'https://www.coinsieme.it/rassegna/'+row.id+'.html',signature:pub.signature(row)};
 await pub.confirmNews(api,{news:[item]},{retries:1,fetcher:async()=>({ok:true,text:async()=>'<html>errore</html>'})});assert.equal(writes,0);assert.equal(current.data_pubblicazione,undefined);
 await pub.confirmNews(api,{news:[item]},{retries:1,fetcher:async()=>({ok:true,text:async()=>require('./build-segnalazioni-pages').page({...fields,data_pubblicazione:'2026-12-16'},row.id)})});assert.equal(writes,1);assert.equal(current.data_pubblicazione,'2026-12-16');assert.equal(current.stato,'pubblicata');
});
test('Workflow recupero: nessun deploy diretto, nessuna modifica alle programmazioni o ai segreti',()=>{
 const text=fs.readFileSync(require.resolve('../.github/workflows/publication-recovery.yml'),'utf8');
 assert.match(text,/workflow_run:/);assert.match(text,/ref: main/);assert.match(text,/head_repository.full_name == github.repository/);
 assert.doesNotMatch(text,/actions\/deploy-pages|contents: write|pages: write|schedule:/);
});
test('Homepage: limite di tre news autorizzate, richiamo Buoni rimosso ma scheda Sportello preservata',()=>{
 assert.equal(require('../preview/home-dinamica/policy.json').homeNewsLimit,3);
 assert.equal(require('../preview/home-dinamica/richiami').reminder,'');
 assert.match(fs.readFileSync(require.resolve('../anteprima-sportello/index.html'),'utf8'),/vi-buoni-lazio-2027/);
 const model={articles:[{id:'comitati',kind:'article',published:true,date:'2026-12-16',title:'Comitati',url:'/articoli/comitati/',prominence:'principale',order:0}],news:Array.from({length:6},(_,n)=>({id:String(n),kind:'news',published:true,date:'2026-12-16',title:'News '+n,url:'https://example.org/'+n,prominence:'evidenza',order:n}))};
 assert.deepEqual(require('./homepage-state').select(model,'2026-12-16').news.map(x=>x.id),['0','1','2']);
});
