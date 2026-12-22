'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
async function main(mode='capture'){
 const token=process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN;if(!token)throw Error('Credenziale Airtable mancante');
 const raw=require('./publish-segnalazioni').createApi(token);
 const readonly=(p,m='GET',body)=>{if(m!=='GET')throw Error('Scrittura Airtable vietata');return raw(p,m,body);};
 const e=require('./articles-editorial'),records=[];let offset;
 do{const page=await readonly(e.TABLE+'?pageSize=100'+['id_cms','contenuto_riservato_json','stato','data_pubblicazione','programmato_il','rilevanza_home','ordine_home','mantieni_in_evidenza_fino_al','autorizza_social','verificato_online_il'].map(k=>'&fields%5B%5D='+k).join('')+(offset?'&offset='+encodeURIComponent(offset):''));records.push(...page.records);offset=page.offset;}while(offset);
 const minimal=require('./editorial-calendar').privateArticles(records).map(({name,slug,hash,item})=>({name,slug,hash,item:{title:item.title,image:item.image}}));
 fs.mkdirSync('scratch',{recursive:true});
 fs.writeFileSync('scratch/private-editorial-articles.json',JSON.stringify(minimal),{mode:0o600});
 const snapshot={generatedAt:new Date().toISOString(),articles:{}};
 for(const a of e.inventory()){
  const matches=records.filter(r=>r.fields.id_cms===a.name);if(matches.length!==1)throw Error('Record mancante o duplicato: '+a.name);
  snapshot.articles[a.name]={hash:a.hash,recordId:matches[0].id,...e.decision(matches[0].fields)};
 }
 if(mode==='check')assert.deepEqual(snapshot.articles,JSON.parse(fs.readFileSync('scratch/articles-editorial.json','utf8')).articles,'Decisioni editoriali cambiate: nessun deploy');
 else {fs.mkdirSync('scratch',{recursive:true});fs.writeFileSync('scratch/articles-editorial.json',JSON.stringify(snapshot,null,2));}
 console.log('Autorizzazioni editoriali verificate in sola lettura: '+Object.keys(snapshot.articles).length+' articoli; zero scritture Airtable');
}
module.exports={main};
if(require.main===module)main(process.argv[2]).catch(e=>{console.error('Verifica editoriale non riuscita: rilascio fermato');process.exitCode=1;});
