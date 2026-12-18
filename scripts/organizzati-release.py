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

SLUG='piu-organizzati-meno-solidali'
URI='/articoli/'+SLUG+'/'
ORIGINAL_ARTIFACT=17210247377
ORIGINAL_DIGEST='37a5828033f61b8f4c1111cc1538ec81da1b7359d1a1eb2e6dc460274c0e465c'
CURRENT_MANIFEST='949048393993f2efc605dfd9b85c2600f31aa0b29946e99f4829810ef8c2a3d9'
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

archive=folder/'organizzati-original.zip'
with archive.open('wb') as out:
    subprocess.run(['gh','api','repos/'+os.environ['GITHUB_REPOSITORY']+'/actions/artifacts/'+str(ORIGINAL_ARTIFACT)+'/zip'],stdout=out,check=True)
require(sha(archive.read_bytes())==ORIGINAL_DIGEST,'Artefatto originale diverso')
require(not site.exists(),'Destinazione gia esistente')
with zipfile.ZipFile(archive) as z,z.open('artifact.tar') as stream,tarfile.open(fileobj=stream,mode='r|*') as tar:
    original=pages.entries(tar,site)

current=json.loads((folder/'rassegna-base.json').read_text())['before']
require(sha(json.dumps(current,sort_keys=True,separators=(',',':')).encode())==CURRENT_MANIFEST,
        'Base cambiata dopo la sincronizzazione verificata: sospendere senza sovrascrivere aggiornamenti')
allowed=set()
def copy(name):
    require('..' not in Path(name).parts and not Path(name).is_absolute(),'Percorso non sicuro')
    source=base/name
    require(source.is_file(),'Dipendenza non disponibile: '+name)
    dest=site/name
    dest.parent.mkdir(parents=True,exist_ok=True)
    if dest.exists():
        require(dest.read_bytes()==source.read_bytes(),'Dipendenza preesistente diversa: '+name)
    else:
        shutil.copyfile(source,dest)
        allowed.add(name)

page='articoli/'+SLUG+'/index.html'
copy(page)
html=(site/page).read_text()
require('Andrea Valenti' in html and 'Più organizzati, meno solidali' in html,'Articolo diverso')
require('rel="canonical" href="https://www.coinsieme.it'+URI+'"' in html,'Canonical non valido')
require('_private_image_base64' not in html and 'In fondo, è proprio così che tutto era cominciato.' in html,'Testo non conforme')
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

for name in ['index.html']:
    old=(site/name).read_text()
    new=(base/name).read_text()
    old_parts=home_parts(site/name)
    new_parts=home_parts(base/name)
    cover=new_parts['cover']
    require('data-cover="'+SLUG+'"' in cover,'Principale non approvato')
    rows=new_parts['rows']
    require('/articoli/roma-est-comitati-di-quartiere/' in rows,'Comitati assenti dalla spalla')
    patched=old.replace(old_parts['cover'],cover).replace(old_parts['rows'],rows)
    old_band=old_parts['band']
    current_band=new_parts['band']
    require(patched.count(old_band)==1,'Tre sezioni informative non univoche')
    patched=patched.replace(old_band,current_band)
    meta=r'<meta name="coinsieme-public-state" content="[a-f0-9]+">'
    patched=patched.replace(unique(meta,patched).group(),unique(meta,new).group())
    (site/name).write_text(patched)
    allowed.add(name)
    for asset in re.findall(r'(?:src|srcset)="([^"]+)"',cover+rows):
        for value in asset.split(','):
            name_part=value.strip().split()[0].lstrip('/')
            if not name_part.startswith('assets/'): continue
            if not (site/name_part).exists(): copy(name_part)
copy('assets/editoriale/generated/'+SLUG+'.jpg')

# News published after the original baseline remain byte-for-byte current.
def news_path(name):
    return name=='rassegna.html' or name.startswith(('rassegna/','assets/news/','assets/rassegna/'))
