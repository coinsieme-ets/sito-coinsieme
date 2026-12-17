'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
test('nidi: 115 ID unici, codici completi, sedi orari e fonti vincolate',()=>{
 const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'anteprima-sportello/app/nidi-data.js'),'utf8'),ctx);
 const rows=ctx.window.SportelloNidiPreview;assert.equal(rows.length,115);assert.equal(new Set(rows.map(r=>r.id)).size,115);
 for(const [m,count] of [['V',33],['VI',41],['VII',41]]){const subset=rows.filter(r=>r.municipio===m);assert.equal(subset.length,count);assert.equal(JSON.stringify(subset.map(r=>Number(r.id.split('-').at(-1)))),JSON.stringify(Array.from({length:count},(_,i)=>i+1)));}
 for(const r of rows){assert.match(r.source,/^https:\/\/www.comune.roma.it\/web-resources\/cms\/documents\/Bando_nidi__elenco_strutture_al_11_Agosto_2026.pdf#page=\d+$/);assert.match(r.hours,/^\d\d:\d\d - \d\d:\d\d$/);assert.ok(r.name&&r.address&&r.phone);assert.equal(r.sourceDate,'2026-08-11');assert.equal(r.available,undefined);}
});
test('Sportello: sole tre dipendenze, benvenuto preservato e dati da confermare',()=>{
 const html=fs.readFileSync(path.join(root,'anteprima-sportello/index.html'),'utf8');const js=fs.readFileSync(path.join(root,'anteprima-sportello/app/famiglie.js'),'utf8');
 for(const file of ['app/famiglie.js','app/nidi-data.js','styles/famiglie.css'])assert.equal(html.split('/anteprima-sportello/'+file).length,2);
 assert.match(html,/Ascolta il benvenuto/);assert.match(js,/welcome\.after\(panel\)/);assert.match(js,/Da confermare/);assert.match(js,/fuori termine/);assert.match(js,/MELODILLA/);assert.match(js,/ALBERO AZZURRO/);assert.doesNotMatch(js,/fetch\(|localStorage|sessionStorage|ANTEPRIMA PRIVATA/);
});
