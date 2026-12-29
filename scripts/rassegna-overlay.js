'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const seg=require('./publish-segnalazioni');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
function imageItems(items,manifest){
 if(!Array.isArray(manifest.items)||!Array.isArray(manifest.news))throw Error('Manifest immagini mancante');
 const sources=new Set([...manifest.items,...manifest.news].map(x=>x.source));
 if([...sources].some(x=>!/^https:\/\//.test(x)))throw Error('Fonte immagini non valida');
 return items.filter(x=>sources.has(require('./verify-publication').sourceUrl(x.url_fonte)));
}
function unique(html,pattern,label){
 const matches=[...html.matchAll(pattern)];
 if(matches.length!==1)throw Error('Struttura non univoca: '+label);
 return matches[0][0];
}
const list=html=>unique(html,/<ul class="news-list">[\s\S]*?<\/ul>/g,'notizie home');
const meta=html=>unique(html,/<meta name="coinsieme-public-state" content="[a-f0-9]{64}">/g,'stato editoriale');
function patchHome(before,generated,state){
 const result=before.replace(list(before),list(generated)).replace(meta(before),meta(generated));
 if(!require('./homepage-state').verify(result,state))throw Error('Selezione articoli cambiata: necessario rilascio editoriale completo');
 if(result.replace(list(result),'NEWS').replace(meta(result),'STATE')!==before.replace(list(before),'NEWS').replace(meta(before),'STATE'))throw Error('Homepage alterata fuori dalla rassegna');
 return result;
}
function cards(html){return [...html.matchAll(/<article class="rassegna-card"[^>]*>[\s\S]*?<\/article>/g)].map(m=>m[0]);}
function patchArchive(before,generated,ids,withdrawn=[]){
 let result=before;const additions=[];
 for(const id of withdrawn){
  if(!/^rec[a-zA-Z0-9]{14}$/.test(id))throw Error('ID ritiro non valido');
  for(const old of cards(result).filter(c=>c.includes('href="/rassegna/'+id+'.html"')))result=result.replace(old,'');
 }
 for(const id of ids){
  if(!/^rec[a-zA-Z0-9]{14}$/.test(id))throw Error('ID non valido');
  const marker='/rassegna/'+id+'.html';
  const next=cards(generated).filter(c=>c.includes('href="'+marker+'"'));
  const old=cards(result).filter(c=>c.includes('href="'+marker+'"'));
  if(next.length!==1||old.length>1)throw Error('Scheda archivio mancante o duplicata: '+id);
  if(old.length)result=result.replace(old[0],next[0]);else additions.push(next[0]);
 }
 if(additions.length){
  const intro=unique(result,/<h1>Rassegna stampa<\/h1><p>[\s\S]*?<\/p>/g,'introduzione archivio');
  result=result.replace(intro,intro+additions.join('\n'));
 }
 return result;
}
function assemble(base,generated,output,manifest,dataset=[],scheduled=[],snapshot=null){
 if(fs.existsSync(output))throw Error('Destinazione overlay gia esistente');
 fs.cpSync(base,output,{recursive:true});
 const read=(root,n)=>fs.readFileSync(path.join(root,n),'utf8');
 const allowed=new Set(['index.html','rassegna.html']);
 const rows=[...(manifest.items||[]),...(manifest.news||[])];
 const ids=[];
 // The deployed package can contain a release missing from the source dataset.
 const seen=new Map();
 const {sourceUrl}=require('./verify-publication');
 for(const row of manifest.news||[]){
  const source=sourceUrl(row.source);
  if(!source||seen.has(source))throw Error('Fonte news non univoca nel pacchetto');
  seen.set(source,row.recordId);
 }
 if(seen.size)for(const name of fs.readdirSync(path.join(base,'rassegna'))){
  if(!/^rec[A-Za-z0-9]{14}\.html$/.test(name))continue;
  for(const link of read(base,'rassegna/'+name).matchAll(/\bhref=["']([^"']+)["']/gi)){
   const owner=seen.get(sourceUrl(link[1]));
   if(owner&&name!==owner+'.html')throw Error('Fonte già online con altro identificativo');
  }
 }
 for(const row of rows){
  const url=new URL(row.publicUrl);
  if(url.origin!=='https://www.coinsieme.it')throw Error('Pagina pubblica esterna non supportata dal rilascio mirato');
  const name='rassegna/'+row.recordId+'.html';
  if(url.pathname!=='/'+name)throw Error('Percorso news inatteso');
  const html=read(generated,name);
  if(!seg.verifyPage(html,row))throw Error('Pagina non verificata: '+row.recordId);
  ids.push(row.recordId);allowed.add(name);
  fs.mkdirSync(path.join(output,'rassegna'),{recursive:true});
  fs.writeFileSync(path.join(output,name),html);
  for(const m of html.matchAll(/<img\b[^>]*src="(\/[^"]+)"/g)){
   const asset=m[1].slice(1);
   if(fs.existsSync(path.join(base,asset)))continue;
   if(!/^assets\/news\/generated\/[a-f0-9]+\.(?:png|jpe?g|webp)$/.test(asset))throw Error('Nuova dipendenza non consentita: '+asset);
   fs.mkdirSync(path.dirname(path.join(output,asset)),{recursive:true});
   fs.copyFileSync(path.join(generated,asset),path.join(output,asset));allowed.add(asset);
  }
 }
 const withdrawn=[];
 for(const item of dataset.filter(x=>!require('./news-editorial-guard').canPublish(x))){
  for(const id of [...new Set([...(item.notizie||[]),...(item.segnalazioni||[])])]){
   if(!/^rec[a-zA-Z0-9]{14}$/.test(id))throw Error('ID ritiro non valido');
   const name='rassegna/'+id+'.html';
   if(!fs.existsSync(path.join(base,name)))continue;
   const tombstone=read(generated,name);
   if(!tombstone.includes('name="robots" content="noindex,follow"')||!tombstone.includes('<h1>Segnalazione in verifica editoriale</h1>'))throw Error('Ritiro non sicuro: '+id);
   if(fs.readFileSync(path.join(base,name)).equals(fs.readFileSync(path.join(generated,name))))continue;
   allowed.add(name);withdrawn.push(id);fs.writeFileSync(path.join(output,name),tombstone);
  }
 }
 const prior=require('./comitati-release').insert(read(base,'index.html'),generated,output,allowed,manifest.dynamicHome);
 const opening=require('./scheduled-opening').insert(prior,generated,output,allowed,manifest.dynamicHome.selection,snapshot,new Date());
 const initial=require('./scheduled-shoulder').insert(opening,generated,output,allowed,manifest.dynamicHome.selection ,scheduled);
 const modern=require('./news-sections').newsBand(read(generated,'index.html'))||require('./news-sections').newsBand(initial);
 const plan=manifest.manualNews;
 if(plan){
  if(rows.length!==1||ids.length!==1||withdrawn.length||!modern||snapshot||scheduled.length||fs.existsSync(path.join(base,'articoli',plan.slug,'index.html')))throw Error('Transizione manuale incoerente');
 }
 const home=modern?initial.replace(meta(initial),plan?require('./manual-news').metadata(plan,initial,meta(read(generated,'index.html')),manifest.dynamicHome):require('./rassegna-opening').metadata(initial,meta(read(generated,'index.html')),manifest.dynamicHome)):patchHome(initial,read(generated,'index.html'),manifest.dynamicHome);
 fs.writeFileSync(path.join(output,'index.html'),home);
 require('./home-image-dependencies').repair(generated,output,allowed,manifest.dynamicHome.selection);
 fs.writeFileSync(path.join(output,'rassegna.html'),patchArchive(read(base,'rassegna.html'),read(generated,'rassegna.html'),ids,withdrawn));
 if(modern){
  const registry=require('../content/rassegna/image-rights.json');
  for(const row of registry.authorizations){
   const grant=require('./news-image-rights').authorization(row.source,generated);
   if(!grant)continue;
   const asset=grant.path.slice(1),target=path.join(output,asset);
   if(fs.existsSync(target)){if(digest(fs.readFileSync(target))!==grant.sha256)throw Error('Collisione asset autorizzato');continue;}
   fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(generated,asset),target);allowed.add(asset);
  }
  if(withdrawn.length)throw Error('Ritiro da verificare separatamente');
  require('./incremental-news').add(output,dataset,ids,manifest.dynamicHome.selection.news,allowed);
  require('./preserve-domotica').retain(base,output,dataset);
  require('./home-layout').apply(output,allowed);
  require('./check-news-rights').verify(output);
  if(plan)require('./manual-news').invariant(read(base,'index.html'),read(output,'index.html'),plan.column);
  if(!require('./homepage-state').verify(read(output,'index.html'),manifest.dynamicHome))throw Error('Homepage a tre sezioni incoerente con lo snapshot');
 }
 if(fs.existsSync(path.join(output,'sitemap.xml'))){
  const additions=[...allowed].filter(k=>!fs.existsSync(path.join(base,k))&&/^(?:articoli\/[a-z0-9-]+\/index\.html|rassegna\/rec[A-Za-z0-9]{14}\.html)$/.test(k));
  require('node:child_process').execFileSync(process.platform==='win32'?'python':'python3',[path.join(__dirname,'sitemap-public.py'),output,'--incremental',...additions]);
  allowed.add('sitemap.xml');
 }
 const inventory=root=>{
  const entries={};function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){
   const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else{
    if(!e.isFile())throw Error('File speciale nel pacchetto');entries[path.relative(root,p).split(path.sep).join('/')]=digest(fs.readFileSync(p));
   }
  }}walk(root);return entries;
 };
 const before=inventory(base),after=inventory(output);
 const removed=Object.keys(before).filter(n=>!after[n]);
 const changed=Object.keys(after).filter(n=>before[n]!==after[n]);
 if(removed.some(n=>!modern||!allowed.has(n)||!/^assets\/news\/(?:generated|source-cache)\/[a-f0-9]+\.(?:png|jpe?g|webp)$/i.test(n))||changed.some(n=>!allowed.has(n)))throw Error('Differenze fuori perimetro');
 if(plan){
  const page='rassegna/'+ids[0]+'.html';
  const scope=new Set(['index.html','rassegna.html','sitemap.xml',require('./incremental-news').indexFor(plan.column),page]);
  if(removed.length||before[page]||!after[page]||changed.some(k=>!scope.has(k)&&
    (before[k]||!/^assets\/news\/generated\/[a-f0-9]+\.(?:png|jpe?g|webp)$/.test(k))))
   throw Error('Cambiamento estraneo alla singola notizia');
 }
 return {before,after,changed,added:changed.filter(n=>!before[n]),removed,unchanged:Object.keys(before).filter(n=>before[n]===after[n]).length};
}
module.exports={patchHome,patchArchive,assemble,imageItems};
if(require.main===module){
 const [base,generated,output,receipt]=process.argv.slice(2);
 const manifest=JSON.parse(fs.readFileSync('scratch/publication-manifest.json','utf8'));
 const scheduled=process.env.GITHUB_EVENT_NAME==='schedule'||require('./recovery-shoulder').automatic(manifest)
  ?require('./scheduled-shoulder').pending(require('./articles-editorial').readSnapshot(),manifest.dynamicHome.selection,new Date(),name=>fs.existsSync(path.join(base,name))):[];
 const result=assemble(base,generated,output,manifest,JSON.parse(fs.readFileSync('content/rassegna/notizie-esterne.json','utf8')),scheduled,process.env.GITHUB_EVENT_NAME==='schedule'?require('./articles-editorial').readSnapshot():null);
 fs.writeFileSync(receipt,JSON.stringify(result,null,2));
 console.log(JSON.stringify({changed:result.changed,added:result.added,removed:result.removed,unchanged:result.unchanged}));
}
