'use strict';
// A scheduled article is separate from the news list. Never copy the global build.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const digest=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const slots=new Map([
 ['2026-12-17','0e0b148e6af9f06aeba35c48031a4df70c50c63081037e3fe8c425297cf4e17c'],
 ['2026-12-19','24bfb0635d15054871792a2ef6236cfc131f8ae47e623420fcefd401b29891e4']
]);
function pending(snapshot,selection,now,exists,dates=slots){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 return Object.entries(snapshot.articles).flatMap(([name,f])=>{
  if(f.date>today||!f.visible)return [];
  if(!dates.has(f.date)){
   const slug=name.replace(/\.json$/,''),n=selection.articles.findIndex(x=>x.id===slug);
   if(n<0||selection.articles[n].prominence!=='spalla'||exists('articoli/'+slug+'/index.html'))return [];
   const x=selection.articles[n];
   assert.match(slug,/^[a-z0-9]+(-[a-z0-9]+)*$/);
   assert.equal(name,slug+'.json');
   assert.match(f.recordId,/^rec[A-Za-z0-9]{14}$/);
   assert.match(f.hash,/^[a-f0-9]{64}$/);
   assert.equal(f.rilevanza_home,'solo_archivio');
   assert(x.date===f.date&&x.url==='/articoli/'+slug+'/'&&x.kind==='article');
   if(!f.programmato_il||!require('./articles-editorial').decision({...f,data_pubblicazione:f.date},today,now).visible)return [];
   return [{slug,n,rotating:true}];
  }
  if(digest(f.recordId||'')!==dates.get(f.date))return [];
  if(Date.parse(f.programmato_il)!==Date.parse(f.date+'T08:00:00Z')||
     !require('./articles-editorial').decision({...f,data_pubblicazione:f.date},today,now).visible)return [];
  const slug=name.replace(/\.json$/,'');
  assert.ok(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug));
  if(exists('articoli/'+slug+'/index.html'))return [];
  const n=selection.articles.findIndex(x=>x.id===slug);
  assert.ok(n>=0&&selection.articles[n].prominence==='spalla'&&selection.articles[n].date===f.date);
  return [{slug,n}];
 }).sort((a,b)=>b.n-a.n);
}
function verifyByline(row,source){
 assert(typeof source==='string'&&source.trim().length>0,'Firma assente nello snapshot');
 const doc=require('./news-sections');
 const bylines=doc.all(doc.parse(row),x=>x.tagName==='p'&&x.attrs.some(a=>a.name==='class'&&a.value==='meta')&&x.childNodes.every(n=>n.nodeName==='#text'));
 assert.equal(bylines.length,1,'Firma assente o duplicata nella spalla');
 assert(bylines[0].childNodes.map(n=>n.value).join('')===source,'Firma della spalla diversa dallo snapshot');
}
function insert(home,generated,output,allowed,selection,items){
 const read=(dir,name)=>fs.readFileSync(path.join(dir,name),'utf8');
 const marker='<div class="articles-column"><h3>Le riflessioni di COINSIEME</h3>';
 const patternRow=/<article class="editorial-row">[\s\S]*?<\/article>/g;
 const incoming=new Map();
 for(const {slug,n,rotating} of items){
  const uri='/articoli/'+slug+'/',article=uri.slice(1)+'index.html',image='assets/editoriale/generated/'+slug+'.jpg';
  const archive=read(output,'articoli.html');
  assert.ok(!home.includes(uri)&&!archive.includes(uri)&&home.split(marker).length===2);
  assert.ok(selection.cover&&home.includes('data-cover="'+selection.cover.id+'"'));
  const page=read(generated,article);
  const selected=selection.articles[n];
  const files=[article];
  if(rotating){
   assert.equal(selected.id,slug);
   assert(page.includes('rel="canonical" href="https://www.coinsieme.it'+uri+'"'));
   assert(!/<meta[^>]*noindex/i.test(page));
   const doc=require('./news-sections'),nodes=doc.all(doc.parse(page),x=>x.tagName==='h1');
   assert.equal(nodes.length,1);
   const text=x=>x.value??(x.childNodes||[]).map(text).join('');
   assert.equal(text(nodes[0]).trim(),selected.title);
   if(selected.image){
    if(slug==='cup-del-lazio-una-nuova-speranza-per-1800-lavoratori'&&selected.image==='/assets/official_logo.png'){
     for(const dir of [generated,output])assert.equal(digest(fs.readFileSync(path.join(dir,selected.image.slice(1)))),'00ee3f7094ea09484c74459e0145a7cd83073353c4c2a80ad05f8ee883492df2');
     assert(page.includes(selected.image));
    }else{
    assert.equal(selected.image,'/'+image);
    assert(page.includes(image));
    files.push(image);
    }
   }
  }else{
   files.push(image);
   assert.ok(page.includes('Massimo Lorusso')&&page.includes(image)&&page.includes('rel="canonical" href="https://www.coinsieme.it'+uri+'"'));
  }
  const rows=[...read(generated,'index.html').matchAll(/<article class="editorial-row">[\s\S]*?<\/article>/g)].filter(m=>m[0].includes(uri));
  assert.equal(rows.length,1);
  const row=rotating?rows[0][0]:rows[0][0].replace(/<img [^>]*src="[^"]+"[^>]*>/,'<img src="/'+image+'" loading="lazy" alt="">');
  if(rotating){
   assert(row.includes('datetime="'+selected.date+'"'));
   verifyByline(row,selected.source);
   assert.equal(/<img\b/.test(row),!!selected.image);
  }else assert.ok(row.includes('/'+image));
  const pattern=/<a href="\/articoli\/[^"]+\/" class="archivio-card archivio-card-link"[^>]*data-title="([^"]+)"[\s\S]*?<\/a>/g;
  const cards=[...archive.matchAll(pattern)];
  const added=[...read(generated,'articoli.html').matchAll(pattern)].filter(m=>m[0].includes('"'+uri+'"'));
  assert.equal(added.length,1);
  const count='<span id="archivio-stats-count">'+cards.length+'</span>';
  assert.ok(cards.length&&archive.includes(count));
  const last=cards.at(-1);
  const pos=cards.find(m=>m[1].localeCompare(added[0][1],'it')>0)?.index??last.index+last[0].length;
  const updated=(archive.slice(0,pos)+added[0][0]+'\n'+archive.slice(pos)).replace(count,count.replace(String(cards.length),String(cards.length+1)));
  for(const name of files){
   const dest=path.join(output,name);
   fs.mkdirSync(path.dirname(dest),{recursive:true});
   fs.copyFileSync(path.join(generated,name),dest,fs.constants.COPYFILE_EXCL);
   allowed.add(name);
  }
  fs.writeFileSync(path.join(output,'articoli.html'),updated);
  allowed.add('articoli.html');
  incoming.set(uri,row);
 }
 if(!items.length)return home;
 const rows=[...home.matchAll(patternRow)];
 const start=home.indexOf(marker)+marker.length,old=rows.map(m=>m[0]).join('');
 assert.equal(home.slice(start,start+old.length),old);
 const chosen=selection.articles.map(x=>{
  const matches=rows.filter(m=>m[0].includes(x.url));
  if(incoming.has(x.url))return incoming.get(x.url);
  assert.equal(matches.length,1);
  return matches[0][0];
 });
 assert.equal(new Set(chosen).size,chosen.length);
 assert.equal(incoming.size,items.length);
 assert(chosen.length<=3&&chosen.length===Math.min(3,rows.length+items.length));
 return home.slice(0,start)+chosen.join('')+home.slice(start+old.length);
}
module.exports={pending,insert,verifyByline};
