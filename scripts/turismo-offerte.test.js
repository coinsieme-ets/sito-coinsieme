'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),data=require('../anteprima-sportello/app/turismo-offerte-data'),{reviewState,checkSource}=require('./turismo-monitor.cjs');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
test('Turismo: pacchetto approvato e import esatti, altri contenuti HTML invariati',()=>{
 const receipt=require('../release-turismo/approved.json');for(const [file,hash]of Object.entries(receipt.after)){const bytes=fs.readFileSync(path.join(root,file));const historical=file==='anteprima-sportello/index.html'?require('./sportello-contact-content').restore(bytes.toString('utf8')):bytes;assert.equal(sha(historical),hash,file);}
 assert.equal(sha(require('./turismo-imports').restore(fs.readFileSync(path.join(root,'anteprima-sportello/index.html'),'utf8'))),receipt.before['anteprima-sportello/index.html']);
});
test('Turismo: quattro proposte, prezzi indicativi e fonti dirette senza duplicati',()=>{
 assert.equal(data.offers.length,4);assert.equal(new Set(data.offers.map(o=>o.id)).size,4);assert.equal(data.offers.filter(o=>o.kind==='crociere').length,2);
 for(const o of data.offers){assert.ok(o.start>data.checkedAt&&o.end>=o.start);for(const field of ['price','priceBasis','departure','included','confirm','accessibility'])assert.ok(o[field],field);for(const s of o.sources)assert.equal(new URL(s.url).protocol,'https:');if(o.kind==='crociere')assert.match(o.priceBasis,/NON/);else assert.match(o.priceBasis,/Milano/);}
});
test('Turismo: scadenza revisione italiana e viaggi trascorsi non si rinnovano da soli',()=>{
 assert.equal(reviewState(new Date('2027-01-18T22:59:59Z')).overdue,false);assert.equal(reviewState(new Date('2027-01-18T23:00:00Z')).overdue,true);assert.equal(reviewState(new Date('2027-05-20T12:00:00Z')).expired.length,4);
});
test('Turismo: esito HTTP distinto da conferma editoriale, errori segnalati',async()=>{
 assert.deepEqual((await checkSource('https://example.test',async()=>({ok:true,status:200,text:async()=>'x'.repeat(250)}))).manualReview,true);
 assert.equal((await checkSource('https://example.test',async()=>({ok:false,status:404,text:async()=>''}))).reachable,false);
 assert.equal((await checkSource('https://example.test',async()=>{throw new Error('offline')})).reachable,false);
});
test('Turismo: monitoraggio cloud non dispone di permessi di pubblicazione',()=>{
 const text=fs.readFileSync(path.join(root,'.github/workflows/turismo-monthly.yml'),'utf8');assert.match(text,/20 7 15 \* \*/);assert.match(text,/issues: write/);assert.doesNotMatch(text,/pages: write|contents: write|deploy-pages|AIRTABLE|METRICOOL/);
});
test('Turismo: ricevute storiche restano vincolanti anche con la modifica approvata',()=>{
 const model=require('../anteprima-sportello/app/socialita'),restore=require('./test-support/turismo-history');assert.equal(restore(model.additions).length,38);
 const modified=JSON.parse(JSON.stringify(model.additions));modified.find(r=>r.id==='social-handy-superabile').description='arbitrario';assert.throws(()=>restore(modified));
});
