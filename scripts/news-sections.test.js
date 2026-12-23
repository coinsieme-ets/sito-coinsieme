'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {authorization}=require('./news-image-rights'),{apply,model,parse,all,attrs}=require('./news-sections');
const {card}=require('./news-cards');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const registry=rows=>({version:1,policy:'deny-unless-documented',authorizations:rows});
function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'coinsieme-news-rights-'));
 const write=(name,body)=>{const file=path.join(root,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,body);};
 const records=['rassegna','notizie_utili','domotica_innovazione'].map((sezione,i)=>({id:'news-'+i,sezione,notizie:['rec'+String(i).repeat(14)],titolo_editoriale:['Lavoro e inclusione','Legge 104 e documenti','Robotica nella casa'][i],sintesi_editoriale:'Sintesi originale '+i,fonte:'Fonte '+i,url_fonte:'https://example.org/news-'+i,data_fonte:'2026-12-15',data_pubblicazione:'2026-12-17'}));
 const archive=[];
 for(const [i,n] of records.entries()){
  const image='/assets/news/generated/'+String(i).repeat(24)+'.jpg';write(image.slice(1),'bytes-'+i);
  const href='/rassegna/'+n.notizie[0]+'.html';
  archive.push(`<article class="rassegna-card"><img src="${image}"><h2><a href="${href}">${n.titolo_editoriale}</a></h2><p>${n.sintesi_editoriale}</p><p>Fonte: ${n.fonte}</p></article>`);
  write(href.slice(1),`<html><head><link rel="canonical" href="https://www.coinsieme.it${href}"><meta property="og:image" content="${image}"></head><body><main><article><h1><a href="${n.url_fonte}">${n.titolo_editoriale}</a></h1><img src="${image}"><p>Pubblicazione <time datetime="2026-12-17">17 dicembre</time> · Fonte <time datetime="2026-12-15">15 dicembre</time></p><p style="font-size:1.15rem">${n.sintesi_editoriale}</p><p>Fonte: ${n.fonte}</p><a href="${n.url_fonte}">Leggi la fonte originale</a></article></main></body></html>`);
 }
 write('rassegna.html','<html><head><link rel="canonical" href="https://www.coinsieme.it/rassegna.html"></head><body><main><h1>Rassegna stampa</h1><p>Introduzione</p>'+archive.join('')+'</main></body></html>');
 write('index.html','<html><head><meta name="coinsieme-public-state" content="'+'a'.repeat(64)+'"></head><body><header>INVARIATO</header><main><h1>Di quale aiuto hai bisogno?</h1><article class="cover"><h2>Articolo principale invariato</h2><img src="/assets/articolo.jpg"></article><div class="updates-grid"><div class="articles-column">Approfondimenti invariati</div><div class="news-column"><ul class="news-list"></ul></div></div><section class="contribute-callout">Partecipa</section></main><footer>PRIVACY INVARIATA</footer></body></html>');
 write('assets/articolo.jpg','foto con autorizzazione gia confermata, fuori perimetro');
 write('casa-che-si-prende-cura/index.html','CASA INVARIATA');write('robots.txt','ROBOTS INVARIATO');
 return {root,records,read:n=>fs.readFileSync(path.join(root,n),'utf8')};
}
test('assenza di prove non autorizza una foto, neanche se associata o con credito',()=>{assert.equal(authorization('https://source.example',os.tmpdir(),registry([])),null);assert.throws(()=>authorization('x',os.tmpdir(),registry([{source:'x',credit:'Fonte citata'}])),/incompleta/);});
test('autorizzazione documentata vincolata al file esatto e alla scadenza',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'coinsieme-photo-grant-'));fs.mkdirSync(path.join(root,'assets'));fs.writeFileSync(path.join(root,'assets/photo.jpg'),'photo');
 const grant={source:'https://source.example',path:'/assets/photo.jpg',sha256:hash('photo'),basis:'permission',credit:'Autore della foto',evidenceReference:'autorizzazione privata ID 123',reviewedBy:'Presidenza',reviewedAt:'2026-12-17'};
 assert.equal(authorization(grant.source,root,registry([grant])).path,grant.path);
 assert.equal(authorization(grant.source,root,registry([{...grant,expiresAt:'2000-01-01'}])),null);
 assert.throws(()=>authorization(grant.source,root,registry([{...grant,basis:'license'}])),/licenza/);
 fs.writeFileSync(path.join(root,'assets/photo.jpg'),'changed');assert.throws(()=>authorization(grant.source,root,registry([grant])),/diversa/);
});
test('tre sezioni e archivi condivisi, senza perdita di titoli, sintesi, fonti o ID',()=>{
 const f=fixture(),before=f.read('index.html');const result=apply(f.root,{dataset:f.records});
 assert.equal(result.records,3);assert.equal(result.photos,0);assert.equal(result.graphics,3);
 const home=f.read('index.html');assert.ok(home.includes('data-news-sections="v1"'));
 assert.equal((home.match(/class="info-column"/g)||[]).length,3);
 for(const n of f.records){for(const value of [n.titolo_editoriale,n.sintesi_editoriale,n.fonte,n.url_fonte])assert.ok(home.includes(value));assert.ok(f.read('rassegna/'+n.notizie[0]+'.html').includes(n.sintesi_editoriale));}
 for(const url of result.archives){const html=f.read(url.slice(1)+'index.html');assert.ok(html.includes('rel="canonical" href="https://www.coinsieme.it'+url+'"'));assert.doesNotMatch(html,/noindex/);}
 assert.ok(before.includes('<header>INVARIATO</header>'));assert.ok(home.includes('<header>INVARIATO</header>'));assert.ok(home.includes('PRIVACY INVARIATA'));assert.ok(home.includes('<article class="cover"><h2>Articolo principale invariato</h2><img src="/assets/articolo.jpg"></article>'));
 assert.equal(f.read('casa-che-si-prende-cura/index.html'),'CASA INVARIATA');assert.equal(f.read('robots.txt'),'ROBOTS INVARIATO');
});
test('foto prive di permesso rimosse anche dalle pagine gia online, dai metadati e dagli asset orfani',()=>{
 const f=fixture(),result=apply(f.root,{dataset:f.records});assert.equal(result.removedImages.length,3);
 for(const n of f.records){const html=f.read('rassegna/'+n.notizie[0]+'.html');assert.doesNotMatch(html,/<img|og:image/);assert.match(html,/info-topic-icon/);assert.ok(html.includes('rel="canonical"'));assert.ok(html.includes(n.url_fonte));}
 assert.ok(fs.existsSync(path.join(f.root,'assets/articolo.jpg')));
});
test('risorsa condivisa fuori dalle news non eliminata indiscriminatamente',()=>{
 const f=fixture(),image='assets/news/generated/'+'0'.repeat(24)+'.jpg';fs.writeFileSync(path.join(f.root,'altra-pagina.html'),'<img src="/'+image+'">');const result=apply(f.root,{dataset:f.records});assert.ok(fs.existsSync(path.join(f.root,image)));assert.equal(result.removedImages.length,2);
});
test('ripetizione automatica idempotente: nessuna duplicazione o ricomparsa delle immagini',()=>{
 const f=fixture();apply(f.root,{dataset:f.records});const before=f.read('index.html'),archive=f.read('rassegna.html');const result=apply(f.root,{dataset:f.records});assert.equal(f.read('index.html'),before);assert.equal(f.read('rassegna.html'),archive);assert.equal(result.changed.length,0);assert.equal(model(archive,f.root,f.records).length,3);
});
test('il colore distingue la sezione ma tema e icona rimangono testuali e accessibili',()=>{for(const group of ['rassegna','news-utili','domotica-e-innovazione']){const html=card({id:'x',title:'Legge 104',href:'/rassegna/example.html',sourceUrl:'https://source.example',source:'Fonte',group});assert.ok(html.includes('data-section="'+group+'"'));assert.ok(html.includes('data-topic-icon="FileCheck"'));assert.ok(html.includes('aria-label="Apri: Legge 104"'));assert.ok(html.includes('aria-hidden="true" focusable="false"'));}});
test('il validatore blocca la ricomparsa di una foto non autorizzata',()=>{const f=fixture();apply(f.root,{dataset:f.records});const check=require('./check-news-rights').verify;assert.equal(check(f.root).unverifiedImages,0);const name='rassegna/'+f.records[0].notizie[0]+'.html',file=path.join(f.root,name);fs.writeFileSync(file,f.read(name).replace('</article>','<img src="/assets/immagine-non-autorizzata.jpg"></article>'));assert.throws(()=>check(f.root),/priva di autorizzazione/);});
test('una vecchia associazione nel CMS privato non mantiene pubblica una foto senza permesso',()=>{const f=fixture();fs.mkdirSync(path.join(f.root,'content'));fs.writeFileSync(path.join(f.root,'content','old-image-cache.json'),JSON.stringify({local:'/assets/news/generated/'+'0'.repeat(24)+'.jpg'}));const result=apply(f.root,{dataset:f.records});assert.equal(result.removedImages.length,3);});

