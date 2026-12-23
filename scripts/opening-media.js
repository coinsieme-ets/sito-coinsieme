'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function validate(bytes){
 assert(bytes.length===1665374 && hash(bytes)==='b4621f98f8a2906ab0bbf7435fa6cc3eb151925c284948176fedd07e0d51fa99','Video non verificato');
}
function figure(width,height){
 assert(Number.isInteger(width)&&Number.isInteger(height)&&width>0&&height>0&&width<=1280&&height<=720);
 return `<figure style="margin:0 0 2rem"><video controls playsinline preload="none" aria-label="Buon Natale, Roma Est! Cartolina parlata di Muse" poster="/assets/editoriale/auguri.jpg" src="/assets/editoriale/auguri.mp4" style="display:block;width:100%;height:auto;aspect-ratio:${width}/${height};object-fit:cover"></video><figcaption>Buon Natale, Roma Est! · <a href="/assets/editoriale/auguri.mp4">Apri il video originale</a> · <a href="/assets/editoriale/auguri.jpg">Guarda la cartolina</a></figcaption></figure>`;
}
function replaceHero(html,media){
 const hero=/<figure style="margin:0 0 40px;"><img src="\.\.\/\.\.\/assets\/official_logo\.png"[^>]*>[\s\S]*?<\/figure>/g;
 assert.equal((html.match(hero)||[]).length,1);
 return html.replace(hero,()=>media);
}
module.exports={figure,validate,replaceHero};
const fs=require('node:fs'),path=require('node:path'),exec=require('node:child_process').execFileSync;
const video='assets/editoriale/auguri.mp4',poster='assets/editoriale/auguri.jpg';
const frameHash='457daf4006d7242200fe22f0c1244704ab8ba79b75e92b8d746fb9fe698bfb6b';
function check(root){
 validate(fs.readFileSync(path.join(root,video)));
 assert.equal(hash(fs.readFileSync(path.join(root,poster))),frameHash);
}
function install(root,allowed){
 const bytes=Buffer.from(JSON.parse(exec('gh',['api','repos/coinsieme-ets/sito-coinsieme/git/blobs/89df48f36cdedd3803431ef279fc60c14e74404c'],{maxBuffer:5e6})).content,'base64');
 validate(bytes);
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'frame-'));
 try{
  const run=(cmd,args,input)=>exec(cmd,args,{input,cwd:dir,env:{PATH:process.env.PATH},maxBuffer:8e7,timeout:90000});
  const pkg=run('curl',['-q','-fsS','--retry','2','https://registry.npmjs.org/@ffmpeg-installer/linux-x64/-/linux-x64-4.1.0.tgz']);
  assert.equal(crypto.createHash('sha512').update(pkg).digest('base64'),'Y5BWhGLU/WpQjOArNIgXD3z5mxxdV8c41C+U15nsE5yF8tVcdCGet5zPs5Zy3Ta6bU7haGpIzryutqCGQA/W8A==');
  run('tar',['-xzf','-','package/ffmpeg'],pkg);
  fs.writeFileSync(path.join(dir,'input.mp4'),bytes);
  const jpg=run('./package/ffmpeg','-v error -cpuflags 0 -threads 1 -i input.mp4 -vf crop=768:720:256:0 -frames:v 1 -threads 1 -q:v 2 -f mjpeg pipe:1'.split(' '));
  assert.equal(hash(jpg),frameHash);
  for(const [file,data] of [[video,bytes],[poster,jpg]]){
   fs.writeFileSync(path.join(root,file),data,{flag:'wx'});allowed.add(file);
  }
  check(root);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
function opening(html){
 const copy=html.split('<div class="cover-copy">')[1]?.split('</div>')[0];
 assert(copy&&copy.includes('<h2>')&&copy.includes('datetime=')&&copy.includes('Leggi'));
 return html.slice(0,html.indexOf('>')+1).replace('class="cover"','class="spoken-opening" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:24px;align-items:center;margin-bottom:24px"')+figure(768,720)+'<div>'+copy.replace('class="cover-link"','class="tool-link"')+'</div></article>';
}
Object.assign(module.exports,{check,install,opening});
