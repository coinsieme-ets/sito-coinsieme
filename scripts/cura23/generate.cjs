'use strict';
const fs=require('node:fs'),p=require('node:path'),assert=require('node:assert/strict');
const s=require('../news-sections'),keep=require('./preserve-domotica');
const tech='rassegna/domotica-e-innovazione/index.html',home='index.html';
function column(h){
 const nodes=s.all(s.parse(h),n=>s.attrs(n)['aria-labelledby']==='section-domotica-e-innovazione');
 assert.equal(nodes.length,1);
 return s.slice(h,nodes[0]);
}
function generate(base,root,data){
 const read=k=>fs.readFileSync(p.join(root,k),'utf8');
 const fresh=data.filter(x=>x.stato==='pubblica').sort((a,b)=>b.data_pubblicazione.localeCompare(a.data_pubblicazione));
 assert.deepEqual(fresh.map(x=>x.notizie[0]),['recLYiSL0CPGBzyoY','rec3fZY9iWoQsBqdI']);
 const views=fresh.map(x=>{
  const id=x.notizie[0],key='rassegna/'+id+'.html';
  assert.equal(x.sezione,'domotica_innovazione');
  assert(x.data_pubblicazione<='2026-12-23');
  const v={id:x.id,href:'/'+key,title:x.titolo_editoriale,summary:x.sintesi_editoriale,source:x.fonte,sourceUrl:x.url_fonte,group:'domotica-e-innovazione',portalDate:x.data_pubblicazione,cover:null};
  const page=s.sanitizePage(require('../build-segnalazioni-pages').page(x,id),v,root);
  if(fs.existsSync(p.join(root,key)))assert.equal(read(key),page);
  else fs.writeFileSync(p.join(root,key),page,{flag:'wx'});
  return v;
 });
 for(const k of ['rassegna.html',tech]){
  const original=fs.readFileSync(p.join(base,k),'utf8');
  const first=s.first(s.parse(original),n=>n.tagName==='article'&&s.attrs(n).class==='rassegna-card');
  assert(first);
  const at=first.sourceCodeLocation.startOffset;
  const next=original.slice(0,at)+views.map(v=>s.archiveCard(v)+'\n').join('')+original.slice(at);
  if(read(k)!==next){assert.equal(read(k),original);fs.writeFileSync(p.join(root,k),next);}
  const rows=s.model(next,root,data);
  for(const v of views)assert.equal(rows.filter(r=>r.sourceUrl===v.sourceUrl&&r.group===v.group).length,1);
 }
 const old=read(home),records=s.model(read('rassegna.html'),root,data);
 const newColumn=column(s.patchHome(old,records,views.map(v=>({url:v.sourceUrl}))));
 const next=old.replace(column(old),()=>newColumn);
 if(next!==old)fs.writeFileSync(p.join(root,home),next);
 keep.retain(base,root,data);
}
module.exports={generate,column};
