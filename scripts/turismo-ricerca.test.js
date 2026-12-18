const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root=require('node:path').join(__dirname,'..');
const m=require(root+'/anteprima-sportello/app/socialita'),ctx={window:{}};vm.runInNewContext(fs.readFileSync(root+'/anteprima-sportello/app/socialita-data.js','utf8'),ctx);
const rows=m.integrateDirectory([...ctx.window.SportelloSocialitaData.records,...m.additions,...m.heritage]);
test('turismo accessibile: tre fonti, senza vincoli municipali residui',()=>{
 const base=m.filter(rows,{journey:'turismo',mode:'senza-barriere',today:'2026-12-17'});
 assert.deepEqual(base.map(r=>r.id).sort(),['social-handy-superabile','social-turismo-accessibile','social-village-for-all']);
 for(const municipio of ['V','VI','VII'])assert.deepEqual(m.filter(rows,{journey:'turismo',mode:'senza-barriere',municipio,neighborhood:'Centocelle',field:'Ascolto e sostegno emotivo',group:'volontariato',today:'2026-12-17'}).map(r=>r.id),base.map(r=>r.id));
 for(const r of base){assert.ok(!r.trip);assert.ok(r.sources.every(s=>s.checkedAt==='2026-12-17'));}
});
test('programmi trascorsi restano esclusi; archivio esplicito, non disponibilita di mercato',()=>{
 assert.equal(m.filter(rows,{journey:'turismo',today:'2026-12-17'}).filter(r=>r.trip).length,0);
 assert.equal(m.filter(rows,{journey:'turismo',past:true,today:'2026-12-17'}).filter(r=>r.trip).length,4);
});
test('filtri territoriali restano efficaci per i percorsi non turistici',()=>{
 const a={id:'a',name:'A',description:'Cultura',groups:[],fields:['Attività culturali e artistiche'],municipalities:['V'],mode:'altre'},b={...a,id:'b',name:'B',municipalities:['VI']};
 assert.deepEqual(m.filter([a,b],{journey:'cultura',municipio:'V'}).map(r=>r.id),['a']);
});
test('risorse uniche e viaggi non documentati come accessibili mai promossi automaticamente',()=>{
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
 const accessible=m.filter(rows,{journey:'turismo',mode:'senza-barriere',past:true});assert.ok(!accessible.some(r=>r.id==='viaggio-gubbio-arezzo-20261212'));
});