test('ripristino documentato da tema e icona: stessa copertina su home, archivio e pagina, crediti e idempotenza',()=>{
 const f=fixture();apply(f.root,{dataset:f.records});
 const grant=require('../content/rassegna/image-rights.json').authorizations[0];assert.ok(grant,'Registro Superando richiesto');
 const destination=path.join(f.root,grant.path.slice(1));fs.mkdirSync(path.dirname(destination),{recursive:true});fs.copyFileSync(path.join(__dirname,'..',grant.path.slice(1)),destination);
 f.records[0].url_fonte=grant.source;
 const fixturePage=path.join(f.root,'rassegna',f.records[0].notizie[0]+'.html');fs.writeFileSync(fixturePage,fs.readFileSync(fixturePage,'utf8').replaceAll('https://example.org/news-0',grant.source));
 const result=apply(f.root,{dataset:f.records});assert.equal(result.photos,1);assert.equal(result.graphics,2);
 for(const name of ['index.html','rassegna.html','rassegna/attualita/index.html','rassegna/'+f.records[0].notizie[0]+'.html']){
  const html=f.read(name);assert.ok(html.includes(grant.path),name);assert.ok(html.includes('Immagine: Superando.it'),name);
 }
 const page=f.read('rassegna/'+f.records[0].notizie[0]+'.html');assert.match(page,/class="news-page-cover"/);assert.doesNotMatch(page,/class="news-page-graphic"/);
 assert.ok(require('./check-news-rights').verify(f.root).authorizedImages>=4);
 assert.ok(page.includes('content="https://www.coinsieme.it'+grant.path+'"'));assert.ok(page.includes(f.records[0].sintesi_editoriale));
 assert.ok(f.read('rassegna/'+f.records[1].notizie[0]+'.html').includes('info-topic-icon'));
 const before=f.read('index.html');const again=apply(f.root,{dataset:f.records});assert.equal(f.read('index.html'),before);assert.equal(again.changed.length,0);
});

