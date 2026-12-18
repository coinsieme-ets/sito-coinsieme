const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const origin=process.argv[2],reports=[];
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{for(const width of [1280,768,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(origin+'/sportello/',{waitUntil:'networkidle'});
  assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'index,follow');
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://www.coinsieme.it/sportello/');
  assert.equal(await page.locator('#servizi-scelte input').count(),9);
  assert.equal(await page.locator('#sportello-esempi article').count(),6);
  assert(!(await page.locator('body').innerText()).includes('Versione dimostrativa.'));
  assert(await page.locator('#unico-catalogo').evaluate(e=>!e.open));
  assert(await page.locator('#unico-storie').evaluate(e=>!e.open));
  assert(await page.locator('#dp-ufficio').evaluate(e=>e.nextElementSibling?.id==='nota-ascolto'));
  const wa=new URL(await page.locator('.unico-whatsapp a').getAttribute('href'));assert.equal(wa.pathname,'/393757869684');assert.equal(wa.searchParams.get('text'),'Buongiorno, vi scrivo dallo Sportello COINSIEME…');
  const fixed=await page.locator('.unico-whatsapp').evaluate(e=>({position:getComputedStyle(e).position,bottom:e.getBoundingClientRect().bottom,height:innerHeight}));assert.equal(fixed.position,'fixed');assert(Math.abs(fixed.bottom-fixed.height)<2);
  await page.getByRole('link',{name:'Municipio VI',exact:true}).click();
  assert(await page.locator('#municipio-vi').isVisible());assert(!(await page.locator('#municipio-v').isVisible()));assert(!(await page.locator('#municipio-vii').isVisible()));
  await page.getByRole('link',{name:'Esplora per argomento',exact:true}).click();await page.locator('#esplora-servizi').waitFor({state:'visible'});
  await page.locator('#servizio-vicinato').check();
  await page.getByRole('link',{name:'Esplora i nidi e le informazioni per le famiglie',exact:true}).click();await page.locator('#bambini-famiglie').waitFor({state:'visible'});assert.equal(await page.locator('.family-list>details').count(),115);
  await page.goto(origin+'/anteprima-sportello/?origine=collaudo#sportello-esempi',{waitUntil:'networkidle'});
  await page.waitForURL('**/sportello/?origine=collaudo#sportello-esempi');await page.locator('#sportello-esempi').waitFor({state:'visible'});
  assert.equal(await page.locator('#sp-examples-note').innerText(),'Esempi ispirati a richieste reali, nomi di fantasia.');
  assert.equal(await page.locator('.sp-example time').count(),6);
  await page.locator('#unico-storie>summary').focus();await page.keyboard.press('Enter');assert(await page.locator('#unico-storie').evaluate(e=>!e.open));await page.keyboard.press('Enter');assert(await page.locator('#unico-storie').evaluate(e=>e.open));
  const reflow=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert(reflow.scroll<=reflow.width,'Scorrimento laterale');
  await page.screenshot({path:'scratch/sportello-unico-'+width+'.png'});
  if(width===320){await page.addStyleTag({content:'html{font-size:36px!important}'});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Scorrimento con testo ingrandito');}
  await page.goto(origin+'/anteprima-sportello/municipio-vi/caregiver.html?origine=collaudo#main-content',{waitUntil:'networkidle'});await page.waitForURL('**/sportello/municipio-vi/caregiver.html?origine=collaudo#main-content');
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://www.coinsieme.it/sportello/municipio-vi/caregiver.html');
  await page.goto(origin+'/',{waitUntil:'networkidle'});assert.equal(await page.locator('.rf-doors article').count(),3);assert(await page.locator('.rf-doors').evaluate(e=>!!(e.compareDocumentPosition(document.querySelector('#community-editorial-title'))&Node.DOCUMENT_POSITION_FOLLOWING)));
  assert.equal(await page.locator('.rf-newsletter,input[type="email"]').count(),0);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(origin+'/sostienici/',{waitUntil:'networkidle'});assert((await page.locator('main').innerText()).includes('08429760583'));assert.equal(await page.locator('form').count(),0);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);reports.push({width,keyboard:true,anchors:true,query:true,onlyChosenMunicipio:true,nidi:115,examples:6,reflow:true,largeText:width===320});await page.close();
 }}finally{await browser.close();}
 fs.writeFileSync('scratch/sportello-unico-browser.json',JSON.stringify(reports,null,2));console.log(reports);
})().catch(e=>{console.error(e);process.exitCode=1;});
