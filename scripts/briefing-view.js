'use strict';
const table='tblonsfQ2mnaelCAn';
const view='viwPNAtmcUfvoJXZz';
const url='https://airtable.com/appPqa952bdRrQJNI/'+table+'/'+view;

async function rows(api,query){
 const result=[];
 let offset;
 do{
  const page=await api(table+'?'+query+(offset?'&offset='+encodeURIComponent(offset):''));
  result.push(...page.records);
  offset=page.offset;
 }while(offset);
 return result;
}

async function rotate(api,date,ids){
 if(!ids.length)return;
 const current=await rows(api,'filterByFormula='+encodeURIComponent("{gruppo_briefing}='corrente'"));
 const previous=current.filter(r=>!ids.includes(r.id));
 const days=new Set(previous.map(r=>r.fields.data_briefing));
 if(new Set(ids).size!==ids.length || ids.length>5 || previous.length>5 || days.size>1 ||
    previous.some(r=>!(r.fields.data_briefing<date && r.fields.id?.startsWith('rssbrief-'+r.fields.data_briefing+'-')))){
  throw Error('Gruppi briefing da riconciliare');
 }
 const changes=previous.map(r=>({id:r.id,fields:{gruppo_briefing:'archivio'}}));
 for(const id of ids){
  if(!current.some(r=>r.id===id))changes.push({id,fields:{gruppo_briefing:'corrente'}});
 }
 if(changes.length)await api(table,'PATCH',{records:changes});
 const visible=await rows(api,'view='+view);
 if(visible.some(r=>!ids.includes(r.id)||r.fields.stato!=='da_valutare'))throw Error('Vista briefing incoerente');
 const active=await rows(api,'filterByFormula='+encodeURIComponent("{gruppo_briefing}='corrente'"));
 if(active.length!==ids.length||active.some(r=>!ids.includes(r.id)||
    (r.fields.stato==='da_valutare'&&!visible.some(v=>v.id===r.id))))throw Error('Verifica gruppo mancata');
}
module.exports={rotate,url,rows};
