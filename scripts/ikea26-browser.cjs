const {chromium}=require('playwright'),assert=require('node:assert/strict');
const origin=process.argv[2],slug='ikea-arredamento-accessibile-autonomia-in-casa',uri='/articoli/'+slug+'/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [390,1280]){
 const p=await browser.newPage({viewport:{width,height:844},javaScriptEnabled:false,serviceWorkers:'block'});
 const canonical='https://www.coinsieme.it'+uri;
 await p.route('**/*',r=>{
  const url=r.request().url();
  if(new URL(url).origin===origin)return r.continue();
  if(origin==='http://127.0.0.1:8883'&&url===canonical&&r.request().isNavigationRequest())
   return r.fulfill({status:302,headers:{location:origin+uri}});
  return r.abort();
 });
 assert((await p.goto(origin+'/')).ok());
 const scope=p.locator('[data-cover="'+slug+'"]');
 const img=scope.locator('img').first();
 await img.scrollIntoViewIfNeeded({timeout:12000});
 await img.evaluate(e=>e.decode());
 assert(await img.isVisible());
 const box=await img.boundingBox(); console.log('cover',width,box);
 assert(box.width>150&&box.x>=0&&box.x+box.width<=width+1);
 await p.screenshot({path:process.env.RUNNER_TEMP+'/ikea-'+width+'.png',fullPage:true});
 await scope.locator('a[href="'+canonical+'"],a[href="'+uri+'"]').first().click();
 await p.waitForURL(origin+uri);
 assert((await p.locator('h1').innerText()).includes('IKEA'));
 await p.locator('img[src*="'+slug+'"]').first().evaluate(e=>e.decode());
 assert((await p.goto(origin+'/articoli.html')).ok());
 for(const u of [uri,'/articoli/facciamoci-posto-un-natale-per-chi-abita-accanto/'])assert.equal(await p.locator('a[href="'+u+'"],a[href="https://www.coinsieme.it'+u+'"]').count(),1);
 console.log('OK',width,origin+uri);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
