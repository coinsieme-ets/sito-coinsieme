'use strict';
const fs=require('node:fs');
const id='recVIhRKdQEEtoeYH';
const signature='d61a30eecec8184a2b9561b2a58618a0da59784676d50049eceeb9c0e2255d51';
const {createApi}=require('./publish-segnalazioni');
async function main(){
 const raw=createApi(process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN||'');
 const targets=new Set([id]);
 const readonly=async(p,m='GET',body)=>{if(m!=='GET')throw Error('Collaudo: scrittura Airtable vietata');return raw(p,m,body);};
 const record=await readonly('tblonsfQ2mnaelCAn/'+id);
 if(record.id!==id||record.fields.stato!=='pubblica'||record.fields.data_fonte||require('./publish-rassegna').signature(record)!==signature||require('./home-feature').todayRome()!=='2026-12-24')throw Error('Dati o data cambiati');
 const x={...require('./publish-segnalazioni').publicItem(record),stato:'pubblica',data_fonte:'',notizie:[id]};
 if(x.sezione!=='rassegna'||x.posizione_sito!=='solo_rassegna'||x.immagine_in_evidenza||x.immagine_news)throw Error('Perimetro');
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
 for(const row of [x]){if(dataset.some(y=>y.id===x.id||y.url_fonte===x.url_fonte))throw Error("Fonte già presente");dataset.push(x);}
 fs.writeFileSync(file,JSON.stringify(dataset,null,2));
 fs.writeFileSync('scratch/aretu.json',JSON.stringify([x]));
 const simulated=readonly;
 const manifest=await require('./publish-rassegna').prepare(simulated,{newsRecordIds:[...targets],dynamicHome:true,write:items=>{for(const expected of [record.fields]){const x=items.find(n=>n.id===expected.id);if(!x||x.sezione!==expected.sezione||x.sintesi_editoriale!==expected.sintesi_editoriale)throw Error("Snapshot incoerente");}},prepareSegments:async()=>({items:[],errors:[]})});
 if(manifest.newsErrors.length||manifest.news.length!==1||manifest.news[0].recordId!==id||manifest.news[0].signature!==signature||manifest.items.length)throw Error('Collaudo lancio incompleto');
 fs.writeFileSync('scratch/publication-manifest.json',JSON.stringify(manifest,null,2));
 const state=require('./homepage-state');if(!manifest.dynamicHome?.signature||!state)throw Error('Snapshot homepage assente');
 fs.writeFileSync('scratch/news-sections-validation.json',JSON.stringify({airtableWrites:0,simulatedStatesOnly:true,recordIds:[...targets],manifestNews:manifest.news.length,signature:manifest.dynamicHome.signature},null,2));
 console.log('Simulazione approvata: '+manifest.news.length+' notizie, zero scritture Airtable, nessun invio o deploy');
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
