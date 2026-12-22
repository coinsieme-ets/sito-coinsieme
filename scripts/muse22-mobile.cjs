const {chromium}=require("playwright"), assert=require("node:assert/strict");
(async()=>{
const root=process.argv[2], uri='/articoli/cerchi-un-aiuto-vicino-a-casa-coinsieme-si-costruisce-con-te/', title='Cerchi un aiuto vicino a casa? COINSIEME si costruisce con te';
const b=await chromium.launch();
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
await p.route('**/*',r=>r.request().url().startsWith(root+'/')?r.continue():r.abort());
async function check(sel){
const im=p.locator(sel);await im.scrollIntoViewIfNeeded();await im.evaluate(i=>i.decode());
assert(await im.evaluate(i=>{let a=i.getBoundingClientRect();return i.naturalWidth===1536&&i.naturalHeight===864&&a.width>150&&a.left>=-1&&a.right<=innerWidth+1&&a.height>70&&i.alt.includes('carrozzina')}));
}
assert((await p.goto(root+'/')).ok());
const feature=p.locator('article[data-cover]');assert.equal(await feature.count(),1);
assert.equal(await feature.locator('h2 a').innerText(),title);assert.equal(await feature.locator('h2 a').getAttribute('href'),uri);
await check('article[data-cover] img');await feature.locator('h2 a').click();await p.waitForURL(root+uri);
assert.equal(await p.locator('h1').innerText(),title);await check('figure img[src*="cerchi-un-aiuto"]');
assert((await p.locator('body').innerText()).includes('Il canale non gestisce emergenze.'));
assert((await p.goto(root+'/articoli.html')).ok());
for(const url of [uri,'/articoli/le-disabilita-invisibili/'])assert.equal(await p.locator('a.archivio-card[href="'+url+'"]').count(),1);
console.log('OK 390px home, articolo, copertine, archivio');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
