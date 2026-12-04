"""Build a Pages directory from the pinned production ZIP without extracting TAR paths."""
import hashlib
from pathlib import Path
import tarfile
import zipfile

def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def unpack_verified(archive, target, expected_digest):
    require(digest(archive.read_bytes()) == expected_digest, 'baseline ZIP digest')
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
    return before
