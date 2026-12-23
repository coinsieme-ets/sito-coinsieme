'use strict';
const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto'),path=require('path');
const sections=require('./news-sections'),seg=require('./publish-segnalazioni');
const ids=['rechyWHOnxcOEpr1W','recXUxZBgQeUfMBo3'],dataset=require('../content/rassegna/notizie-esterne.json');
const dir='rassegna/domotica-e-innovazione/',file=dir+'index.html';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function inventory(root){
 const out={};
 for(const name of fs.readdirSync(root,{recursive:true})){
  const b=path.join(root,name),stat=fs.lstatSync(b);
  if(stat.isDirectory())continue;
  assert(stat.isFile());out[name]=hash(fs.readFileSync(b));
 }
 return out;
}
if(process.argv[2]==='assemble'){
 const tmp=process.env.RUNNER_TEMP,base=tmp+'/rassegna-base',site='_site';
 const receipt=JSON.parse(fs.readFileSync(tmp+'/rassegna-base.json'));
 assert.equal(receipt.artifact,17557210232);
 assert.equal(receipt.digest,'sha256:e83dcfe5f8511b35887fa197bbe18bd7fd5e56e8f263bb86bce4a125dfe9de72');
 assert.equal(receipt.base.run,51080353673);
 const before=inventory(base);assert.deepEqual(before,receipt.before);
 assert(fs.readFileSync(base+'/index.html','utf8').includes(dir));
 const stories=ids.map(id=>{
  const matches=dataset.filter(n=>n.notizie?.includes(id));assert.equal(matches.length,1);
  const item=matches[0],source=item.url_fonte,key='rassegna/'+id+'.html';
  assert.equal(dataset.filter(n=>n.url_fonte===source).length,1);
  assert(!before[key]);
  for(const k of Object.keys(before).filter(k=>k.endsWith('.html'))){
   const s=fs.readFileSync(base+'/'+k,'utf8');
   assert(![source,id,item.titolo_editoriale].some(v=>s.includes(v)),'Duplicato '+k);
  }
  const view={id:item.id,href:'/'+key,title:item.titolo_editoriale,summary:item.sintesi_editoriale,source:item.fonte,sourceUrl:source,group:'domotica-e-innovazione',portalDate:item.data_pubblicazione,cover:null};
  const page=sections.sanitizePage(require('./build-segnalazioni-pages').page(item,id),view,process.cwd());
  const card=sections.archiveCard(view);
  assert(seg.verifyPage(page,{recordId:id,source,title:view.title,publicUrl:'https://www.coinsieme.it/'+key}));
  for(const html of [page,card,fs.readFileSync(site+'/'+key,'utf8')]){
   for(const t of [view.summary,view.title,source])assert(html.includes(t),'Contenuto o fonte mancante '+id);
  }
  for(const html of [page,card])assert(!/fbclid|utm_|<iframe|<video|<img\b/i.test(html));
  return {key,page,card,id};
 });
 fs.renameSync(site,'_site-diagnostic');fs.cpSync(base,site,{recursive:true});
 const original=fs.readFileSync(site+'/'+file,'utf8');
 const main=sections.first(sections.parse(original),n=>n.tagName==='main');
 const first=sections.first(main,n=>n.tagName==='article'||(sections.attrs(n).class||'').split(/\s+/).includes('info-story'));
 const at=first.sourceCodeLocation.startOffset;
 const cards=stories.map(x=>x.card+'\n').join('');
 const next=original.slice(0,at)+cards+original.slice(at);
 assert.equal(next.replace(cards,''),original);
 for(const {id,key,page} of stories){
  fs.writeFileSync(site+'/'+key,page,{flag:'wx'});
  const matches=sections.model(next,site,dataset).filter(n=>n.recordId===id);
  assert.equal(matches.length,1);assert.equal(matches[0].group,'domotica-e-innovazione');
 }
 fs.writeFileSync(site+'/'+file,next);
 const after=inventory(site);
 assert.deepEqual(Object.keys(after).sort(),[...Object.keys(before),...stories.map(x=>x.key)].sort());
 assert.deepEqual(Object.keys(before).filter(k=>before[k]!==after[k]),[file]);
 const digest=hash(JSON.stringify(Object.entries(after).sort()));
 console.log('DOMOTICA23',digest,Object.keys(before).length-1,'identici',file,...stories.map(x=>x.key));
 if(process.env.EXPECTED)assert.equal(digest,process.env.EXPECTED);
 fs.writeFileSync(tmp+'/rassegna-diff.json',JSON.stringify({before,after,digest}));
}
