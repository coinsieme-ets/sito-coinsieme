'use strict';
const fs=require('node:fs');
const launch=require('./cura23/input.json').slice(2).map(x=>({recordId:x.notizie[0],expected:Object.fromEntries(Object.entries(x).filter(([k,v])=>v&& !['notizie','ordine_editoriale','data_fonte'].includes(k)))}));
const {createApi}=require('./publish-segnalazioni');
async function main(){
 const raw=createApi(process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN||'');
 const targets=new Set(launch.map(x=>x.recordId));
 const readonly=async(p,m='GET',body)=>{if(m!=='GET')throw Error('Collaudo: scrittura Airtable vietata');return raw(p,m,body);};
 for(const entry of launch){
  const expected=entry.expected;const record=await readonly('tblonsfQ2mnaelCAn/'+entry.recordId),f=record.fields;
  if(Object.keys(expected).some(k=>f[k]!==expected[k])||(f.data_fonte&&f.data_fonte!==require('./cura23/input.json').find(x=>x.id===expected.id).data_fonte)||require('./home-feature').todayRome()!=='2026-12-23')throw Error('Dati o data Domotica cambiati');
 }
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
 const file="content/rassegna/notizie-esterne.json",dataset=JSON.parse(fs.readFileSync(file));
 for(const x of require("./cura23/input.json").slice(2)){if(dataset.some(y=>y.id===x.id||y.url_fonte===x.url_fonte))throw Error("Fonte già presente");dataset.push(x);}
 fs.writeFileSync(file,JSON.stringify(dataset,null,2));
 const simulated=readonly;
 const manifest=await require('./publish-rassegna').prepare(simulated,{newsRecordIds:[...targets],dynamicHome:true,write:items=>{for(const {expected} of launch){const x=items.find(n=>n.id===expected.id);if(!x||x.sezione!==expected.sezione||x.sintesi_editoriale!==expected.sintesi_editoriale)throw Error("Snapshot incoerente");}},prepareSegments:async()=>({items:[],errors:[]})});
 if(manifest.newsErrors.length||manifest.news.length!==launch.length)throw Error('Collaudo lancio incompleto');
 fs.writeFileSync('scratch/publication-manifest.json',JSON.stringify(manifest,null,2));
 const state=require('./homepage-state');if(!manifest.dynamicHome?.signature||!state)throw Error('Snapshot homepage assente');
 fs.writeFileSync('scratch/news-sections-validation.json',JSON.stringify({airtableWrites:0,simulatedStatesOnly:true,recordIds:[...targets],manifestNews:manifest.news.length,signature:manifest.dynamicHome.signature},null,2));
 console.log('Simulazione approvata: '+manifest.news.length+' notizie, zero scritture Airtable, nessun invio o deploy');
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
