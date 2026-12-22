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
SLUG='cerchi-un-aiuto-vicino-a-casa-coinsieme-si-costruisce-con-te'
URI='/articoli/'+SLUG+'/'
page=URI[1:]+'index.html'
img='assets/editoriale/generated/'+SLUG+'.jpg'
receipt=json.loads((folder/'rassegna-base.json').read_text())
current=receipt['before']
require(receipt['artifact']==17527771312 and receipt['digest']=='sha256:815b1158d57dbee0becbe9ea06b1eeb446c6bb5fc278af8ec9af5bd4b6c821d6','Base diversa')
require(page not in current and img not in current,'Uscita presente')
shutil.copytree(base,site)
require(receipt['base']['run']==51013529361,'Run diversa')
require(sha(Path(img).read_bytes())=='5d139d80f60c7a66946eae8ceaf1c5585f728174a9b5996717d52d348a046e41','JPEG Muse diverso')
script=r"""
const cms=require('./scripts/build-cms'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
const t={"slug": "cerchi-un-aiuto-vicino-a-casa-coinsieme-si-costruisce-con-te", "title": "Cerchi un aiuto vicino a casa? COINSIEME si costruisce con te", "summary": "Uno Sportello per orientarsi a Roma Est. E un invito a chi vive e lavora qui: aiutaci a far trovare agli altri le informazioni che avresti voluto trovare tu.", "body": "<p><em>Uno Sportello per orientarsi a Roma Est. E un invito a chi vive e lavora qui: aiutaci a far trovare agli altri le informazioni che avresti voluto trovare tu.</em></p>\n<p>Tuo padre torna a casa dall’ospedale e per un po’ avrà bisogno di aiuto. Ti danno un numero da chiamare, ma nessuno risponde. Sul sito trovi il nome di un ufficio, ma non capisci se è quello della tua zona. Alla fine chiedi a una vicina: «Tu da dove cominceresti?».</p>\n<p>È da questa domanda che nasce <strong>COINSIEME</strong>, il portale della Fondazione COINSIEME ETS. Vogliamo che, quando cerchi un aiuto, tu possa capire a chi rivolgerti, che cosa chiedere e quale passo fare dopo.</p>\n<h2 id=\"da-dove-puoi-cominciare\">Da dove puoi cominciare</h2>\n<p>Nello <a href=\"https://www.coinsieme.it/sportello/\"><strong>Sportello COINSIEME</strong></a> scegli la tua zona, nei Municipi V, VI e VII di Roma. Trovi riferimenti per cercare assistenza a domicilio, capire a quale ufficio rivolgerti o scoprire un servizio che non conoscevi. Se non sai da dove partire, puoi scrivere alla nostra segreteria: non serve conoscere il nome del servizio, basta dirci che cosa stai cercando.</p>\n<p>Sul sito trovi anche guide pratiche su <strong>diritti, contributi e scadenze</strong>, una rassegna di notizie sulla disabilità e sul sociale e <strong>La Casa che si prende cura</strong>, dove raccontiamo come piccoli adattamenti e tecnologie possano rendere più semplici i gesti di tutti i giorni.</p>\n<h2 id=\"quello-che-sai-può-servire-a-chi-viene-dopo-di-te\">Quello che sai può servire a chi viene dopo di te</h2>\n<p>Un orario aggiornato può risparmiare un viaggio a vuoto. Sapere che all’ingresso di un locale ci sono due gradini permette di decidere prima di uscire. Sono dettagli che spesso conosce chi abita o lavora in zona, ma che online non si trovano.</p>\n<p>Per questo chiediamo ad associazioni, comitati e uffici di controllare con noi le schede dei servizi. E ai gestori di bar, ristoranti e negozi chiediamo informazioni concrete: <strong>da quale ingresso si entra senza gradini? C’è spazio per muoversi tra i tavoli? Come si raggiunge il bagno?</strong> Nelle schede distinguiamo le informazioni comunicate dai gestori da quelle ancora da verificare. Una descrizione precisa vale più della scritta «accessibile».</p>\n<p>Anche tu puoi darci una mano:</p>\n<ul>\n<li><strong>Se cerchi un servizio per te o per una persona che assisti</strong>, dicci che cosa non hai trovato o dove ti sei fermato. Ci aiuta a capire che cosa migliorare per primo.</li>\n<li><strong>Se fai parte di un’associazione o di un comitato, o gestisci un’attività</strong>, segnalaci un servizio che manca o un’informazione da correggere.</li>\n<li><strong>Se sei un professionista o lavori in un’impresa</strong>, puoi proporci una collaborazione. Se vuoi sostenere la Fondazione, nella pagina <a href=\"https://www.coinsieme.it/sostienici/\">Sostienici</a> trovi anche le indicazioni per il <strong>5×1000</strong>.</li>\n</ul>\n<p>Per cominciare basta un messaggio: <strong>«Abito in questa zona e sto cercando…»</strong>. Scrivici su <a href=\"https://wa.me/393757869684\"><strong>WhatsApp al 375 786 9684</strong></a>. Solo messaggi, non chiamate. Dicci in che zona sei e che cosa cerchi, senza inviare documenti o dati sanitari. Il canale non gestisce emergenze.</p>\n<p>E se qui trovi una risposta che ti sarebbe servita ieri, girala a chi potrebbe averne bisogno oggi.</p>\n", "image": "assets/editoriale/generated/cerchi-un-aiuto-vicino-a-casa-coinsieme-si-costruisce-con-te.jpg", "date": "2026-12-22", "imageAlt": "Un ragazzo in carrozzina e una giovane donna guardano un tablet vicino a una fermata dell’autobus.", "author": "", "category": "Articolo", "visible": true};
const slug=t.slug;
const model={...t,source:'',url:'/articoli/'+slug+'/'};
const image='/'+t.image.replace(/^\//,'');
const {width,height}=await require('sharp')('.'+image).metadata();
assert(width===1536 && height===864); const escape=x=>x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const feature=require('./scripts/silvia-feste-editoriale');
const cover=feature.cover(model,escape).replace('data-cover="'+feature.slug+'"','data-cover="'+slug+'"').replace('src="'+feature.image+'"','src="'+image+'"').replace('alt="'+escape(feature.alt)+'"','alt="'+escape(t.imageAlt)+'"').replace('1536',''+width).replace('1024',''+height).replace('2026-12-14','2026-12-22').replace('14 dicembre','22 dicembre').replace('<p> · <time','<p><time');
const html=cms.renderArticle(t,fs.readFileSync('templates/articolo-template.html','utf8'),[t]);
assert(html.includes(image)&&html.includes(t.body)&&html.includes(t.imageAlt)&&html.includes(t.title)&&!html.includes('_private_image_base64'));
fs.mkdirSync('_site/articoli/'+slug);
fs.writeFileSync('_site/articoli/'+slug+'/index.html',html);
fs.writeFileSync(process.argv[1],JSON.stringify({cover,card:cms.buildCard({...t,image:image.slice(1)}),bodyHash:require('crypto').createHash('sha256').update(t.body).digest('hex')}));
})().catch(e=>{console.error(e.stack.split('\n').filter(x=>x.includes('at ')).slice(0,3));process.exit(1)})
"""
data=folder/'invisibili.json'
subprocess.run(['node','-e',script,str(data)],check=True)
d=json.loads(data.read_text())
require(d['bodyHash']=='393f36718a7ad23b63b009a1e40985500e86b018173ee4c1337990de1830325d','Corpo articolo variato')
shutil.copyfile(img,site/img)
home=site/'index.html'
parts=home_parts(home)
old=home.read_text()
require(URI not in old and URI in d['cover'] and '/'+img in d['cover'],'Apertura inattesa')
require('/articoli/le-disabilita-invisibili/' in parts['cover'] and SLUG not in old and 'width="1536" height="864"' in d['cover'],'Controllo apertura')
home.write_text(old.replace(parts['cover'],d['cover'],1))
require(home_parts(home)==dict(parts,cover=d['cover']),'Altre sezioni variate')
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
require('/articoli/le-disabilita-invisibili/' in old and (site/name).read_text().count(URI)==1,'Archivio')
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
