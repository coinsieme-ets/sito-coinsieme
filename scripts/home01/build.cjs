const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const pages={'mobilita-fuori-casa':'Mobilita.html','articoli/badante-o-casa-di-riposo':'Badante-o-casa-di-riposo.html'};
const doors=/<section class="container rf-doors"[^>]*>[\s\S]*?<\/section>/g;
const needs=/<nav class="needs" aria-labelledby="scelte">[\s\S]*?<\/nav>/g;
function home(s){
 if(!s.includes('class="container rf-doors"'))return s;
 assert.equal(s.match(doors)?.length,1);
 assert(!s.includes('id="four"'));
 return s.replace(needs,'').replace(doors,()=>'<div class="container">'+read('four.html')+'</div>').replace('</head>',()=>'<style>'+read('four.css')+'</style></head>');
}
function apply(root){
 const file=f=>path.join(root,f),index=file('index.html');
 if(!fs.existsSync(index))return;
 const initial=fs.readFileSync(index,'utf8'),out=home(initial);
 if(!out.includes('id="four"'))return;
 if(out!==initial)fs.writeFileSync(index,out);
 for(const [route,src] of Object.entries(pages)){
  fs.mkdirSync(file(route),{recursive:true});
  fs.writeFileSync(file(route+'/index.html'),read(src));
 }
 const archive=file('articoli.html');
 if(fs.existsSync(archive)){
  const s=fs.readFileSync(archive,'utf8');
  if(!s.includes('/articoli/badante-o-casa-di-riposo/'))fs.writeFileSync(archive,s.replace(/<main\b[^>]*>/,'$&<p class="container">Scelte difficili · <a href="/articoli/badante-o-casa-di-riposo/">Badante o casa di riposo?</a></p>'));
 }
 const map=file('sitemap.xml');
 if(fs.existsSync(map)){
  let xml=fs.readFileSync(map,'utf8');
  for(const route of Object.keys(pages)){
   const loc='<loc>https://www.coinsieme.it/'+route+'/</loc>';
   if(!xml.includes(loc))xml=xml.replace('</urlset>','  <url>'+loc+'</url>\n</urlset>');
  }
  fs.writeFileSync(map,xml);
 }
}
module.exports={home,apply};
if(require.main===module)apply('_site');
