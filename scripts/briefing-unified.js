'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const selector=require('./briefing-unified-selection');
const mail=require('./send-briefing-mail');
const {createApi}=require('./publish-segnalazioni');
const NEWS='tblonsfQ2mnaelCAn',SEG='tblStce99L9z4YXAf';
const root=path.resolve(__dirname,'..'),file=path.join(root,'scratch/briefing-prepared.json');
const digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const romeDate=now=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
function sendAllowed(now){const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);return parts>='06:30';}
function prepareAllowed(now){return new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now)>='05:30';}
async function rows(api,table){let records=[],offset;do{const r=await api(table+'?pageSize=100'+(offset?'&offset='+encodeURIComponent(offset):''));records.push(...r.records);offset=r.offset;}while(offset);return records;}
function save(value,p=file){fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(value,null,2));}
function output(ready,date){if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,`ready=${ready}\ndate=${date}\n`);}
function receipt(date){return mail.loadDispatchLog().find(x=>x.status==='sent'&&x.dateIso===date);}
function seal(batch){return {...batch,checksum:digest(batch)};}
function verify(batch,date){const {checksum,...payload}=batch;if(batch.date!==date||checksum!==digest(payload)||batch.version!==1)throw Error('Manifest non odierno o corrotto');if(batch.records.length>5||new Set(batch.records.map(x=>x.id)).size!==batch.records.length)throw Error('Manifest duplicato o oltre limite');if(!/^\d+$/.test(batch.runId||'')||batch.records.some(r=>r.fields.data_briefing!==date||r.fields.gruppo_briefing!=='preparato:'+date+':'+batch.runId||!['proposta','da_valutare','segnalata'].includes(r.fields.stato)))throw Error('Manifest senza provenienza o decisione coerente');return batch;}
async function readback(api,batch){
 const records=[];for(const old of batch.records){const r=await api(NEWS+'/'+old.id);if(selector.fingerprint(r)!==selector.fingerprint(old)||!['proposta','da_valutare','segnalata'].includes(r.fields.stato))throw Error('Decisione o contenuto cambiato dopo selezione: '+old.id);records.push(r);}
 const selected=records.map(r=>({...r.fields,recordId:r.id,canonicalUrl:selector.canonical(r.fields.url_fonte),fingerprint:selector.fingerprint(r)}));
 selector.validateReadback({date:batch.date,selected},records,batch.date);return records;
}
function restore(runId,date){
 if(!/^\d+$/.test(runId))throw Error('Run preparazione non valido');
 const dest=path.join(root,'scratch','recovered-'+runId);fs.mkdirSync(dest,{recursive:true});
 execFileSync('gh',['run','download',runId,'--repo','coinsieme-ets/sito-coinsieme','--name','briefing-prepared-'+date,'--dir',dest],{stdio:'pipe'});
 return verify(JSON.parse(fs.readFileSync(path.join(dest,'briefing-prepared.json'),'utf8')),date);
}
async function prepare({api,candidates,date,runId,simulate=false,restoreBatch=restore}){
 const existing=await rows(api,NEWS),segnalazioni=await rows(api,SEG);
 const markers=[...new Set(existing.map(r=>r.fields.gruppo_briefing).filter(x=>String(x||'').startsWith('preparato:'+date+':')))];
 if(!simulate&&markers.length){
  if(markers.length!==1)throw Error('Batch concorrenti da riconciliare');
  const batch=await restoreBatch(markers[0].split(':')[2],date);verify(batch,date);
  if(batch.runId!==markers[0].split(':')[2])throw Error('Run del manifest diverso dalla preparazione');
  if(JSON.stringify(existing.filter(r=>r.fields.gruppo_briefing===markers[0]).map(r=>r.id).sort())!==JSON.stringify(batch.records.map(r=>r.id).sort()))throw Error('Preparazione incompleta: nessun invio');
  await readback(api,batch);return batch;
 }
 candidates=candidates||await require('./fetch-rassegna-rss').fetchCandidatesFromRss();
 const selection=selector.select({date,records:existing,rss:candidates,segnalazioni});
 if(simulate)return {date,selection,sourceStats:candidates.stats||null,writes:0,emailRequests:0};
 if(!/^\d+$/.test(runId||''))throw Error('Preparazione consentita solo con run GitHub verificabile');
 const chosen=[];
 for(const item of selection.selected){
  if(item.recordId){chosen.push(existing.find(r=>r.id===item.recordId));continue;}
  const fields={};for(const k of ['categoria','data_fonte','titolo_originale','titolo_editoriale','fonte','url_fonte','sintesi_editoriale','rilevanza_coinsieme'])fields[k]=item[k];
  fields.id='rssbrief-'+date+'-'+crypto.createHash('sha256').update(item.canonicalUrl).digest('hex').slice(0,16);fields.stato='da_valutare';
  // Recheck the whole source inventory immediately before each new insertion.
  const current=await rows(api,NEWS),matches=current.filter(r=>selector.canonical(r.fields.url_fonte)===item.canonicalUrl||r.fields.id===fields.id);
  if(matches.length)throw Error('Fonte inserita durante la preparazione: rieseguire la selezione');
  const result=await api(NEWS,'POST',{records:[{fields}]});if(result.records?.length!==1)throw Error('Creazione incompleta');chosen.push(await api(NEWS+'/'+result.records[0].id));
 }
 const marker='preparato:'+date+':'+runId,records=[];
 for(const r of chosen){const live=await api(NEWS+'/'+r.id);if(selector.fingerprint(live)!==selector.fingerprint(r))throw Error('Record cambiato prima della marcatura');}
 if(chosen.length)await api(NEWS,'PATCH',{records:chosen.map(r=>({id:r.id,fields:{data_briefing:date,gruppo_briefing:marker}}))});
 for(const r of chosen){const live=await api(NEWS+'/'+r.id);if(live.fields.gruppo_briefing!==marker||live.fields.data_briefing!==date)throw Error('Marcatura incompleta');
  const copy={...live,fields:{...live.fields,data_briefing:r.fields.data_briefing,gruppo_briefing:r.fields.gruppo_briefing}};if(selector.fingerprint(copy)!==selector.fingerprint(r))throw Error('Campi editoriali modificati durante preparazione');records.push(live);}
 return seal({version:1,date,runId,createdAt:new Date().toISOString(),records,selection:selection.selected.map(x=>({recordId:records.find(r=>selector.canonical(r.fields.url_fonte)===x.canonicalUrl)?.id,url:x.url_fonte,reason:x.reason,score:x.score,origin:x.origin,segnalazioneIds:x.segnalazioneIds||[]})),sourceStats:candidates.stats||null,exclusions:selection.excluded,sender:process.env.BRIEFING_SENDER_EMAIL||'onboarding@resend.dev'});
}
async function rotate(api,date,ids){
 const all=await rows(api,NEWS),old=all.filter(r=>r.fields.gruppo_briefing==='corrente'&&!ids.includes(r.id));
 if(old.length>5||new Set(old.map(r=>r.fields.data_briefing)).size>1||old.some(r=>!/^\d{4}-\d{2}-\d{2}$/.test(r.fields.data_briefing||'')||r.fields.data_briefing>=date))throw Error('Gruppo precedente incoerente');
 if(!ids.length||ids.length>5||new Set(ids).size!==ids.length)throw Error('Ricevuta gruppo non valida');
 const pending=ids.filter(id=>{
  const row=all.find(r=>r.id===id);
  if(!row||row.fields.data_briefing!==date)throw Error('Data del gruppo non coerente con la ricevuta');
  return row.fields.gruppo_briefing!=='corrente';
 });
 const changes=[...old.map(r=>({id:r.id,fields:{gruppo_briefing:'archivio'}})),...pending.map(id=>({id,fields:{gruppo_briefing:'corrente'}}))];
 if(changes.length)await api(NEWS,'PATCH',{records:changes});
 const active=(await rows(api,NEWS)).filter(r=>r.fields.gruppo_briefing==='corrente');if(JSON.stringify(active.map(r=>r.id).sort())!==JSON.stringify([...ids].sort()))throw Error('Verifica gruppo corrente fallita');
}
async function send({api,batch,now=new Date(),transport=mail.sendViaResend,loadLog=mail.loadDispatchLog,saveLog=mail.saveDispatchLog}){
 const date=romeDate(now);verify(batch,date);const log=loadLog();if(log.some(x=>x.status==='sent'&&x.dateIso===date))return {skipped:true,reason:'already_sent_today'};
 if(!sendAllowed(now))return {skipped:true,reason:'before_0630_Rome'};
 if(!batch.records.length)return {skipped:true,reason:'no_new_relevant_news'};
 const records=await readback(api,batch),dateStr=mail.getFormattedDateRome(now),html=mail.renderEmailHtml(records,require('./briefing-view').url,dateStr);
 const ids=[...html.matchAll(/data-airtable-id="(rec[a-zA-Z0-9]+)"/g)].map(m=>m[1]);if(JSON.stringify(ids)!==JSON.stringify(records.map(r=>r.id)))throw Error('HTML diverso dal manifest');
 const result=await transport(process.env.RESEND_API_KEY,batch.sender,'segreteria@coinsieme.it','Briefing notizie COINSIEME - '+dateStr,html,{fixedPayload:true,date});
 if(!result.id||result.httpStatus!==200)throw Error('Accettazione provider non confermata');
 const latest=loadLog(),previous=latest.find(x=>x.status==='sent'&&x.dateIso===date);
 if(previous&&previous.resendMessageId!==result.id)throw Error('Ricevute concorrenti diverse: verifica necessaria');
 if(!previous){latest.push({timestamp:now.toISOString(),dateIso:date,dateStr,recipient:'segreteria@coinsieme.it',subject:'Briefing notizie COINSIEME - '+dateStr,resendMessageId:result.id,httpStatus:result.httpStatus,sender:batch.sender,candidateCount:ids.length,recordIds:ids,manifestChecksum:batch.checksum,status:'sent'});saveLog(latest);}
 await rotate(api,date,ids);return {sent:true,messageId:result.id,count:ids.length};
}
async function main(){
 const now=new Date(),date=romeDate(now),phase=process.env.BRIEFING_PHASE||(process.argv.includes('--simulate')?'simulate':process.argv.includes('--preview')?'prepare':'send');
 if(!process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN)throw Error('Credenziale Airtable mancante');
 const api0=createApi(process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN),api=(endpoint,method='GET',body)=>{if(phase==='simulate'&&method!=='GET')throw Error('Simulazione: scrittura vietata');return api0(endpoint,method,body);};
 if(phase!=='simulate'&&process.env.GITHUB_REF!=='refs/heads/main')throw Error('Attivazione consentita solo su main');
 const sent=receipt(date);
 if(sent&&phase!=='simulate'){if(sent.recordIds)await rotate(api,date,sent.recordIds);output(false,date);console.log('Gia inviato oggi: nessun nuovo batch o invio');return;}
 if(phase==='simulate'){
  const result=await prepare({api,date,simulate:true});save(result,path.join(root,'scratch/briefing-simulation.json'));
  const rs=result.selection.selected.map((r,i)=>({id:r.recordId||'RSS-NON-PERSISTITO-'+i,fields:r}));fs.writeFileSync(path.join(root,'scratch/briefing-preview.html'),mail.renderEmailHtml(rs,require('./briefing-view').url,mail.getFormattedDateRome(now)));console.log(JSON.stringify({selected:rs.map(r=>({id:r.id,title:r.fields.titolo_editoriale})),writes:0,emailRequests:0}));return;
 }
 if(phase==='prepare'){if(!prepareAllowed(now)){output(false,date);console.log('Prima delle 05:30 Rome: nessuna preparazione anticipata');return;}const batch=await prepare({api,date,runId:process.env.GITHUB_RUN_ID});save(batch);output(batch.records.length>0,date);console.log('Batch preparato e riletto: '+batch.records.length+' record; nessun invio');return;}
 if(phase!=='send')throw Error('Fase non valida');
 if(!process.env.RESEND_API_KEY)throw Error('Credenziale Resend mancante');
 const batch=verify(JSON.parse(fs.readFileSync(file,'utf8')),date);console.log(JSON.stringify(await send({api,batch,now})));
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={prepare,send,rotate,readback,seal,verify,sendAllowed,prepareAllowed,romeDate,main};
