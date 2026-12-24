const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const catalog=require('../anteprima-sportello/app/servizi');
const engine=require('../anteprima-sportello/app/orientamento');
const territory=require('../anteprima-sportello/app/territorio');
const added=territory.filter(r=>r.verifiedAt==='2026-12-21');
test('VI/VII: 22 schede documentate, riferimenti univoci e cautela',()=>{
 assert.equal(territory.length,52);
 assert.equal(added.length,22);
 assert.equal(added.filter(r=>r.seatMunicipio==='VI').length,7);
 assert.equal(added.filter(r=>r.seatMunicipio==='VII').length,15);
 assert.equal(new Set(territory.map(r=>r.id)).size,52);
 assert.ok(added.every(r=>catalog.isVerifiedResource(r)&&r.sources.length&&r.sources.every(s=>s.url.startsWith('https://'))));
 assert.ok(added.every(r=>r.zone.includes('Municipio Roma '+r.seatMunicipio)));
 const p=added.find(r=>r.id==='vii-pua-antistio');assert.equal(p.address,null);assert.match(p.addressNote,/12.*15/);
 assert.equal(added.find(r=>r.id==='vii-adi-distretto-7').emails[0].address,'adi.distretto7@aslroma2.it');
 assert.ok(added.find(r=>r.id==='vi-consultorio-agudio').notes.some(n=>/lavori/.test(n)));
 assert.ok(!added.some(r=>/cdc-(lunghezza|averle)$/.test(r.id)));
});
test('VII: filtro domiciliare restituisce PUA e ADI competenti, non proiezioni V/VI',()=>{
 const rows=engine.chooseHomeResources(['domicilio'],catalog,{kind:'pubblico',territory:'vii'});
 assert.ok(rows.some(r=>r.id==='vii-adi-distretto-7'));assert.ok(rows.some(r=>r.id==='vii-pua-antistio'));
 assert.ok(!rows.some(r=>['territorio-adi-d5','vi-adi-distretto-6','vi-pua-torrenova'].includes(r.id)));
 assert.match(fs.readFileSync(require.resolve('../anteprima-sportello/app/esplora.js'),'utf8'),/\['vii','Municipio Roma VII'\]/);
});
test('VI/VII: schede indicizzate una sola volta e accessibili nel catalogo',()=>{
 const entries=require('./search-catalog').catalog();
 for(const r of added){
  assert.equal(entries.filter(e=>e.url.endsWith('/risorsa/'+r.id)).length,1,r.id);
  assert.ok(engine.chooseHomeResources([r.category],catalog).some(x=>x.id===r.id),r.id);
 }
});
