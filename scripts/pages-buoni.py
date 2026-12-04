"""Build a Pages directory from the pinned production ZIP without extracting TAR paths."""
import hashlib
from pathlib import Path
import sys
import tarfile
import zipfile

FRAGMENT = 'anteprima-sportello/bisogni-vi.html'
INDEX = 'anteprima-sportello/index.html'
OLD = 'e9284d77fe170c4486d43e6ef173d21afe88d9d640d7af22b8edfe28c0c0f31a'
NEW = '89a8c30fe97f2d1401b45db63301dbfc81495b37faa92b022b5e276143ba336b'
ZIP = 'f7047946d3d02c96f342b6abd9d8a96cdf90242c005441608781be4bd4ff59e6'
START, END = b'<!-- VI_START -->', b'<!-- VI_END -->'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def replace_block(index, old, new):
    require(index.count(START) == index.count(END) == 1, 'marker count')
    original = START + old + END
    require(index.count(original) == 1, 'unexpected embedded fragment')
    return index.replace(original, START + new + END)


def build(archive, target):
    require(digest(archive.read_bytes()) == ZIP, 'baseline ZIP digest')
    target.mkdir(mode=0o700)
    before = {}
    with zipfile.ZipFile(archive) as z:
        require(z.namelist() == ['artifact.tar'], 'unexpected ZIP layout')
        with z.open('artifact.tar') as stream, tarfile.open(fileobj=stream, mode='r|*') as tar:
            for entry in tar:
                name = entry.name.removeprefix('./')
                if entry.isdir() and name in ('', '.'):
                    continue
                require(name and not set(name.split('/')).intersection(('', '.', '..')), 'unsafe path')
                require(entry.isdir() or entry.isfile(), 'unsupported entry')
                path = target / name
                if entry.isfile():
                    require(name not in before, 'duplicate file')
                    data = tar.extractfile(entry).read()
                    before[name] = digest(data)
                    path.parent.mkdir(parents=True, exist_ok=True)
                    path.write_bytes(data)
    require(len(before) == 818 and before[FRAGMENT] == OLD, 'unexpected production manifest')
    fragment = Path(FRAGMENT).read_bytes()
    require(digest(fragment) == NEW, 'unexpected source')
    index = replace_block((target / INDEX).read_bytes(), (target / FRAGMENT).read_bytes(), fragment)
    require(index == Path(INDEX).read_bytes(), 'generated index differs from repository')
    (target / INDEX).write_bytes(index)
    (target / FRAGMENT).write_bytes(fragment)
    after = {p.relative_to(target).as_posix(): digest(p.read_bytes()) for p in target.rglob('*') if p.is_file()}
    require(after.keys() == before.keys(), 'path set changed')
    require({p for p in after if after[p] != before[p]} == {INDEX, FRAGMENT}, 'unexpected change')
    print('818 files verified; exactly two changed, 816 identical')


if __name__ == '__main__':
    build(Path(sys.argv[1]), Path(sys.argv[2]))
