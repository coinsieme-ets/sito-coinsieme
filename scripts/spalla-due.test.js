const test=require('node:test'),assert=require('node:assert/strict');
const {decision}=require('./articles-editorial');
const {publicState}=require('./homepage-state');
const {patchHome}=require('./rassegna-overlay');
for(const day of [15,17,19])test('Spalla senza news, ore 09 Roma, dicembre '+day,()=>{
 const date='2026-12-'+day,when=date+'T08:00:00.000Z';
 const article={slug:'esempio',title:'Esempio',posizione_home:'spalla',rilevanza_home:'solo_archivio',date};
 const fields={...article,data_pubblicazione:date,stato:'pubblica',programmato_il:when};
 const at=ms=>publicState([{...article,...decision(fields,date,new Date(Date.parse(when)+ms))}],[],date);
 assert.equal(at(-1).selection.articles.length,0);
 const state=at(0);assert.equal(state.selection.articles.length,1);
 assert.equal(at(60000).signature,state.signature);
 const html='<meta name="coinsieme-public-state" content="'+state.signature+'"><h1 id="titolo">Di quale aiuto hai bisogno?</h1><a href="/anteprima-sportello/#esplora-servizi"></a><ul class="news-list"></ul>';
 const ready=html+'<a href="/articoli/esempio/"><time datetime="'+date+'"></time></a>';
 assert.throws(()=>patchHome(html,ready,state),/Selezione articoli cambiata/);
 assert.equal(patchHome(ready,ready,state),ready);
});
test('Sintassi del generatore isolato',()=>require('node:child_process').execFileSync(process.execPath,['--check',require.resolve('./spalla-silvia.cjs')]));
for(const day of [17,19])test('Pacchetto isolato, zero news e retry '+day+' dicembre',()=>{
 const fs=require('fs'),path=require('path'),dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'slot-'));
 try{
 const date='2026-12-'+day,when=date+'T08:00:00Z';
 const recordId='fixture',dates=new Map([[date,require('crypto').createHash('sha256').update(recordId).digest('hex')]]);
 const f={date,recordId,programmato_il:when,stato:'pubblica',visible:true};
 const snapshot={articles:{'esempio.json':f}};
 const feature=require('./silvia-feste-editoriale');
 const state=publicState([{slug:feature.slug,date:'2026-12-14',title:'Silvia'},{slug:'esempio',title:'Esempio',date,posizione_home:'spalla',rilevanza_home:'solo_archivio'}],[],date);
 const due=(ms,exists=()=>false)=>require('./scheduled-shoulder').pending(snapshot,state.selection,new Date(Date.parse(when)+ms),exists,dates);
 assert.deepEqual(due(-1),[]);assert.equal(due(0).length,1);
 f.stato='bozza';assert.deepEqual(due(1),[]);f.stato='pubblica';
 const home='<meta name="coinsieme-public-state" content="'+state.signature+'"><h1 id="titolo">Di quale aiuto hai bisogno?</h1><a href="/anteprima-sportello/#esplora-servizi"></a><ul class="news-list"></ul><article data-cover="'+feature.slug+'"><a href="/articoli/'+feature.slug+'/"><time datetime="2026-12-14"></time></a></article><div class="articles-column"><h3>Le riflessioni di COINSIEME</h3>';
 const base=dir+'/base',generated=dir+'/generated',out=dir+'/out';
 const write=(root,file,v)=>{fs.mkdirSync(path.dirname(root+'/'+file),{recursive:true});fs.writeFileSync(root+'/'+file,v)};
 write(base,'index.html',home);write(base,'rassegna.html','immutata');write(generated,'rassegna.html','immutata');
 const card=x=>'<a href="/articoli/'+x+'/" class="archivio-card archivio-card-link" data-title="'+x+'">link</a>';
 write(base,'articoli.html','<span id="archivio-stats-count">1</span>'+card('z'));
 write(generated,'articoli.html',card('esempio'));
 write(generated,'index.html',home+'<article class="editorial-row"><img src="foto"><a href="/articoli/esempio/"><time datetime="'+date+'"></time></a></article>');
 const img='assets/editoriale/generated/esempio.jpg',page='articoli/esempio/index.html';
 write(generated,img,'foto');write(generated,page,'Massimo Lorusso '+img+' rel="canonical" href="https://www.coinsieme.it/articoli/esempio/"');
 const build=(b,o)=>require('./rassegna-overlay').assemble(b,generated,o,{news:[],items:[],dynamicHome:state},[],due(1,n=>fs.existsSync(b+'/'+n)));
 assert.deepEqual(build(base,out).changed.sort(),['index.html','articoli.html',page,img].sort());
 assert.deepEqual(build(out,dir+'/retry').changed,[]);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
