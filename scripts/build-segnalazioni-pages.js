'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {canonicalUrl}=require('./rassegna-urls');
const {resolveNewsImage}=require('./news-images');
const {isUsefulNews,usefulBadge}=require('./news-kind');
const escape=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function shell(title,canonical,body){
  return '<!DOCTYPE html><html lang="it"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
    '<title>'+escape(title)+' | COINSIEME</title><link rel="canonical" href="'+escape(canonical)+'">'+
    '<link rel="stylesheet" href="/css/style.css"></head><body><header class="container" style="padding:24px 0">'+
    '<a href="/">Fondazione COINSIEME ETS</a></header><main class="container" style="max-width:900px;padding:32px 0 64px">'+body+
    '</main><footer class="container" style="padding:24px 0"><a href="/rassegna.html">Tutta la rassegna</a> · <a href="/">Torna alla homepage</a></footer></body></html>';
}
function newsImage(item){return '<img src="'+escape(resolveNewsImage(item))+'" alt="'+escape(item.titolo_editoriale)+'" loading="lazy" style="width:100%;max-height:450px;object-fit:contain;margin:20px 0">';}
function page(item,id){
 return shell(item.titolo_editoriale,canonicalUrl(item,id),'<article data-segnalazione="'+id+'">'+
   '<p>Rassegna stampa · '+escape(item.categoria)+'</p><h1><a href="'+escape(item.url_fonte)+'" target="_blank" rel="noopener noreferrer">'+escape(item.titolo_editoriale)+'</a></h1>'+
   newsImage(item)+'<p>Pubblicazione su COINSIEME: <time datetime="'+escape(item.data_pubblicazione)+'">'+escape(item.data_pubblicazione)+'</time>'+
   (item.data_fonte?' · Data della fonte: <time datetime="'+escape(item.data_fonte)+'">'+escape(item.data_fonte)+'</time>':'')+'</p>'+
   '<p style="font-size:1.15rem;line-height:1.7;margin:24px 0">'+require('./muse27').body(item,escape)+'</p>'+
   '<p>Fonte: '+escape(item.fonte)+'</p><p><a href="'+escape(item.url_fonte)+'" target="_blank" rel="noopener noreferrer">Leggi l’articolo sulla fonte originale</a></p></article>');
}
function build(root=path.join(__dirname,'..')){
 const overlayFile=path.join(root,'scratch/home-editorial.json');
 const overlay=fs.existsSync(overlayFile)?JSON.parse(fs.readFileSync(overlayFile,'utf8')):{};
 const items=JSON.parse(fs.readFileSync(path.join(root,'content/rassegna/notizie-esterne.json'),'utf8')).map(x=>({...x,...overlay[x.id]}));
 const dir=path.join(root,'rassegna');fs.mkdirSync(dir,{recursive:true});
 const cards=[];
 for(const item of items){
  if(!require('./news-editorial-guard').canPublish(item)){
   // Keep shared URLs usable without republishing unverified editorial content.
   for(const id of [...new Set([...(item.segnalazioni||[]),...(item.notizie||[])])]){
    if(!/^rec[a-zA-Z0-9]{14}$/.test(id))throw Error('ID segnalazione non valido nel dataset');
    const html=shell('Segnalazione in verifica',canonicalUrl(item,id),'<h1>Segnalazione in verifica editoriale</h1><p>Questa segnalazione non viene attualmente proposta nella rassegna. Il contenuto della fonte richiede una verifica prima di una nuova pubblicazione.</p>');
    fs.writeFileSync(path.join(dir,id+'.html'),html.replace('</head>','<meta name="robots" content="noindex,follow"></head>'));
   }
   continue;
  }
  if(item.url_fonte==='https://www.pmi.it/economia/lavoro/445134/documenti-legge-104.html' &&
     item.segnalazioni?.includes('rec3WGDbuCbS3AAmr')){
   cards.push(fs.readFileSync(path.join(__dirname,'guida104.html'),'utf8'));
   fs.copyFileSync(path.join(__dirname,'guida104-rimando.html'),path.join(dir,'rec3WGDbuCbS3AAmr.html'));
   continue;
  }
  if(isUsefulNews(item)){
   const file=path.join(root,new URL(item.url_fonte).pathname);
   if(!fs.existsSync(file))throw Error('Scheda COINSIEME completa mancante: '+item.url_fonte);
   cards.push('<article class="rassegna-card" style="margin-bottom:24px">'+usefulBadge+'<p>A cura di Fondazione COINSIEME ETS</p><h2><a href="'+escape(item.url_fonte)+'">'+escape(item.titolo_editoriale)+'</a></h2><p><time datetime="'+escape(item.data_pubblicazione)+'">'+escape(item.data_pubblicazione)+'</time></p><p>'+escape(item.sintesi_editoriale)+'</p><a href="'+escape(item.url_fonte)+'">Leggi la scheda COINSIEME</a></article>');
   continue;
  }
  for(const id of [...new Set([...(item.segnalazioni||[]),...(item.notizie||[])])]){
   if(!/^rec[a-zA-Z0-9]{14}$/.test(id))throw new Error('ID segnalazione non valido nel dataset');
   fs.writeFileSync(path.join(dir,id+'.html'),page(item,id));
   if(id===(item.segnalazioni?.[0]||item.notizie?.[0]))cards.push('<article class="rassegna-card" style="margin-bottom:24px">'+newsImage(item)+'<h2><a href="/rassegna/'+id+'.html">'+escape(item.titolo_editoriale)+'</a></h2><p>'+escape(require('./muse27').match(item)?item.sintesi_editoriale.split('\n')[0]:item.sintesi_editoriale)+'</p><p>Fonte: '+escape(item.fonte)+'</p></article>');
  }
 }
 fs.writeFileSync(path.join(root,'rassegna.html'),shell('Rassegna stampa','https://www.coinsieme.it/rassegna.html','<h1>Rassegna stampa</h1><p>Le segnalazioni pubblicate da COINSIEME, con i collegamenti alle fonti.</p>'+cards.join('\n')));
 const homepage=path.join(root,'index.html');
 let html=fs.readFileSync(homepage,'utf8');
 html=html.replace(/<p data-segnalazioni-archive[\s\S]*?<\/p>\s*/g,'');
 html=html.replace('<!-- CMS_RASSEGNA_SECTION_END -->','<p data-segnalazioni-archive class="container" style="padding:20px 0"><a href="/rassegna.html">Leggi tutte le segnalazioni nella rassegna stampa</a></p>\n<!-- CMS_RASSEGNA_SECTION_END -->');
 // Preserve legacy public anchors, without changing any already-published Airtable field.
 for(const item of items){
  if(!(item.segnalazioni||[]).length)continue;
  const {inspectPage}=require('./verify-publication');
  html=html.replace(/<article\b[^>]*>[\s\S]*?<\/article>/gi,card=>
   inspectPage(card,item.url_fonte,item.titolo_editoriale)&&!/^<article[^>]*\sid=/.test(card)?
   card.replace('<article ','<article id="segnalazione-'+item.segnalazioni[0]+'" '):card);
 }
 fs.writeFileSync(homepage,html);
 console.log('Pagine rassegna generate: '+cards.length);
}
if(require.main===module)build();
module.exports={build,page};
