'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const record='765a56b9ef2d93a84c70cf6d532b1a8c09c5c8d5ca75fe4d3416b4e759cfed44';
const revision='c04758d505fc93c82601bd3c67790dce914e6db44c82aab629842aabec465d29';
const logo='assets/official_logo.png',digest='00ee3f7094ea09484c74459e0145a7cd83073353c4c2a80ad05f8ee883492df2';
function due(f,now){
 return f.visible&&f.autorizza_social&&f.rilevanza_home==='principale'&&
  f.date==='2026-12-24'&&Date.parse(f.programmato_il)===Date.parse('2026-12-24T08:00:00Z')&&
  require('./articles-editorial').decision({...f,data_pubblicazione:f.date},'2026-12-24',now).visible;
}
function insert(home,generated,output,allowed,selection,snapshot,now){
 const x=selection.cover;
 if(!x||x.kind!=='article')return home;
 const slug=x.id,f=snapshot?.articles[slug+'.json'];
 if(!f||sha(f.recordId||'')!==record)return home;
 assert(due(f,now)&&f.hash===revision&&x.prominence==='principale'&&x.date===f.date,'Apertura non autorizzata');
 assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)&&x.image==='/'+logo);
 const uri='/articoli/'+slug+'/',article=uri.slice(1)+'index.html',canonical='https://www.coinsieme.it'+uri;
 assert(x.url===uri);
 const read=(root,name)=>fs.readFileSync(path.join(root,name),'utf8');
 const cover=h=>{
  const blocks=h.match(/<article\b[^>]*data-cover="[^"]+"[^>]*>[\s\S]*?<\/article>/g)||[];
  assert.equal(blocks.length,1);return blocks[0];
 };
 const old=cover(home),archive=read(output,'articoli.html');
 const page=read(generated,article);
 assert(page.includes('rel="canonical" href="'+canonical+'"')&&page.includes(logo)&&page.includes(x.source)&&!/<meta[^>]*noindex/i.test(page));
 const doc=require('./news-sections'),nodes=doc.all(doc.parse(page),n=>n.tagName==='h1');
 const text=n=>n.value??(n.childNodes||[]).map(text).join('');
 assert(nodes.length===1&&text(nodes[0]).trim()===x.title);
 assert(sha(fs.readFileSync(path.join(generated,logo)))===digest);
 const feedName=require('./editorial-calendar').FEED;
 const feed=JSON.parse(read(output,feedName)),entries=JSON.parse(read(generated,feedName)).articles.filter(a=>a.id===slug);
 assert(entries.length===1&&entries[0].url===canonical&&entries[0].cover_image_url==='https://www.coinsieme.it/'+logo);
 const social='assets/editoriale/generated/'+slug+'.jpg';
 assert(entries[0].social_image_url==='https://www.coinsieme.it/'+social);
 const media=require('./opening-media'),player=media.figure(768,720);
 const again=old.includes('data-cover="'+slug+'"');
 if(again){
  media.check(output);assert(old.includes(player)&&read(output,article).includes(player));
  assert(old.includes(uri)&&archive.split('href="'+uri+'"').length===2);
  assert(feed.articles.filter(a=>a.id===slug).length===1);
  assert(sha(fs.readFileSync(path.join(output,logo)))===digest&&read(output,article).includes(canonical));
  assert(fs.existsSync(path.join(output,social)));
  return home;
 }
 assert(sha(old)==='a244042bcdaecec5bd9c4123514e6601d8afdd255470d63510aec8b2184d1230','Apertura precedente cambiata');
 assert(!archive.includes(uri)&&!home.includes(uri)&&!feed.articles.some(a=>a.id===slug));
 const next=cover(read(generated,'index.html'));
 assert(next.includes('data-cover="'+slug+'"')&&next.includes(uri)&&next.includes(digest.slice(0,16)+'-480.webp'));
 const pattern=/<a href="\/articoli\/[^"]+\/" class="archivio-card archivio-card-link"[^>]*data-title="([^"]+)"[\s\S]*?<\/a>/g;
 const cards=[...archive.matchAll(pattern)],added=[...read(generated,'articoli.html').matchAll(pattern)].filter(m=>m[0].includes('"'+uri+'"'));
 assert(added.length===1&&cards.length);
 const count='<span id="archivio-stats-count">'+cards.length+'</span>';
 assert(archive.includes(count));
 const last=cards.at(-1),pos=cards.find(m=>m[1].localeCompare(added[0][1],'it')>0)?.index??last.index+last[0].length;
 for(const name of [article,logo,social]){
  const dest=path.join(output,name);
  if(name===logo&&fs.existsSync(dest)){assert(sha(fs.readFileSync(dest))===digest);continue;}
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  if(name===article)fs.writeFileSync(dest,media.replaceHero(page,player),{flag:'wx'});
  else fs.copyFileSync(path.join(generated,name),dest,fs.constants.COPYFILE_EXCL);
  allowed.add(name);
 }
 feed.articles.unshift(entries[0]);
 fs.writeFileSync(path.join(output,feedName),JSON.stringify(feed,null,2)+'\n');allowed.add(feedName);
 fs.writeFileSync(path.join(output,'articoli.html'),(archive.slice(0,pos)+added[0][0]+'\n'+archive.slice(pos)).replace(count,count.replace(String(cards.length),String(cards.length+1))));
 allowed.add('articoli.html');
 media.install(output,allowed);
 return home.replace(old,()=>media.opening(next));
}
module.exports={insert,due};
