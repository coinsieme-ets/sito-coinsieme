"""Publish only the approved MSC Fantasia data correction over the current live artifact."""
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import sys
import io
import subprocess
import zipfile

spec = importlib.util.spec_from_file_location('preserve', Path(__file__).with_name('pages-rassegna.py'))
preserve = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preserve)
OLD = '30a7fadb44dccbb44d2df78c074f10f7ffc5c88fb105a35dbb40d4b757ffdf90'
NEW = '8113103dc07b2fad7e8702f6d1106699ca7ec850fd5b82e401979b61b91da0ab'
SOURCE = 'anteprima-sportello/app/turismo-offerte-data.js'

def inventory(root):
    return {p.relative_to(root).as_posix(): preserve.sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}

def main(folder):
    receipt = json.loads((folder/'rassegna-base.json').read_text())
    base = folder/'rassegna-base'
    preserve.require(inventory(base) == receipt['before'], 'Base alterata')
    candidate = Path(SOURCE).read_bytes()
    preserve.require(preserve.sha(candidate) == NEW, 'Correzione non approvata')
    targets = [p for p in (SOURCE, 'sportello/app/turismo-offerte-data.js') if p in receipt['before']]
    preserve.require('sportello/app/turismo-offerte-data.js' in targets, 'Sportello definitivo assente')
    for p in targets:
        preserve.require(receipt['before'][p] in (OLD, NEW), 'Scheda pubblica modificata nel frattempo: '+p)
    # A prior standard deployment may already contain the approved correction.
    # In that case compare its entire inventory to the original validated base.
    if any(receipt['before'][p] == NEW for p in targets):
        artifact = 17528336394
        metadata = preserve.gh('actions/artifacts/'+str(artifact))
        raw = subprocess.check_output(['gh','api','repos/'+__import__('os').environ['GITHUB_REPOSITORY']+'/actions/artifacts/'+str(artifact)+'/zip'])
        preserve.require('sha256:'+preserve.sha(raw) == metadata['digest'], 'Digest ricevuta non valido')
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            names = [n for n in archive.namelist() if n.endswith('/rassegna-base.json') or n == 'rassegna-base.json']
            preserve.require(len(names) == 1, 'Ricevuta originaria assente o ambigua')
            original = json.loads(archive.read(names[0]))['before']
        expected = dict(original)
        for p in targets:
            preserve.require(original.get(p) == OLD, 'Base originaria inattesa')
            expected[p] = NEW
        preserve.require(receipt['before'] == expected, 'Pubblicazione generale con differenze estranee: sospendere')
        print('VERIFICATO: intera produzione identica alla base collaudata salvo Fantasia')
    output = Path('_site')
    preserve.require(not output.exists(), 'Output gia presente')
    shutil.copytree(base, output)
    for p in targets:
        (output/p).write_bytes(candidate)
    after = inventory(output)
    changed = sorted(p for p in after if after[p] != receipt['before'].get(p))
    preserve.require(changed == sorted(p for p in targets if receipt['before'][p] == OLD) and set(after) == set(receipt['before']), 'Modifiche estranee')
    diff = {'before': receipt['before'], 'after': after, 'changed': changed, 'added': [], 'removed': []}
    (folder/'rassegna-diff.json').write_text(json.dumps(diff))
    preserve.fresh(receipt)
    preserve.live(receipt['before'])
    print(json.dumps({'changed': changed, 'unchanged': len(after)-len(changed), 'candidate': NEW}))

if __name__ == '__main__':
    main(Path(sys.argv[1]))
