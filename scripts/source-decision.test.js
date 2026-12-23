'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {prepare}=require('./publish-rassegna');
const {sync}=require('./articles-editorial');
const source='https://example.org/vita/';
const row=(i,stato='pubblica',url_fonte=source)=>({id:'rec'+String(i).padStart(14,'0'),fields:{stato,url_fonte,titolo_editoriale:'La scuola inclusiva ha davvero fallito?',fonte:'Fonte',data_fonte:'2026-12-22',posizione_sito:'solo_rassegna'}});
const copies=[row(1),...Array.from({length:22},(_,i)=>row(i+2,'da_valutare')),row(24,'archiviata')];
async function run(records,existing=[],opts={}){
 const data=structuredClone(existing),input=structuredClone(records);
 const manifest=await prepare(async(_,m='GET')=>{assert.equal(m,'GET');return {records:input}},{
 pages:[],prepareSegments:async()=>({items:[],errors:[]}),read:()=>data,write:()=>{},today:'2026-12-23',...opts});
 assert.deepEqual(input,records);return {manifest,data};
}
test('24 copie, una sola decisione e retry',async()=>{
 const {data,manifest}=await run(copies);
 assert.equal(manifest.news.length,1);assert.deepEqual(data[0].notizie,[row(1).id]);
 const retry=await run([...copies].reverse(),data);
 assert.equal(retry.data.length,1);assert.deepEqual(retry.data[0].notizie,[row(1).id]);
});
test('due righe calendario senza decisione CMS non costituiscono una chiave',async()=>{
 const records=[{}, {url_articolo:'https://example.org/archivio',data_pubblicazione:'2026-12-22'}].map(fields=>({fields:{...fields,stato_calendario:'approvato'}}));
 const r=await sync(async(_,m='GET')=>{assert.equal(m,'GET');return {records}},[]);
 assert.deepEqual(r.snapshot.articles,{});assert.equal(r.created+r.updated,0);
});
test('collisione di due pubblica anche con filtro ristretto, altra fonte indipendente',async()=>{
 const records=[row(1),row(2,'pubblica',source+'#test'),row(3,'pubblica',source+'altra')];
 const {manifest}=await run(records);
 assert.deepEqual(manifest.news.map(x=>x.recordId),[row(3).id]);assert.equal(manifest.newsErrors.length,2);
 assert.equal((await run(records,[],{newsRecordIds:[row(1).id]})).manifest.newsErrors.length,1);
});
test('solo copie senza decisione non entrano in coda',async()=>{
 const {manifest,data}=await run([...copies.slice(1),row(25,'approvata')]);assert.equal(manifest.news.length+data.length,0);
});
test('pubblicata, URL online o altro proprietario bloccano una seconda scheda',async()=>{
 for(const res of [await run([row(1),row(2,'pubblicata')]),await run(copies,[],{pages:[{html:'<a href="'+source+'">fonte</a>'}]}),await run(copies,[{url_fonte:source,notizie:[row(2).id]}])]){
  assert.equal(res.manifest.newsErrors.length,1);assert.equal(res.manifest.news.length,0);
 }
});
test('conferma già avvenuta e metadati vincolati alla stessa riga',async()=>{
 const {data}=await run(copies); const records=[row(1,'pubblicata'),...copies.slice(1)];
 const {matches}=require('./source-decision');
 assert.deepEqual(matches(records,data[0]),[records[0]]);
 assert.equal((await run(records,data)).manifest.news.length,0);
 assert.notEqual(matches([...records,row(88,'pubblica')],data[0]).length,1);
});
test('ID reale ripetuto, stato sconosciuto o autorizzazione senza ID restano bloccati',async()=>{
 for(const fields of [{id_cms:'a.json'},{stato:'pubblica',stato_calendario:'approvato'},{}])
  await assert.rejects(sync(async()=>({records:[{fields},{fields}]}),[]),/id_cms/);
 assert.equal((await run([row(1),row(2,'sospesa')])).manifest.newsErrors.length,1);
});
test('base pubblicata con scheda diversa non ancora presente nel dataset',()=>{
 const fs=require('node:fs'),path=require('node:path'),root=fs.mkdtempSync(path.join(require('os').tmpdir(),'prova-fonte-'));
 try{
  fs.mkdirSync(root+'/base/rassegna',{recursive:true});
  fs.writeFileSync(root+'/base/rassegna/'+row(2).id+'.html','<a href="'+source+'">Fonte</a>');
  assert.throws(()=>require('./rassegna-overlay').assemble(root+'/base','',root+'/out',{news:[{recordId:row(1).id,source}]}),/già online/);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