for name in original.keys()-current.keys():
    if news_path(name):
        (site/name).unlink()
        allowed.add(name)
for name in current:
    if news_path(name):
        target=site/name
        target.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(base/name,target)
        require(sha(target.read_bytes())==current[name],'News non preservata: '+name)
        allowed.add(name)
wayup='recy1grtn1GsGAsqO'
require((site/('rassegna/'+wayup+'.html')).read_bytes()==(base/('rassegna/'+wayup+'.html')).read_bytes(),'Scheda Wayup diversa')
require(sha((site/'assets/rassegna/wayup-5.webp').read_bytes())=='8e767e31a475eb5c046d6e724f140cae34a5d3edc73e93a32687f14840c6cc2d','Foto Wayup diversa')

name='articoli.html'
old=(site/name).read_text()
new=(base/name).read_text()
pattern=r'<a href="/articoli/[^"]+/" class="archivio-card archivio-card-link"[^>]*data-title="([^"]+)".*?</a>'
cards=list(re.finditer(pattern,old,re.S))
addition=[m for m in re.finditer(pattern,new,re.S) if '"'+URI+'"' in m.group()]
require(len(addition)==1 and URI not in old and cards,'Archivio non conforme')
count='<span id="archivio-stats-count">'+str(len(cards))+'</span>'
require(count in old,'Conteggio archivio non conforme')
position=next((m.start() for m in cards if m.group(1).casefold()>addition[0].group(1).casefold()),cards[-1].end())
(site/name).write_text((old[:position]+addition[0].group()+'\n'+old[position:]).replace(count,'<span id="archivio-stats-count">'+str(len(cards)+1)+'</span>'))
allowed.add(name)
name='assets/home-dinamica/search-index.js'
prefix='window.CoinsiemeSearchIndex = '
def parse_index(text):
    require(text.startswith(prefix),'Indice ricerca non valido')
    return json.loads(text[len(prefix):].strip().removesuffix(';'))
old=parse_index((site/name).read_text())
addition=[r for r in parse_index((base/name).read_text()) if r['url']==URI]
require(len(addition)==1 and not any(r['url']==URI for r in old),'Indice duplicato')
(site/name).write_text(prefix+json.dumps(old+addition,ensure_ascii=False)+';\n')
allowed.add(name)
name='sitemap.xml'
tree=ET.parse(base/name)
ns='{http://www.sitemaps.org/schemas/sitemap/0.9}'
locations=[e.findtext(ns+'loc') for e in tree.getroot()]
require(locations.count('https://www.coinsieme.it'+URI)==1,'Nuovo articolo assente o duplicato in sitemap')
shutil.copyfile(base/name,site/name)
allowed.add(name)
after={p.relative_to(site).as_posix():sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}
changed=sorted(n for n in original if after.get(n)!=original[n])
require(all(n in allowed for n in changed),'Modifica fuori perimetro editoriale')
require(all(news_path(n) and n not in current for n in original.keys()-after.keys()),'Rimozione di un file preesistente fuori dalle decisioni news correnti')
require(all(after[n]==digest for n,digest in original.items() if n not in allowed),'Base pubblica alterata')
digest=sha(json.dumps(after,sort_keys=True,separators=(',',':')).encode())
expected=os.environ.get('EXPECTED','')
if expected: require(digest==expected,'Pacchetto diverso dal collaudato')
diff={'before':current,'after':after,'changed':sorted(n for n in current.keys()&after.keys() if current[n]!=after[n]),'added':sorted(after.keys()-current.keys()),'removed':sorted(current.keys()-after.keys()),'approvedArticleChanges':changed,'originalArtifact':ORIGINAL_ARTIFACT,'originalPreserved':len(original)-len(changed),'digest':digest,'wayupPreserved':True}
(folder/'rassegna-diff.json').write_text(json.dumps(diff))
print(json.dumps({k:v for k,v in diff.items() if k not in ('before','after')}))
