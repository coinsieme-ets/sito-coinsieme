'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const sections=require('./news-sections'),{sourceUrl}=require('./verify-publication');
const indexes={rassegna:'rassegna/attualita/index.html','news-utili':'rassegna/notizie-utili/index.html','domotica-e-innovazione':'rassegna/domotica-e-innovazione/index.html'};
function add(root,dataset,ids,selection,allowed){
 const read=k=>fs.readFileSync(path.join(root,k),'utf8');
 const write=(k,v)=>{if(read(k)!==v){fs.writeFileSync(path.join(root,k),v);allowed.add(k);}};
 const archive='rassegna.html',raw=read(archive);
 const records=sections.model(raw,root,dataset);
 for(const id of ids){
  const rows=records.filter(r=>r.recordId===id);
  assert.equal(rows.length,1,'ID archivio ambiguo '+id);
  const v=rows[0],key=indexes[v.group];
  assert(key);
  const html=read(key),cards=sections.all(sections.parse(html),n=>n.tagName==='article');
  assert(cards.length);
  const same=cards.filter(n=>sections.slice(html,n).includes('/rassegna/'+id+'.html'));
  assert(same.length<=1);
  if(!same.length){
   assert(!sections.model(html,root,dataset).some(r=>sourceUrl(r.sourceUrl)===sourceUrl(v.sourceUrl)));
   const at=cards[0].sourceCodeLocation.startOffset;
   write(key,html.slice(0,at)+sections.archiveCard(v)+'\n'+html.slice(at));
  }
 }
 if(ids.length){
  const html=sections.parse(raw),changes=sections.all(html,n=>n.tagName==='article').reverse();
  let next=raw;
  for(const node of changes){
   const found=records.filter(r=>ids.includes(r.recordId)&&sections.slice(raw,node).includes('/rassegna/'+r.recordId+'.html'));
   if(!found.length)continue;
   assert.equal(found.length,1);
   next=next.slice(0,node.sourceCodeLocation.startOffset)+sections.archiveCard(found[0])+next.slice(node.sourceCodeLocation.endOffset);
  }
  write(archive,next);
 }
 // Isolated category releases may deliberately have no general archive entry.
 for(const item of selection){
  if(item.sezione!=='domotica_innovazione'||records.some(x=>x.id===item.id))continue;
  const row=dataset.find(x=>x.id===item.id);
  if(!row||row.notizie?.length!==1)throw Error('Identità notizia tecnologica non verificata');
  const name='rassegna/'+row.notizie[0]+'.html';
  const v=require('./preserve-domotica').view(name,dataset);
  assert(v&&v.id===item.id&&v.sourceUrl===item.url);
  const index=read(indexes[v.group]);
  const found=sections.all(sections.parse(index),n=>n.tagName==='article'&&sections.slice(index,n).includes(v.href));
  assert.equal(found.length,1);
  for(const value of [v.title,v.summary,v.sourceUrl])assert(sections.slice(index,found[0]).includes(value)&&read(name).includes(value));
  records.push(v);
 }
 const home=read('index.html'),candidate=sections.patchHome(home,records,selection,true);
 let updated=home;
 const get=(h,k)=>{const a=sections.all(sections.parse(h),n=>sections.attrs(n)['aria-labelledby']==='section-'+k);assert.equal(a.length,1);return sections.slice(h,a[0]);};
 for(const k of Object.keys(indexes)){

  updated=updated.replace(get(home,k),()=>get(candidate,k));
 }
 write('index.html',updated);
}
function indexFor(column){
 assert(Object.hasOwn(indexes,column),'Colonna non riconosciuta');
 return indexes[column];
}
module.exports={add,indexFor};