test('copertina con licenza di terzi verificata: attribuzione, licenza e immagine originale senza duplicazioni',()=>{
 const f=fixture();apply(f.root,{dataset:f.records});
 const grant=require('../content/rassegna/image-rights.json').authorizations.find(x=>x.basis==='license');assert.ok(grant);
 const destination=path.join(f.root,grant.path.slice(1));fs.mkdirSync(path.dirname(destination),{recursive:true});fs.copyFileSync(path.join(__dirname,'..',grant.path.slice(1)),destination);
 const page=path.join(f.root,'rassegna',f.records[0].notizie[0]+'.html');fs.writeFileSync(page,fs.readFileSync(page,'utf8').replaceAll(f.records[0].url_fonte,grant.source));f.records[0].url_fonte=grant.source;
 apply(f.root,{dataset:f.records});
 for(const name of ['index.html','rassegna.html','rassegna/'+f.records[0].notizie[0]+'.html']){const html=f.read(name);assert.ok(html.includes('Luis García'));assert.ok(html.includes('href="'+grant.licenseUrl+'"'));assert.ok(html.includes('href="'+grant.originalImage+'"'));assert.ok(html.includes('Ridimensionata senza ritagli'));}
 assert.ok(require('./check-news-rights').verify(f.root).authorizedImages>=4);
 assert.equal(apply(f.root,{dataset:f.records}).changed.length,0);
});

