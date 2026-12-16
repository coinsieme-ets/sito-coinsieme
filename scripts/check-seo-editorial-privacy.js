'use strict';
const path=require('node:path');
function snapshot(records,articles,editorial=require('./articles-editorial')){
 const result={generatedAt:new Date().toISOString(),articles:{}};
 for(const article of articles){
  const matches=records.filter(r=>r.fields.id_cms===article.name);
  if(matches.length!==1)throw Error('Autorizzazione editoriale assente o duplicata: '+article.name);
  result.articles[article.name]={hash:article.hash,...editorial.decision(matches[0].fields)};
 }
 return result;
}
async function main(){
 const token=process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN;
 if(!token)throw Error('Credenziale di lettura editoriale mancante');
 const editorial=require('./articles-editorial'),api=require('./publish-segnalazioni').createApi(token);
 const records=[];let offset;
 do{
  const page=await api(editorial.TABLE+'?pageSize=100'+(offset?'&offset='+encodeURIComponent(offset):''));
  if(!Array.isArray(page.records))throw Error('Risposta editoriale incompleta');
  records.push(...page.records);offset=page.offset;
 }while(offset);
 // Private metadata remains runner-local and is never part of a Pages artifact.
 require('./editorial-calendar').cachePrivate(records);
 const articles=editorial.inventory();
 require('./check-editorial-privacy').check(path.resolve(process.argv[2]),articles,snapshot(records,articles));
 console.log('Riservatezza verificata con autorizzazioni Airtable correnti; nessuna scrittura');
}
module.exports={snapshot};
if(require.main===module)main().catch(error=>{console.error(error.message);process.exitCode=1;});
