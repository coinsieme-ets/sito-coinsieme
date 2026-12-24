'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const t=process.env.RUNNER_TEMP,hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const snapshot=require('./articles-editorial').readSnapshot(),state=require('./homepage-state');
const news=require('./home-feature').loadHomeItems(require('../content/rassegna/notizie-esterne.json'));
const {signature,selection}=state.publicState(state.snapshotArticles(snapshot),news);
const x=selection.cover,slug='facciamoci-posto-un-natale-per-chi-abita-accanto',uri='/articoli/'+slug+'/',page=uri.slice(1)+'index.html';
assert.equal(x.id,slug);assert.equal(x.url,uri);
assert(require('./scheduled-opening').due(snapshot.articles[slug+'.json'],new Date()));
const manifest={items:[],news:[],dynamicHome:{signature,selection}};
if(process.argv[2]==='snapshot'){
 fs.writeFileSync('scratch/publication-manifest.json',JSON.stringify(manifest));process.exit(0);
}
assert.deepEqual(require('../scratch/publication-manifest.json'),manifest);
const b=require(t+'/rassegna-base.json');
assert.equal(b.artifact,17752887225);assert.equal(b.base.run,51548110087);
assert.equal(b.digest,'sha256:3d15a565111900d03cc21d7f272493c0c4777d34d59f3ec647b4d7933c8c736a');
const digest=a=>hash(JSON.stringify(Object.entries(a).sort()));
assert.equal('sha256:'+hash(fs.readFileSync(t+'/rassegna-base.zip')),b.digest);
const original=JSON.parse(require('node:child_process').execFileSync('python3',['-c',`
import zipfile,tarfile,sys,runpy,json
entries=runpy.run_path('scripts/pages-rassegna.py')['entries']
with zipfile.ZipFile(sys.argv[1]) as z,z.open('artifact.tar') as f,tarfile.open(fileobj=f,mode='r|*') as tar:
 print(json.dumps(entries(tar)))
`,t+'/rassegna-base.zip']));
assert.equal(Object.keys(original).length,878);
assert.equal(digest(b.before),digest(original));
console.log('base inventory',digest(original));
const root=t+'/first/_site',base=t+'/rassegna-base',read=(k,dir=root)=>fs.readFileSync(dir+'/'+k,'utf8');
const run=(from,to)=>require('./rassegna-overlay').assemble(from,'_site',to,manifest,require('../content/rassegna/notizie-esterne.json'),[],snapshot);
let d;
try{d=run(base,root)}catch(error){
 if(fs.existsSync(root+'/index.html')){
 const h=read('index.html'),s=require('./news-sections');
 console.log('signature match',h.includes(signature));
 for(const x of selection.news)console.log('check row',x.id,x.sezione,x.date,x.portalDate,h.includes(x.url),h.includes('datetime="'+x.date+'"'));
 for(const n of s.all(s.parse(s.newsBand(h)),n=>s.attrs(n)['data-news-id']))console.log('card',s.attrs(n)['data-news-id'],s.attrs(n)['data-section']);
 }
 throw error;
}
assert.deepEqual(d.before,b.before);
assert.deepEqual(d.changed,['index.html']);assert.equal(d.unchanged,877);assert(!d.added.length&&!d.removed.length);
const band=require('./news-sections').newsBand;
const strip=h=>h.replace(band(h),'').replace(/<meta name="coinsieme-public-state" content="[a-f0-9]{64}">/,'');
assert.equal(hash(strip(read('index.html'))),hash(strip(read('index.html',base))));
const cols=['rassegna','notizie_utili','domotica_innovazione'].map(k=>selection.news.filter(x=>(x.sezione||'rassegna')===k).map(x=>x.id));
console.log('columns',JSON.stringify(cols));
assert(cols.every(c=>c.length===3));
assert(!band(read('index.html')).includes('recpuRG6EzFjMOGsk'));
fs.writeFileSync(t+'/columns.json',JSON.stringify(cols));
assert(state.verify(read('index.html'),manifest.dynamicHome));
require('./opening-media').check(root);
assert.equal(d.after['rassegna/recVIhRKdQEEtoeYH.html'],'77d7a454d9933dd3bd5224942b2fcdadaa5a11283318c30798ca45e385ea4801');
const retry=run(root,t+'/second');assert.deepEqual(retry.after,d.after);
console.log('inventory',d.unchanged,d.added.length,d.removed.length,retry.unchanged,digest(d.after));
if(process.env.EXPECTED)assert.equal(digest(d.after),process.env.EXPECTED);
fs.writeFileSync(t+'/rassegna-diff.json',JSON.stringify(d));
