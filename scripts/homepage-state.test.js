const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const state=require('./homepage-state');
const today='2026-10-25';
const article=(slug,fields={})=>({slug,title:slug,date:'2026-10-24',visible:true,stato:'pubblica',rilevanza_home:'normale',...fields});
const news=(id,fields={})=>({id,stato:'pubblica',data_fonte:'2026-11-16',data_pubblicazione:'2026-11-16',titolo_editoriale:id,url_fonte:'https://example.org/'+id,fonte:'Fonte',posizione_sito:'home_normale',...fields});

test('notizia fissata resta prima nella colonna fino al giorno incluso senza sostituire articolo principale',()=>{
 const a=[article('principale',{date:'2026-11-16',rilevanza_home:'principale',ordine_home:0})];
 const n=[news('consulta',{data_fonte:'2026-11-15',posizione_sito:'home_evidenza',ordine_editoriale:1,priorita:'alta',mantieni_in_evidenza_fino_al:'2026-11-20'}),...['a','b','c','d','e'].map(id=>news(id))];
 for(const day of ['2026-11-16','2026-11-20']){
  const s=state.publicState(a,n,day).selection;assert.equal(s.cover.id,'principale');assert.equal(s.news.length,3);assert.equal(s.news[0].id,'consulta');assert.equal(s.news.filter(x=>x.id==='consulta').length,1);
 }
 const expired=state.publicState(a,n,'2026-11-21').selection;assert.equal(expired.news[0].id,'e');assert.ok(!expired.news.some(x=>x.id==='consulta'));
});

test('a parità di pubblicazione rispetta posizione, ordine e priorita, senza bozze o solo archivio',()=>{
 const n=[news('normale'),news('seconda',{posizione_sito:'home_evidenza',ordine_editoriale:2}),news('media',{posizione_sito:'home_evidenza',ordine_editoriale:1,priorita:'media'}),news('alta',{posizione_sito:'home_evidenza',ordine_editoriale:1,priorita:'alta',data_fonte:'2026-11-10'}),news('bozza',{stato:'proposta'}),news('archivio',{posizione_sito:'solo_archivio'})];
 assert.deepEqual(state.publicState([article('cover',{rilevanza_home:'principale'})],n,'2026-11-16').selection.news.map(x=>x.id),['alta','media','seconda']);
 assert.deepEqual(state.publicState([article('cover',{rilevanza_home:'principale'})],n.filter(x=>x.id!=='alta'),'2026-11-16').selection.news.map(x=>x.id),['media','seconda','normale']);
});
test('stato pubblico: nuovo articolo, bozza e priorita modificano solo lo stato pertinente',()=>{
 const original=[article('uno')],before=state.publicState(original,[],today).signature;
 assert.notEqual(state.publicState([...original,article('due')],[],today).signature,before);
 assert.notEqual(state.publicState([article('uno',{visible:false,stato:'bozza'})],[],today).signature,before);
 assert.notEqual(state.publicState([article('uno',{rilevanza_home:'principale'})],[],today).signature,before);
 assert.equal(state.publicState([...original,article('bozza',{visible:false,stato:'bozza'})],[],today).signature,before);
});
test('controllo invariato e riordinamento tecnico non richiedono deploy',()=>{
 const a=[article('uno'),article('due')];
 assert.equal(state.publicState(a,[],today).signature,state.publicState([...a].reverse(),[],today).signature);
 assert.equal(state.publicState(a,[],today).signature,state.publicState(a,[],'2026-10-26').signature);
});

