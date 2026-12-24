const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),base=path.join(root,'anteprima-sportello');
let homepage;
before(async()=>{homepage=await require('./test-support/homepage-fixture').productionFixture();});
after(()=>homepage?.cleanup());
test('catalogo pubblico indicizzabile, senza invii remoti e senza riferimenti al Quartiere',()=>{
  const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
  assert.match(html,/<meta name="robots" content="index,follow">/);assert.doesNotMatch(html,/noindex/);assert.match(html,/connect-src 'none'/);
  assert.match(fs.readFileSync(path.join(root,'sportello/index.html'),'utf8'),/noindex,nofollow/);
  assert.match(html,/https:\/\/www.coinsieme.it\/anteprima-sportello\//);
  assert.match(html,/<strong>Sito in progress<\/strong> · Aggiungiamo e aggiorniamo i servizi\. Qui trovi chi contattare; le richieste si presentano direttamente al servizio indicato\./);
  assert.doesNotMatch(html,/Versione di collaudo/);
  assert.doesNotMatch(html,/quartiere-che-si-prende-cura|\/sportello\//);
  for(const match of html.matchAll(/(?:src|href)="(\/[^"#]+)"/g)){
    const file=match[1].split(/[?#]/)[0];
    assert.ok(fs.existsSync(path.join(root,file)),file);
  }
  // The existing tool CTA plus the new no-JavaScript search fallback.
  assert.equal((homepage.html.match(/href="\/anteprima-sportello\/#esplora-servizi"/g)||[]).length,2);
  assert.match(homepage.html,/<noscript><p>Per la ricerca attiva JavaScript oppure consulta/);
  assert.doesNotMatch(homepage.html,/Sportello COINSIEME · Collaudo/);
  assert.match(homepage.html,/requisiti, costi e disponibilità/);
  assert.doesNotMatch(homepage.html,/href="\/anteprima-sportello\/#(?:ascolto|intervista)/);
  assert.match(html,/id="esplora-servizi"/);
  for(const file of ['domotica.html','persone-famiglie.html','casa-che-si-prende-cura/index.html','sportello/index.html']){
    const source=fs.readFileSync(path.join(root,file),'utf8');
    assert.doesNotMatch(file==='casa-che-si-prende-cura/index.html'
      ? require('./seo-editorial').restoreHistorical(source,file) : source,/\/anteprima-sportello\//);
  }
});
test('collaudo: cataloghi completi, correzioni territoriali e nessuna richiesta remota',()=>{
  const context={window:{}};vm.createContext(context);
  for(const name of ['consegne-data.js','mobilita-data.js','socialita-data.js']){
    vm.runInContext(fs.readFileSync(path.join(base,'app',name),'utf8'),context);
  }
  const data=context.window.SportelloConsegneData;
  assert.equal(data.records.length,18);
  const pending=data.pending.filter(r=>/Peppe|Cotto e Mangiato/.test(r.name));
  assert.equal(pending.length,2);
  for(const r of pending){assert.equal(r.statusLabel,/Cotto/.test(r.name)?'Ristorazione al mercato, asporto e catering':'Servizio di consegna da riconfermare');assert.equal(r.deliveryCoverageVerified,false);assert.equal(r.deliveryAreas.length,0);}
  for(const name of fs.readdirSync(path.join(base,'app'))){
    const js=fs.readFileSync(path.join(base,'app',name),'utf8');
    assert.doesNotMatch(js,/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/);
  }
  const catalog=require('../anteprima-sportello/app/servizi');
  assert.equal(catalog.areas.length,9);assert.equal(catalog.resources.length,84);
  const avi=catalog.resources.filter(r=>r.id==='avi-vita-indipendente-anemoni');
  assert.equal(avi.length,1);assert.equal(avi[0].phones[0].number,'0687930332');
  assert.match(avi[0].notes.join(' '),/In attesa di conferma dati/);
  const {choose}=require('../anteprima-sportello/app/consegne');
  assert.equal(choose(data,{channel:'telefono'}).length,2);
  assert.equal(choose(data,{query:'Peppe'}).length,0);
});
