'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const t=process.env.RUNNER_TEMP,hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const snapshot=require('./articles-editorial').readSnapshot(),state=require('./homepage-state');
const f=snapshot.articles['podologo-roma-est-studio-domicilio.json'];
assert.equal(f.recordId,'recpizHl2o3dhAo2W');assert(!f.autorizza_social&&!f.programmato_il&&f.ordine_home===0);
if(process.argv[2]==='snapshot'&&process.env.PUBLISH==='false'){
 assert.equal(f.stato,'bozza');assert(!f.visible);
 Object.assign(f,require('./articles-editorial').decision({...f,stato:'pubblica',data_pubblicazione:f.date}));
 fs.writeFileSync('scratch/articles-editorial.json',JSON.stringify(snapshot));
}
const news=require('./home-feature').loadHomeItems(require('../content/rassegna/notizie-esterne.json'));
const {signature,selection}=state.publicState(state.snapshotArticles(snapshot),news);
const x=selection.cover,slug='podologo-roma-est-studio-domicilio',uri='/articoli/'+slug+'/',page=uri.slice(1)+'index.html';
assert.equal(x.id,slug);assert.equal(x.url,uri);
assert(require('./podo29-opening').due(snapshot.articles[slug+'.json'],new Date()));
const manifest={items:[],news:[],dynamicHome:{signature,selection}};
if(process.argv[2]==='snapshot'){
 fs.writeFileSync('scratch/publication-manifest.json',JSON.stringify(manifest));process.exit(0);
}
assert.deepEqual(require('../scratch/publication-manifest.json'),manifest);
const b=require(t+'/rassegna-base.json');
assert.equal(b.artifact,18131478770);assert.equal(b.base.run,52492975650);
assert.equal(b.digest,'sha256:d4c19d42d9e109792a3ddbecc371f8348cbfba207ecca875f563bb9d4e0773e2');
const digest=a=>hash(JSON.stringify(Object.entries(a).sort()));
assert.equal(Object.keys(b.before).length,1133);console.log('base',digest(b.before));
const root=t+'/first/_site',base=t+'/rassegna-base',read=(k,dir=root)=>fs.readFileSync(dir+'/'+k,'utf8');
const run=(from,to)=>require('./podo29-overlay').assemble(from,'_site',to,manifest,require('../content/rassegna/notizie-esterne.json'),[],snapshot);
const d=run(base,root);assert.deepEqual(d.before,b.before);
console.log(d.changed,d.removed);const added=[page,x.image.slice(1),...[480,1120].map(n=>'assets/home-dinamica/media/85a25d43c6e9107d-'+n+'.webp')];
const expected=['index.html','articoli.html','sitemap.xml',...added];
assert.deepEqual(d.changed.sort(),expected.sort());assert.deepEqual(d.added.sort(),added.sort());assert.equal(d.unchanged,1130);assert(!d.removed.length);
const media=require('./opening-media');media.check(root);
assert.equal(read(page),read(page,'_site'));assert(read('articoli.html').includes('/articoli/facciamoci-posto-un-natale-per-chi-abita-accanto/'));
assert(read('articoli.html').includes(uri)&&read('sitemap.xml').includes(uri));
const strip=h=>h.replace(/<article\b[^>]*data-cover="[^"]+"[^>]*>[\s\S]*?<\/article>/,'').replace(/<meta name="coinsieme-public-state" content="[a-f0-9]{64}">/,'');
assert.equal(hash(strip(read('index.html'))),hash(strip(read('index.html',base))));
assert.equal(d.after['rassegna/recVIhRKdQEEtoeYH.html'],'77d7a454d9933dd3bd5224942b2fcdadaa5a11283318c30798ca45e385ea4801');
assert.equal((read('sitemap-sportello.xml').match(/<loc>/g)||[]).length,229);
assert(read('articoli.html').includes('/articoli/ikea-arredamento-accessibile-autonomia-in-casa/'));
assert(read('index.html').includes('alzheimer-quando-la-strada-di-casa-non-si-riconosce-piu'));
const rollback={...d.after};for(const k of d.changed){if(k in b.before){const buf=fs.readFileSync(base+'/'+k);assert.equal(hash(buf),b.before[k]);rollback[k]=hash(buf)}else delete rollback[k]}
assert.deepEqual(rollback,b.before);
const retry=run(root,t+'/second');assert.deepEqual(retry.after,d.after);
console.log('inventory',d.unchanged,d.added.length,d.removed.length,retry.unchanged,digest(d.after));
if(process.env.EXPECTED)assert.equal(digest(d.after),process.env.EXPECTED);
fs.writeFileSync(t+'/rassegna-diff.json',JSON.stringify(d));
