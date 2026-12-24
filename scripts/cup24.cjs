'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const t=process.env.RUNNER_TEMP,hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const snapshot=require('./articles-editorial').readSnapshot(),state=require('./homepage-state');
const news=require('./home-feature').loadHomeItems(require('../content/rassegna/notizie-esterne.json'));
const {signature,selection}=state.publicState(state.snapshotArticles(snapshot),news);
const x=selection.cover,slug='facciamoci-posto-un-natale-per-chi-abita-accanto',uri='/articoli/'+slug+'/',page=uri.slice(1)+'index.html';
assert.equal(x.id,slug);assert.equal(x.url,uri);
assert(require('./scheduled-opening').due(snapshot.articles[slug+'.json'],new Date()));
const cup='cup-del-lazio-una-nuova-speranza-per-1800-lavoratori',url='/articoli/'+cup+'/',file=url.slice(1)+'index.html';
const f=snapshot.articles[cup+'.json'];
assert(f.visible&&f.recordId==='recrBW08PIbqZrycR'&&!f.autorizza_social&&f.hash==='0c81cb063d9261f5604fe3cf7e2c40b6f379ffc0cf9787d31e1f267a8f38c57a');
assert(selection.articles[0].id===cup&&selection.articles[0].prominence==='spalla');
for(const v of Object.values(snapshot.articles))if(v.date>'2026-12-24')assert(!v.visible);
const manifest={items:[],news:[],dynamicHome:{signature,selection}};
if(process.argv[2]==='snapshot'){
 fs.writeFileSync('scratch/publication-manifest.json',JSON.stringify(manifest));process.exit(0);
}
assert.deepEqual(require('../scratch/publication-manifest.json'),manifest);
const b=require(t+'/rassegna-base.json');
assert.equal(b.artifact,17753536491);assert.equal(b.base.run,51550476633);
assert.equal(b.digest,'sha256:06e6a1764e13156b95d168b25014430f53cfaff57b7097578fbb0f9962bde740');
const digest=a=>hash(JSON.stringify(Object.entries(a).sort()));
assert.equal('sha256:'+hash(fs.readFileSync(t+'/rassegna-base.zip')),b.digest);
const original=JSON.parse(require('node:child_process').execFileSync('python3',['-c',`
import zipfile,tarfile,sys,runpy,json
entries=runpy.run_path('scripts/pages-rassegna.py')['entries']
with zipfile.ZipFile(sys.argv[1]) as z,z.open('artifact.tar') as f,tarfile.open(fileobj=f,mode='r|*') as tar:
 print(json.dumps(entries(tar)))
`,t+'/rassegna-base.zip']));
assert.equal(Object.keys(original).length,880);
assert.equal(digest(b.before),digest(original));
console.log('base inventory',digest(original));
const root=t+'/first/_site',base=t+'/rassegna-base',read=(k,dir=root)=>fs.readFileSync(dir+'/'+k,'utf8');
const run=(from,to)=>require('./rassegna-overlay').assemble(from,'_site',to,manifest,require('../content/rassegna/notizie-esterne.json'),from===base?[{slug:cup,n:0,rotating:true}]:[],snapshot);
assert(!b.before[file]);
const d=run(base,root);assert.deepEqual(d.before,b.before);
console.log('diff',JSON.stringify(d.changed));
assert.deepEqual(d.changed.sort(),['index.html','articoli.html','sitemap.xml',file].sort());
assert.equal(d.unchanged,877);assert.deepEqual(d.added,[file]);assert(!d.removed.length);
const strip=h=>h.replace(/<article class="editorial-row">[\s\S]*?<\/article>/g,'').replace(/<meta name="coinsieme-public-state" content="[a-f0-9]{64}">/,'');
assert.equal(hash(strip(read('index.html'))),hash(strip(read('index.html',base))));
for(const k of ['articoli.html','index.html','sitemap.xml'])assert(read(k).includes(url)&&!read(k,base).includes(url));
assert.equal(read(file),read(file,'_site'));
assert(state.verify(read('index.html'),manifest.dynamicHome));
require('./opening-media').check(root);
const retry=run(root,t+'/second');assert.deepEqual(retry.after,d.after);
console.log('inventory',d.unchanged,d.added.length,d.removed.length,retry.unchanged,digest(d.after));
if(process.env.EXPECTED)assert.equal(digest(d.after),process.env.EXPECTED);
fs.writeFileSync(t+'/rassegna-diff.json',JSON.stringify(d));
