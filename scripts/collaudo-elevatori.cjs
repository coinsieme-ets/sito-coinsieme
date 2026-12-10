'use strict';
const fs = require('node:fs');
const { createApi } = require('./publish-segnalazioni');
const articles = require('./articles-editorial');
const calendar = require('./editorial-calendar');
const {sourceUrl} = require('./verify-publication');
async function run() {
  if (!process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN) throw Error('Snapshot corrente indisponibile');
  const api = createApi(process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN, (url, options) => {
    if (options.method !== 'GET') throw Error('Solo GET');
    return fetch(url, {...options,redirect:'error'});
  });
  async function rows(table) {
    const all = [];
    let offset;
    do {
      const page = await api(table+'?pageSize=100'+(offset?'&offset='+encodeURIComponent(offset):''));
      all.push(...page.records);
      offset = page.offset;
    } while (offset);
    return all;
  }
  const records = await rows(articles.TABLE);
  const news = await rows('tblonsfQ2mnaelCAn');
  fs.mkdirSync('scratch',{recursive:true});
  calendar.cachePrivate(records);
  const inventory = articles.inventory();
  const snapshot = {generatedAt:new Date().toISOString(),articles:{}};
  for (const article of inventory) {
    const hits = records.filter(r=>r.fields.id_cms===article.name);
    if (hits.length!==1) throw Error('Inventario non coerente');
    snapshot.articles[article.name]={hash:article.hash,recordId:hits[0].id,...articles.decision(hits[0].fields)};
  }
  const overlay={};
  for(const item of JSON.parse(fs.readFileSync('content/rassegna/notizie-esterne.json'))){
    const hits=news.filter(r=>sourceUrl(r.fields.url_fonte)===sourceUrl(item.url_fonte));
    if(hits.length!==1)throw Error('Rassegna non coerente');
    const f=hits[0].fields;
    overlay[item.id]={posizione_sito:f.posizione_sito||'home_normale',priorita:f.priorita||'media',ordine_editoriale:f.ordine_editoriale??999,mantieni_in_evidenza_fino_al:f.mantieni_in_evidenza_fino_al||'',stato:f.stato||'da_valutare',data_pubblicazione:f.data_pubblicazione||item.data_pubblicazione};
  }
  fs.writeFileSync('scratch/home-editorial.json',JSON.stringify(overlay));
  fs.writeFileSync('scratch/articles-editorial.json',JSON.stringify(snapshot));
  await calendar.materializeImages(inventory,snapshot);
}
run().catch(()=>{console.error('Acquisizione editoriale in sola lettura non completata');process.exitCode=1;});
