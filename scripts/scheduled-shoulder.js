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
  if(! dates.has(f.date)||digest(f.recordId||'')!==dates.get(f.date)||f.date>today||!f.visible)return [];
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
function insert(home,generated,output,allowed,selection,items){
 const read=(dir,name)=>fs.readFileSync(path.join(dir,name),'utf8');
 const marker='<div class="articles-column"><h3>Le riflessioni di COINSIEME</h3>';
 for(const {slug} of items){
  const uri='/articoli/'+slug+'/',article=uri.slice(1)+'index.html',image='assets/editoriale/generated/'+slug+'.jpg';
  const archive=read(output,'articoli.html');
  assert.ok(!home.includes(uri)&&!archive.includes(uri)&&home.split(marker).length===2);
  assert.ok(selection.cover.id===require('./silvia-feste-editoriale').slug&&home.includes('data-cover="'+selection.cover.id+'"'));
  const page=read(generated,article);
  assert.ok(page.includes('Massimo Lorusso')&&page.includes(image)&&page.includes('rel="canonical" href="https://www.coinsieme.it'+uri+'"'));
  const rows=[...read(generated,'index.html').matchAll(/<article class="editorial-row">[\s\S]*?<\/article>/g)].filter(m=>m[0].includes(uri));
  assert.equal(rows.length,1);
  const row=rows[0][0].replace(/<img [^>]*src="[^"]+"[^>]*>/,'<img src="/'+image+'" loading="lazy" alt="">');
  assert.ok(row.includes('/'+image));
  const pattern=/<a href="\/articoli\/[^"]+\/" class="archivio-card archivio-card-link"[^>]*data-title="([^"]+)"[\s\S]*?<\/a>/g;
  const cards=[...archive.matchAll(pattern)];
  const added=[...read(generated,'articoli.html').matchAll(pattern)].filter(m=>m[0].includes('"'+uri+'"'));
  assert.equal(added.length,1);
  const count='<span id="archivio-stats-count">'+cards.length+'</span>';
  assert.ok(cards.length&&archive.includes(count));
  const last=cards.at(-1);
  const pos=cards.find(m=>m[1].localeCompare(added[0][1],'it')>0)?.index??last.index+last[0].length;
  const updated=(archive.slice(0,pos)+added[0][0]+'\n'+archive.slice(pos)).replace(count,count.replace(String(cards.length),String(cards.length+1)));
  for(const name of [article,image]){
   const dest=path.join(output,name);
   fs.mkdirSync(path.dirname(dest),{recursive:true});
   fs.copyFileSync(path.join(generated,name),dest,fs.constants.COPYFILE_EXCL);
   allowed.add(name);
  }
  fs.writeFileSync(path.join(output,'articoli.html'),updated);
  allowed.add('articoli.html');
  home=home.replace(marker,()=>marker+row);
 }
 return home;
}
module.exports={pending,insert};
