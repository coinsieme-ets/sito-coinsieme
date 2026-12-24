const {chromium}=require('playwright'),assert=require('node:assert/strict');
const origin=process.argv[2],expected=require(process.env.RUNNER_TEMP+'/columns.json');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{for(const width of [390,1280]){
 const p=await browser.newPage({viewport:{width,height:844},javaScriptEnabled:false,serviceWorkers:'block'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 assert((await p.goto(origin+'/')).ok());
 const columns=p.locator('.info-column');assert.equal(await columns.count(),3);
 for(let i=0;i<3;i++){
 const rows=columns.nth(i).locator('article');
 assert.deepEqual(await rows.evaluateAll(nodes=>nodes.map(n=>n.dataset.newsId)),expected[i]);
 for(const row of await rows.all()){
 const a=row.locator('h3 a');assert(await a.isVisible());
 const box=await a.boundingBox();assert(box.width>0&&box.x>=0&&box.x+box.width<=width+1);
 }}
 for(const id of ['recZqv0whE6qdUt1n','recVIhRKdQEEtoeYH','rectfWSplDLLsLBmo','rechyWHOnxcOEpr1W','recXUxZBgQeUfMBo3']){
 const href='/rassegna/'+id+'.html';
 const a=p.locator('.info-column h3 a[href="'+href+'"]');
 const title=await a.innerText();
 await a.click();await p.waitForURL(origin+href);
 assert.equal((await p.locator('h1').innerText()).trim(),title.trim());
 await p.goto(origin+'/');
 }
 console.log('OK',width,origin);await p.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
