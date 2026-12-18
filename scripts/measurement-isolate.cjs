const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const m=require('./measurement-build'),r=require('./public-refinements');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const inventory=root=>Object.fromEntries(r.files(root).map(f=>[path.relative(root,f).split(path.sep).join('/'),sha(fs.readFileSync(f))]));
const folder=process.argv[2],base=path.join(folder,'rassegna-base'),site='_site';
const receipt=JSON.parse(fs.readFileSync(path.join(folder,'rassegna-base.json'),'utf8')),before=inventory(base);
assert.deepEqual(before,receipt.before,'Base diversa dalla ricevuta');assert(!fs.existsSync(site),'Directory candidato gia presente');
assert.equal(before['js/main.js'],'3690dfdfad93a993f023e54c99dd29d28c407d4a9a6a618cbe66268e90aa27dd','Gestore precedente cambiato: riesaminare la modifica');
fs.cpSync(base,site,{recursive:true});
const mapped=m.outputs();mapped.set('js/main.js',fs.readFileSync('js/main.js'));
for(const name of Object.keys(before))if(name.endsWith('.html')){
 const bytes=fs.readFileSync(path.join(base,name),'utf8'),out=m.rewrite(bytes,name);
 if(bytes!==out)mapped.set(name,Buffer.from(out));
}
for(const [name,bytes] of mapped){fs.mkdirSync(path.dirname(path.join(site,name)),{recursive:true});fs.writeFileSync(path.join(site,name),bytes);}
const after=inventory(site);
for(const name of Object.keys(before))assert.equal(after[name],mapped.has(name)?sha(mapped.get(name)):before[name],'Modifica non autorizzata: '+name);
for(const name of Object.keys(after).filter(n=>!(n in before)))assert(m.assets.includes(name),'Aggiunta non autorizzata: '+name);
assert.equal(after['sitemap.xml'],before['sitemap.xml'],'Sitemap invariata');
for(const file of r.files(site).filter(f=>f.endsWith('.html'))){const text=fs.readFileSync(file,'utf8');if(/noindex|facsimile\.html$/.test(text)||file.includes('anteprima-sportello'))assert(!text.includes('src="/js/measurement.js"'),'Tracciamento pagina esclusa');}
const sorted=Object.fromEntries(Object.keys(after).sort().map(k=>[k,after[k]])),digest=sha(JSON.stringify(sorted));assert(!process.env.EXPECTED||digest===process.env.EXPECTED,'Pacchetto differente dal collaudato');
const diff={before,after,changed:Object.keys(before).filter(n=>before[n]!==after[n]),added:Object.keys(after).filter(n=>!(n in before)),removed:[],unchanged:Object.keys(before).filter(n=>before[n]===after[n]).length,digest};
fs.writeFileSync(path.join(folder,'rassegna-diff.json'),JSON.stringify(diff));console.log(JSON.stringify({changed:diff.changed.length,added:diff.added.length,unchanged:diff.unchanged,digest,files:Object.keys(after).length}));
