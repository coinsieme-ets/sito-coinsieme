const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const browser=await chromium.launch({...(process.platform==='win32'?{channel:'msedge'}:{}),headless:true});const findings=[];const origin=process.env.SPORTELLO_TEST_ORIGIN||'http://127.0.0.1:8883';
try{for(const width of [320,390,768,1440]){
const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
const response=await page.goto(origin+'/anteprima-sportello/');assert.equal(response.status(),200);
await page.waitForFunction(()=>document.querySelectorAll('.family-list details').length===115);
assert.ok(await page.evaluate(()=>Boolean(document.querySelector('.coinsieme-welcome-audio').compareDocumentPosition(document.getElementById('cerca-servizio'))&Node.DOCUMENT_POSITION_FOLLOWING)));
await page.locator('#cerca-servizio>a').click();
await page.locator('#nidi-municipio').selectOption('VI');assert.equal(await page.locator('.family-list details').count(),41);
await page.locator('#nidi-nome').fill('crocco');assert.equal(await page.locator('.family-list details').count(),1);
await page.locator('#nidi-nome').fill('zzzzzz');assert.equal(await page.locator('.family-list details').count(),0);
await page.locator('#nidi-nome').fill('');await page.locator('#nidi-municipio').selectOption('');
await page.locator('#cerca-tutti').fill('asilo nido');await page.locator('#cerca-tutti').press('Enter');assert.match(await page.locator('#cerca-servizio [role=status]').innerText(),/116 risultati/);
await page.locator('#cerca-tutti').fill('badante');await page.locator('#cerca-tutti').press('Enter');assert.ok(await page.locator('.family-results article').count()>0);
await page.locator('#cerca-tutti').fill('zzzzzzz');await page.locator('#cerca-tutti').press('Enter');assert.match(await page.locator('.family-results').innerText(),/Nessun risultato/);
await page.locator('#cerca-tutti').fill('');await page.locator('#cerca-tutti').press('Enter');
await page.locator('.family-list details').first().locator('summary').click();
for(const zoom of [100,200]){
await page.evaluate(z=>document.documentElement.style.fontSize=z===200?'200%':'',zoom);
const overflow=await page.evaluate(()=>({doc:document.documentElement.scrollWidth,win:innerWidth,offenders:[...document.querySelectorAll('.family-preview *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,5).map(e=>e.tagName+'.'+e.className)}));
findings.push({width,text:zoom,overflow,errors});
assert.ok(overflow.doc<=width+1,JSON.stringify(findings.at(-1)));
}
await page.locator('#cerca-tutti').focus();await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Cerca');
assert.deepEqual(errors,[]);await page.close();
}
fs.mkdirSync('scratch',{recursive:true});fs.writeFileSync('scratch/sportello-famiglie-browser.json',JSON.stringify({passed:true,findings},null,2));console.log('PASS: 115 schede, benvenuto in apertura, filtri, sinonimi, ricerca generale, assenza risultati, tastiera, 4 viewport con testo100/200% e nessun errore JS');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
