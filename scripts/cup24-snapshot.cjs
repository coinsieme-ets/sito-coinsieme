'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),ed=require('./articles-editorial'),cal=require('./editorial-calendar');
async function prepare(){
 assert.equal(process.env.RASSEGNA_READ_ONLY,'1');
 const get=require('./publish-segnalazioni').createApi(process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN);
 const result=await ed.sync(async(path,method='GET')=>{
  assert.equal(method,'GET');
  const page=await get(path);
  for(const row of page.records)if(row.id==='recrBW08PIbqZrycR'){
   const f=row.fields,a=cal.privateArticles([row])[0];
   assert.equal(a.hash,'0c81cb063d9261f5604fe3cf7e2c40b6f379ffc0cf9787d31e1f267a8f38c57a');
   assert.equal(f.stato,process.env.EXPECTED?'pubblica':'bozza');
   assert(!f.autorizza_social&&!f.programmato_il&&f.stato_promozione==='non_prevista');
   assert.equal(f.data_pubblicazione,'2026-12-24');assert.equal(f.rilevanza_home,'solo_archivio');
   assert.equal(f.sintesi,a.item.summary);
   if(!f.url_articolo)f.url_articolo=ed.metadata(a).url_articolo;
   if(!process.env.EXPECTED)f.stato='pubblica';
  }
  return page;
 });
 const s=result.snapshot;
 fs.writeFileSync('scratch/articles-editorial.json',JSON.stringify(s));
 await cal.materializeImages(ed.inventory(),s);
}
module.exports=prepare;
