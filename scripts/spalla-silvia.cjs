'use strict';
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto'), assert=require('node:assert/strict');
const {TABLE,decision,inventory}=require('./articles-editorial');
const {privateArticles}=require('./editorial-calendar');
const stateModule=require('./homepage-state');
const slug='feste-in-famiglia-che-cosa-ti-farebbe-piacere-quest-anno';
const valenti='la-salute-vicino-a-casa-dove-andare-a-roma-est';
const origin='https://www.coinsieme.it';
async function records(table,fields){
 const rows=[];let offset;
 do{
  const url=new URL('https://api.airtable.com/v0/appPqa952bdRrQJNI/'+table);
  for(const field of fields)url.searchParams.append('fields[]',field);
  if(offset)url.searchParams.set('offset',offset);
  const response=await fetch(url,{headers:{Authorization:'Bearer '+process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN}});
  assert.equal(response.status,200,'lettura editoriale');
  const page=await response.json();rows.push(...page.records);offset=page.offset;
 }while(offset);
 return rows;
}
async function main(folder){
 const rows=await records(TABLE,['id_cms','stato','contenuto_riservato_json','data_pubblicazione','rilevanza_home','ordine_home','mantieni_in_evidenza_fino_al','programmato_il']);
 const row=rows.find(x=>x.id==='reclUWjUBtQIlJPm3');assert.ok(row);
 const fields=row.fields,item=JSON.parse(fields.contenuto_riservato_json);
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(item)+'\n').digest('hex'),'55ec93bac72ff82ba29819646a7f5e35cc83f1583a3bfde15a4c65c57fc33f7d');
 assert.equal(item.slug,slug);assert.equal(item.posizione_home,'spalla');
 assert.equal(fields.rilevanza_home,'solo_archivio');assert.equal(fields.stato,'pubblica');
 const today='2026-12-14',when='2026-12-14T08:00:00.000Z';
 assert.equal(Date.parse(fields.programmato_il),Date.parse(when));
 const privateItems=privateArticles(rows);
 const items=[...inventory().filter(x=>!privateItems.some(y=>y.name===x.name)),...privateItems];
 const articles=items.map(a=>{
  const matches=rows.filter(r=>r.fields.id_cms===a.name);
  assert.ok(matches.length<=1);return {...a.item,slug:a.slug,...(matches.length?decision(matches[0].fields,today,new Date(Math.max(Date.now(),Date.parse(when)))):{visible:false})};
 });
 const newsRows=await records('tblonsfQ2mnaelCAn',['url_fonte','stato','posizione_sito','priorita','ordine_editoriale','mantieni_in_evidenza_fino_al','data_pubblicazione']);
 const source=require('./verify-publication').sourceUrl;
 const news=require('../content/rassegna/notizie-esterne.json').map(n=>{
  const matches=newsRows.filter(r=>source(r.fields.url_fonte)===source(n.url_fonte));assert.equal(matches.length,1);
  const f=matches[0].fields;return {...n,stato:f.stato||'da_valutare',posizione_sito:f.posizione_sito||'home_normale',priorita:f.priorita||'media',ordine_editoriale:f.ordine_editoriale??999,mantieni_in_evidenza_fino_al:f.mantieni_in_evidenza_fino_al||'',data_pubblicazione:f.data_pubblicazione||n.data_pubblicazione};
 });
 const state=stateModule.publicState(articles,news,today);
 assert.equal(state.selection.cover?.id,slug);assert.equal(state.selection.articles[0]?.id,valenti);
 const site=path.join(folder,'rassegna-base'),homeFile=path.join(site,'index.html');
 const before=fs.readFileSync(homeFile,'utf8');assert.ok(before.includes('data-cover="'+valenti+'"'));assert.ok(before.includes('/articoli/'+slug+'/'));
 const outputDir=path.join(folder,'diagnostic');fs.mkdirSync(outputDir,{recursive:true});
 const generated=(await require('../preview/home-dinamica/build').build({articlesInput:articles,newsInput:news,outputDir,production:true,community:true,state,today})).html;
 const url=origin+'/articoli/'+slug+'/';
 const cards=html=>[...html.matchAll(/<article class="editorial-row">[\s\S]*?<\/article>/g)].map(m=>m[0]);
 const feature=require('./silvia-feste-editoriale');
 const unique=(list)=>{assert.equal(list.length,1);return list[0];};
 const rowFor=(html,id)=>unique(cards(html).filter(x=>x.includes('/articoli/'+id+'/')));
 const lead=html=>unique([...html.matchAll(/<article [^>]*data-cover="[^"]+"[^>]*>[\s\S]*?<\/article>/g)].map(m=>m[0]));
 const newLead=lead(generated),oldLead=lead(before);
 assert.ok(newLead.includes(feature.image)&&newLead.includes(feature.alt));
 const home=before.replace(oldLead,newLead).replace(rowFor(before,slug),rowFor(generated,valenti));
 assert.equal(lead(home),newLead);assert.equal(cards(home).filter(x=>x.includes(url)).length,0);
 const next=require('./rassegna-overlay').patchHome(home,generated,state);
 assert.equal(lead(next),newLead);assert.equal(rowFor(next,valenti),rowFor(home,valenti));
 const template=fs.readFileSync('templates/articolo-template.html','utf8');
 const render=require('./build-cms').renderArticle;
 const dest=path.join(site,'articoli',slug,'index.html');
 assert.equal(fs.readFileSync(dest,'utf8'),render(item,template));
 const page=render({...item,image:feature.image.slice(1),imageAlt:feature.alt},template);
 assert.ok(page.includes(feature.alt)&&page.includes(item.author)&&page.includes(item.title));
 fs.copyFileSync(feature.image.slice(1),path.join(site,feature.image));
 fs.writeFileSync(dest,page);fs.writeFileSync(homeFile,home);
}
main(process.argv[2]).catch(e=>{console.error(e.message);process.exitCode=1;});
