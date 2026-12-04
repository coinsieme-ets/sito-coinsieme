"""Build a Pages directory from the pinned production ZIP without extracting TAR paths."""
from pathlib import Path
import sys
from pages_archive import digest, require, unpack_verified

FRAGMENT = 'anteprima-sportello/bisogni-vi.html'
INDEX = 'anteprima-sportello/index.html'
OLD = 'e9284d77fe170c4486d43e6ef173d21afe88d9d640d7af22b8edfe28c0c0f31a'
NEW = '89a8c30fe97f2d1401b45db63301dbfc81495b37faa92b022b5e276143ba336b'
ZIP = 'f7047946d3d02c96f342b6abd9d8a96cdf90242c005441608781be4bd4ff59e6'
START, END = b'<!-- VI_START -->', b'<!-- VI_END -->'


def replace_block(index, old, new):
    require(index.count(START) == index.count(END) == 1, 'marker count')
    original = START + old + END
    require(index.count(original) == 1, 'unexpected embedded fragment')
    return index.replace(original, START + new + END)


def build(archive, target):
    before = unpack_verified(archive, target, ZIP)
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