test('homepage: massimo tre per ciascuna sezione anche con quattro preferite, senza modificare gli archivi',()=>{
 const f=fixture(),before=f.read('rassegna.html'),rows=[];
 for(const group of ['rassegna','news-utili','domotica-e-innovazione'])for(let i=0;i<4;i++)rows.push({id:group+'-'+i,title:'Notizia '+i,summary:'Sintesi',group,href:'/rassegna/'+group+'-'+i+'.html',sourceUrl:'https://example.org/'+group+'-'+i,source:'Fonte',date:'2026-12-17'});
 const home=require('./news-sections').patchHome(f.read('index.html'),rows,rows.map(x=>({url:x.sourceUrl})));
 const columns=all(parse(home),n=>(attrs(n).class||'').split(' ').includes('info-column'));assert.equal(columns.length,3);
 for(const column of columns){const stories=all(column,n=>(attrs(n).class||'').split(' ').includes('info-story'));assert.equal(stories.length,3);assert.ok(stories.every(n=>!attrs(n)['data-news-id'].endsWith('-3')));}
 assert.equal(f.read('rassegna.html'),before);
});
test('Domotica 23: conservazione, retry e arresto su divergenza',t=>{
 const keep=require('./preserve-domotica'),sections=require('./news-sections');
 const {root,records,read}=fixture(),base=root+'-base';
 t.after(()=>{for(const p of [root,base])fs.rmSync(p,{recursive:true,force:true});});
 const index='rassegna/domotica-e-innovazione/index.html';
 apply(root,{dataset:records});
 const items=require('../content/rassegna/notizie-esterne.json').filter(n=>['hdblog-680956-google-home-gemini','immobiliare-609841-cyber-resilience-act-domotica'].includes(n.id));
 assert.equal(items.length,2);
 const dataset=[...records,...items],cards=[];
 for(const item of items){
  const id=item.notizie[0],key='rassegna/'+id+'.html';
  const row={id,fields:{...item,stato:'approvata'}};
  assert.deepEqual(keep.editorial(row,item).fields,item);
  assert.equal(row.fields.stato,'approvata');
  assert.throws(()=>keep.editorial({id,fields:{...row.fields,fonte:'altra'}},item));
  row.fields.stato='archiviata';assert.equal(keep.editorial(row,item).fields.stato,'archiviata');
  const v=keep.view(key,dataset);
  fs.writeFileSync(path.join(root,key),sections.sanitizePage(require('./build-segnalazioni-pages').page(item,id),v,root));
  cards.push(sections.archiveCard(v));
 }
 const previous=read(index).replace('<article',()=>cards.join('\n')+'\n<article');
 fs.writeFileSync(path.join(root,index),previous);
 fs.cpSync(root,base,{recursive:true});
 for(let i=0;i<2;i++){
  apply(root,{dataset});keep.retain(base,root,dataset);
  assert.equal(read(index),previous);
  for(const item of items)assert(!read('rassegna.html').includes(item.notizie[0]));
 }
 fs.appendFileSync(path.join(root,index),cards[0]);assert.throws(()=>keep.retain(base,root,dataset));
});
