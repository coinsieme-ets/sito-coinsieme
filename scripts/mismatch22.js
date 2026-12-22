const fs=require('fs'),state=require('./homepage-state'),prev=require('../scratch/previous.json'),current=require('../scratch/publication-manifest.json');
for(const dir of [process.argv[2],'_site']){
const html=fs.readFileSync(dir+'/index.html','utf8');
console.log(dir===process.argv[2]?'public':'build',html.match(/href="[^"]*sportello\/#[^"]*"/g),html.match(/data-cover="[^"]+"/g),html.includes('<h1 id="titolo">Di quale aiuto hai bisogno?</h1>'));
for(const m of [prev,current]){
const d=m.dynamicHome;
console.log('signature',html.includes(d.signature),'cover',d.selection.cover.id,'articles',d.selection.articles.map(a=>a.id));
for(const [i,x] of [d.selection.cover,...d.selection.articles,...d.selection.news].entries()){
const u=x.url.replaceAll('&','&amp;');if(!html.includes(u)||!html.includes('datetime="'+x.date+'"'))console.log('mismatch',i,x.kind,html.includes(u),html.includes('datetime="'+x.date+'"'));
}
}}
