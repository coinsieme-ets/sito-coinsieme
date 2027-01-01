const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const urls=require('./links.json').filter(u=>/romamobilita|pantano|fiat.it|bmw.it|lavoro.gov.it|www.aslroma2.it/.test(u)).concat(['https://www.coinsieme.it/sportello/#cerca-servizio','https://www.coinsieme.it/sportello/#esplora-servizi','https://autoscuolepantano.com/contatti/','https://www.lavoro.gov.it/notizie/pagine/lavoro-domestico-accordo-sui-minimi-retributivi-2026','https://romamobilita.it/']);
let fail=0;
await Promise.all([0,1,2].map(async()=>{while(urls.length){
const u=urls.shift(),p=await browser.newPage();
try{
const r=await p.goto(u,{waitUntil:'domcontentloaded',timeout:35000});
if(u.includes('coinsieme.it/'))await p.locator('#'+u.split('#')[1]).waitFor({timeout:5000});
console.log('RESULT',r.status(),u, (await p.title()).slice(0,100));
assert.equal(r.status(),200)
}catch(e){console.log('BLOCK',u,e.message.slice(0,85));fail++}finally{await p.close()}
}}));
await browser.close();assert.equal(fail,0)
})()
