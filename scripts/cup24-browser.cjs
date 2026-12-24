const {chromium}=require('playwright'),assert=require('node:assert/strict');
const origin=process.argv[2],slug='cup-del-lazio-una-nuova-speranza-per-1800-lavoratori',uri='/articoli/'+slug+'/';
const item=require('./editorial-calendar').readPrivate().find(a=>a.slug===slug).item;
const norm=x=>x.replace(/\s+/g,' ').trim();
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{for(const width of [390,1280]){
 const p=await browser.newPage({viewport:{width,height:844},javaScriptEnabled:false,serviceWorkers:'block'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 assert((await p.goto(origin+'/')).ok());
 assert(await p.locator('[data-cover="facciamoci-posto-un-natale-per-chi-abita-accanto"] video').isVisible());
 const a=p.locator('.editorial-row h3 a').first();
 assert.equal(await a.getAttribute('href'),'https://www.coinsieme.it'+uri);
 if(origin==='http://127.0.0.1:8883')await p.route('https://www.coinsieme.it'+uri,r=>r.fulfill({status:302,headers:{location:origin+uri}}));
 assert.equal(norm(await a.innerText()),item.title);
 await a.click();await p.waitForURL(origin+uri);
 assert.equal(norm(await p.locator('h1').innerText()),item.title);
 assert((await p.locator('body').innerText()).includes(item.author));
 const body=p.locator('.article-body');
 const expected=norm(item.body.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replaceAll('**',''));
 assert(norm(await body.innerText()).includes(expected),'Testo difforme');
 for(const m of item.body.matchAll(/\]\((https:[^)]+)\)/g))assert(await body.locator('a[href="'+m[1]+'"]').count());
 const logo=body.locator('figure img').first();await logo.scrollIntoViewIfNeeded();assert(await logo.evaluate(n=>n.naturalWidth>0&&new URL(n.src).pathname==='/assets/official_logo.png'));
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert((await p.goto(origin+'/articoli.html')).ok());
 assert.equal(await p.locator('a.archivio-card[href="'+uri+'"]').count(),1);
 console.log('OK',width,origin);await p.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
