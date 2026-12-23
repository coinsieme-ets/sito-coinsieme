const {chromium}=require('playwright'),assert=require('node:assert/strict');
const origin=process.argv[2],folder='/rassegna/domotica-e-innovazione/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const width of [390,1280])for(const id of require('./cura23/input.json').map(x=>x.notizie[0])){
   const href='/rassegna/'+id+'.html', item=require('./cura23/input.json').find(n=>n.notizie?.includes(id));
   const p=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
   await p.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   assert((await p.goto(origin+'/',{waitUntil:'domcontentloaded'})).ok());
   if(item.stato==='pubblica')assert(await p.locator('a[href="'+href+'"]').count()>0);
   const category=p.locator('a[href="'+folder+'"],a[href="'+origin+folder+'"]').filter({hasText:/notizie tecnologiche/i});
   await category.click();
   await p.waitForURL(origin+folder);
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
