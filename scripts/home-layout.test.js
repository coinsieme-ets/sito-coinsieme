const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {apply,ASSET}=require('./home-layout');
test('impaginazione approvata persistente: unico CSS versionato, nessuna modifica a contenuti e idempotenza',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'coinsieme-home-layout-'));
 try{
  const before='<html><head><title>SEO invariato</title></head><body class="community-home"><h1>Titolo invariato</h1><a href="/sportello/">Servizi</a></body></html>';
  fs.writeFileSync(path.join(root,'index.html'),before);const allowed=new Set();assert.equal(apply(root,allowed).length,2);
  const after=fs.readFileSync(path.join(root,'index.html'),'utf8');assert.equal(after.replace(/<link[^>]+home-respiro\.css[^>]+>/,''),before);
  assert.ok(fs.readFileSync(path.join(root,ASSET)).equals(fs.readFileSync(path.join(__dirname,'../preview/home-dinamica/home-respiro.css'))));
  assert.equal(apply(root).length,0);assert.equal((after.match(/home-respiro\.css/g)||[]).length,1);assert.deepEqual([...allowed].sort(),[ASSET,'index.html'].sort());
  fs.writeFileSync(path.join(root,'index.html'),before.replace('community-home','altra-pagina'));assert.deepEqual(apply(root),[]);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
