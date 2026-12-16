'use strict';
const seg=require('./publish-segnalazioni'),{sourceUrl}=require('./verify-publication');
function pending(records,today=require('./home-feature').todayRome()){
 const counts=new Map();for(const r of records){const key=sourceUrl(r.fields.url_fonte);if(key)counts.set(key,(counts.get(key)||0)+1);}
 return records.flatMap(r=>{
  if(r.fields.stato!=='pubblica'||String(r.fields.data_pubblicazione||'').slice(0,10)>today)return [];
  try{
   const item=seg.publicItem(r),key=sourceUrl(item.url_fonte);
   if(counts.get(key)!==1||!require('./news-editorial-guard').canPublish(item))return [];
   return [r.id];
  }catch{return [];}
 });
}
module.exports={pending};
if(require.main===module)(async()=>{
 const api=seg.createApi(process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN),records=[];let offset;
 do{const page=await api('tblonsfQ2mnaelCAn?pageSize=100'+(offset?'&offset='+encodeURIComponent(offset):''));records.push(...page.records);offset=page.offset;}while(offset);
 console.log(JSON.stringify({pending:pending(records)}));
})().catch(e=>{console.error(e.message);process.exitCode=1;});
