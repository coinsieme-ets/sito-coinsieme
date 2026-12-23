const test=require('node:test'),a=require('node:assert/strict'),m=require('./opening-media');
test('reject missing or wrong original',()=>{for(const n of [0,1665374])a.throws(()=>m.validate(Buffer.alloc(n)))});
test('native controls with static links and no autoplay',()=>{
 const s=m.figure(720,720);a.match(s,/controls playsinline preload="none"/);a.doesNotMatch(s,/autoplay|muted|script/i);
 for(const ext of ['mp4','jpg'])a.equal(s.split('auguri.'+ext).length,3);
});
test('only single approved hero, preserve article',()=>{
 const hero='<figure style="margin:0 0 40px;"><img src="../../assets/official_logo.png" alt=""></figure>';
 a.equal(m.replaceHero('title'+hero+'body','X'),'titleXbody');
 for(const bad of ['',hero+hero])a.throws(()=>m.replaceHero(bad,'X'));
});
