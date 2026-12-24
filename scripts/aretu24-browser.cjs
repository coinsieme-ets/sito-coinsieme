const {chromium}=require('playwright'),assert=require('node:assert/strict');
const origin=process.argv[2],folder='/rassegna/attualita/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const width of [390,1280])for(const id of require('../scratch/aretu.json').map(x=>x.notizie[0])){
   const href='/rassegna/'+id+'.html', item=require('../scratch/aretu.json').find(n=>n.notizie?.includes(id));
   const p=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
   await p.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   assert((await p.goto(origin+'/',{waitUntil:'domcontentloaded'})).ok());
   assert.equal(await p.locator('a[href="'+href+'"],video[src*="auguri.mp4"],a[href*="facciamoci-posto-"]').count(),0);
   assert.equal(await p.locator('[data-cover="cerchi-un-aiuto-vicino-a-casa-coinsieme-si-costruisce-con-te"]').count(),1);
   const category=p.locator('a[href="'+folder+'"],a[href="'+origin+folder+'"]').first();
   await category.click();
   await p.waitForURL(origin+folder);
   assert.equal(await p.locator('h2 a[href="'+href+'"]').count(),1);
   await p.locator('a[href="/rassegna.html"]').first().click();await p.waitForURL(origin+'/rassegna.html');
   const story=p.locator('h2 a[href="'+href+'"]');
   assert.equal(await story.count(),1);
   assert.equal(await story.innerText(),item.titolo_editoriale);
   await story.click();await p.waitForURL(origin+href);
   const article=p.locator('article');
   assert((await article.textContent()).includes(item.sintesi_editoriale));
   assert((await article.textContent()).includes(item.fonte));
   assert.equal(await article.getByText('Leggi l’articolo sulla fonte originale',{exact:true}).getAttribute('href'),item.url_fonte);
   assert.equal(await article.locator('a[href="'+item.url_fonte+'"]').count(),2);
   assert.equal(await article.locator('img').count(),0);
   console.log('OK',width,p.url());await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
