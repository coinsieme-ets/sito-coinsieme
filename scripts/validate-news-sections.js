'use strict';
const fs=require('node:fs');
const launch=require('../content/rassegna/launch-20261217.json');
const {createApi}=require('./publish-segnalazioni');
async function main(){
 const raw=createApi(process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN||'');
 const targets=new Set(launch.map(x=>x.recordId));
 const readonly=async(p,m='GET',body)=>{if(m!=='GET')throw Error('Collaudo: scrittura Airtable vietata');return raw(p,m,body);};
 for(const expected of launch){
  const record=await readonly('tblonsfQ2mnaelCAn/'+expected.recordId),f=record.fields;
  if(!['proposta','pubblica','pubblicata'].includes(f.stato)||f.sezione!==expected.section||f.url_fonte!==expected.source||f.titolo_editoriale!==expected.title||f.sintesi_editoriale!==expected.summary||f.data_fonte!==expected.date)throw Error('Contenuto approvato modificato: '+expected.recordId);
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
 // Simulate only the explicitly approved launch records; never write editorial states.
 const simulateRecord=r=>targets.has(r.id)?{...r,fields:{...r.fields,stato:'pubblica'}}:r;
 const simulated=async(p,m='GET',body)=>{const response=await readonly(p,m,body);return response.records?{...response,records:response.records.map(simulateRecord)}:simulateRecord(response);};
 const manifest=await require('./publish-rassegna').prepare(simulated,{newsRecordIds:[...targets],dynamicHome:true,prepareSegments:async()=>({items:[],errors:[]})});
 if(manifest.newsErrors.length||manifest.news.length!==launch.length)throw Error('Collaudo lancio incompleto');
 fs.writeFileSync('scratch/publication-manifest.json',JSON.stringify(manifest,null,2));
 const state=require('./homepage-state');if(!manifest.dynamicHome?.signature||!state)throw Error('Snapshot homepage assente');
 fs.writeFileSync('scratch/news-sections-validation.json',JSON.stringify({airtableWrites:0,simulatedStatesOnly:true,recordIds:[...targets],manifestNews:manifest.news.length,signature:manifest.dynamicHome.signature},null,2));
 console.log('Simulazione approvata: '+manifest.news.length+' notizie, zero scritture Airtable, nessun invio o deploy');
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
