"""python verifica-rassegna.py BASE.zip manifest-after.json cinque.json USCITA_NUOVA"""
import hashlib,html,json,sys,tarfile,tempfile,zipfile
from pathlib import Path
def check(ok,msg):
    if not ok: raise ValueError(msg)
def sha(data): return hashlib.sha256(data).hexdigest()
zip_path,manifest,rows_path,out=map(Path,sys.argv[1:])
with zip_path.open('rb') as f: check(hashlib.file_digest(f,'sha256').hexdigest()=='91ee148aa49128fcdb1cdae9218985f13df9c00270ea42f12a72e008d3113da8','ZIP diverso')
check(sha(manifest.read_bytes())=='d353f464e9bbdcedcb297f8ca1933186e4b1ef66d99bdaa97f50f625dc7d039f','manifest diverso')
m=json.loads(manifest.read_bytes())
check(len(m)==839,'inventario diverso')
check(sha(rows_path.read_bytes())=='d1a0ff58721e7823dbbd581dffe30b1aee1dc1f408b813dc5d9d94a01dd121a4','input editoriale diverso')
rows=json.loads(rows_path.read_bytes())
pages={}
seen={}
with zipfile.ZipFile(zip_path) as z:
    check(z.namelist()==['artifact.tar'],'ZIP inatteso')
    with z.open('artifact.tar') as f,tarfile.open(fileobj=f,mode='r|*') as tar:
        for item in tar:
            if item.isdir():continue
            p=item.name.removeprefix('./')
            check(item.isfile() and p in m and p not in seen,'elemento inatteso')
            with tar.extractfile(item) as src:
                if p in ('index.html','rassegna.html'):
                    pages[p]=src.read()
                    seen[p]=sha(pages[p])
                else:seen[p]=hashlib.file_digest(src,'sha256').hexdigest()
check(seen==m,'contenuto del TAR diverso')
def content(r,home):
    e=html.escape
    source='<p class="meta">'+e(r['fonte'])+'</p>'
    link='<a href="'+e(r['url_fonte'],quote=True)+'">'+e(r['titolo_editoriale'])+'</a>'
    summary='<p>'+e(r['sintesi_editoriale'])+'</p>'
    return '<li>'+source+'<h4>'+link+'</h4>'+summary+'</li>' if home else '<article class="rassegna-card">'+source+'<h2>'+link+'</h2>'+summary+'</article>'
for r in rows:
    for page in pages.values():
        check(r['url_fonte'].encode() not in page and html.escape(r['titolo_editoriale']).encode() not in page,'possibile duplicato')
h=pages['index.html']
mark=b'<ul class="news-list">'
check(h.count(mark)==1,'lista ambigua')
a=h.index(mark,h.index(b'Notizie e informazioni utili'))+len(mark)
b=h.index(b'</ul>',a)
pages['index.html']=h[:a]+''.join(content(r,True) for r in rows[:2]).encode()+h[b:]
check(sha(pages['index.html'])=='da856c48fd724e5193da65249278168b4da04b5deb7a1195c8dc857f66f75283','home diversa dalla prova')
r=pages['rassegna.html']
mark=b'<p>Le segnalazioni pubblicate da COINSIEME, con i collegamenti alle fonti.</p>'
check(r.count(mark)==1,'punto di inserimento ambiguo')
pages['rassegna.html']=r.replace(mark,mark+''.join(content(x,False) for x in rows).encode())
after=seen|{p:sha(data) for p,data in pages.items()}
check({p for p in seen if seen[p]!=after[p]}==set(pages),'diff inatteso')
out.mkdir(exist_ok=False)
for p,data in pages.items():(out/p).write_bytes(data)
(out/'manifest-candidato.json').write_text(json.dumps(after,sort_keys=True))
print('Overlay privato: 2 modificati, 837 identici, 0 aggiunti/rimossi', {p:after[p] for p in pages})
