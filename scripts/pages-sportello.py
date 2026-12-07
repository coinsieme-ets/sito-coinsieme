"""Rilascio mirato H24 dal pacchetto del deploy effettivo fissato."""
import json
from pathlib import Path
import sys

from pages_archive import digest, require, unpack_verified

ZIP = 'b97e125bc206f117b3c66f6acce00370dc5496d17532aeee2a4b91b434ff4512'
BASE_FILES = 825
ORIGINAL = {
    'anteprima-sportello/app/farmacie-data.js': '2bb2036f44683106593148855b492c745c91643ae3d562907ee611baebc476c4',
    'anteprima-sportello/app/farmacie.js': '0dec0998076f607e5ed453f7a214dee57ca218217604ab63dbcdb651354c3970',
}
APPROVED = {
    'anteprima-sportello/app/farmacie-data.js': 'c651148177ac5ab6cd43393a42cc36f793293275898390e44b418ee4ba98d2d3',
    'anteprima-sportello/app/farmacie.js': '7b23719208404ad1e1e430957ef42488de8a7554c1af4409206c2296dc4d1da9',
}


def manifest(root):
    return {p.relative_to(root).as_posix(): digest(p.read_bytes()) for p in root.rglob('*') if p.is_file()}


def manifest_digest(mapping):
    return digest(json.dumps(mapping, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode())


def build(archive, target):
    before = unpack_verified(archive, target, ZIP)
    require(len(before) == BASE_FILES, 'numero inatteso di file nella base')
    require(all(before.get(p) == sha for p, sha in ORIGINAL.items()), 'hash dei due file pubblici di base divergenti')
    require(not any(p.startswith(('.github/', 'scripts/')) or p.endswith(('.test.js', '.test.py')) for p in before),
            'test o script di rilascio nell’artefatto')
    require(manifest(target) == before, 'rilettura del pacchetto di base divergente')
    print('Manifest della base pubblica:', manifest_digest(before))
    for p, expected in APPROVED.items():
        data = Path(p).read_bytes()
        require(digest(data) == expected, 'hash candidato divergente: ' + p)
        (target / p).write_bytes(data)
        print(f'{p} {ORIGINAL[p]} -> {expected}')
    after = manifest(target)
    require(before.keys() == after.keys(), 'insieme di percorsi divergente')
    require({p for p in before if before[p] != after[p]} == set(APPROVED), 'perimetro non rispettato')
    require(after == before | APPROVED, 'manifest finale divergente')
    print(f'{len(before)} file, {len(before)-len(APPROVED)} identici byte per byte; differiscono solo i due file farmacie.')
    print('Manifest candidato:', manifest_digest(after))


if __name__ == '__main__':
    target = Path(sys.argv[1])
    build(target.parent / 'base.zip', target)
