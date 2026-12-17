'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {publicPath,references,approvedOverrides,build,digest}=require('./build-netlify-preview');
test('Netlify: URL pubblici solo sul dominio ufficiale, nessun percorso privato',()=>{
 for(const p of ['https://evil.example/x.html','/content/a.json','/scratch/private.html','/preview/quartiere-che-si-prende-cura/index.html','/.git/config','/admin/index.html','/scripts/a.js','/netlify-preview/public-paths.json','/assets/%2e%2e/content/a.json','/assets/%5csecret.js'])assert.equal(publicPath(p),null,p);
 assert.equal(publicPath('/anteprima-sportello/'),'anteprima-sportello/index.html');assert.equal(publicPath('/assets/image.webp?x=1'),'assets/image.webp');
 assert.equal(publicPath('/articoli/.c/disabili/'),'articoli/.c/disabili/index.html');assert.equal(publicPath('/private/.c/x.html'),null);assert.equal(publicPath('/%2fassets/x.js'),null);
});
test('Netlify: riferimenti HTML, sitemap e CSS restano pubblici',()=>{
 assert.deepEqual(references(Buffer.from('<img src="/assets/a.png"><a href="/content/x.json">no</a><script src="https://evil.example/a.js"></script>'),'index.html'),['assets/a.png']);
 assert.deepEqual(references(Buffer.from('<urlset><url><loc>https://www.coinsieme.it/anteprima-sportello/</loc></url></urlset>'),'sitemap.xml'),['anteprima-sportello/index.html']);
 assert.deepEqual(references(Buffer.from('a{background:url(../assets/a.webp)}'),'css/a.css'),['assets/a.webp']);
});
test('Netlify: copia soltanto risposte pubbliche, mai contenuti del checkout',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'coinsieme-netlify-'));
 try{
 fs.mkdirSync(path.join(root,'content'));fs.writeFileSync(path.join(root,'content/segreto.json'),'BOZZA NON PUBBLICABILE');fs.writeFileSync(path.join(root,'index.html'),'HTML LOCALE NON APPROVATO');
 const map={'index.html':Buffer.from('<html><body><h1>Pubblico</h1><img src="/assets/a.png"></body></html>'),'sitemap.xml':Buffer.from('<urlset></urlset>'),'anteprima-sportello/index.html':Buffer.from('<body>Sportello pubblico</body>'),'assets/a.png':Buffer.from('immagine pubblica')};
 const read=async n=>map[n]||null;
 const r=await build({root,seeds:['anteprima-sportello/','content/segreto.json','rimossa.html'],read});assert.equal(r.publicFiles,4);assert.deepEqual(r.missing,['rimossa.html']);
 const out=path.join(root,'_netlify-preview');assert.match(fs.readFileSync(path.join(out,'index.html'),'utf8'),/Pubblico/);assert.doesNotMatch(fs.readFileSync(path.join(out,'index.html'),'utf8'),/LOCALE NON APPROVATO/);assert.equal(fs.existsSync(path.join(out,'content')),false);
 assert.match(fs.readFileSync(path.join(out,'_headers'),'utf8'),/noindex, nofollow, noarchive/);assert.match(fs.readFileSync(path.join(out,'_headers'),'utf8'),/form-action 'none'/);assert.match(fs.readFileSync(path.join(out,'robots.txt'),'utf8'),/Disallow: \//);
 await assert.rejects(build({root,output:root,seeds:[],read}),/non isolato/);
 await assert.rejects(build({root,seeds:[],read:async()=>null}),/obbligatoria assente/);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('Netlify: override esatti e senza dati redazionali o link simbolici',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'coinsieme-netlify-'));
 try{fs.mkdirSync(path.join(root,'css'));fs.writeFileSync(path.join(root,'css/a.css'),'body{color:green}');const row={path:'css/a.css',reason:'Modifica UI approvata',sha256:digest(Buffer.from('body{color:green}'))};assert.equal(approvedOverrides(root,[row]).length,1);assert.throws(()=>approvedOverrides(root,[{...row,sha256:'0'.repeat(64)}]),/Hash/);assert.throws(()=>approvedOverrides(root,[row,row]),/non autorizzato/);
 for(const p of ['index.html','rassegna/a.html','articoli/a/index.html','assets/home-dinamica/stato.js','assets/a.json'])assert.throws(()=>approvedOverrides(root,[{...row,path:p}]),/editoriale/);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('Netlify: configurazione separata e nessun generatore di produzione',()=>{
 const config=fs.readFileSync(path.join(__dirname,'../netlify.toml'),'utf8');assert.match(config,/publish = "_netlify-preview"/);assert.match(config,/command = "node scripts\/build-netlify-preview.js"/);assert.doesNotMatch(config,/npm run build|publish = "\."/);
 assert.match(config,/\[context.production\]\s+ignore = "exit 0"/);assert.match(config,/\[context.deploy-preview\]\s+ignore = "exit 1"/);
 const code=fs.readFileSync(path.join(__dirname,'build-netlify-preview.js'),'utf8');assert.doesNotMatch(code,/require\(['"]\.\/articles-editorial|AIRTABLE|build-cms|createApi/);assert.match(code,/CONTEXT!==?'deploy-preview'/);
});
