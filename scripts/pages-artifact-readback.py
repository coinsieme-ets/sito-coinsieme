"""Read only the exact uploaded Pages artifact; retry transport, never integrity."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
import zipfile


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def retry(operation, sleep=time.sleep):
    for attempt in range(5):
        try:
            return operation()
        except subprocess.CalledProcessError as error:
            message = str(error.stderr or '')
            transient = re.search(r'HTTP (404|429|500|502|503|504)\b|TLS handshake timeout|i/o timeout|connection reset|unexpected EOF', message)
            if not transient or attempt == 4:
                raise
            sleep(2 ** (attempt + 1))


def metadata(artifact_id):
    endpoint = 'repos/' + os.environ['GITHUB_REPOSITORY'] + '/actions/artifacts/' + artifact_id
    result = subprocess.run(['gh', 'api', endpoint], check=True, capture_output=True, text=True)
    return json.loads(result.stdout)


def download(artifact_id, target):
    endpoint = 'repos/' + os.environ['GITHUB_REPOSITORY'] + '/actions/artifacts/' + artifact_id + '/zip'
    with target.open('wb') as stream:
        subprocess.run(['gh', 'api', endpoint], stdout=stream, stderr=subprocess.PIPE, text=False, check=True)


def readback(folder, artifact_id, run_id, get_metadata=metadata, get_zip=download, sleep=time.sleep):
    require(str(artifact_id).isdigit() and str(run_id).isdigit(), 'Missing concrete artifact/run ID')
    require(not folder.exists(), 'Readback destination already exists')
    info = retry(lambda: get_metadata(str(artifact_id)), sleep)
    require(str(info.get('id')) == str(artifact_id), 'Artifact ID mismatch')
    require(info.get('name') == 'github-pages' and info.get('expired') is False, 'Invalid artifact name or expiry')
    require(str(info.get('workflow_run', {}).get('id')) == str(run_id), 'Artifact belongs to another run')
    require(re.fullmatch(r'sha256:[a-f0-9]{64}', info.get('digest', '')), 'Missing SHA-256 digest')
    # Keep incomplete downloads outside the destination consumed by recheck/deploy.
    with tempfile.TemporaryDirectory() as temporary:
        archive = Path(temporary) / 'pages.zip'
        retry(lambda: get_zip(str(artifact_id), archive), sleep)
        digest = 'sha256:' + hashlib.sha256(archive.read_bytes()).hexdigest()
        require(digest == info['digest'], 'Artifact SHA-256 mismatch')
        with zipfile.ZipFile(archive) as package:
            require(package.namelist() == ['artifact.tar'], 'Unexpected ZIP contents')
            data = package.read('artifact.tar')
        folder.mkdir(parents=True)
        (folder / 'artifact.tar').write_bytes(data)
        receipt = {'artifact_id': int(artifact_id), 'run_id': int(run_id), 'digest': digest}
        (folder / 'readback.json').write_text(json.dumps(receipt), encoding='utf-8')
    return receipt


if __name__ == '__main__':
    receipt = readback(Path(sys.argv[1]), os.environ['PAGES_ARTIFACT_ID'], os.environ['GITHUB_RUN_ID'])
    print(json.dumps(receipt))
