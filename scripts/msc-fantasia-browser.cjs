'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),cp=require('node:child_process');
const source='anteprima-sportello/app/turismo-offerte-data.js';
const parse=s=>{const box={module:{exports:{}}};vm.runInNewContext(s,box);return JSON.parse(JSON.stringify(box.module.exports));};
const before=parse(cp.execFileSync('git',['show','31656ccc40a318d66c27f7a3902d44ab1385046b:'+source],{encoding:'utf8'}));
const after=parse(fs.readFileSync(source,'utf8'));
assert.equal(after.checkedAt,before.checkedAt);assert.equal(after.reviewBy,before.reviewBy);
assert.deepEqual(after.offers.slice(1),before.offers.slice(1));
const oldFirst={...before.offers[0]},newFirst={...after.offers[0]};
for(const k of ['price','departure','confirm']){delete oldFirst[k];delete newFirst[k];}
assert.deepEqual(newFirst,oldFirst);
assert.equal(after.offers[0].price,'Da 389 EUR a persona');
assert.match(after.offers[0].departure,/Barcellona il 15 aprile 2027/);
assert.match(after.offers[0].priceBasis,/NON tariffa/);
(async()=>{fs.mkdirSync('scratch',{recursive:true});const browser=await chromium.launch();const checks=[];
try{for(const width of [320,390,1440]){
const page=await browser.newPage({viewport:{width,height:960}});
await page.clock.install({time:new Date('2026-12-22T09:00:00+01:00')});
await page.route('https://**/*',r=>r.abort());
const res=await page.goto('http://127.0.0.1:8883/sportello/#turismo-accessibile');assert.ok(res.ok());
const journey=page.locator('[data-journey=turismo]');await journey.waitFor({state:'attached'});
await journey.evaluate(e=>{for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;});
await journey.click();
const panel=page.locator('#turismo-offerte');await panel.waitFor({state:'visible'});
assert.equal(await panel.locator('[data-travel-offer]').count(),4);
for(const summary of await panel.locator('summary').all()){await summary.focus();await page.keyboard.press('Enter');assert.equal(await summary.evaluate(e=>e.parentElement.open),true);}
assert.match(await panel.innerText(),/389 EUR/);assert.match(await panel.innerText(),/Barcellona/);
for(const size of [100,200]){await page.evaluate(z=>document.documentElement.style.fontSize=z===200?'200%':'',size);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));checks.push({width,text:size,reflow:true});}
await page.screenshot({path:'scratch/msc-'+width+'.png'});
await page.clock.setSystemTime(new Date('2027-01-19T10:00:00+01:00'));await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
assert.equal(await panel.locator('[data-travel-offer]').count(),0);
await page.close();
}fs.writeFileSync('scratch/msc-browser.json',JSON.stringify({result:'PASS',checks,otherOffersUnchanged:true,reviewDatesUnchanged:true,expiry:true},null,2));}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
