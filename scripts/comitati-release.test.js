'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const release=require('./comitati-release');
test('La regia Airtable prevale sulla vecchia apertura fissa',()=>{
 const feature=require('./silvia-feste-editoriale'),state=require('./homepage-state');
 const old={slug:feature.slug,title:'Feste',date:'2026-12-14',rilevanza_home:'solo_archivio'};
 const next={slug:release.slug,title:'Comitati',date:'2026-12-16',rilevanza_home:'principale'};
 assert.equal(feature.article(old).rilevanza_home,'solo_archivio');
 assert.equal(state.publicState([old,next],[],'2026-12-16').selection.cover.id,release.slug);
 assert.equal(state.publicState([old,{...next,visible:false}],[],'2026-12-16').selection.cover,null);
});
test('Cambio apertura: solo pagina approvata, dipendenze, archivio e singola voce ricerca',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'comitati-'));
 try{
  const output=path.join(dir,'out'),generated=path.join(dir,'gen');
  const write=(root,n,v)=>{fs.mkdirSync(path.dirname(path.join(root,n)),{recursive:true});fs.writeFileSync(path.join(root,n),v);};
  const uri='/articoli/'+release.slug+'/',old=require('./silvia-feste-editoriale').slug;
  const rows='<div class="articles-column"><h3>Le riflessioni di COINSIEME</h3></div><div class="news-column">';
  const home='<header>immutato</header><article data-cover="'+old+'">vecchio</article>'+rows+'<footer>immutato</footer>';
  const cover='<article data-cover="'+release.slug+'"><a href="'+uri+'">nuovo</a></article>';
  write(generated,'index.html',home.replace(/<article[\s\S]*?<\/article>/,cover));
  const card=(slug,title)=>'<a href="/articoli/'+slug+'/" class="archivio-card archivio-card-link" data-title="'+title+'">'+title+'</a>';
  write(output,'articoli.html','<span id="archivio-stats-count">1</span>'+card('storico','z'));
  write(generated,'articoli.html',card(release.slug,'Comitati'));
  const image='assets/editoriale/generated/'+release.slug+'.jpg';write(generated,image,'copertina approvata');
  write(generated,uri.slice(1)+'index.html','Andrea Valenti Ma a che servono i comitati di quartiere? rel="canonical" href="https://www.coinsieme.it'+uri+'" <img src="../../'+image+'"><script src="//cdn.iubenda.com/cs/gpp/stub.js"></script>');
  const index='assets/home-dinamica/search-index.js',entry={url:'/storico/',text:'immutato'};
  write(output,index,'window.CoinsiemeSearchIndex = '+JSON.stringify([entry])+';\n');
  write(generated,index,'window.CoinsiemeSearchIndex = '+JSON.stringify([entry,{url:uri}])+';\n');
  const state={selection:{cover:{id:release.slug,kind:'article',source:'Andrea Valenti',date:'2026-12-16',prominence:'principale'},articles:[]}},allowed=new Set();
  assert.throws(()=>release.insert(home,generated,output,allowed,{selection:{...state.selection,cover:{...state.selection.cover,source:'Altro'}}}));
  const result=release.insert(home,generated,output,allowed,state);
  assert.equal(result,home.replace(/<article[\s\S]*?<\/article>/,cover));
  assert.deepEqual([...allowed].sort(),['articoli.html',uri.slice(1)+'index.html',index,image].sort());
  assert.equal(fs.readFileSync(path.join(output,image),'utf8'),'copertina approvata');
  assert.equal(release.insert(result,generated,output,new Set(),state),result);
  const entries=JSON.parse(fs.readFileSync(path.join(output,index),'utf8').replace('window.CoinsiemeSearchIndex = ','').trim().slice(0,-1));assert.deepEqual(entries,[entry,{url:uri}]);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
