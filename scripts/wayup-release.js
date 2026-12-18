'use strict';
const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto'),path=require('path');
const sections=require('./news-sections'),seg=require('./publish-segnalazioni');
const id='recy1grtn1GsGAsqO',dataset=require('../content/rassegna/notizie-esterne.json');
const source='https://soluzionimobilita.it/wayup/',dir='rassegna/domotica-e-innovazione/',file='rassegna/'+id+'.html';
const item=dataset.find(n=>n.notizie?.includes(id)),root=process.cwd();
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(item.url_fonte,source);
assert.equal(dataset.filter(n=>/way[ -]?up/i.test(n.url_fonte+' '+n.titolo_editoriale)).length,1);
const grant=require('./news-image-rights').authorization(source,root);
assert.equal(grant.sha256,'8e767e31a475eb5c046d6e724f140cae34a5d3edc73e93a32687f14840c6cc2d');
const photo=grant.path.slice(1);
const view={id:item.id,href:'/'+file,title:item.titolo_editoriale,summary:item.sintesi_editoriale,source:item.fonte,sourceUrl:source,group:'domotica-e-innovazione',portalDate:item.data_pubblicazione,cover:{src:grant.path,width:1024,height:1024},credit:grant.credit};
const page=sections.sanitizePage(require('./build-segnalazioni-pages').page(item,id),view,root).replace('alt="'+view.title+'"','alt="'+grant.alt+'" width="1024" height="1024"').replace('width:100%;max-height:450px','width:100%;height:auto;max-height:450px').replace('Leggi l’articolo sulla fonte originale','Scheda del Wayup 5');
const card=sections.archiveCard(view);
assert(seg.verifyPage(page,{recordId:id,source,title:view.title,publicUrl:'https://www.coinsieme.it/'+file}));
for(const s of [page,card]){
 for(const t of [view.summary,view.title,grant.credit,grant.path,source]) assert(s.includes(t),t);
 assert(!/fbclid|utm_|<iframe|<video/.test(s));
}
assert(page.includes(grant.alt));
function inventory(root){
 const out={};
 for(const name of fs.readdirSync(root,{recursive:true})){
  const b=path.join(root,name),stat=fs.lstatSync(b);
  if(stat.isDirectory())continue;
  assert(stat.isFile());out[name]=hash(fs.readFileSync(b));
 }
 return out;
}
if(process.argv[2]==='assemble'){
 const tmp=process.env.RUNNER_TEMP,base=tmp+'/rassegna-base',site='_site';
 const receipt=JSON.parse(fs.readFileSync(tmp+'/rassegna-base.json'));
 assert.equal(receipt.artifact,17214873175);
 assert.equal(receipt.digest,'sha256:e83dcfe5f8511b35887fa197bbe18bd7fd5e56e8f263bb86bce4a125dfe9de72');
 assert.equal(receipt.base.run,50270671624);
 const before=inventory(base);assert.deepEqual(before,receipt.before);
 assert(!before[file]&&!before[photo]);
 assert(fs.readFileSync(base+'/index.html','utf8').includes(dir));
 for(const k of Object.keys(before).filter(k=>k.endsWith('.html')))assert(!/way[ -]?up\s*5|soluzionimobilita.it\/wayup/i.test(fs.readFileSync(base+'/'+k,'utf8')),'Duplicato '+k);
 const generated=fs.readFileSync(site+'/'+file,'utf8');
 for(const t of [grant.path,view.title,view.summary,grant.credit])assert(generated.includes(t));
 fs.renameSync(site,'_site-diagnostic');
 fs.cpSync(base,site,{recursive:true});
 fs.mkdirSync(site+'/'+path.dirname(photo),{recursive:true});
 fs.copyFileSync(photo,site+'/'+photo);fs.writeFileSync(site+'/'+file,page);
 const edits=['rassegna.html',dir+'index.html'];
 for(const k of edits){
  const p=site+'/'+k,s=fs.readFileSync(p,'utf8'),doc=sections.parse(s);
  const main=sections.first(doc,n=>n.tagName==='main');
  assert(main,k);
  const first=sections.first(main,n=>n.tagName==='article'||(sections.attrs(n).class||'').split(/\s+/).includes('info-story'));
  console.log(k,first?.tagName,first&&sections.attrs(first).class,s.length);
  const at=first?.sourceCodeLocation.startOffset??main.sourceCodeLocation.endTag.startOffset;
  assert(at>0);const next=s.slice(0,at)+card+'\n'+s.slice(at);
  assert.equal(next.replace(card+'\n',''),s);
  const matches=sections.model(next,site,dataset).filter(n=>n.recordId===id);
  assert.equal(matches.length,1);assert.equal(matches[0].group,view.group);
  fs.writeFileSync(p,next);
 }
 const after=inventory(site);
 assert.deepEqual(Object.keys(after).sort(),[...Object.keys(before),file,photo].sort());
 assert.deepEqual(Object.keys(before).filter(k=>before[k]!==after[k]).sort(),edits.sort());
 assert.equal(after[photo],grant.sha256);
 const digest=hash(JSON.stringify(Object.entries(after).sort()));
 console.log('WAYUP',digest,Object.keys(before).length-2,'identici',edits,file,photo);
 if(process.env.EXPECTED)assert.equal(digest,process.env.EXPECTED);
 fs.writeFileSync(tmp+'/rassegna-diff.json',JSON.stringify({before,after,digest}));
}else if(process.argv[2]==='preview')fs.writeFileSync('/workspace/Wayup-foto.html',page.replace('src="'+grant.path+'"','src="data:image/webp;base64,'+fs.readFileSync(photo).toString('base64')+'"'));
