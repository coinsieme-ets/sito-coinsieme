const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const browser=await chromium.launch({...(process.platform==='win32'?{channel:'msedge'}:{}),headless:true}),checks=[],origin=process.env.BUONI_TEST_ORIGIN||'http://127.0.0.1:8883';
try{for(const width of [320,390,1440]){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.addInitScript(()=>{Date.now=()=>Date.parse('2026-12-17T18:00:00+01:00');});
 const response=await page.goto(origin+'/anteprima-sportello/#vi-buoni-lazio-2027');assert.equal(response.status(),200);
 const card=page.locator('#vi-buoni-lazio-2027');await card.locator('details>summary').click();
 await page.waitForFunction(()=>document.querySelector('[data-appuntamento-fine]').dataset.temporalState);
 assert.deepEqual(await card.locator('[data-temporal-state]').evaluateAll(nodes=>nodes.map(n=>n.dataset.temporalState)),['unconfirmed','past','past']);
 assert.doesNotMatch(await card.innerText(),/10 dicembre|prossimo turno/);
 for(const zoom of [100,200]){await page.evaluate(z=>document.documentElement.style.fontSize=z===200?'200%':'',zoom);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));checks.push({width,text:zoom,pass:true});}
 await page.evaluate(()=>{Date.now=()=>Date.parse('2026-12-30T12:00:00+01:00');window.dispatchEvent(new Event('focus'));});
 assert.deepEqual(await card.locator('[data-temporal-state]').evaluateAll(nodes=>nodes.map(n=>n.dataset.temporalState)),['past','past','past']);assert.match(await card.locator('[data-scadenza]').innerText(),/^Termine trascorso/);
 assert.deepEqual(errors,[]);await page.close();
}
const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});await plain.goto(origin+'/anteprima-sportello/#vi-buoni-lazio-2027');const text=await plain.locator('#vi-buoni-lazio-2027').textContent();assert.doesNotMatch(text,/prossimo turno|10 dicembre/);assert.match(text,/da confermare/i);await plain.close();
fs.mkdirSync('scratch',{recursive:true});fs.writeFileSync('scratch/buoni-lazio-browser.json',JSON.stringify({result:'PASS',checks,withoutJavaScript:'Neutral dates; no stale upcoming claim',simulation:'17 December 18:00 and 30 December 12:00 Europe/Rome'},null,2));console.log('PASS: 6 prove reflow, JS e fallback, date simulate, nessun errore JS');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
