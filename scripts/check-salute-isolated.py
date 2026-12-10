"""Fail-closed validation of the isolated editorial package."""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import sys
import os
import urllib.parse
import urllib.request

SLUG = 'la-salute-vicino-a-casa-dove-andare-a-roma-est'
ADDED = {f'articoli/{SLUG}/index.html', 'assets/uploads/salute-roma-est.jpg'}
CHANGED = {'index.html', 'articoli.html', 'sitemap.xml', 'assets/home-dinamica/search-index.js', 'casa-che-si-prende-cura/index.html'}

def sha(data):
    return hashlib.sha256(data).hexdigest()

def require(condition, message):
    if not condition:
        raise RuntimeError(message)

def verify_live(baseline):
    def check(item):
        path, expected = item
        url = 'https://www.coinsieme.it/' + urllib.parse.quote(path, safe='/')
        request = urllib.request.Request(url, headers={'Cache-Control': 'no-cache', 'Accept-Encoding': 'identity'})
        with urllib.request.urlopen(request, timeout=40) as response:
            actual = sha(response.read())
        require(actual == expected, f'BASE PUBBLICA CAMBIATA: {path}; attesa {expected}; attuale {actual}')
    # Check the homepage first to fail before downloading the remaining baseline.
    check(('index.html', baseline['index.html']))
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(check, baseline.items()))

def main(folder):
    baseline = json.loads((folder / 'manifest-before.json').read_text(encoding='utf-8'))
    require(all(p and '..' not in Path(p).parts and not p.startswith('/') for p in baseline), 'Percorsi base non sicuri')
    verify_live(baseline)
    site = folder.resolve() / 'site'
    if os.name == 'nt':
        site = Path('\\\\?\\' + str(site))
    actual = {p.relative_to(site).as_posix(): sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}
    require(set(baseline) - set(actual) == set(), 'File rimossi dal pacchetto')
    require(set(actual) - set(baseline) == ADDED, 'Aggiunte non autorizzate o incomplete')
    differences = {p for p in baseline if actual[p] != baseline[p]}
    require(differences <= CHANGED, f'Modifiche estranee: {differences - CHANGED}')
    require('index.html' in differences, 'Homepage non aggiornata')
    article = (site / f'articoli/{SLUG}/index.html').read_text(encoding='utf-8')
    for text in ['Andrea Valenti', 'Il Giornale dei Castelli Romani', 'Municipio V', 'Municipio VI', 'Municipio VII']:
        require(text in article, f'Contenuto richiesto mancante: {text}')
    for path in ['casa-che-si-prende-cura/index.html', 'assets/home-dinamica/search-index.js']:
        require('elevatori-piccoli-dislivelli' not in (site / path).read_text(encoding='utf-8'), f'Elevatori presenti: {path}')
    expected = json.loads((folder / 'manifest-after.json').read_text(encoding='utf-8'))
    require(actual == expected, 'Manifest candidato divergente')
    print(json.dumps({'unchanged': len(baseline)-len(differences), 'changed': sorted(differences), 'added': sorted(ADDED)}))

if __name__ == '__main__':
    main(Path(sys.argv[1]))
