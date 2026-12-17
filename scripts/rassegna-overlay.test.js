'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {patchHome,patchArchive,assemble}=require('./rassegna-overlay');
const id='recawsT0RFhfXBsRH',source='https://example.org/news';
const item={recordId:id,source,title:'Notizia autorizzata',publicUrl:'https://www.coinsieme.it/rassegna/'+id+'.html'};
const signature='a'.repeat(64),state={signature,selection:{cover:null,articles:[],news:[]}};
const home=news=>'<html><head><meta name="coinsieme-public-state" content="'+signature+'"></head><body><main><h1 id="titolo">Di quale aiuto hai bisogno?</h1><a href="/anteprima-sportello/#esplora-servizi">Catalogo</a><div id="privacy">privacy intatta</div><time id="top-news-live-clock"></time><ul class="news-list">'+news+'</ul></main></body></html>';
const card=(record,title)=>'<article class="rassegna-card"><h2><a href="/rassegna/'+record+'.html">'+title+'</a></h2></article>';
const archive=cards=>'<main><h1>Rassegna stampa</h1><p>Introduzione</p>'+cards+'</main>';
test('base: un ambiente riuscito senza deploy non e una pubblicazione',()=>{
 const script="import importlib.util; s=importlib.util.spec_from_file_location('r', 'scripts/pages-rassegna.py'); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); assert not m.published([{'steps':[{'name':'Pubblica su GitHub Pages','conclusion':'skipped'}]}]); assert m.published([{'steps':[{'name':'Run actions/deploy-pages@v4','conclusion':'success'}]}]); assert not m.published([{'steps':[{'name':'Test','conclusion':'success'}]}])";
 require('node:child_process').execFileSync(process.platform==='win32'?'python':'python3',['-c',script],{cwd:path.join(__dirname,'..')});
});
test('homepage: URL relativo e canonico della stessa pagina equivalgono, domini e date errati no',()=>{
 const expected={...state,selection:{cover:{url:'/articoli/prova/',date:'2026-12-10'},articles:[],news:[]}};
 const verify=require('./homepage-state').verify;
 for(const href of ['/articoli/prova/','https://www.coinsieme.it/articoli/prova/']){
  assert(verify(home('<li><a href="'+href+'">Titolo</a><time datetime="2026-12-10"></time></li>'),expected));
 }
 for(const href of ['https://altro.example/articoli/prova/','//altro.example/articoli/prova/','/articoli/altro/']){
  assert(!verify(home('<li><a href="'+href+'">Titolo</a><time datetime="2026-12-10"></time></li>'),expected));
 }
 assert(!verify(home('<li><a href="/articoli/prova/">Titolo</a></li>'),expected));
});
test('immagini: rete limitata alle notizie autorizzate, mai a tutto lo storico',()=>{
 const old={url_fonte:'https://example.org/storica'},next={url_fonte:source};
 assert.deepEqual(require('./rassegna-overlay').imageItems([old,next],{items:[],news:[item]}),[next]);
 assert.throws(()=>require('./rassegna-overlay').imageItems([old,next],{}),/Manifest/);
});
test('sicurezza: una ricostruzione del collaudo conserva dry_run e non puo pubblicare',()=>{
 assert.equal(require('./deploy-safety').retryInputs({SAFETY_WORKFLOW:'sync-rassegna.yml',SAFETY_DRY_RUN:'true'}).dry_run,true);
 assert.equal(require('./deploy-safety').retryInputs({SAFETY_WORKFLOW:'sync-rassegna.yml'}).dry_run,undefined);
});
test('overlay home: cambia solo news e firma, preservando privacy, data, ora e grafica',()=>{
 const before=home('<li>Precedente</li>'),generated=home('<li>Nuova</li>').replace('privacy intatta','NON COPIARE');
 const after=patchHome(before,generated,state);
 assert.equal(after,home('<li>Nuova</li>'));assert(!after.includes('NON COPIARE'));
 assert.throws(()=>patchHome(before,generated,{...state,signature:'b'.repeat(64)}),/Selezione articoli/);
 assert.throws(()=>patchHome(before+before,generated,state),/non univoca/);
});
test('overlay archivio: aggiunge solo schede autorizzate e conserva integralmente lo storico',()=>{
 const old=card('recAAAAAAAAAAAAAA','Storico con immagine originale');
 const next=card(id,'Nuova');
 const result=patchArchive(archive(old),archive(card('recAAAAAAAAAAAAAA','NON COPIARE')+next),[id]);
 assert(result.includes(old));assert(result.includes(next));assert(!result.includes('NON COPIARE'));
 assert.equal(patchArchive(result,archive(next),[id]),result);
 assert.throws(()=>patchArchive(archive(old),archive(next+next),[id]),/duplicata/);
 assert.throws(()=>patchArchive(archive(old),archive(''),[id]),/mancante/);
 assert.equal(patchArchive(archive(old+next),archive(''),[],[id]),archive(old));
});
test('pacchetto: niente perdite, immagini storiche preservate, modifiche estranee ignorate',()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'coinsieme-overlay-'));
 try{
  const base=path.join(temp,'base'),generated=path.join(temp,'generated'),output=path.join(temp,'output');
  for(const root of [base,generated]){
   fs.mkdirSync(path.join(root,'rassegna'),{recursive:true});
   fs.writeFileSync(path.join(root,'index.html'),home(root===base?'Vecchia':'Nuova'));
   fs.writeFileSync(path.join(root,'rassegna.html'),archive(root===base?'':card(id,item.title)));
   fs.writeFileSync(path.join(root,'CENSIS.html'),root===base?'Originale':'ALTERATO');
  }
  fs.mkdirSync(path.join(base,'assets'),{recursive:true});fs.writeFileSync(path.join(base,'assets/storica.jpg'),'originale');
  fs.mkdirSync(path.join(base,'articoli/prova'),{recursive:true});
  const optimized='<head><title>SEO persistente</title><meta name="description" content="Descrizione approvata"></head><body><h1>Titolo editoriale invariato</h1></body>';
  fs.writeFileSync(path.join(base,'articoli/prova/index.html'),optimized);
  fs.mkdirSync(path.join(base,'assets/news'),{recursive:true});fs.writeFileSync(path.join(base,'assets/news/placeholder.svg'),'<svg/>');
  fs.writeFileSync(path.join(generated,'rassegna',id+'.html'),require('./build-segnalazioni-pages').page({titolo_editoriale:item.title,url_fonte:source,fonte:'Fonte',sintesi_editoriale:'Sintesi',data_pubblicazione:'2026-12-11'},id));
  const result=assemble(base,generated,output,{news:[item],items:[],dynamicHome:state});
  assert.equal(fs.readFileSync(path.join(output,'CENSIS.html'),'utf8'),'Originale');
  assert.equal(fs.readFileSync(path.join(output,'assets/storica.jpg'),'utf8'),'originale');
  assert.equal(fs.readFileSync(path.join(output,'articoli/prova/index.html'),'utf8'),optimized);
  assert.deepEqual(result.removed,[]);assert.deepEqual(result.added,['rassegna/'+id+'.html']);
  assert(result.changed.every(n=>['index.html','rassegna.html','rassegna/'+id+'.html'].includes(n)));
  assert.throws(()=>assemble(base,generated,output,{news:[item]}),/gia esistente/);
  const withdrawn=path.join(temp,'withdrawn');
  fs.writeFileSync(path.join(base,'rassegna',id+'.html'),'TESTO RITIRATO');
  fs.writeFileSync(path.join(base,'rassegna.html'),archive(card(id,item.title)));
  fs.writeFileSync(path.join(generated,'rassegna',id+'.html'),'<meta name="robots" content="noindex,follow"><h1>Segnalazione in verifica editoriale</h1>');
  assemble(base,generated,withdrawn,{news:[],items:[],dynamicHome:state},[{stato:'da_verificare',notizie:[id]}]);
  assert(!fs.readFileSync(path.join(withdrawn,'rassegna',id+'.html'),'utf8').includes('TESTO RITIRATO'));
  assert(!fs.readFileSync(path.join(withdrawn,'rassegna.html'),'utf8').includes('/rassegna/'+id+'.html'));
  fs.writeFileSync(path.join(generated,'rassegna',id+'.html'),'TESTO RITIRATO');
  assert.throws(()=>assemble(base,generated,path.join(temp,'unsafe'),{news:[],items:[],dynamicHome:state},[{stato:'bozza',notizie:[id]}]),/Ritiro non sicuro/);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
});
test('workflow: base corrente, verifica byte, guardie editoriali e controlli pubblici non aggirabili',()=>{
 const text=fs.readFileSync(path.join(__dirname,'../.github/workflows/sync-rassegna.yml'),'utf8');
 const sequence=['pages-rassegna.py capture','pages-rassegna.py assemble','actions/upload-pages-artifact@','pages-artifact-readback.py _site-packed','pages-rassegna.py recheck','deploy-safety.js verify','actions/deploy-pages@','pages-rassegna.py post'];
 let previous=-1;for(const marker of sequence){const found=text.indexOf(marker);assert(found>previous,marker);previous=found;}
 assert.match(text,/cron: '7,22,37,52 \* \* \* \*'/);
 assert.match(text,/node -r .\/scripts\/test-support\/offline.js --test scripts\/\*\.test.js/);
 assert.equal((text.match(/node scripts\/check-pages-sportello.js _site/g)||[]).length,2);
 assert.match(text,/group: pages/);assert.match(text,/cancel-in-progress: false/);
 assert.match(text,/PAGES_ARTIFACT_ID: \$\{\{ steps.pages_package.outputs.artifact_id \}\}/);
 assert.match(text,/id: pages_package/);
});
