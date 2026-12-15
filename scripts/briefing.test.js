const {test}=require('node:test'),assert=require('node:assert/strict');
const {selectCandidates}=require('./briefing-selection');
const {assertBatch,prepareBatch,readBatch,prefix}=require('./daily-briefing');
const {renderEmailHtml}=require('./send-briefing-mail');
const date='2026-09-12';
const titles=['Accessibilita digitale: nuovi obblighi per i portali','Pensioni di inabilita: aggiornamento della norma','Autismo e progetto di vita: servizi per le famiglie','Cooperative sociali: lavoro e diritti contrattuali','Domotica assistiva: ausili per abitare in autonomia','Bando nazionale welfare e caregiver','Disabilita: nuove misure europee'];
const candidates=titles.map((t,i)=>({titolo_editoriale:t,fonte:'Fonte '+i,url_fonte:'https://example.org/'+i,data_fonte:'2026-09-11',sintesi_editoriale:t}));
const records=n=>Array.from({length:n},(_,i)=>({id:'recTEST'+i,createdTime:date+'T07:00:00Z',fields:{id:prefix(date)+i,stato:'da_valutare',data_briefing:date,url_fonte:'https://example.org/'+i,titolo_editoriale:'Titolo '+i}}));
test('selection bounded to five',()=>assert.equal(selectCandidates(candidates,[],[],date).selected.length,5));
test('existing URL and Maurizio excluded',()=>{const r=selectCandidates(candidates,[candidates[0]],[{url_articolo:candidates[1].url_fonte}],date);assert(!r.selected.some(x=>[candidates[0].url_fonte,candidates[1].url_fonte].includes(x.url_fonte)));});
test('stale, future, local and marginal excluded',()=>{const bad=[{...candidates[0],data_fonte:'2025-01-01'},{...candidates[1],data_fonte:'2026-09-13'},{...candidates[2],titolo_editoriale:'Festival locale della disabilita',sintesi_editoriale:'Concerto e spettacoli in piazza'},{...candidates[3],titolo_editoriale:'La festa della musica',sintesi_editoriale:'Concerto in piazza'}];assert.equal(selectCandidates(bad,[],[],date).selected.length,0);});
test('URL tracking and duplicate stories excluded',()=>{const c=candidates[0];assert.equal(selectCandidates([c,{...c,url_fonte:c.url_fonte+'?utm_source=mail'},{...c,url_fonte:'https://elsewhere.org/copy'}],[],[],date).selected.length,1);});
test('hard mail and batch limits reject six',()=>{assert.throws(()=>renderEmailHtml(records(6),'',''));assert.throws(()=>assertBatch(records(6),date));});
test('old or unmarked or published records blocked',()=>{for(const change of [{createdTime:'2026-09-11T08:00:00Z'},{fields:{...records(1)[0].fields,id:'legacy'}},{fields:{...records(1)[0].fields,stato:'pubblicata'}}])assert.throws(()=>assertBatch([{...records(1)[0],...change}],date));});
test('renderer includes exactly five record IDs',()=>{const rs=records(5),html=renderEmailHtml(rs,'','');assert.equal((html.match(/data-airtable-id=/g)||[]).length,5);for(const r of rs)assert(html.includes('data-airtable-id="'+r.id+'"'));});
test('record readback failure blocks briefing',async()=>{await assert.rejects(readBatch(async()=>{throw Error('HTTP 403')},['recTEST0'],date));});
test('real prepare only POST Notizie then GET every newly created ID; rerun no POST',async()=>{let stored=[],posts=0;const calls=[];const api=async(endpoint,method='GET',body)=>{calls.push([endpoint,method]);if(endpoint.startsWith('tblStce'))return {records:[]};if(method==='POST'){posts++;stored=body.records.map((r,i)=>({id:'recNEW'+i,createdTime:date+'T08:00:00Z',fields:r.fields}));return {records:stored};}if(endpoint.includes('?'))return {records:stored};return stored.find(r=>endpoint.endsWith('/'+r.id));};const first=await prepareBatch({api,candidates,date});assert.equal(first.records.length,5);assert.equal(posts,1);assert(first.records.every(r=>r.fields.data_briefing===date&&r.fields.stato==='da_valutare'&&r.fields.data_fonte==='2026-09-11'));assert.equal(calls.filter(([p,m])=>m==='GET'&&p.includes('/recNEW')).length,5);const second=await prepareBatch({api,candidates,date});assert(second.reused);assert.equal(posts,1);assert(calls.filter(([,m])=>m!=='GET').every(([p])=>p==='tblonsfQ2mnaelCAn'));});
test('workflow preview has no Resend secret, no push trigger',()=>{const fs=require('fs'),s=fs.readFileSync('.github/workflows/daily-briefing-mail.yml','utf8');assert(!s.includes('  push:'));const step=s.slice(s.indexOf('      - name: Batch reale'),s.indexOf('      - name: Selezione quotidiana'));assert(!step.includes('RESEND_API_KEY'));assert(step.includes('--preview'));});
const diversityTitles=['Disabilità: trasporti ferroviari e stazioni','Disabilità: comunicazione aumentativa nelle biblioteche','Disabilità: sport acquatici adattati','Disabilità: turismo montano senza barriere','Disabilità: percorsi universitari personalizzati','Disabilità: strumenti finanziari familiari'];
const diversityCandidates=diversityTitles.map((t,i)=>({titolo_editoriale:t,sintesi_editoriale:t,fonte:i===5?'Testata B':'Testata A',url_fonte:'https://example.org/diversity/'+i,data_fonte:'2026-09-11'}));
test('equal relevance favors underrepresented source without exceeding five',()=>{const result=selectCandidates(diversityCandidates,[],[],date);assert.equal(result.selected.length,5);assert.equal(result.selected[1].fonte,'Testata B');});
test('diversity never displaces a higher relevance item',()=>{const items=diversityCandidates.map(x=>({...x}));items[5].titolo_editoriale='Strumenti finanziari familiari';items[5].sintesi_editoriale='Disabilità';const result=selectCandidates(items,[],[],date);assert.equal(result.selected.length,5);assert(result.selected.every(x=>x.fonte==='Testata A'));});
test('single source remains eligible and selection is input-order independent',()=>{const single=diversityCandidates.map(x=>({...x,fonte:'Unica fonte'}));assert.equal(selectCandidates(single,[],[],date).selected.length,5);assert.deepEqual(selectCandidates(diversityCandidates,[],[],date).selected,selectCandidates([...diversityCandidates].reverse(),[],[],date).selected);});
test('one through five new records reach Resend; empty batch never calls Resend',async()=>{
 const fs=require('fs'),os=require('os'),path=require('path');const mail=require('./send-briefing-mail');const today=mail.getIsoDateRome();const dir=fs.mkdtempSync(path.join(os.tmpdir(),'briefing-test-'));const oldFetch=global.fetch,oldKey=process.env.RESEND_API_KEY;let calls=0;
 try{process.env.RESEND_API_KEY='test-only';global.fetch=async(url,options)=>{assert.equal(url,'https://api.resend.com/emails');assert.equal(options.method,'POST');calls++;return new Response(JSON.stringify({id:'test-message-'+calls}),{status:200,headers:{'content-type':'application/json'}});};
 for(let n=0;n<=5;n++){const rs=records(n).map(r=>({...r,createdTime:new Date().toISOString(),fields:{...r.fields,id:prefix(today)+r.id,data_briefing:today}}));const before=calls;const result=await mail.main({api:async endpoint=>rs.find(r=>endpoint.endsWith('/'+r.id)),batch:{date:today,records:rs},outputDir:dir,dispatchLogPath:path.join(dir,'log-'+n+'.json')});assert.equal(calls-before,n?1:0);if(n)assert.equal(result.httpStatus,200);else assert.equal(result.reason,'no_new_relevant_news');}
 }finally{global.fetch=oldFetch;if(oldKey===undefined)delete process.env.RESEND_API_KEY;else process.env.RESEND_API_KEY=oldKey;fs.rmSync(dir,{recursive:true,force:true});}
});
test('school physical barriers are relevant without literal disabilita',()=>{const item={...candidates[0],titolo_editoriale:'Dai gradini ai muri invisibili: al via la scuola delle barriere',sintesi_editoriale:'Sei scuole su dieci hanno ancora barriere fisiche.'};assert.equal(selectCandidates([item],[],[],date).selected.length,1);});
test('full feed text preserves practical relevance beyond short teaser',()=>{const item={...candidates[0],titolo_editoriale:'La storia industriale della citta',sintesi_editoriale:'Inaugurazione di un murale mosaicato.',selection_text:'Inaugurazione di un murale mosaicato. Laboratorio e luogo di lavoro per persone adulte con autismo.'};assert.equal(selectCandidates([item],[],[],date).selected.length,1);});
test('professional services training is not excluded just because seminar is local',()=>{const item={...candidates[0],titolo_editoriale:'Le parole delle politiche sociali: un ciclo di incontri nelle Marche',sintesi_editoriale:'Formazione sui servizi sociali e sociosanitari e sui diritti.'};assert.equal(selectCandidates([item],[],[],date).selected.length,1);});
test('different stories on same topic are not duplicates, exact title copies are',()=>{const old={titolo_editoriale:'Disabilita: nuovo bando per autonomia abitativa 2025',url_fonte:'https://example.org/old'};const fresh={...candidates[0],titolo_editoriale:'Disabilita: nuovo bando per autonomia abitativa 2026'};assert.equal(selectCandidates([fresh],[old],[],date).selected.length,1);assert.equal(selectCandidates([fresh],[{...old,titolo_editoriale:fresh.titolo_editoriale}],[],date).selected.length,0);});
test('Maurizio URLs with text prefix are excluded',()=>{const item=candidates[0];assert.equal(selectCandidates([item],[],[{url_articolo:'La notizia '+item.url_fonte}],date).selected.length,0);});

