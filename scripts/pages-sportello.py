"""Pinned public release. Changing this allowlist requires a reviewed source change."""
import os
from pathlib import Path
import sys
from pages_archive import digest, require, unpack_verified

INDEX = 'anteprima-sportello/index.html'
FRAGMENT = 'anteprima-sportello/bisogni-vi.html'
OLD = '71cef79a4e0acdf22a0b776c0277db9aec6041bd9c3d87962c5eda7ebd46f0bc'
NEW = '383c758a72a2495df5b278736f4af01640977f8b3539f0b48e4338f7fbc9b912'
ZIP = 'ccedee6d871f072a4f7768d688be36c580d854a894d8b6d3fcb35325a91ec72b'

def build(archive, target):
    before = unpack_verified(archive, target, ZIP)
    require(len(before) == 818 and before[INDEX] == OLD, 'unexpected baseline')
    candidate = Path(INDEX).read_bytes()
    require(digest(candidate) == NEW, 'unexpected candidate')
    fragment = (target / FRAGMENT).read_bytes()
    require(fragment == Path(FRAGMENT).read_bytes(), 'unexpected Buoni source')
    block = b'<!-- VI_START -->' + fragment + b'<!-- VI_END -->'
    require(candidate.count(block) == 1, 'Buoni block changed')
    (target / INDEX).write_bytes(candidate)
    expected = dict(before)
    expected[INDEX] = NEW
    actual = {p.relative_to(target).as_posix(): digest(p.read_bytes())
              for p in target.rglob('*') if p.is_file()}
    require(actual == expected, 'unexpected public files')
    print('818 files verified; only ' + INDEX + ' changed; 817 identical')
    with open(os.environ['GITHUB_OUTPUT'], 'a') as out:
        print('home=' + before['index.html'], file=out)

if __name__ == '__main__':
    build(Path(sys.argv[1]), Path(sys.argv[2]))
