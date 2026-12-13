const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.join(__dirname,'..');
const id='rec3WGDbuCbS3AAmr',source='https://www.pmi.it/economia/lavoro/445134/documenti-legge-104.html';
test('104: anche rimessa in coda conserva una sola guida e il rimando, senza scritture Airtable',async t=>{
 const api=async(endpoint,method)=>{
  assert.ok(!method || method==='GET');
  return {records:endpoint.startsWith('tblonsfQ2mnaelCAn')?
   [{id:'recgcI6GFLpuDJyNe',fields:{url_fonte:source,stato:'pubblicata',posizione_sito:'solo_rassegna'}}]:
   [{id,fields:{url_articolo:source,stato:'da_pubblicare'}}]};
 };
 const manifest=await require('./publish-segnalazioni').prepare(api,{pages:[]});
 assert.deepEqual(manifest.items,[]);assert.deepEqual(manifest.errors,[]);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'guida104-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const input='content/rassegna/notizie-esterne.json';
 fs.mkdirSync(path.join(dir,path.dirname(input)),{recursive:true});
 const dataset=require(path.join(root,input)).filter(row=>row.url_fonte===source);
 assert.equal(dataset.length,1);
 fs.writeFileSync(path.join(dir,input),JSON.stringify(dataset));fs.writeFileSync(path.join(dir,'index.html'),'');
 require('./build-segnalazioni-pages').build(dir);
 const archive=fs.readFileSync(path.join(dir,'rassegna.html'),'utf8');
 assert.equal((archive.match(/class="rassegna-card"/g)||[]).length,1);
 assert.ok(archive.includes(fs.readFileSync(path.join(__dirname,'guida104.html'),'utf8')));
 assert.ok(!archive.includes(id));
 assert.equal(fs.readFileSync(path.join(dir,'rassegna',id+'.html'),'utf8'),fs.readFileSync(path.join(__dirname,'guida104-rimando.html'),'utf8'));
 assert.equal(require('./rassegna-overlay').patchArchive(archive,archive,manifest.items.map(x=>x.recordId)),archive);
});
