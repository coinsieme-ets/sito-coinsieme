"""Publish the tested two-file overlay on the exact retained Pages artifact."""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import sys
import tarfile
import time
import urllib.error
import urllib.parse
import urllib.request

SOURCE = Path(__file__).resolve().parents[1] / 'release-elevatori'
ALLOWED = {'casa-che-si-prende-cura/index.html', 'assets/home-dinamica/search-index.js'}

def sha(data):
    return hashlib.sha256(data).hexdigest()

def require(ok, message):
    if not ok:
        raise RuntimeError(message)

def manifests():
    return tuple(json.loads((SOURCE / ('manifest-' + suffix + '.json')).read_text()) for suffix in ['before', 'after'])

def scan(site):
    return {p.relative_to(site).as_posix(): sha(p.read_bytes()) for p in site.rglob('*') if p.is_file()}

def live(expected):
    def check(item):
        name, digest = item
        url = 'https://www.coinsieme.it/' + urllib.parse.quote(name, safe='/')
        for attempt in range(3):
            try:
                request = urllib.request.Request(url, headers={'Cache-Control': 'no-cache', 'Accept-Encoding': 'identity'})
                with urllib.request.urlopen(request, timeout=60) as response:
                    actual = sha(response.read())
                break
            except urllib.error.HTTPError as error:
                if error.code not in [429, 500, 502, 503, 504] or attempt == 2:
                    raise
                time.sleep(2 * (attempt + 1))
        require(actual == digest, 'BASE PUBBLICA DIVERGENTE: ' + name)
    check(('index.html', expected['index.html']))
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(check, expected.items()))

def verify(site):
    before, after = manifests()
    require(before.keys() == after.keys(), 'File aggiunti o rimossi')
    require({p for p in before if before[p] != after[p]} == ALLOWED, 'Differenze non autorizzate')
    require(scan(site) == after, 'Pacchetto diverso da quello collaudato')
    print(json.dumps({'unchanged': len(before)-2, 'changed': sorted(ALLOWED), 'added': 0, 'removed': 0}))

def prepare(folder):
    before, after = manifests()
    site = folder / 'site'
    site.mkdir()
    actual = {}
    with tarfile.open(folder / 'base/artifact.tar') as archive:
        for entry in archive:
            if entry.isdir():
                continue
            name = entry.name.removeprefix('./')
            require(entry.isfile() and name in before and '..' not in Path(name).parts, 'Percorso inatteso: ' + name)
            require(name not in actual, 'Percorso duplicato: ' + name)
            data = archive.extractfile(entry).read()
            actual[name] = sha(data)
            target = site / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
    require(actual == before, 'Artefatto base non corrispondente al rilascio conservato')
    for name in ALLOWED:
        data = (SOURCE / 'overlay' / name).read_bytes()
        require(sha(data) == after[name], 'Overlay non collaudato: ' + name)
        (site / name).write_bytes(data)
    verify(site)
    live(before)

mode, folder = sys.argv[1], Path(sys.argv[2])
if mode == 'prepare':
    prepare(folder)
elif mode in ['check', 'recheck']:
    verify(folder / 'site')
    live(manifests()[0])
elif mode == 'post':
    live(manifests()[1])
    print('Tutti gli 839 file pubblici corrispondono al pacchetto collaudato')
else:
    raise RuntimeError('Modalita non ammessa')
