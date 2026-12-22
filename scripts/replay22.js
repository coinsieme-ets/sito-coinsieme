'use strict';
const fs=require('node:fs');
const launch=require('../content/rassegna/launch-20261217.json');
const {createApi}=require('./publish-segnalazioni');
async function main(){
 const raw=createApi(process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN||'');
 const readonly=async(p,m='GET',body)=>{if(m!=='GET')throw Error('Collaudo: scrittura Airtable vietata');return raw(p,m,body);};
 const editorial=require('./articles-editorial'),records=[];let offset;
 do{const page=await readonly(editorial.TABLE+'?pageSize=100'+(offset?'&offset='+encodeURIComponent(offset):''));records.push(...page.records);offset=page.offset;}while(offset);
 require('./editorial-calendar').cachePrivate(records);
 const snapshot={generatedAt:new Date().toISOString(),articles:{}};
 for(const a of editorial.inventory()){
  const matches=records.filter(r=>r.fields.id_cms===a.name);if(matches.length>1)throw Error('Articolo duplicato: '+a.name);
  snapshot.articles[a.name]={hash:a.hash,recordId:matches[0]?.id||'',...editorial.decision(matches[0]?.fields||editorial.initialFields(a))};
 }
 fs.mkdirSync('scratch',{recursive:true});fs.writeFileSync('scratch/articles-editorial.json',JSON.stringify(snapshot,null,2));
 await require('./editorial-calendar').materializeImages(editorial.inventory(),snapshot);

 const prev=require('../scratch/previous.json');
 const manifest=await require('./publish-rassegna').prepare(readonly,{dynamicHome:true,prepareSegments:async()=>({items:[],errors:[]})});
 console.log('snapshot identico',(manifest.dynamicHome.generatedSignature||manifest.dynamicHome.signature)===prev.dynamicHome.signature,'notizie',manifest.news.length, 'segnalazioni originali',prev.items.length);
 fs.writeFileSync('scratch/publication-manifest.json',JSON.stringify(manifest));
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
