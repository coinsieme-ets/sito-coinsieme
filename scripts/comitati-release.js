'use strict';
// Only the explicitly approved opening may cross the news-only boundary.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const slug='roma-est-comitati-di-quartiere',uri='/articoli/'+slug+'/';
function unique(text,re,label){const m=[...text.matchAll(re)];assert.equal(m.length,1,label);return m[0][0];}
function insert(home,generated,output,allowed,state){
 const read=(root,n)=>fs.readFileSync(path.join(root,n),'utf8');
 const selected=state.selection.cover;
 if(selected?.id!==slug||home.includes('data-cover="'+slug+'"'))return home;
 assert.equal(selected.kind,'article');assert.equal(selected.source,'Andrea Valenti');
 assert.equal(selected.date,'2026-12-16');assert.equal(selected.prominence,'principale');
 const previous=require('./silvia-feste-editoriale').slug;
 const cover=/<article\b[^>]*data-cover="[^"]+"[^>]*>[\s\S]*?<\/article>/g;
 const old=unique(home,cover,'apertura precedente univoca');
 assert.ok(old.includes('data-cover="'+previous+'"'),'base editoriale inattesa');
 const next=unique(read(generated,'index.html'),cover,'nuova apertura univoca');
 assert.ok(next.includes('data-cover="'+slug+'"')&&next.includes(uri));
 const article='articoli/'+slug+'/index.html',page=read(generated,article);
 assert.ok(page.includes('Andrea Valenti')&&page.includes('Ma a che servono i comitati di quartiere?'));
 assert.ok(page.includes('rel="canonical" href="https://www.coinsieme.it'+uri+'"'));
 assert.ok(!/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(page));
 function copy(name){
  assert.ok(!name.includes('..')&&!path.isAbsolute(name));
  const dest=path.join(output,name),source=path.join(generated,name);
  if(fs.existsSync(dest)){assert.deepEqual(fs.readFileSync(dest),fs.readFileSync(source),'dipendenza esistente alterata: '+name);return;}
  fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(source,dest,fs.constants.COPYFILE_EXCL);allowed.add(name);
 }
 copy(article);
 const imageKey=selected.image?require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(generated,selected.image.replace(/^\//,'')))).digest('hex').slice(0,16):'';
 for(const html of [page,next])for(const m of html.matchAll(/\b(?:src|srcset)="([^"]+)"/g))for(const value of m[1].split(',')){
  const url=new URL(value.trim().split(/\s+/)[0],'https://www.coinsieme.it'+uri);
  if(url.origin!=='https://www.coinsieme.it')continue;
  const n=url.pathname.slice(1);if(fs.existsSync(path.join(output,n)))continue;
  assert.ok(n==='assets/editoriale/generated/'+slug+'.jpg'||
   imageKey&&['480','1120'].some(w=>n==='assets/home-dinamica/media/'+imageKey+'-'+w+'.webp'),'dipendenza inattesa: '+n);copy(n);
 }
 const archive=read(output,'articoli.html');
 const pattern=/<a href="\/articoli\/[^"]+\/" class="archivio-card archivio-card-link"[^>]*data-title="([^"]+)"[\s\S]*?<\/a>/g;
 const cards=[...archive.matchAll(pattern)],addition=[...read(generated,'articoli.html').matchAll(pattern)].filter(m=>m[0].includes('"'+uri+'"'));
 assert.equal(addition.length,1);assert.ok(!archive.includes(uri));assert.ok(cards.length);
 const count='<span id="archivio-stats-count">'+cards.length+'</span>';assert.ok(archive.includes(count));
 const pos=cards.find(m=>m[1].localeCompare(addition[0][1],'it')>0)?.index??cards.at(-1).index+cards.at(-1)[0].length;
 fs.writeFileSync(path.join(output,'articoli.html'),(archive.slice(0,pos)+addition[0][0]+'\n'+archive.slice(pos)).replace(count,'<span id="archivio-stats-count">'+(cards.length+1)+'</span>'));allowed.add('articoli.html');
 const index='assets/home-dinamica/search-index.js',prefix='window.CoinsiemeSearchIndex = ';
 const parse=text=>{assert.ok(text.startsWith(prefix));return JSON.parse(text.slice(prefix.length).trim().replace(/;$/,''));};
 const entries=parse(read(output,index)),newEntries=parse(read(generated,index)).filter(x=>x.url===uri);
 assert.equal(newEntries.length,1);assert.ok(!entries.some(x=>x.url===uri));
 fs.writeFileSync(path.join(output,index),prefix+JSON.stringify([...entries,...newEntries])+';\n');allowed.add(index);
 const rows=/<div class="articles-column"><h3>Le riflessioni di COINSIEME<\/h3>[\s\S]*?(?=<div class="news-column">)/g;
 const oldRows=unique(home,rows,'colonna articoli precedente'),newRows=unique(read(generated,'index.html'),rows,'colonna articoli nuova');
 for(const item of state.selection.articles)assert.ok(fs.existsSync(path.join(output,item.url.slice(1),'index.html')),'articolo secondario assente');
 return home.replace(old,()=>next).replace(oldRows,()=>newRows);
}
module.exports={insert,slug};
