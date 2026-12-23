'use strict';
// Only the two category-only publications verified in Pages run 51265093676.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ids=['rechyWHOnxcOEpr1W','recXUxZBgQeUfMBo3'];
const index='rassegna/domotica-e-innovazione/index.html';
function editorial(row,item){
 if(!ids.includes(row.id)||row.fields.stato!=='approvata'||item.stato!=='pubblicata')return row;
 assert.deepEqual(item.notizie,[row.id]);
 for(const key of ['id','titolo_editoriale','sintesi_editoriale','fonte','url_fonte','sezione','posizione_sito'])
  assert.equal(row.fields[key],item[key],'Divergenza Domotica '+key);
 assert.equal(item.posizione_sito,'solo_rassegna');
 assert.equal(item.sezione,'domotica_innovazione');
 return {...row,fields:{...item}};
}
function retain(base,output,dataset){
 const sections=require('../news-sections');
 const read=(root,key)=>fs.readFileSync(path.join(root,key),'utf8');
 const selected=dataset.filter(x=>x.notizie?.some(id=>ids.includes(id)));
 if(!selected.length)return;
 const before=read(base,index),file=path.join(output,index);
 const cards=s=>sections.all(sections.parse(s),n=>n.tagName==='article').map(n=>sections.slice(s,n));
 const previous=cards(before),required=[];
 for(const id of ids){
  const key='rassegna/'+id+'.html',items=selected.filter(x=>x.notizie.includes(id));
  assert.equal(items.length,1);
  const item=items[0];
  assert.equal(item.stato,'pubblicata');
  const matches=previous.filter(c=>c.includes(key));
  assert.equal(matches.length,1);
  for(const value of [item.titolo_editoriale,item.sintesi_editoriale,item.url_fonte])
   assert(matches[0].includes(value)&&read(base,key).includes(value));
  assert.equal(read(output,key),read(base,key),'Permalink modificato '+id);
  required.push(matches[0]);
 }
 const html=read(output,index),current=cards(html);
 const missing=required.filter(c=>!current.includes(c));
 assert(current.length);
 const result=missing.length?html.replace(current[0],()=>missing.join('\n')+'\n'+current[0]):html;
 const next=cards(result);
 for(const card of previous)assert.equal(next.filter(x=>x===card).length,1,'Scheda tecnologia alterata o rimossa');
 for(const id of ids)assert.equal(next.filter(c=>c.includes('/'+id+'.html')).length,1);
 if(result!==html)fs.writeFileSync(file,result);
}
function view(name,dataset){
 const id=ids.find(k=>name==='rassegna/'+k+'.html');
 if(!id)return;
 const x=dataset.find(n=>n.notizie?.includes(id)&&n.stato==='pubblicata');
 if(x)return {id:x.id,href:'/'+name,title:x.titolo_editoriale,summary:x.sintesi_editoriale,source:x.fonte,sourceUrl:x.url_fonte,group:'domotica-e-innovazione',portalDate:x.data_pubblicazione,cover:null};
}
module.exports={editorial,retain,view};
