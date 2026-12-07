"""Rilascio isolato della sola sezione orari FamilyLazio."""
import json
from pathlib import Path
import sys
from pages_archive import digest, require, unpack_verified

ZIP = '409d7fc083d70974db7d5ebd363f73a4c1d2ae7bcdcd473684acf33354ce6b34'
OLD = {
    'anteprima-sportello/bisogni-vi.html': '89a8c30fe97f2d1401b45db63301dbfc81495b37faa92b022b5e276143ba336b',
    'anteprima-sportello/index.html': 'b807fe93b3749b7465bd3c62ae70cb589073575f9751cd29cd5a506b094b309d',
}
NEW = {
    'anteprima-sportello/bisogni-vi.html': '4f5d403ac52a90aabb64cde4d2339a89010575c9b8fb370d88370f5021cd1bc5',
    'anteprima-sportello/index.html': '882f7f426f09cc99a01ac39e0afd8dc08d14e15c87c4dac036e0ce14e7544ccb',
}
START_OLD = '<h5>Aiuto in presenza nelle zone V, VI e VII</h5>'.encode()
START_NEW = '<h5>Aiuto in presenza nei Municipi V, VI e VII</h5>'.encode()
END = b'<p>Fonti del 3 dicembre 2026:'


def section(body, start):
    require(body.count(start) == body.count(END) == 1, 'marcatori della sezione non univoci')
    a = body.index(start)
    b = body.index(END, a)
    return body[:a], body[a:b], body[b:]


def manifest(root):
    return {p.relative_to(root).as_posix(): digest(p.read_bytes()) for p in root.rglob('*') if p.is_file()}


def build(archive, target):
    before = unpack_verified(archive, target, ZIP)
    require(len(before) == 825 and all(before.get(p) == sha for p, sha in OLD.items()), 'base pubblica divergente')
    require(manifest(target) == before, 'rilettura base divergente')
    blocks = []
    for p, sha in NEW.items():
        updated = Path(p).read_bytes()
        require(digest(updated) == sha, f'hash candidato divergente: {p}')
        prefix, _, suffix = section((target / p).read_bytes(), START_OLD)
        new_prefix, block, new_suffix = section(updated, START_NEW)
        require((prefix, suffix) == (new_prefix, new_suffix), f'modifica fuori dalla sezione orari: {p}')
        blocks.append(block)
        (target / p).write_bytes(updated)
    require(blocks[0] == blocks[1], 'versioni della sezione non allineate')
    after = manifest(target)
    require(after.keys() == before.keys(), 'insieme di percorsi divergente')
    require({p for p in after if after[p] != before[p]} == set(NEW), 'perimetro non rispettato')
    require(after == before | NEW, 'manifest finale divergente')
    print(f'{len(before)} file, {len(before)-len(NEW)} identici byte per byte; differisce soltanto la sezione FamilyLazio nelle due pagine.')
    print('Manifest candidato:', digest(json.dumps(after, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode()))


if __name__ == '__main__':
    build(Path(sys.argv[1]), Path(sys.argv[2]))
