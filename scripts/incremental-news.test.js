'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const s=require('./news-sections'),{add}=require('./incremental-news');
test('Inserimento variabile preserva 104, immagine non referenziata e retry',t=>{
 const d=fs.mkdtempSync(path.join(require('os').tmpdir(),'test-incr-'));
 t.after(()=>fs.rmSync(d,{recursive:true,force:true}));
 const put=(k,v)=>{fs.mkdirSync(path.dirname(d+'/'+k),{recursive:true});fs.writeFileSync(d+'/'+k,v)};
 const article={id:'104',title:'Guida 104',summary:'Documenti',source:'PMI',sourceUrl:'https://example.org/104',href:'https://example.org/104',group:'rassegna',date:'2026-11-25',portalDate:'2026-12-13'};
 const old=s.archiveCard(article),att='rassegna/attualita/index.html',image='assets/news/source-cache/55922960203fe30ef329103b.jpeg';
 put(att,old);put(image,'jpeg');
 const item=require('./cura23/input.json')[2],id=item.notizie[0];
 const v={...article,id:item.id,href:'/rassegna/'+id+'.html',title:item.titolo_editoriale,sourceUrl:item.url_fonte,group:'domotica-e-innovazione'};
 const tech='rassegna/domotica-e-innovazione/index.html';
 put(tech,s.archiveCard({...article,group:v.group}));
 put('rassegna.html',s.archiveCard(v)+old);
 put('index.html',s.patchHome('<html><head></head><body><section data-news-sections="v1"></section></body></html>',[article],[]));
 const read=k=>fs.readFileSync(d+'/'+k,'utf8');
 let last;
 for(let i=0;i<2;i++){
  add(d,[item],[id],[{url:item.url_fonte}],new Set());
  assert.equal(read(att),old);assert.equal(read(image),'jpeg');assert(read('rassegna.html').includes(old));
  assert.equal(s.model(read(tech),d,[item]).filter(x=>x.recordId===id).length,1);
  const values=[tech,'index.html','rassegna.html'].map(read);
  if(last)assert.deepEqual(values,last);last=values;
 }
});
test('Domotica presente solo in categoria, ordine della selezione anche a coda vuota',t=>{
 const d=fs.mkdtempSync(path.join(require('os').tmpdir(),'test-only-tech-'));
 t.after(()=>fs.rmSync(d,{recursive:true,force:true}));
 fs.mkdirSync(d+'/rassegna/domotica-e-innovazione',{recursive:true});
 const items=require('../content/rassegna/notizie-esterne.json').filter(x=>['rechyWHOnxcOEpr1W','recXUxZBgQeUfMBo3'].includes(x.notizie?.[0]));
 assert.equal(items.length,2);
 const tech='rassegna/domotica-e-innovazione/index.html';
 const put=(k,v)=>fs.writeFileSync(d+'/'+k,v);
 const archive=items.map(x=>{
  const name='rassegna/'+x.notizie[0]+'.html',v=require('./preserve-domotica').view(name,items);
  const card=s.archiveCard(v);put(name,card);return card;
 }).join('');
 put(tech,archive);put('rassegna.html',s.archiveCard({id:'altro',title:'Altro',href:'https://example.org/',sourceUrl:'https://example.org/',group:'rassegna'}));put('index.html',s.patchHome('<section data-news-sections="v1"></section>',[],[]));
 const selected=require('./homepage-state').publicState([{slug:'test',title:'Test',date:'2026-12-23',rilevanza_home:'principale'}],items,'2026-12-24').selection.news;
 for(let i=0;i<2;i++){
 add(d,items,[],selected,new Set());
 assert.deepEqual([...fs.readFileSync(d+'/index.html','utf8').matchAll(/data-news-id="([^"]+)"/g)].map(m=>m[1]),items.map(x=>x.id).reverse());
 assert.equal(fs.readFileSync(d+'/'+tech,'utf8'),archive);
 }
 put(tech,archive+archive);assert.throws(()=>add(d,items,[],selected,new Set()));
});
