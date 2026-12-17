'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ASSET='assets/home-dinamica/home-respiro.css';
function apply(root,allowed=new Set()){
 const file=path.join(root,'index.html'),before=fs.readFileSync(file,'utf8');
 if(!/<body\b[^>]*class="[^"]*\bcommunity-home\b/.test(before))return [];
 const css=fs.readFileSync(path.join(__dirname,'../preview/home-dinamica/home-respiro.css'));
 const version=crypto.createHash('sha256').update(css).digest('hex').slice(0,12);
 const link='<link rel="stylesheet" href="/'+ASSET+'?v='+version+'">';
 const pattern=/<link\b[^>]*href="\/assets\/home-dinamica\/home-respiro\.css(?:\?[^"]*)?"[^>]*>/g;
 if((before.match(pattern)||[]).length>1)throw Error('Stile homepage duplicato');
 const html=pattern.test(before)?before.replace(pattern,link):before.replace('</head>',link+'</head>');
 if(!html.includes(link))throw Error('Head homepage non valido');
 const changed=[],target=path.join(root,ASSET);
 if(!fs.existsSync(target)||!fs.readFileSync(target).equals(css)){fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,css);allowed.add(ASSET);changed.push(ASSET);}
 if(before!==html){fs.writeFileSync(file,html);allowed.add('index.html');changed.push('index.html');}
 return changed;
}
module.exports={apply,ASSET};
