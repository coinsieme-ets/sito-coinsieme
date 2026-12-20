"""One-off, explicitly authorized article opening; preserve every other public file."""
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tarfile
import xml.etree.ElementTree as ET
import zipfile

spec=importlib.util.spec_from_file_location('pages',Path(__file__).with_name('pages-rassegna.py'))
pages=importlib.util.module_from_spec(spec)
spec.loader.exec_module(pages)
folder=Path(sys.argv[1])
base=folder/'rassegna-base'
site=Path('_site')
require=pages.require
sha=pages.sha

def unique(pattern,text):
    matches=list(re.finditer(pattern,text,re.S))
    require(len(matches)==1,'Struttura editoriale non univoca')
    return matches[0]

def home_parts(file):
    script=r'''
const fs=require('node:fs'),s=require('./scripts/news-sections');
const html=fs.readFileSync(process.argv[1],'utf8'),doc=s.parse(html);
function one(test){const nodes=s.all(doc,test);if(nodes.length!==1)throw Error('Struttura editoriale non univoca');return s.slice(html,nodes[0]);}
const cover=one(n=>n.tagName==='article'&&s.attrs(n)['data-cover']);
const rows=one(n=>n.tagName==='div'&&(s.attrs(n).class||'').split(/\s+/).includes('articles-column'));
const band=s.newsBand(html);if(!band)throw Error('Tre sezioni informative assenti');
process.stdout.write(JSON.stringify({cover,rows,band}));
'''
    return json.loads(subprocess.check_output(['node','-e',script,str(file)],text=True,encoding='utf-8'))
SLUG='quando-la-memoria-ha-bisogno-di-una-mano'
URI='/articoli/'+SLUG+'/'
page=URI[1:]+'index.html'
img='assets/editoriale/generated/'+SLUG+'.jpg'
receipt=json.loads((folder/'rassegna-base.json').read_text())
current=receipt['before']
require(receipt['artifact']==17359683263 and receipt['digest']=='sha256:3f52e0175a00dd23617fe43396da993fc98f0aba64dc1ce94ee7c1a517db5715','Base diversa')
require(page not in current and img not in current,'Uscita presente')
shutil.copytree(base,site)
script=r"""
const e=require('./scripts/articles-editorial'),c=require('./scripts/editorial-calendar'),cms=require('./scripts/build-cms'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
const slug='quando-la-memoria-ha-bisogno-di-una-mano',name=slug+'.json',s=e.readSnapshot(),f=s.articles[name];
assert(f.visible&&f.recordId==='rec33FC7NIXZxkoWk'&&f.date==='2026-12-20'&&Date.parse(f.programmato_il)===Date.parse('2026-12-20T08:00Z'));
const a=e.inventory().filter(x=>x.name===name);assert.equal(a.length,1);
await c.materializeImages(a,s);
const t=cms.loadAllArticles().find(x=>x.slug===slug);
assert(t.visible&&t.author==='Matilde Restelli'&&t.title==='«A che ora passi a prendermi?» Quando la memoria ha bisogno di una mano');
assert.equal(t.image.replace(/^\//,''),'assets/editoriale/generated/'+slug+'.jpg');
const model=require('./scripts/homepage-state').normalize([{...t,posizione_home:a[0].item.posizione_home}],[]).articles[0];
assert(model.published&&model.prominence==='spalla'&&t.rubrica==='tecnologie-che-aiutano');
const image='/'+t.image.replace(/^\//,'');
const {width,height}=await require('sharp')('.'+image).metadata();
const escape=x=>x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const cover='<article class="editorial-row"><img src="'+image+'" loading="lazy" alt="" width="'+width+'" height="'+height+'"><div><p class="meta"><span>Matilde Restelli · Tecnologie che aiutano</span><time datetime="2026-12-20">20 dicembre 2026</time></p><h3><a href="'+model.url+'">'+escape(t.title)+'</a></h3><p>'+escape(model.summary)+'</p><a class="read" href="'+model.url+'">Leggi l’approfondimento <span aria-hidden="true">→</span></a></div></article>';
const html=cms.renderArticle(t,fs.readFileSync('templates/articolo-template.html','utf8'),[t]);
assert(html.includes(image)&&html.includes(t.author)&&html.includes(t.title)&&!html.includes('_private_image_base64'));
fs.mkdirSync('_site/articoli/'+slug);
fs.writeFileSync('_site/articoli/'+slug+'/index.html',html);
fs.writeFileSync(process.argv[1],JSON.stringify({cover,card:cms.buildCard({...t,image:image.slice(1)}),bodyHash:require('crypto').createHash('sha256').update(t.body).digest('hex')}));
})().catch(e=>{console.error(e.stack.split('\n').filter(x=>x.includes('at ')).slice(0,3));process.exit(1)})
"""
data=folder/'invisibili.json'
subprocess.run(['node','-e',script,str(data)],check=True)
d=json.loads(data.read_text())
require(d['bodyHash']=='ea3497465c2b19e7f1feb637462e5a768ec970e0282771aa4540d2457b3b3c29','Corpo articolo variato')
shutil.copyfile(img,site/img)
home=site/'index.html'
parts=home_parts(home)
old=home.read_text()
require(URI not in old and URI in d['cover'] and '/'+img in d['cover'],'Apertura inattesa')
marker='<div class="articles-column"><h3>Le riflessioni di COINSIEME</h3>'
require(old.count(marker)==1 and 'data-cover="le-disabilita-invisibili"' in parts['cover'],'Apertura cambiata')
home.write_text(old.replace(marker,marker+d['cover']))
require(home_parts(home)==dict(parts,rows=parts['rows'].replace(marker,marker+d['cover'])),'Sezioni variate')
allowed={'index.html'}
name='articoli.html'
old=(site/name).read_text()
new=d['card']
pattern=r'<a href="/articoli/[^"]+/" class="archivio-card archivio-card-link"[^>]*data-title="([^"]+)".*?</a>'
cards=list(re.finditer(pattern,old,re.S))
addition=[m for m in re.finditer(pattern,new,re.S) if '"'+URI+'"' in m.group()]
require(len(addition)==1 and URI not in old and cards,'Archivio non conforme')
count='<span id="archivio-stats-count">'+str(len(cards))+'</span>'
require(count in old,'Conteggio archivio non conforme')
position=next((m.start() for m in cards if m.group(1).casefold()>addition[0].group(1).casefold()),cards[-1].end())
(site/name).write_text((old[:position]+addition[0].group()+'\n'+old[position:]).replace(count,'<span id="archivio-stats-count">'+str(len(cards)+1)+'</span>'))
allowed.add(name)
after={p.relative_to(site).as_posix():sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}
changed=sorted(n for n in current if after.get(n)!=current[n])
require(set(changed)==allowed and after.keys()-current.keys()=={page,img} and current.keys()<=after.keys(),'Perimetro errato')
require('rel="canonical" href="https://www.coinsieme.it'+URI+'"' in (site/page).read_text(),'Canonical')
digest=sha(json.dumps(after,sort_keys=True,separators=(',',':')).encode())
expected=os.environ.get('EXPECTED','')
if expected: require(digest==expected,'Pacchetto diverso dal collaudato')
diff=dict(before=current,after=after,changed=changed,added=[page,img],removed=[],digest=digest)
(folder/'rassegna-diff.json').write_text(json.dumps(diff))
print(digest,changed,page,img,len(current)-2)