test('metadati di ordinamento o durata senza effetti visibili non richiedono deploy',()=>{
 const selected=article('uno',{rilevanza_home:'principale',ordine_home:1,mantieni_in_evidenza_fino_al:'2026-10-30'});
 const before=state.publicState([selected],[],today).signature;
 assert.equal(state.publicState([{...selected,ordine_home:2}],[],today).signature,before);
 assert.equal(state.publicState([{...selected,mantieni_in_evidenza_fino_al:'2026-11-01'}],[],today).signature,before);
 const many=[selected,...['a','b','c','d'].map((slug,i)=>article(slug,{date:'2026-10-'+String(20-i).padStart(2,'0')}))];
 const changed=many.map(x=>x.slug==='d'?{...x,home_summary:'Testo non mostrato in homepage'}:x);
 assert.equal(state.publicState(many,[],today).signature,state.publicState(changed,[],today).signature);
 assert.notEqual(state.publicState(many,[],today).signature,state.publicState(many.map(x=>x.slug==='d'?{...x,body:'Testo articolo modificato'}:x),[],today).signature);
 const unrelatedPin=article('non-selezionato',{date:'2026-10-20',mantieni_in_evidenza_fino_al:today});
 assert.equal(state.publicState([selected,unrelatedPin],[],today).signature,state.publicState([selected,unrelatedPin],[],'2026-10-26').signature);
});
test('scadenza esplicita e limite 30 giorni cambiano la selezione senza cambiare date',()=>{
 const a=[article('pin',{date:'2026-10-01',mantieni_in_evidenza_fino_al:today}),article('nuovo')];
 const before=state.publicState(a,[],today),after=state.publicState(a,[],'2026-10-26');
 assert.equal(before.selection.cover.id,'pin');assert.equal(after.selection.cover.id,'nuovo');
 assert.notEqual(before.signature,after.signature);assert.equal(before.selection.cover.date,'2026-10-01');
 const old=[article('editoriale',{date:'2026-09-25',rilevanza_home:'principale'}),article('nuovo')];
 assert.notEqual(state.publicState(old,[],today).signature,state.publicState(old,[],'2026-10-26').signature);
});
test('rassegna: nuova notizia cambia stato, conferma pubblicata non lo cambia',()=>{
 const n={id:'news',stato:'pubblica',data_fonte:'2026-10-24',data_pubblicazione:'2026-10-24',titolo_editoriale:'Notizia',url_fonte:'https://example.org/notizia',fonte:'Fonte',posizione_sito:'home_normale'};
 assert.notEqual(state.publicState([],[],today).signature,state.publicState([],[n],today).signature);
 assert.equal(state.publicState([],[n],today).signature,state.publicState([],[{...n,stato:'pubblicata'}],today).signature);
});
test('lettura Airtable usa solo GET; duplicati bloccano e nuovi record restano bozza',async()=>{
 const inventory=[{name:'uno.json',slug:'uno',item:article('uno')}];
 let calls=0;
 const api=async(endpoint,method)=>{calls++;assert.equal(method,undefined);assert.match(endpoint,/pageSize=100/);return {records:[{fields:{id_cms:'uno.json',stato:'pubblica',data_pubblicazione:'2026-10-24'}}]};};
 const rows=await state.readArticles(api,inventory,today);assert.equal(rows[0].visible,true);assert.equal(calls,1);
 const draft=await state.readArticles(async()=>({records:[]}),inventory,today);assert.equal(draft[0].visible,false);
 await assert.rejects(state.readArticles(async()=>({records:[{fields:{id_cms:'uno.json'}},{fields:{id_cms:'uno.json'}}]}),inventory,today),/duplicato/);
});
test('orologio italiano: mezzanotte, ora legale e solare senza dipendere dal fuso del dispositivo',()=>{
 const {format}=require('../preview/home-dinamica/clock');
 assert.equal(format(new Date('2026-07-01T22:30:00Z')).clock,'00:30');
 assert.match(format(new Date('2026-07-01T22:30:00Z')).date,/2 luglio 2026/);
 assert.equal(format(new Date('2026-10-25T00:30:00Z')).clock,'02:30');
 assert.equal(format(new Date('2026-10-25T01:30:00Z')).clock,'02:30');
 assert.equal(format(new Date('2026-12-01T12:00:00Z')).clock,'13:00');
});
test('renderer produzione isolato: snapshot, privacy, dipendenze, copertina e ripetibilita',async()=>{
 const editorial=require('./articles-editorial'),snapshot={generatedAt:new Date().toISOString(),articles:{}};
 for(const a of editorial.inventory())snapshot.articles[a.name]={hash:a.hash,...editorial.decision(editorial.initialFields(a,true))};
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'coinsieme-home-build-'));
 const root=path.resolve(__dirname,'..'),before=fs.readFileSync(path.join(root,'index.html'),'utf8');
 try{
  const result=await require('./build-homepage').build({snapshot,news:[],outputDir:dir,writeIndex:false});
  assert.match(result.html,/<h1 id="titolo">Di quale aiuto hai bisogno\?<\/h1>/);
  assert.match(result.html,/HOME_PRIVACY_START/);assert.match(result.html,/data-iub-purposes="4"/);
  assert.match(result.html,/id="top-news-live-clock"/);assert.doesNotMatch(result.html,/noindex,nofollow/);
  assert.match(result.html,/href="\/assets\/home-dinamica\/community.css/);
  assert.equal(state.verify(result.html,result.state),true);
  assert.equal(state.verify(result.html.replace(result.state.signature,'0'.repeat(64)),result.state),false);
  for(const file of ['clock.js','navigation.js','style.css'])assert.ok(fs.existsSync(path.join(dir,file)));
  const second=await require('./build-homepage').build({snapshot,news:[],outputDir:dir,sourceHtml:result.html,writeIndex:false});
  assert.equal(second.state.signature,result.state.signature);
  assert.equal((second.html.match(/HOME_PRIVACY_START/g)||[]).length,1);
  assert.equal(fs.readFileSync(path.join(root,'index.html'),'utf8'),before);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('spalla riservata al gruppo secondario anche senza apertura',()=>{
 const side=article('secondario',{posizione_home:'spalla',rilevanza_home:'solo_archivio'});
 const lead=article('apertura',{rilevanza_home:'principale'});
 for(const [items,expected] of [[[side],undefined],[[side,lead],'apertura'],[[side,{...lead,visible:false}],undefined]]){
  const selection=state.publicState(items,[],'2026-10-25').selection;
  assert.equal(selection.cover?.id,expected);
  assert.equal(selection.articles[0].id,'secondario');
 }
});

test('Rotazione indipendente per data portale, fonte precedente, archivio e futura',()=>{
 const keys=['rassegna','notizie_utili','domotica_innovazione'];
 const rows=keys.flatMap(sezione=>[1,2,3].map(i=>news(sezione+i,{sezione,data_pubblicazione:'2026-11-1'+i,data_fonte:'2026-11-10',posizione_sito:'home_evidenza'})));
 const pick=n=>state.publicState([article('cover')],n,'2026-11-16').selection.news;
 const group=(n,k)=>pick(n).filter(x=>x.sezione===k).map(x=>x.id);
 for(const k of keys){
  const next=[...rows,news('new',{sezione:k,data_fonte:'2026-09-15',posizione_sito:'solo_rassegna'}),news('future',{sezione:k,data_pubblicazione:'2026-11-17'}),news('skip',{sezione:k,posizione_sito:'solo_archivio'}),news('draft',{sezione:k,stato:'bozza'})];
  for(const j of keys)assert.deepEqual(group(next,j),j===k?['new',k+3,k+2]:group(rows,j));
  assert.deepEqual(group([...next,news('same',{sezione:k})],k),['same','new',k+3]);
 }
});

test('Apertura ore 09 Roma e riallineamento delle colonne senza nuovi ID',t=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'columns-'));
 t.after(()=>fs.rmSync(d,{recursive:true,force:true}));
 const sections=require('./news-sections'),inc=require('./incremental-news');
 const items=['a','b','c','d'].map(id=>news(id,{posizione_sito:'solo_rassegna'}));
 const archive=items.map(n=>sections.archiveCard({id:n.id,title:n.id,source:'Fonte',href:n.url_fonte,sourceUrl:n.url_fonte,group:'rassegna',date:n.data_fonte})).join('');
 fs.writeFileSync(d+'/rassegna.html',archive);
 const model=sections.model(archive,d,items);
 for(const [time,id] of [['07:59:59','prima'],['08:00:00','dopo']]){
 const f=require('./articles-editorial').decision({stato:'pubblica',data_pubblicazione:'2026-11-16',programmato_il:'2026-11-16T08:00:00Z',rilevanza_home:'principale'},'2026-11-16',new Date('2026-11-16T'+time+'Z'));
 const current=state.publicState([article('prima'),article('dopo',f)],items,'2026-11-16');
 assert.equal(current.selection.cover.id,id);
 const head='<h1 id="titolo">Di quale aiuto hai bisogno?</h1><a href="/anteprima-sportello/#esplora-servizi"></a><meta name="coinsieme-public-state" content="'+current.signature+'">';
 const links=[current.selection.cover,...current.selection.articles].map(x=>'<a href="'+x.url+'"></a><time datetime="'+x.date+'"></time>').join('');
 fs.writeFileSync(d+'/index.html',sections.patchHome(head+links+'<section data-news-sections="v1"></section>',model,[]));
 let last;
 for(let i=0;i<2;i++){
 inc.add(d,items,[],current.selection.news,new Set());
 const h=fs.readFileSync(d+'/index.html','utf8');
 assert(state.verify(h,current));
 assert.deepEqual([...h.matchAll(/data-news-id="([^"]+)"/g)].map(m=>m[1]),['d','c','b']);
 if(last)assert.equal(h,last);last=h;
 assert.equal(fs.readFileSync(d+'/rassegna.html','utf8'),archive);
 }
 }
});
