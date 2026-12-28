'use strict';
// Independent publication inputs; publication confirmation always follows public verification.
const fs=require('node:fs'), crypto=require('node:crypto');
const seg=require('./publish-segnalazioni');
const {sourceUrl,fetchPublished,fetchPublicPages}=require('./verify-publication');
const {selectHomeNews,renderHomeNews}=require('./home-news');
const {isUsefulNews}=require('./news-kind');
const {canonicalUrl}=require('./rassegna-urls');
const NEWS='tblonsfQ2mnaelCAn', DATA='content/rassegna/notizie-esterne.json';
async function all(api){const records=[];let offset;do{const r=await api(NEWS+'?pageSize=100'+(offset?'&offset='+encodeURIComponent(offset):''));records.push(...r.records);offset=r.offset;}while(offset);return records;}
const signature=n=>crypto.createHash('sha256').update(JSON.stringify(seg.publicItem(n))).digest('hex');
const section=html=>(html.match(/<section id="cosa-si-muove"[\s\S]*?<\/section>/)||[])[0]||'';
async function prepare(api,{recordId,newsRecordIds,pages,dynamicHome=false,articleInventory,today=require('./home-feature').todayRome(),fetcher=fetchPublished,prepareSegments=seg.prepare,read=()=>JSON.parse(fs.readFileSync(DATA,'utf8')),write=items=>fs.writeFileSync(DATA,JSON.stringify(items,null,2)+'\n')}={}){
 pages=pages||await fetchPublicPages();
 const submissions=await prepareSegments(api,{recordId,pages});
 const records=await all(api), dataset=read();
 const existing=new Set(dataset.map(x=>x.id));
 const verified=new Set();
 const scope=newsRecordIds?new Set(newsRecordIds):null;
 if(scope&&(!Array.isArray(newsRecordIds)||!scope.size||[...scope].some(id=>!/^rec[A-Za-z0-9]{14}$/.test(id)||!records.some(r=>r.id===id))))throw Error('Perimetro record news non valido');
 const manifest={...submissions,news:[],newsErrors:[]};
 for(const record of records.filter(r=>r.fields.stato==='pubblica'&&(!scope||scope.has(r.id)))){
  try{
   await require('./news-editorial-guard').quarantine(api,record);
   if(record.fields.stato==='da_verificare')throw Error('Titolo di pagina di errore: inviato alla verifica editoriale');
   if(String(record.fields.data_pubblicazione||'').slice(0,10)>today)continue;
   const item=seg.publicItem(record),source=sourceUrl(item.url_fonte);
   require('./source-decision').check(records,dataset,record,source,pages);
   const previous=dataset.find(n=>sourceUrl(n.url_fonte)===source);
   if(previous?.stato==='pubblicata'&&previous.notizie?.length===1&&previous.notizie[0]===record.id){
    const url=seg.publicUrl(record.id);
    const response=await fetcher(url,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});
    const html=response.ok?await response.text():'';
    if(!seg.verifyPage(html,{recordId:record.id,publicUrl:url,source,title:item.titolo_editoriale})||
       !require('./verify-publication').title(html).includes(require('./verify-publication').title(item.sintesi_editoriale))||
       ['titolo_editoriale','sintesi_editoriale','fonte','sezione','url_fonte','data_pubblicazione'].some(k=>previous[k]!==item[k]))
      throw Error('Corrispondenza pubblica incompleta');
    verified.add(record.id);continue;
   }
   const merged={...item,id:previous?.id||item.id,data_pubblicazione:previous?.data_pubblicazione||item.data_pubblicazione,
     ...(previous?.segnalazioni?{segnalazioni:previous.segnalazioni}:{}),
     notizie:[...new Set([...(previous?.notizie||[]),record.id])]};
   merged.data_pubblicazione=record.fields.data_pubblicazione||previous?.data_pubblicazione||today;
   if(previous)dataset[dataset.indexOf(previous)]=merged;else dataset.push(merged);
   manifest.news.push({recordId:record.id,source,title:merged.titolo_editoriale,portalDate:merged.data_pubblicazione,publicUrl:isUsefulNews(merged)?merged.url_fonte:seg.publicUrl(record.id),canonicalUrl:canonicalUrl(merged,record.id),signature:signature(record)});
  }catch(e){manifest.newsErrors.push({recordId:record.id,error:e.message});}
 }
 manifest.alreadyOnline=[...verified];
 // Read-only editorial overlay also enables expiry/rotation without a new submission.
 const home=dataset.map(item=>{
  const matches=require('./source-decision').matches(records,item);
  if(matches.length!==1)return item;
  if(verified.has(matches[0].id))return item;
  const f=require('./preserve-domotica').editorial(matches[0],item).fields;
  return {...item,...(f.sezione?{sezione:f.sezione}:{}),stato:f.stato||'da_valutare',posizione_sito:f.posizione_sito||'home_normale',
   priorita:f.priorita||'media',ordine_editoriale:f.ordine_editoriale??999,
   mantieni_in_evidenza_fino_al:f.mantieni_in_evidenza_fino_al||'',data_pubblicazione:f.data_pubblicazione||item.data_pubblicazione};
 });
 const published=x=>['pubblica','pubblicata'].includes(x.stato);
 const editorialChanged=home.some((item,i)=>published(item)!==published(dataset[i])||item.sezione!==dataset[i].sezione);
 manifest.homeTitles=selectHomeNews(home).map(n=>n.titolo_editoriale||n.titolo_originale);
 manifest.homeHtml=renderHomeNews(selectHomeNews(home));
 manifest.homeChanged=section(pages.find(p=>p.url==='https://www.coinsieme.it/')?.html||'')!==manifest.homeHtml;
 manifest.count=manifest.items.length+manifest.news.length+(manifest.homeChanged?1:0);
 if(dynamicHome){
  const state=require('./homepage-state');
  const articles=await state.readArticles(api,articleInventory,today);
  const current=state.publicState(articles,home,today);
  const baseline=pages.find(p=>p.url==='https://www.coinsieme.it/')?.html||'';
  manifest.dynamicHome=require('./rassegna-opening').project(current,baseline);
  if(process.env.GITHUB_EVENT_NAME==='workflow_dispatch'&&manifest.news.length===1&&!manifest.items.length&&
     home.filter(x=>!existing.has(x.id)).length===1&&!manifest.newsErrors.length&&!editorialChanged){
   require('./manual-news').project(manifest,articles,home,today,baseline,existing);
  }
  manifest.homeChanged=!state.verify(baseline,manifest.dynamicHome);
  let pendingPagesChanged=false;
  if(!manifest.homeChanged)for(const item of [...manifest.items,...manifest.news]){
   const response=await fetcher(item.publicUrl,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});
   if(!response.ok||!seg.verifyPage(await response.text(),item)){pendingPagesChanged=true;break;}
  }
  manifest.count=manifest.homeChanged||pendingPagesChanged||editorialChanged?1:0;
 }
 if(manifest.news.length||editorialChanged)write(home);
 return manifest;
}
async function confirmNews(api,manifest,{fetcher=fetchPublished,retries=12,delay=10000}={}){
 const results=[];
 for(const item of manifest.news||[]){
  const currentMatches=n=>n.fields.stato==='pubblica' && signature(n)===item.signature;
  const before=await api(NEWS+'/'+item.recordId);
  if(!currentMatches(before)){results.push({recordId:item.recordId,status:'skipped_changed_or_published'});continue;}
  let verified=false;
  for(let i=0;i<retries;i++){
   try{const r=await fetcher(item.publicUrl,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});
    if(r.ok && seg.verifyPage(await r.text(),item)){verified=true;break;}
   }catch{}
   if(i+1<retries)await new Promise(resolve=>setTimeout(resolve,delay));
  }
  if(!verified){results.push({recordId:item.recordId,status:'not_verified_pending'});continue;}
  if(!currentMatches(await api(NEWS+'/'+item.recordId))){results.push({recordId:item.recordId,status:'skipped_changed_or_published'});continue;}
  const fields={stato:'pubblicata'};
  if(!before.fields.data_pubblicazione&&item.portalDate){
   if(!require('../preview/home-dinamica/selection').validDate(item.portalDate))throw Error('Data di pubblicazione non valida');
   fields.data_pubblicazione=item.portalDate;
  }
  await api(NEWS+'/'+item.recordId,'PATCH',{fields});
  const final=await api(NEWS+'/'+item.recordId);
  if(final.fields.stato!=='pubblicata')throw Error('Rilettura Airtable fallita '+item.recordId);
  results.push({recordId:item.recordId,title:item.title,publicUrl:item.publicUrl,status:'verified',stato:final.fields.stato});
 }
 return results;
}
async function verifyHome(manifest,{fetchPages=fetchPublicPages,retries=12,delay=10000}={}){
 for(let i=0;i<retries;i++){
  try{
   const pages=await fetchPages(),html=pages.find(p=>p.url==='https://www.coinsieme.it/')?.html||'';
   if(manifest.dynamicHome?require('./homepage-state').verify(html,manifest.dynamicHome):section(html)===manifest.homeHtml)return true;
  }catch(error){if(i+1===retries)console.warn('Verifica homepage inconclusiva: '+error.message);}
  if(i+1<retries)await new Promise(resolve=>setTimeout(resolve,delay));
 }
 return false;
}
async function main(mode){
 const api=seg.createApi(process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN||'');
 if(!process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN)throw Error('PAT mancante');
 fs.mkdirSync('scratch',{recursive:true});
 const file='scratch/publication-manifest.json';
 if(mode==='prepare'){
  const calendarChanged=await require('./editorial-calendar').changed(api);
  const pages=await fetchPublicPages();
  const bootstrap=!require('./news-sections').newsBand(pages.find(x=>x.url==='https://www.coinsieme.it/')?.html||'');
  let newsRecordIds;
  if(bootstrap){
   const launch=require('../content/rassegna/launch-20261217.json'),records=await all(api);
   for(const expected of launch){const f=records.find(r=>r.id===expected.recordId)?.fields;
    if(!f||!['pubblica','pubblicata'].includes(f.stato)||f.url_fonte!==expected.source||f.sezione!==expected.section||f.titolo_editoriale!==expected.title||f.sintesi_editoriale!==expected.summary)throw Error('Primo rilascio sospeso: record approvato non pronto '+expected.recordId);
   }
   newsRecordIds=launch.map(x=>x.recordId);
  }
  const manifest=await prepare(api,{pages,recordId:process.env.SEGNALAZIONE_RECORD_ID||'',newsRecordIds,dynamicHome:true,...(bootstrap?{prepareSegments:async()=>({items:[],errors:[]})}:{})});
  if(calendarChanged)manifest.count=Math.max(1,manifest.count);
  // Retry a pending status confirmation without rebuilding an already correct site.
  if(manifest.count===0&&(manifest.items.length||manifest.news.length)){
   const results=[...await seg.confirm(api,manifest,{retries:1}),...await confirmNews(api,manifest,{retries:1})];
   if(results.some(r=>r.status==='not_verified_pending'))throw Error('Conferma pendente non verificata; nessun deploy avviato');
  }
  fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');
  if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'count='+manifest.count+'\n');
  seg.reportPreparationErrors(manifest);
  for(const error of manifest.newsErrors)console.warn('::warning::Notizia '+error.recordId+': '+error.error);
  console.log(JSON.stringify({segnalazioni:manifest.items.length,notizie:manifest.news.length,homeChanged:manifest.homeChanged,errors:manifest.newsErrors}));
 }else if(mode==='confirm'){
  const manifest=JSON.parse(fs.readFileSync(file,'utf8'));
  const results=await seg.confirm(api,manifest), newsResults=await confirmNews(api,manifest);
  const homeVerified=await verifyHome(manifest);
  fs.writeFileSync('scratch/publication-result.json',JSON.stringify({results,newsResults,homeVerified,homeTitles:manifest.homeTitles,preparationErrors:[...manifest.errors,...(manifest.newsErrors||[])]},null,2)+'\n');
  console.log(JSON.stringify({results,newsResults,homeVerified}));
  if(!homeVerified||[...results,...newsResults].some(r=>r.status==='not_verified_pending'))throw Error('Verifica pubblica incompleta; consultare artifact');
 }else throw Error('Modalita non valida');
}
if(require.main===module)main(process.argv[2]).catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={prepare,confirmNews,signature,verifyHome};
