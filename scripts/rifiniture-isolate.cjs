const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),cp=require('node:child_process');
const r=require('./public-refinements'),u=require('./sportello-unico-build');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const inventory=root=>Object.fromEntries(r.files(root).map(f=>[path.relative(root,f).split(path.sep).join('/'),sha(fs.readFileSync(f))]));
const folder=process.argv[2],base=path.join(folder,'rassegna-base'),site='_site';
const receipt=JSON.parse(fs.readFileSync(path.join(folder,'rassegna-base.json'),'utf8')),before=inventory(base);
assert.deepEqual(before,receipt.before,'Base diversa dalla ricevuta');
for(const [name,hash]of Object.entries({'sportello/index.html':'382d9e91d20ed6b9992e8bdd4c254ee884a5b47dc7414c630262ab352ec1e015','sportello/app/unico.js':'3f4d870b02f662329a4c1ca37fe5e75dd316a73ca5490f4383a11cb0c7a30dff'}))assert.equal(before[name],hash,'Sportello cambiato dopo anteprima');
for(const file of r.files('anteprima-sportello').filter(f=>!f.endsWith('.html'))){const name=file.split(path.sep).join('/');assert.equal(before[name],sha(fs.readFileSync(file)),'Risorsa originaria cambiata: '+name);}
assert(!fs.existsSync(site),'Directory candidato gia presente');fs.cpSync(base,site,{recursive:true});u.apply(site);
const py=process.platform==='win32'?'python':'python3';cp.execFileSync(py,['scripts/sitemap-public.py',site],{stdio:'inherit'});
const after=inventory(site),mapped=u.outputs();
for(const name of Object.keys(before)){
 assert(name in after,'Rimozione non autorizzata: '+name);if(name==='sitemap.xml')continue;
 let expected=mapped.get(name),bytes=fs.readFileSync(path.join(base,name));
 if(!expected){if(name.endsWith('.html'))expected=Buffer.from(r.rewrite(bytes.toString('utf8'),name));else if(name.startsWith('assets/home-dinamica/')&&name.endsWith('.js'))expected=Buffer.from(bytes.toString('utf8').replaceAll('/anteprima-sportello/','/sportello/'));else expected=bytes;}
 assert.equal(after[name],sha(expected),'Modifica fuori perimetro: '+name);
}
for(const name of Object.keys(after).filter(n=>!(n in before)))assert(mapped.has(name),'File aggiunto non autorizzato: '+name);
for(const [name,bytes]of mapped)assert.equal(after[name],sha(bytes),'Mappa Sportello alterata: '+name);
const xml=fs.readFileSync(path.join(site,'sitemap.xml'),'utf8'),oldXml=fs.readFileSync(path.join(base,'sitemap.xml'),'utf8');
const urls=text=>[...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert.deepEqual([...new Set(urls(xml))].sort(),[...new Set([...urls(oldXml).map(x=>x.replace('/anteprima-sportello/','/sportello/')),'https://www.coinsieme.it/sostienici/'])].sort(),'Sitemap diversa dalle sole migrazioni approvate');
for(const file of r.files(site).filter(f=>f.endsWith('.html'))){
 const text=fs.readFileSync(file,'utf8');assert(!/Anteprima privata|Rifiniture in verifica|rf-newsletter/.test(text),'Anteprima o newsletter inclusa');
 const p=require('parse5').parse(text);const visit=n=>{if(n.tagName==='a'){const href=n.attrs?.find(a=>a.name==='href')?.value;assert(!href?.includes('/anteprima-sportello/'),'Link interno storico: '+file);}for(const c of n.childNodes||[])visit(c);};visit(p);
}
const sorted=Object.fromEntries(Object.keys(after).sort().map(k=>[k,after[k]])),digest=sha(JSON.stringify(sorted));assert(!process.env.EXPECTED||digest===process.env.EXPECTED,'Pacchetto differente dal collaudato');
const diff={before,after,changed:Object.keys(before).filter(n=>before[n]!==after[n]),added:Object.keys(after).filter(n=>!(n in before)),removed:[],unchanged:Object.keys(before).filter(n=>before[n]===after[n]).length,digest};
fs.writeFileSync(path.join(folder,'rassegna-diff.json'),JSON.stringify(diff));console.log(JSON.stringify({changed:diff.changed.length,added:diff.added.length,unchanged:diff.unchanged,digest,files:Object.keys(after).length}));
