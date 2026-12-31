const {chromium}=require('playwright'),assert=require('node:assert/strict');
const origin=process.argv[2],slug='gioco-azzardo-ludopatia-roma-est',uri='/articoli/'+slug+'/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [320,390,1280]){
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
 assert((await p.locator('h1').innerText()).includes('Quando il gioco diventa una dipendenza: a Roma Est non sei solo'));
 await p.locator('img[src*="'+slug+'"]').first().evaluate(e=>e.decode());
 const pic=p.locator('img[src*="'+slug+'"]').first();
 assert.equal(await pic.getAttribute('alt'),'Scena illustrativa: un uomo pensieroso e una familiare che gli sta accanto, a casa');
 assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),canonical);
 const txt=await p.locator('body').innerText();
 for(const word of ['800 558822','autoesclusione','primo colloquio','SerD','siti illegali'])assert(txt.includes(word));
 const links=await p.locator('a').evaluateAll(a=>a.map(e=>e.href));
 const pods=[...new Set(links.filter(u=>u.startsWith('https://www.coinsieme.it/sportello/schede/serd-')))];
 assert.deepEqual(pods,['v','vi','vii'].map(z=>'https://www.coinsieme.it/sportello/schede/serd-'+z+'/#gioco'));assert(links.includes('https://www.adm.gov.it/portale/autoesclusione-dal-gioco-a-distanza-giochi')&&links.includes('https://www.coinsieme.it/sportello/schede/#dipendenze'));
 if(width===320)for(const u of [...pods,'https://www.coinsieme.it/sportello/schede/']){
 const resp=await p.request.get(origin+new URL(u).pathname,{maxRedirects:0});assert.equal(resp.status(),200,u);
 assert((await resp.text()).includes(pods.includes(u)?'id="gioco"':'id="dipendenze"'));
 }
 await pic.scrollIntoViewIfNeeded();assert(await pic.isVisible());
 const l=p.locator('a[href="'+pods[0]+'"]').first();await l.focus();assert(await l.evaluate(e=>e===document.activeElement));
 assert((await p.goto(origin+'/articoli.html')).ok());
 for(const u of [uri,'/articoli/podologo-roma-est-studio-domicilio/'])assert.equal(await p.locator('a[href="'+u+'"],a[href="https://www.coinsieme.it'+u+'"]').count(),1);
 console.log('OK',width,origin+uri);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
