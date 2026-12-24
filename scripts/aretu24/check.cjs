'use strict';
const fs=require('fs'),p=require('path'),assert=require('assert/strict'),hash=b=>require('crypto').createHash('sha256').update(b).digest('hex');
const s=require('../news-sections'),data=require('../../scratch/aretu.json');
const read=(d,k)=>fs.readFileSync(p.join(d,k),'utf8');
function inv(d){
 const a={};
 for(const k of fs.readdirSync(d,{recursive:true}).sort()){
  const f=p.join(d,k),st=fs.lstatSync(f);
  if(st.isDirectory())continue;
  assert(st.isFile(),k);a[k]=hash(fs.readFileSync(f));
 }
 return a;
}
assert.equal(process.argv.length,4);
const base=fs.realpathSync(process.argv[2]),dest=p.resolve(process.argv[3]),root=p.join(dest,'site');
assert(!fs.existsSync(dest)&&!p.resolve(fs.realpathSync(p.dirname(dest)),p.basename(dest)).startsWith(base+'/'));
const before=inv(base);
const receipt=JSON.parse(read(process.env.RUNNER_TEMP,'rassegna-base.json'));
assert.equal(receipt.artifact,17681611446);
assert.equal(receipt.base.run,51375837795);
assert.equal(receipt.digest,'sha256:ca52a86ac175bef221249cf32af407787e66957d92e33b9c0562778d8d9b13d5');
assert.deepEqual(before,receipt.before);
assert.equal(Object.keys(before).length,871);
assert(read(base,'index.html').includes('data-cover="cerchi-un-aiuto-vicino-a-casa-coinsieme-si-costruisce-con-te"'));
assert(!before['assets/editoriale/auguri.mp4']&&!Object.keys(before).some(k=>k.includes('facciamoci-posto-')));
fs.mkdirSync(dest);fs.cpSync(base,root,{recursive:true});
const tech='rassegna/attualita/index.html',archive='rassegna.html',home='index.html';
const fresh=data.filter(x=>x.stato==='pubblica'),ids=fresh.map(x=>x.notizie[0]);
assert.deepEqual(ids,['recVIhRKdQEEtoeYH']);
const added=ids.map(id=>'rassegna/'+id+'.html');
for(const [i,x] of fresh.entries()){
 const key=added[i],id=ids[i];
 assert(!before[key]&&x.data_pubblicazione<='2026-12-24');
 for(const k of Object.keys(before).filter(k=>k.endsWith('.html'))){
  const html=read(base,k);assert(![x.url_fonte,x.titolo_editoriale,id].some(t=>html.includes(t)),'Duplicato '+k);
 }
}
function cycle(){
 require("./generate.cjs").generate(base,root,data);
 return inv(root);
}
const after=cycle(),keys=Object.keys(before);
const diff={identical:keys.filter(k=>before[k]===after[k]).length,added:Object.keys(after).filter(k=>!before[k]),modified:keys.filter(k=>after[k]&&before[k]!==after[k]),removed:keys.filter(k=>!after[k])};
console.log(diff);fs.writeFileSync(p.join(dest,'diff.json'),JSON.stringify({diff,before,after},null,2));
assert.deepEqual(diff,{identical:868,added:[...added].sort(),modified:['sitemap.xml',archive,tech].sort(),removed:[]});
assert.equal(before[home],after[home]);
assert.equal(read(root,'sitemap.xml'),read(base,'sitemap.xml').replace('</urlset>','  <url>\n    <loc>https://www.coinsieme.it/'+added[0]+'</loc>\n  </url>\n</urlset>'));
for(const k of [archive,tech]){
 const cards=d=>{const h=read(d,k);return s.all(s.parse(h),n=>n.tagName==='article').map(n=>s.slice(h,n))};
 const old=cards(base),now=cards(root);
 assert.deepEqual(now.filter(c=>!ids.some(id=>c.includes(id))).map(hash).sort(),old.map(hash).sort());
 for(const id of ids)assert.equal(now.filter(c=>c.includes(id)).length,1);
}
for(const x of fresh){
 assert(!read(root,home).includes(x.notizie[0]));
 const h=read(root,'rassegna/'+x.notizie[0]+'.html');
 assert(require('../publish-segnalazioni').verifyPage(h,require('../../scratch/publication-manifest.json').news[0]));
 for(const t of [x.url_fonte,x.titolo_editoriale,x.sintesi_editoriale])assert(h.includes(require('../news-cards').esc(t)));
}
assert.deepEqual(cycle(),after);assert.deepEqual(inv(base),before);
console.log('OK 871 -> 872, retry identico',before[home],after[added[0]]);
const digest=hash(JSON.stringify(Object.entries(after).sort()));
console.log('ARETU24',digest);
if(process.env.EXPECTED)assert.equal(digest,process.env.EXPECTED);
fs.writeFileSync(p.join(process.env.RUNNER_TEMP,'rassegna-diff.json'),JSON.stringify({before,after,digest}));
