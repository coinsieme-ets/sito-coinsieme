const {chromium}=require('playwright'),assert=require('node:assert/strict');
const origin=process.argv[2],slug='analisi-sangue-prelievi-roma-est-domicilio',uri='/articoli/'+slug+'/';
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
 assert.equal(await p.locator('#four nav a').count(),4);
 assert.equal(await p.locator('#scelte-difficili').count(),1);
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
 assert((await p.locator('h1').innerText()).includes('Analisi del sangue vicino a casa: dove fare i prelievi a Roma Est, anche a domicilio'));
 await p.locator('img[src*="'+slug+'"]').first().evaluate(e=>e.decode());
 const pic=p.locator('img[src*="'+slug+'"]').first();
 assert.equal(await pic.getAttribute('alt'),'Scena illustrativa: un infermiere prepara un prelievo presso il domicilio di una signora anziana');
 assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),canonical);
 const txt=await p.locator('body').innerText();
 for(const word of ['36,15','15 euro','06 328 681','3 gennaio','24 ore lavorative','Fascicolo','Ematolab','Borghesiana'])assert(txt.includes(word),word);
 const links=await p.locator('a').evaluateAll(a=>a.map(e=>e.href));
 for(const u of ["https://www.policlinicocasilino.it/","https://www.usi.it/le-sedi/numidio-quadrato","https://www.usi.it/le-sedi/colle-prenestino","https://www.coinsieme.it/sportello/schede/#sanita","https://www.aslroma2.it/index.php/strutture-6d/centri-prelievi-6","https://www.policlinicocasilino.it/prenotazioni/","https://www.usi.it/le-sedi/borghesiana","https://www.usi.it/le-sedi/cinecitta","https://www.ematolab.com/","https://www.gazzettaufficiale.it/atto/serie_generale/caricaDettaglioAtto/originario?atto.codiceRedazionale=26A04955&atto.dataPubblicazioneGazzetta=2026-09-19","https://www.dalpasso.it/wp-content/uploads/2026/09/DM_tariffe_RM_signed.pdf","https://www.aslroma2.it/index.php/component/content/article/1334-servizi-on-line-cittadini-new?Itemid=1794&catid=45","https://www.aslroma2.it/attachements/j4/com_content.article/Faq-Prelievi-ematici-a-domicilio.pdf#page=1","https://www.aslroma2.it/index.php/servizi/assistenza-domiciliare-mn?id=12&view=page","https://www.coinsieme.it/sportello/schede/ematolab/","https://www.ematolab.com/prelievi-a-domicilio/","https://www.ematolab.com/prenotazione-esami-online/","https://labiperione.it/?page_id=1298","https://www.emmepilab.com/prelievi-a-domicilio-roma/","https://www.coinsieme.it/sportello/schede/#domicilio","https://www.policlinicocasilino.it/elenco-esami-di-laboratorio-regime-ssn/","https://salutelazio.it/it/servizi/referto-con-un-click","https://salutelazio.it/it/servizi/deleghe-per-l-accesso-all-fse","https://www.coinsieme.it/sportello/"])assert(links.includes(u),'Link non reso: '+u);
 const pods=['schede/#sanita','schede/ematolab/','schede/#domicilio',''].map(x=>'https://www.coinsieme.it/sportello/'+x);
 for(const u of pods){
 assert(links.includes(u),u);
 const link=new URL(u);
 const resp=await p.request.get(origin+link.pathname,{maxRedirects:0});assert.equal(resp.status(),200,u);
 if(link.hash)assert((await resp.text()).includes('id="'+link.hash.slice(1)+'"'));
 }
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert(await p.locator('#four').count()===0);
 await pic.scrollIntoViewIfNeeded();assert(await pic.isVisible());
 const l=p.locator('a[href="'+pods[0]+'"]').first();await l.focus();assert(await l.evaluate(e=>e===document.activeElement));
 assert((await p.goto(origin+'/articoli.html')).ok());
 for(const u of [uri,'/articoli/gioco-azzardo-ludopatia-roma-est/'])assert.equal(await p.locator('a[href="'+u+'"],a[href="https://www.coinsieme.it'+u+'"]').count(),1);
 console.log('OK',width,origin+uri);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