test('confirmed cross-source republication is a duplicate',()=>{const url='https://www.vita.it/sclerosi-multipla-a-scuola/';const result=selectCandidates([{titolo_editoriale:'Sclerosi multipla a scuola',url_fonte:url,sintesi_editoriale:'Appello AISM per studenti con sclerosi multipla',data_fonte:'2026-09-14',fonte:'Vita'}],[{url_fonte:'https://superando.it/2026/09/11/quando-una-malattia-invisibile-ruba-gli-anni-degli-studi/'}],[],'2026-09-14');assert.equal(result.selected.length,0);assert.match(result.excluded[0].reason,/duplicato URL/);});

test('briefing date is independent of source date and mandatory on readback',()=>{const r=records(1)[0];r.fields.data_fonte='2026-09-10';assertBatch([r],date);for(const value of [undefined,'2026-09-11']){r.fields.data_briefing=value;assert.throws(()=>assertBatch([r],date));}});


test('scheduled 06:30 briefing runs at 10:30 and 11:30 Rome, with one dispatch per Rome day',async()=>{
 const {main}=require('./daily-briefing');
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
 const cwd=process.cwd(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'briefing-delay-'));
 const oldEvent=process.env.GITHUB_EVENT_NAME;
 process.chdir(dir);process.env.GITHUB_EVENT_NAME='schedule';
 try {
  for(const hour of ['08','09']) {
   const now=new Date('2026-09-21T'+hour+':30:00Z'); // 10:30 / 11:30 Europe/Rome
   const batchDate='2026-09-21',log=[];let sends=0,reads=0;
   const row={id:'recDELAYED',createdTime:now.toISOString(),fields:{id:prefix(batchDate)+'delayed',stato:'da_valutare',data_briefing:batchDate,data_fonte:'2026-09-20',url_fonte:'https://example.org/delayed',titolo_editoriale:'Disabilita e autonomia'}};
   const api=async(endpoint,method='GET')=>{reads++;assert.equal(method,'GET');if(endpoint.startsWith('tblStce'))return {records:[]};return endpoint.includes('?')?{records:[row]}:row;};
   const mail={loadDispatchLog:()=>log,main:async({batch})=>{assert.equal(batch.date,batchDate);assert.equal(batch.records.length,1);sends++;log.push({status:'sent',dateIso:batch.date});return {sent:true};}};
   await main({now,api,mail});assert.equal(sends,1);
   const before=reads;await main({now,api,mail});assert.equal(sends,1);assert.equal(reads,before);
  }
 }finally{process.chdir(cwd);fs.rmSync(dir,{recursive:true,force:true});if(oldEvent===undefined)delete process.env.GITHUB_EVENT_NAME;else process.env.GITHUB_EVENT_NAME=oldEvent;}
});

