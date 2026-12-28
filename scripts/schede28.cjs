const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [1280,390,320]){
 const p=await browser.newPage({viewport:{width,height:900},javaScriptEnabled:false});
 const origin=process.argv[2],base=origin+'/sportello/schede/';
 await p.goto(origin+'/sportello/');
 const link=p.locator('a[href$="/sportello/schede/"]');
 assert(await link.isVisible());
 assert.equal(await link.getAttribute('href'),'https://www.coinsieme.it/sportello/schede/');
 if(origin.startsWith('https:'))await link.click();else await p.goto(base);
 await p.waitForURL(base);
 const rows=await p.locator('.row').evaluateAll(a=>a.map(e=>e.href));
 assert.equal(new Set(rows).size,27);
 await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Enter');await p.waitForURL(rows[0]);
 const titles=new Set(),desc=new Set();
 for(const url of [base,...rows]){
 assert.equal((await p.goto(url)).status(),200);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 titles.add(await p.title());desc.add(await p.locator('[name=description]').getAttribute('content'));
 if(url!==base)assert.equal(await p.locator(".cta").count(),url.endsWith("/podologia-finocchio/")?2:1);
 if(url!==base)for(const a of (await p.locator(".cta").all()))assert.match(await a.getAttribute("href"),/^(tel:|https:\/\/)/);
 }
 assert.equal(titles.size,28);assert.equal(desc.size,28);console.log('Schede OK',width);
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
