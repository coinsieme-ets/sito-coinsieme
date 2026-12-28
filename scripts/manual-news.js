'use strict';
const assert=require('node:assert/strict');
const state=require('./homepage-state');
const sections=require('./news-sections');
const tag=s=>'<meta name="coinsieme-public-state" content="'+s+'">';
function project(manifest,articles,news,today,html,existing,now=new Date()){
 const full=manifest.dynamicHome;
 const absent=full.selection.articles.filter(x=>!html.includes('href="'+x.url+'"')&&!html.includes('href="https://www.coinsieme.it'+x.url+'"'));
 if(!absent.length)return;
 assert.equal(absent.length,1);
 const [x]=absent, matches=articles.filter(a=>a.slug===x.id);
 assert.equal(matches.length,1);
 const [a]=matches;
 assert(x.prominence==='spalla'&&a.stato==='pubblica'&&a.visible&&a.rilevanza_home==='solo_archivio');
 assert(a.programmato_il&&Date.parse(a.programmato_il)<=now.getTime()&&!a.verificato_online_il);
 assert(!full.generatedSignature&&full.selection.cover.kind==='article');
 const additions=news.filter(v=>!existing.has(v.id));
 assert.equal(additions.length,1);
 const item=additions[0];
 const column=({rassegna:'rassegna',notizie_utili:'news-utili',domotica_innovazione:'domotica-e-innovazione'})[item.sezione];
 assert(column&&full.selection.news.some(v=>v.id===item.id));
 const kept=articles.filter(v=>v!==a);
 const prior=state.publicState(kept,news.filter(v=>existing.has(v.id)),today);
 assert(state.verify(html,prior),'Base editoriale non riconciliata');
 const next=state.publicState(kept,news,today);
 assert.deepEqual(next.selection.cover,prior.selection.cover);
 assert.deepEqual(next.selection.cover,full.selection.cover);
 assert.deepEqual(next.selection.articles,prior.selection.articles);
 assert.deepEqual(next.selection.news,full.selection.news);
 manifest.manualNews={base:state.hash(html),generated:full.signature,slug:a.slug,column};
 manifest.dynamicHome={signature:next.signature,selection:next.selection};
}
function metadata(plan,html,generatedTag,home){
 assert.equal(state.hash(html),plan.base,'Base cambiata');
 assert.equal(generatedTag,tag(plan.generated),'Snapshot generato diverso');
 return tag(home.signature);
}
function invariant(before,after,column){
 const strip=html=>{
  const nodes=sections.all(sections.parse(html),n=>sections.attrs(n)['aria-labelledby']==='section-'+column);
  assert.equal(nodes.length,1);
  const band=sections.slice(html,nodes[0]),meta=html.match(/<meta name="coinsieme-public-state" content="[a-f0-9]{64}">/g);
  assert(band&&meta?.length===1&&html.split('data-news-sections="v1"').length===2);
  return html.replace(band,'').replace(meta[0],'');
 };
 assert.equal(state.hash(strip(after)),state.hash(strip(before)),'Homepage fuori perimetro');
}
module.exports={project,metadata,invariant};
