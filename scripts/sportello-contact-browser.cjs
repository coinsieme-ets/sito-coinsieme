const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const origin=process.argv[2],reports=[];
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{for(const width of [1280,768,320]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.goto(origin+'/anteprima-sportello/#nota-ascolto',{waitUntil:'networkidle'});
  assert.equal(await page.locator('#servizi-scelte input').count(),9);
  assert.equal(await page.locator('#sportello-esempi article').count(),6);
  assert.equal(await page.locator('.sp-example time').count(),6);
  assert((await page.locator('#sp-examples-note').innerText()).includes('non verificate sui messaggi originali'));
  assert.equal(await page.locator('.sp-whatsapp-button').getAttribute('href'),'https://wa.me/393757869684');
  assert.equal(await page.locator('.sp-examples-button').getAttribute('href'),'https://wa.me/393757869684');
  assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'index,follow');
  assert(!(await page.locator('body').innerText()).includes('Versione dimostrativa.'));
  await page.locator('#servizio-vicinato').check();
  assert((await page.locator('#servizi-risultati').innerText()).includes('Informazione orientativa'));
  await page.getByRole('link',{name:'Esplora i nidi e le informazioni per le famiglie',exact:true}).click();
  await page.locator('#bambini-famiglie').waitFor({state:'visible'});assert.equal(await page.locator('.family-list>details').count(),115);
  await page.getByRole('link',{name:'Torna a Famiglia e quartieri',exact:true}).focus();
  await page.keyboard.press('Enter');assert(await page.locator('#servizio-vicinato').isChecked());
  await page.locator('.sp-examples-button').focus();await page.keyboard.press('Tab');assert.notEqual(await page.locator('body').evaluate(()=>document.activeElement?.className),'btn sp-examples-button');
  const reflow=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert(reflow.scroll<=reflow.width,'Scorrimento orizzontale');
  await page.locator('#sportello-esempi').scrollIntoViewIfNeeded();
  await page.screenshot({path:'scratch/sportello-contatto-'+width+'.png',fullPage:false});
  if(width===320){await page.addStyleTag({content:'html{font-size:36px!important}'});const large=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert(large.scroll<=large.width,'Scorrimento orizzontale con testo ingrandito');}
  reports.push({width,nineCategories:true,nidi:115,examples:6,reflow:true,keyboard:true,largeText:width===320});await page.close();
 }}finally{await browser.close();}
 fs.writeFileSync('scratch/sportello-contatto-browser.json',JSON.stringify(reports,null,2));console.log(reports);
})().catch(e=>{console.error(e);process.exitCode=1;});
