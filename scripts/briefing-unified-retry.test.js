const {test}=require('node:test'),assert=require('node:assert/strict');
const flow=require('./briefing-unified'),{fingerprint}=require('./briefing-unified-selection');
const date='2026-12-24';
function item(i=0){return {id:'recEXTERNAL'+i,createdTime:'2026-12-23T03:00:00Z',fields:{id:'external-'+i,stato:'proposta',categoria:'Welfare e autonomia',titolo_originale:'Disabilita e autonomia '+i,titolo_editoriale:'Disabilita e autonomia '+i,sintesi_editoriale:'Servizi per la disabilita e progetto di vita '+i,rilevanza_coinsieme:'Orientamento territoriale',fonte:'Fonte A',url_fonte:'https://example.org/storia-'+i,data_fonte:'2026-12-23'}};}
function memory(initial=[item()],segs=[]){const data=structuredClone(initial),calls=[];return {data,calls,api:async(endpoint,method='GET',body)=>{calls.push({endpoint,method,body});if(endpoint.startsWith('tblStce'))return {records:structuredClone(segs)};if(method==='PATCH'){for(const r of body.records){const old=data.find(x=>x.id===r.id);Object.assign(old.fields,r.fields);}return {records:structuredClone(data)};}if(method==='POST'){const created=body.records.map((r,i)=>({id:'recCREATED'+(data.length+i),createdTime:date+'T04:30:00Z',fields:r.fields}));data.push(...created);return {records:structuredClone(created)};}if(endpoint.includes('?'))return {records:structuredClone(data)};return structuredClone(data.find(r=>endpoint.endsWith('/'+r.id)));}};}
const previous=Array.from({length:5},(_,i)=>({id:'recOld'+i,fields:{data_briefing:'2026-12-23',stato:'archiviata',gruppo_briefing:'corrente'}}));
test('ricevuta riconciliata senza scritture',async()=>{
 const m=memory(previous);
 await flow.rotate(m.api,'2026-12-23',previous.map(r=>r.id));
 assert(m.calls.every(c=>c.method==='GET'));
});
test('riga extra senza data blocca prima delle scritture',async()=>{
 const m=memory([...previous,{id:'recBlank',fields:{gruppo_briefing:'corrente'}}]);
 await assert.rejects(flow.rotate(m.api,'2026-12-23',previous.map(r=>r.id)),/Gruppo precedente incoerente/);
 assert(m.calls.every(c=>c.method==='GET'));
});
test('giorno successivo, sette proposte, massimo cinque e nessuna variazione editoriale',async()=>{
 const candidates=['Trasporto accessibile ferroviario','Contributi per caregiver','Autismo e scuola','Barriere architettoniche nei musei','Pensioni invalidità civile','Sport paralimpico','Tecnologie assistive domestiche'].map((title,i)=>{
  const row=item(i);Object.assign(row.fields,{fonte:'Fonte '+i,titolo_originale:title,titolo_editoriale:title});return row;
 });
 const approved=item(99);approved.fields.stato='approvata';
 const m=memory([...previous,approved,...candidates]);
 const batch=await flow.prepare({api:m.api,candidates:[],date,runId:'123'});
 assert.equal(batch.records.length,5);
 let log=[],count=0;
 const opts={api:m.api,batch,now:new Date(date+'T05:30:00Z'),loadLog:()=>log,saveLog:x=>{log=x},transport:async()=>{count++;return {id:'offline',httpStatus:200}}};
 assert((await flow.send(opts)).sent);
 const snapshot=structuredClone(m.data);
 assert.equal((await flow.send(opts)).reason,'already_sent_today');
 assert.equal(count,1);
 assert.deepEqual(m.data,snapshot);
 assert.deepEqual(m.data[5],approved);
 assert(m.data.slice(0,5).every(r=>r.fields.stato==='archiviata'&&r.fields.gruppo_briefing==='archivio'));
 assert.equal(m.data.filter(r=>r.fields.gruppo_briefing==='corrente').length,5);
});
test('sonda tecnica isolata dal gruppo, anche in caso di regressione',async()=>{
 const {validateProbe}=require('./verify-briefing-date-live');
 const table='tblonsfQ2mnaelCAn';
 const check=fields=>validateProbe(table,'POST',{records:[{fields}]},date);
 assert.throws(()=>check({gruppo_briefing:'corrente'}));
 assert.throws(()=>check({}));
 const m=memory([]);
 const api=async(path,method='GET',body)=>{
  validateProbe(path,method,body,date);
  return m.api(path,method,body);
 };
 await require('./daily-briefing').saveSelected({api,date,selected:[{titolo_editoriale:'TEST TECNICO - data',fonte:'test',url_fonte:'https://example.invalid/briefing-test/123',data_fonte:'2026-09-10',sintesi_editoriale:'Test',reason:'Test'}]});
 assert.equal(m.data.length,1);
 assert.throws(()=>check({...m.data[0].fields,gruppo_briefing:'corrente'}));
});
