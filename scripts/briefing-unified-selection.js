'use strict';
// Private candidate selector: pure data in/out. No Airtable, email or file APIs.
const crypto=require('node:crypto');
const legacy=require('./briefing-selection');
const {normalizeUrl}=require('./ingest-rassegna-candidates');
const {sourceUrl}=require('./verify-publication');
const {isUsefulNews}=require('./news-kind');
const aliases=Object.fromEntries(Object.entries(require('../content/rassegna/briefing-story-aliases.json')).map(([a,b])=>[normalizeUrl(a),normalizeUrl(b)]));
const canonical=value=>{const url=normalizeUrl(sourceUrl(value));return normalizeUrl(aliases[url]||url);};
const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const pending=new Set(['proposta','da_valutare','segnalata']);
const protectedStates=new Set(['approvata','pubblica','pubblicata','scartata','archiviata','da_verificare']);
const categories=new Set(['Lavoro e inclusione','Cooperazione sociale','Riforma disabilita','Welfare e autonomia','Domotica & Tecnologia','Terzo Settore']);
const fields=['id','stato','categoria','data_fonte','titolo_originale','titolo_editoriale','fonte','url_fonte','sintesi_editoriale','rilevanza_coinsieme','data_briefing','gruppo_briefing','sezione'];
const fingerprint=record=>hash([record.id,record.createdTime,...fields.map(k=>[k,record.fields[k]??null])]);
function section(item){
  if(item.sezione)return ['rassegna','notizie_utili','domotica_innovazione'].includes(item.sezione)?item.sezione:'non_classificata';
  return isUsefulNews(item)?'notizie_utili':'rassegna';
}
function validDate(value){return /^\d{4}-\d{2}-\d{2}$/.test(value||'')&&!isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;}
function rank(item){
  const result=legacy.rank(item);
  // Explicit welfare-topic correction, shared by every producer. Threshold stays 45.
  if(result.exclusionReason)return result;
  const title=item.titolo_editoriale||'',body=title+' '+(item.selection_text||item.sintesi_editoriale||'');
  if(/povert[aà]|assegno di inclusione|non autosufficienza/i.test(body)&&!result.reason.includes('Welfare e politiche sociali')){
    return {score:result.score+30+(/povert[aà]|assegno di inclusione|non autosufficienza/i.test(title)?15:0),reason:[result.reason,'Welfare: contrasto alla poverta e sostegni'].filter(Boolean).join('; ')};
  }
  return result;
}
function select({date,records=[],rss=[],segnalazioni=[],channels=['rassegna','notizie_utili']}){
  if(!validDate(date))throw Error('Data batch non valida');
  const before=JSON.stringify(records),excluded=[],pool=[];
  const earliest=new Date(Date.parse(date+'T12:00:00Z')-7*86400000).toISOString().slice(0,10);
  const reject=(item,reason)=>excluded.push({recordId:item.recordId||null,title:item.titolo_editoriale||'',url:item.url_fonte||'',reason});
  for(const seg of segnalazioni.filter(s=>s.fields.stato==='da_valutare')){
    const url=canonical(seg.fields.url_articolo);
    if(!records.some(r=>canonical(r.fields.url_fonte)===url)&&!rss.some(r=>canonical(r.url_fonte)===url))excluded.push({recordId:null,segnalazioneId:seg.id,url,reason:'segnalazione senza metadati verificati: conservata da_valutare'});
  }
  for(const record of records){
    const f=record.fields,item={...f,recordId:record.id,origin:'airtable',fingerprint:fingerprint(record)};
    if(!pending.has(f.stato)){reject(item,'stato editoriale non selezionabile: '+(f.stato||'vuoto'));continue;}
    if(f.gruppo_briefing==='corrente'||f.gruppo_briefing==='archivio'||String(f.gruppo_briefing||'').startsWith('preparato:')){reject(item,'gia presentata o preparata in un briefing');continue;}
    pool.push(item);
  }
  for(const f of rss){
    const existing=records.filter(r=>canonical(r.fields.url_fonte)===canonical(f.url_fonte));
    if(existing.length){reject(f,'fonte RSS gia censita: riusare il record Airtable, mai POST');continue;}
    const linked=segnalazioni.filter(s=>canonical(s.fields.url_articolo)===canonical(f.url_fonte));
    pool.push({...f,recordId:null,origin:linked.length?'segnalazione':'rss',segnalazioneIds:linked.map(s=>s.id)});
  }
  const qualified=[];
  for(const item of pool){
    const channel=section(item),url=canonical(item.url_fonte),rating=rank(item);let reason;
    if(!channels.includes(channel))reason='sezione esclusa dal briefing: '+channel;
    else if(!/^https?:\/\//.test(url)||!item.fonte||!item.titolo_originale||!item.titolo_editoriale||!item.sintesi_editoriale||!item.rilevanza_coinsieme)reason='scheda incompleta';
    else if(!validDate(item.data_fonte)||item.data_fonte<earliest||item.data_fonte>date)reason='data non idonea: finestra di 7 giorni';
    else if(!categories.has(item.categoria))reason='categoria non ammessa: '+(item.categoria||'vuota');
    else if(segnalazioni.some(s=>canonical(s.fields.url_articolo)===url&&s.fields.stato!=='da_valutare'))reason='decisione o autorizzazione gia registrata in Segnalazioni Maurizio';
    else if(records.some(r=>r.id!==item.recordId&&(canonical(r.fields.url_fonte)===url||legacy.isSameStory(item.titolo_editoriale,[r.fields]))&&(protectedStates.has(r.fields.stato)||['corrente','archivio'].includes(r.fields.gruppo_briefing)||String(r.fields.gruppo_briefing||'').startsWith('preparato:'))))reason='decisione o presentazione precedente sulla stessa notizia';
    else if(rating.score<45)reason=rating.exclusionReason||'bassa rilevanza';
    if(reason){reject(item,reason);continue;}
    qualified.push({...item,...rating,section:channel,canonicalUrl:url});
  }
  // Existing proposals win over duplicate pending copies, without deleting their history.
  const priority=i=>(i.origin==='airtable'?10:0)+(i.stato==='proposta'?3:0);
  qualified.sort((a,b)=>priority(b)-priority(a)||(a.recordId||a.canonicalUrl).localeCompare(b.recordId||b.canonicalUrl));
  const unique=[];
  for(const item of qualified){
    if(unique.some(x=>x.canonicalUrl===item.canonicalUrl||legacy.isSameStory(item.titolo_editoriale,[x]))){reject(item,'duplicato nel gruppo: conservato il record primario');continue;}
    unique.push(item);
  }
  const selected=[],counts=new Map();
  const sourceKey=i=>new URL(i.canonicalUrl).hostname.replace(/^www\./,'');
  while(unique.length){
    unique.sort((a,b)=>b.score-a.score||(counts.get(sourceKey(a))||0)-(counts.get(sourceKey(b))||0)||b.data_fonte.localeCompare(a.data_fonte)||a.canonicalUrl.localeCompare(b.canonicalUrl));
    const item=unique.shift();
    if(selected.length===legacy.MAX){reject(item,'oltre le cinque piu rilevanti');continue;}
    selected.push(item);counts.set(sourceKey(item),(counts.get(sourceKey(item))||0)+1);
  }
  if(before!==JSON.stringify(records))throw Error('Mutazione non autorizzata dello snapshot');
  return {version:'proposta-unificata-v1',date,selected,excluded,recordCount:records.length,rssCount:rss.length,cutoff:earliest,channels};
}
function validateReadback(batch,records,expectedDate){
  if(!validDate(expectedDate)||batch.date!==expectedDate)throw Error('Data batch diversa dal giorno di invio');
  if(batch.selected.length>5||new Set(batch.selected.map(x=>x.canonicalUrl)).size!==batch.selected.length||new Set(batch.selected.map(x=>x.recordId)).size!==batch.selected.length)throw Error('Limite o duplicati');
  for(const item of batch.selected){
    if(!/^rec[a-zA-Z0-9]+$/.test(item.recordId||''))throw Error('Candidato senza ID Airtable valido, non ancora persistito e riletto');
    const record=records.find(r=>r.id===item.recordId);
    if(!record||!pending.has(record.fields.stato)||fingerprint(record)!==item.fingerprint)throw Error('Record cambiato dopo la selezione');
  }
  return true;
}
module.exports={select,rank,section,fingerprint,validateReadback,canonical};
