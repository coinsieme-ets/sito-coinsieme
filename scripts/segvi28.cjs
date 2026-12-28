const a=require('assert/strict'),fs=require('fs'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome'}),origin=process.argv[2];
 try{for(const width of [320,390,1280]){
 const p=await b.newPage({viewport:{width,height:900},serviceWorkers:'block'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 for(const name of ['index.html','bisogni-vi.html','municipio-vi/card-giver.html','municipio-vi/sollievo.html','municipio-vi/progetto-di-vita.html']){
  const r=await p.goto(origin+'/sportello/'+(name==='index.html'?'#bisogni-vi':name),{waitUntil:'domcontentloaded'});
  a.equal(r.status(),200);a.deepEqual(await r.body(),fs.readFileSync('_site/sportello/'+name));
  const target=p.locator('a[href="tel:0669608942"]').first();
  a(await target.count());
  if(name==='index.html'){
   const section=p.locator('#bisogni-vi');
   a(await section.locator('a[href="tel:0641434767"]').count());
   const phone=section.locator('a[href="tel:0669608942"]').first();
   for(const parent of await phone.locator('xpath=ancestor::details[not(@open)]').all()) await parent.locator(':scope > summary').press('Enter');
   a(await phone.isVisible());await phone.focus();a(await phone.evaluate(e=>e===document.activeElement));
   const t=await section.innerText();for(const v of ['00133','Balbiani','senza appuntamento','14:30','16:30','06 6960 8941','06 6960 8943'])a(t.includes(v),v);
  }
 }
 await p.close();console.log('VI OK',width)
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
