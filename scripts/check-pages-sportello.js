'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function check(root,site){
  const unified=require('./sportello-unico-build');
  const active=fs.existsSync(path.join(root,'content/sportello/catalogo-unico.html'));
  const mapped=active?unified.outputs():new Map();
  const base=path.join(root,'anteprima-sportello');
  function visit(dir){
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
      const file=path.join(dir,entry.name);
      if(entry.isDirectory()){visit(file);continue;}
      const target=path.join(site,path.relative(root,file));
      const expected=mapped.get(path.relative(root,file).split(path.sep).join('/'))||fs.readFileSync(file);
      if(!fs.existsSync(target)||!expected.equals(fs.readFileSync(target)))throw Error('Sportello mancante o alterato: '+target);
    }
  }
  visit(base);
  if(active){
    for(const [name,expected] of mapped){
      const target=path.join(site,name);
      if(!fs.existsSync(target)||!expected.equals(fs.readFileSync(target)))throw Error('Sportello unico mancante o alterato: '+name);
    }
  }
  const html=active?unified.render():fs.readFileSync(path.join(base,'index.html'),'utf8');
  for(const match of html.matchAll(/(?:src|href)="(\/[^"#]+)"/g)){
    const relative=decodeURIComponent(match[1].split(/[?#]/)[0]);
    const file=path.join(root,relative),target=path.join(site,relative);
    if(!fs.existsSync(target))throw Error('Dipendenza Sportello assente: '+relative);
    const expected=mapped.get(relative.replace(/^\//,''))||(fs.existsSync(file)&&fs.statSync(file).isFile()?fs.readFileSync(file):null);
    if(!relative.endsWith('.html')&&expected&&!expected.equals(fs.readFileSync(target)))throw Error('Dipendenza Sportello alterata: '+relative);
  }
  if(fs.existsSync(path.join(site,'preview/quartiere-che-si-prende-cura')))throw Error('Prototipo Quartiere incluso');
  return crypto.createHash('sha256').update(html).digest('hex');
}
if(require.main===module)console.log('Sportello preservato:',check(path.resolve(__dirname,'..'),path.resolve(process.argv[2]||'_site')));
module.exports={check};
