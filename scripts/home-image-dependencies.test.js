'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const images=require('./home-image-dependencies');
test('Immagini: parser HTML, percorsi locali e srcset; origini esterne escluse',()=>{
 assert.deepEqual(images.references('<img src="/assets/a.png" srcset="/assets/a.png 1x, /assets/b.webp 2x"><img src="https://other.example/x.jpg"><source srcset="/assets/c.webp 480w"><audio><source src="/assets/audio.mp3" type="audio/mpeg"></audio><!-- <img src="/hidden.jpg"> -->'),['assets/a.png','assets/b.webp','assets/c.webp']);
 assert.throws(()=>images.references('<img src="/%2e%2e/private.png">'));
});
test('Immagini: copia soltanto varianti degli articoli selezionati; asset assente blocca',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'home-images-'));
 try{
  const gen=path.join(dir,'gen'),out=path.join(dir,'out');
  const write=(root,n,b)=>{fs.mkdirSync(path.dirname(path.join(root,n)),{recursive:true});fs.writeFileSync(path.join(root,n),b);};
  const original=await require('sharp')({create:{width:8,height:8,channels:3,background:'#167050'}}).jpeg().toBuffer();
  const key=require('crypto').createHash('sha256').update(original).digest('hex').slice(0,16),variant='assets/home-dinamica/media/'+key+'-480.webp';
  write(gen,'assets/original.jpg',original);write(gen,variant,await require('sharp')(original).webp().toBuffer());
  write(out,'index.html','<article class="editorial-row"><img src="/'+variant+'"></article>');
  const allowed=new Set();images.repair(gen,out,allowed,{cover:null,articles:[{image:'/assets/original.jpg'}]});assert.deepEqual([...allowed],[variant]);
  assert.equal((await images.validate(out))[0].width,8);
  write(out,'index.html','<img src="/assets/estranea.png">');assert.throws(()=>images.repair(gen,out,allowed,{cover:null,articles:[]}),/mancante/);await assert.rejects(images.validate(out),/mancante/);
  write(out,'assets/estranea.png','not an image');await assert.rejects(images.validate(out));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
