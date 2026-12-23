'use strict';
const fs=require('fs'),p=require('path'),assert=require('assert/strict'),hash=b=>require('crypto').createHash('sha256').update(b).digest('hex');
const s=require('../news-sections'),keep=require('./preserve-domotica'),data=require('./input.json');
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
assert.equal(Object.keys(before).length,868);
assert.equal(hash(JSON.stringify(Object.entries(before).sort())),'20f7ac7c2573f15a4711c0193b0780957ad91ed690a6755cd08f2cdfba36d920','Base diversa dal run 51265093676');
fs.mkdirSync(dest);fs.cpSync(base,root,{recursive:true});
const tech='rassegna/domotica-e-innovazione/index.html',archive='rassegna.html',home='index.html';
const fresh=data.filter(x=>x.stato==='pubblica'),ids=fresh.map(x=>x.notizie[0]);
assert.deepEqual(ids,['rec3fZY9iWoQsBqdI','recLYiSL0CPGBzyoY']);
const added=ids.map(id=>'rassegna/'+id+'.html');
for(const [i,x] of fresh.entries()){
 const key=added[i],id=ids[i];
 assert(!before[key]&&x.data_pubblicazione<='2026-12-23');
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
assert.deepEqual(diff,{identical:865,added:[...added].sort(),modified:[home,archive,tech].sort(),removed:[]});
const withoutTech=h=>h.replace(require("./generate.cjs").column(h),"");assert.equal(hash(withoutTech(read(base,home))),hash(withoutTech(read(root,home))));
const strip=h=>h.replace(s.newsBand(h),'');
assert.equal(hash(strip(read(base,home))),hash(strip(read(root,home))));
for(const k of [archive,tech]){
 const cards=d=>{const h=read(d,k);return s.all(s.parse(h),n=>n.tagName==='article').map(n=>s.slice(h,n))};
 const old=cards(base),now=cards(root);
 assert.deepEqual(now.filter(c=>!ids.some(id=>c.includes(id))).map(hash).sort(),old.map(hash).sort());
 for(const id of ids)assert.equal(now.filter(c=>c.includes(id)).length,1);
}
for(const x of fresh){
 assert(read(root,home).includes(x.notizie[0]));
 const h=read(root,'rassegna/'+x.notizie[0]+'.html');
 for(const t of [x.url_fonte,x.titolo_editoriale,x.sintesi_editoriale])assert(h.includes(require('../news-cards').esc(t)));
}
assert.deepEqual(cycle(),after);assert.deepEqual(inv(base),before);
console.log('OK 868 -> 870, retry identico');
const receipt=JSON.parse(read(process.env.RUNNER_TEMP,'rassegna-base.json'));
assert.equal(receipt.artifact,17634306186);
assert.equal(receipt.base.run,51265093676);
assert.deepEqual(before,receipt.before);
const digest=hash(JSON.stringify(Object.entries(after).sort()));
console.log('CURA23',digest);
if(process.env.EXPECTED)assert.equal(digest,process.env.EXPECTED);
fs.writeFileSync(p.join(process.env.RUNNER_TEMP,'rassegna-diff.json'),JSON.stringify({before,after,digest}));
