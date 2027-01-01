const assert=require('node:assert/strict'),fs=require('fs'),{chromium}=require('playwright');
const origin=process.argv[2];
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [320,390,1280])for(const javaScriptEnabled of [false,true]){
  const p=await b.newPage({viewport:{width,height:850},javaScriptEnabled});
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  for(const [sel,path] of [['.readnew','/articoli/badante-o-casa-di-riposo/'],['nav a:last-child','/mobilita-fuori-casa/']]){
   const res=await p.goto(origin+'/',{waitUntil:'domcontentloaded'});
   assert.equal(res.status(),200);
   assert((await res.body()).equals(fs.readFileSync('_site/index.html')));
   assert.equal(await p.locator('#four nav a').count(),4);
   assert.equal(await p.locator('.needs,.rf-doors').count(),0);
   assert(await p.locator('#coinsieme-benvenuto .hero img.art').isVisible());
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const a=p.locator('#four '+sel);
   await a.focus();await p.keyboard.press('Enter');
   await p.waitForURL(origin+path);
   assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),'https://www.coinsieme.it'+path);
   assert(await p.locator('h1').isVisible());
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(await p.evaluate(()=>Array.from(document.links).filter(x=>x.hash&&x.pathname===location.pathname&&!document.getElementById(x.hash.slice(1))).map(x=>x.hash)),[]);
   assert(await p.locator('a[href^="tel:"]').count()>=4);
   console.log('OK',width,javaScriptEnabled,path);
  }
  await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
