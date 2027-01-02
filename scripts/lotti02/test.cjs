const a=require('node:assert/strict'),fs=require('fs'),{chromium}=require('playwright');
const origin=process.argv[2],care='/rassegna/recr5wsEGBsFHEzCd.html';
(async()=>{
 const browser=await chromium.launch(process.env.LOCAL?{executablePath:'/usr/bin/chromium'}:{channel:'chrome'});
 try{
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
 const links=new Set([...fs.readFileSync('_site/rassegna.html','utf8').matchAll(/href="(\/rassegna\/rec\w{14}\.html)"/g)].map(m=>m[1]));
 console.log('News',paths.length,links.size);a(links.size>=228);a.deepEqual(new Set(paths),links);
 for(const u of paths)a(fs.existsSync('_site'+u));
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
