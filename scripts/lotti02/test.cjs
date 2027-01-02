const a=require('node:assert/strict'),fs=require('fs'),{chromium}=require('playwright');
const origin=process.argv[2],care='/rassegna/recr5wsEGBsFHEzCd.html';
(async()=>{
 const browser=await chromium.launch(process.env.LOCAL?{executablePath:'/usr/bin/chromium'}:{channel:'chrome'});
 try{
 await require('../verify-publication').fetchPublicPages(async url=>({ok:true,text:async()=>fs.readFileSync('_site/'+(url.endsWith('/')?'index.html':'articoli.html'),'utf8')}));
 const probe=await browser.newPage({javaScriptEnabled:false});
 await probe.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 for(const [from,to] of Object.entries(require('./aliases.json'))){
   if(!/caregiver|scelte-difficili|badante-o-casa/.test(from))continue;
   await probe.goto(origin+from,{waitUntil:'commit'});await probe.waitForURL(origin+to,{waitUntil:'domcontentloaded'});
   a.equal(await probe.locator('link[rel=canonical]').getAttribute('href'),'https://www.coinsieme.it'+to);
   console.log('Redirect OK',from);
 }
 await probe.close();
 for(const width of [390,320,1280])for(const javaScriptEnabled of [true,false]){
 const p=await browser.newPage({viewport:{width,height:850},javaScriptEnabled});p.setDefaultTimeout(7500);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 async function check(url){
  await p.waitForURL(origin+url);await p.waitForLoadState('domcontentloaded');
  const dims=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
  a(dims[1]<=dims[0]+1,url+' '+dims);
 }
 async function enter(sel,url){await p.locator(sel).first().focus();await p.keyboard.press('Enter');await check(url)}
 await p.goto(origin+'/');await check('/');
 if(javaScriptEnabled){
 await p.locator('.community-search summary').click();
 const input=p.locator('#site-search-input');await input.focus();
 await p.waitForFunction(()=>window.CoinsiemeSearchIndex.some(e=>e.type==='Rubrica'));
 const paths=await p.evaluate(()=>window.CoinsiemeSearchIndex.filter(e=>e.type==='Notizia').map(e=>e.url));
 const links=new Set(),general=new Set();
 for(const file of ['rassegna.html','rassegna/notizie-utili/index.html','rassegna/attualita/index.html','rassegna/domotica-e-innovazione/index.html']){
  const html=fs.readFileSync('_site/'+file,'utf8');
  const cards=[...html.matchAll(/<article class="rassegna-card">[\s\S]*?<\/article>/g)];
  a(cards.length>0);
  for(const [card] of cards){
   const u=card.match(/<h2><a href="([^"]+)"/)[1].replace(/^https:\/\/www\.coinsieme\.it\//,'/');
   links.add(u);if(file==='rassegna.html')general.add(u);
  }
  console.log(file,cards.length,links.size);
 }
 console.log('News',paths.length,links.size,'solo categoria',[...links].filter(u=>!general.has(u)));
 a(general.size>=230);a(links.size>=228);a.equal(paths.length,links.size);a.deepEqual(new Set(paths),links);
 for(const u of paths)if(u.startsWith('/'))a(fs.existsSync('_site'+u));else a.equal(u,'https://www.pmi.it/economia/lavoro/445134/documenti-legge-104.html');
 for(const [q,u] of [['caregiver',care],['INPS',care],['Scelte difficili','/scelte-difficili/'],['Badante o casa di riposo','/articoli/badante-o-casa-di-riposo/']]){
 await input.fill(q);await input.press('Enter');const link=await p.locator('#site-search ol a').first().getAttribute('href');console.log(q,link);a.equal(link,u)}
 }
 await enter('.pv a[href="/scelte-difficili/"]','/scelte-difficili/');
 await enter('.pvissue a','/articoli/badante-o-casa-di-riposo/');
 await p.goto(origin+'/articoli.html');await check('/articoli.html');
 if(javaScriptEnabled){await p.selectOption('#archivio-rubrica','Scelte difficili');a.equal(await p.locator('.archivio-card:visible').count(),1)}
 await enter('.pv .sp','/sportello/');
 a.equal(await p.locator('#storico-avvisi #vi-buoni-lazio-2027').count(),1);
 await enter('.pv a[href="/rassegna.html"]','/rassegna.html');
 await enter('h2 a[href="'+care+'"]',care);
 a.deepEqual(errors,[]);console.log('pass',width,javaScriptEnabled);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
