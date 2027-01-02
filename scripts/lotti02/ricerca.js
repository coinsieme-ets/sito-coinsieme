// Only same-origin published archives, never the editorial queue.
document.addEventListener("DOMContentLoaded",()=>{
(()=>{
 const box=document.querySelector('#site-search-input'), index=window.CoinsiemeSearchIndex;
 if(!box||!Array.isArray(index))return;
 let pending;
 const text=n=>n?.textContent.trim().replace(/\s+/g,' ')||'';
 async function archive(path){
   const r=await fetch(path,{credentials:'omit',cache:'no-cache',redirect:'error'});
   if(!r.ok||r.url!==location.origin+path)throw Error(path);
   const template=document.createElement('template');
   template.innerHTML=await r.text();
   return template.content;
 }
 async function refresh(){
  const [articles,...archives]=await Promise.all(['/articoli.html','/rassegna.html','/rassegna/notizie-utili/','/rassegna/attualita/','/rassegna/domotica-e-innovazione/'].map(archive));
  const rows=new Map();
  function insert(url,title,summary,type,source='',date=''){
    if(title&&!rows.has(url))rows.set(url,{url,title,type,summary:summary.slice(0,190),text:[type,source,summary].join(' '),source,date});
  }
  for(const news of archives)for(const card of news.querySelectorAll('.rassegna-card')){
    const link=card.querySelector('h2 a'),url=(link?.getAttribute('href')||'').replace(/^https:\/\/www\.coinsieme\.it\//,'/');
    const meta=text(card.querySelector('.info-meta'));
    if(!/^\/rassegna\/(?:rec[A-Za-z0-9]{14}|notizie-utili\/[a-z0-9-]+)\.html$/.test(url)
       &&url!=='https://www.pmi.it/economia/lavoro/445134/documenti-legge-104.html')continue;
    const source=text(card.querySelector('.info-source a'));
    insert(url,text(link),text(card.querySelector('.info-summary')),'Notizia',source,meta.match(/Su COINSIEME dal (\d{4}-\d\d-\d\d)/)?.[1]||card.querySelector('time')?.dateTime||'');
  }
  if(!rows.size)throw Error('Rassegna');
  for(const link of articles.querySelectorAll('#archivio-results .archivio-card')){
    const url=link.getAttribute('href');
    if(/^\/articoli\/[a-z0-9-]+\/$/.test(url))insert(url,text(link.querySelector('h2')),text(link),link.dataset.rubrica==='Scelte difficili'?'Inchiesta':'Articolo');
  }
  if(!rows.has('/articoli/badante-o-casa-di-riposo/'))throw Error('Archivio');
  insert('/scelte-difficili/','Scelte difficili','Tutte le inchieste sulle scelte delle famiglie','Rubrica');
  const services=index.filter(e=>!rows.has(e.url)&&!e.url.includes('vi-buoni-lazio-2027'));
  index.splice(0,index.length,...services,...rows.values());
  if(box.value)box.dispatchEvent(new Event('input'));
 }
 function load(){pending??=refresh().catch(()=>{
   const note=document.createElement('p');note.setAttribute('role','status');
   note.innerHTML='Ricerca parziale. Consulta <a href="/rassegna.html">Notizie</a> e <a href="/articoli.html">Archivio</a>.';
   box.closest('form').after(note);
 });}
 box.addEventListener('focus',load);box.addEventListener('input',load);
})();
});