test('daily date follows Rome across UTC midnight and winter time',()=>{
 const {todayRomeDate}=require('./daily-briefing');
 assert.equal(todayRomeDate('2026-09-20T22:30:00Z'),'2026-09-21');
 assert.equal(todayRomeDate('2026-12-20T23:30:00Z'),'2026-12-21');
});

test('Briefing: chiusura separata, coda, ripetizione e selezione tardiva',async()=>{
 const {rotate,url}=require('./briefing-view');
 for(const count of [0,1,3]){
  const records=Array.from({length:5},(_,i)=>({id:'rec'+i,fields:{id:'rssbrief-2026-12-15-'+i,data_briefing:'2026-12-15',gruppo_briefing:'corrente',stato:i<count?'pubblica':'da_valutare'}}));
  records.push({id:'recNEW',fields:{stato:'da_valutare'}},{id:'recOLD',fields:{stato:'approvata'}});
  let writes=0;
  const api=async(query,method,body)=>{
   if(method==='PATCH'){
    writes++;
    records[4].fields.stato='pubblica';
    for(const r of body.records){
     assert.deepEqual(Object.keys(r.fields),['gruppo_briefing']);
     Object.assign(records.find(x=>x.id===r.id).fields,r.fields);
    }
    return;
   }
   return {records:records.filter(r=>r.fields.gruppo_briefing==='corrente'&&(!query.includes('view=')||r.fields.stato==='da_valutare'))};
  };
  await rotate(api,'2026-12-16',[]);
  assert.equal(writes,0);
  for(let i=0;i<2;i++)await rotate(api,'2026-12-16',['recNEW']);
  assert.equal(writes,1);
  assert.equal(records.filter(r=>r.fields.stato==='pubblica').length,count+1);
  assert.deepEqual(records.at(-1).fields,{stato:'approvata'});
 }
 const html=require('./send-briefing-mail').renderEmailHtml([{id:'recA',fields:{titolo_editoriale:'Titolo',sintesi_editoriale:'Descrizione',fonte:'Fonte A',url_fonte:'https://example.org/news',data_fonte:'2026-12-01'}}],url,'15 dicembre');
 for(const token of [url,'01/12/2026','Titolo','Descrizione','Fonte A','https://example.org/news','Pubblica'])assert(html.includes(token));
});
