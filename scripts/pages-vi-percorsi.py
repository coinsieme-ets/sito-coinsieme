"""Release only the approved VI pages over the exact deployed Pages artifact."""
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tarfile
import time
import zipfile

spec = importlib.util.spec_from_file_location('preserve', Path(__file__).with_name('pages-rassegna.py'))
p = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p)
BASE_RUN = 49317919273
BASE_DEPLOY = 8539294611
ARTIFACT = 16769407076
BASE_DIGEST = 'sha256:14fb779a9c7e36526b088f3a394de2245281c33dfe64c764e7cde1d7135ffd55'
FLOW = '.github/workflows/pages-vi-percorsi.yml'
approved = json.loads(Path('release-vi-percorsi/approved.json').read_text())
expected = approved['expected']
folder = Path(os.environ.get('RUNNER_TEMP', 'scratch/vi-release'))
folder.mkdir(parents=True, exist_ok=True)


def latest_actual():
    for page in range(1, 11):
        deployments = p.gh(f'deployments?environment=github-pages&per_page=100&page={page}')
        for d in deployments:
            statuses = p.gh(f"deployments/{d['id']}/statuses")
            if not statuses:
                continue
            status = statuses[0]
            run = re.search(r'/actions/runs/(\d+)/', status.get('log_url', '') + '/')
            own = run and run[1] == os.environ.get('GITHUB_RUN_ID')
            if own:
                continue
            p.require(status['state'] not in ('queued', 'pending', 'in_progress', 'waiting'), 'Altra distribuzione in corso')
            if run:
                jobs = p.gh(f'actions/runs/{run[1]}/jobs?per_page=100')['jobs']
                # A post-deploy check can fail after Pages has already been updated.
                if p.published(jobs):
                    return {'deployment': d['id'], 'run': int(run[1])}
        if len(deployments) < 100:
            break
    raise RuntimeError('Ultimo deploy effettivo non identificabile')


def fresh():
    p.require(latest_actual() == {'deployment': BASE_DEPLOY, 'run': BASE_RUN}, 'Base pubblica cambiata')
    p.require(p.gh('commits/main')['sha'] == os.environ['GITHUB_SHA'], 'Main cambiato: ricollaudare')


def download(run, name, dest):
    candidates = [a for a in p.gh(f'actions/runs/{run}/artifacts')['artifacts'] if a['name'] == name and not a['expired']]
    p.require(len(candidates) == 1, 'Artefatto mancante o ambiguo')
    a = candidates[0]
    with dest.open('wb') as out:
        subprocess.run(['gh', 'api', f"repos/{os.environ['GITHUB_REPOSITORY']}/actions/artifacts/{a['id']}/zip"], stdout=out, check=True)
    p.require(a['digest'] == 'sha256:' + p.sha(dest.read_bytes()), 'Digest ZIP diverso da GitHub')
    return a


def unpack(file, dest=None):
    with zipfile.ZipFile(file) as z, z.open('artifact.tar') as f, tarfile.open(fileobj=f, mode='r|*') as tar:
        return p.entries(tar, dest)


def base():
    file = folder / 'vi-base.zip'
    a = download(BASE_RUN, 'github-pages', file)
    p.require(a['id'] == ARTIFACT and a['digest'] == BASE_DIGEST, 'Base differente da quella verificata')
    before = unpack(file, folder / 'base')
    p.require(before['anteprima-sportello/index.html'] == approved['originalSportello'], 'Sportello pubblico diverso dal sorgente')
    p.require(set(before).intersection(expected) == {'anteprima-sportello/index.html'}, 'Percorsi nuovi gia presenti')
    return before


def compare(before, after):
    p.require(after == before | expected, 'Modifiche estranee o file mancanti')
    p.require(len(after) == len(before) + 6, 'Numero file inatteso')
    changed = sorted(n for n in after if before.get(n) != after[n])
    p.require(set(changed) == set(expected), 'Perimetro diverso dai sette file approvati')
    return {'base_run': BASE_RUN, 'base_artifact': ARTIFACT, 'base_digest': BASE_DIGEST,
            'before': before, 'after': after, 'modified': ['anteprima-sportello/index.html'],
            'added': sorted(set(expected) - set(before)), 'removed': [], 'unchanged': len(before) - 1,
            'iphone': approved['iphone']}


def proof(run, after):
    info = p.gh(f'actions/runs/{run}')
    p.require(info['path'] == FLOW and info['head_sha'] == os.environ['GITHUB_SHA'] and info['head_branch'] == 'main'
              and info['conclusion'] == 'success' and info['run_attempt'] == 1, 'Collaudo non valido sullo stesso commit')
    jobs = p.gh(f'actions/runs/{run}/jobs?per_page=100')['jobs']
    p.require({j['name']:j['conclusion'] for j in jobs} == {'prepare':'success', 'deploy':'skipped'}, 'Il collaudo deve essere senza deploy')
    file = folder / 'vi-dry-run.zip'
    download(run, 'github-pages', file)
    p.require(unpack(file) == after, 'Candidato diverso dal pacchetto collaudato')


def main(mode):
    before = base()
    after = before | expected
    diff = compare(before, after)
    dry = os.environ.get('DRY_RUN_ID', '')
    if mode == 'prepare':
        fresh()
        p.live(before)
        site = folder / 'site'
        with zipfile.ZipFile(folder / 'vi-base.zip') as z, z.open('artifact.tar') as f, tarfile.open(fileobj=f, mode='r|*') as tar:
            p.entries(tar, site)
        for name, digest in expected.items():
            data = Path(name).read_bytes()
            p.require(p.sha(data) == digest, 'Sorgente non approvato: ' + name)
            target = site / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        actual = {f.relative_to(site).as_posix():p.sha(f.read_bytes()) for f in site.rglob('*') if f.is_file()}
        compare(before, actual)
        if dry:
            proof(dry, after)
    elif mode == 'recheck':
        p.require(dry.isdecimal(), 'Collaudo obbligatorio')
        proof(dry, after)
        with tarfile.open(folder / 'packed/artifact.tar') as tar:
            p.require(p.entries(tar, folder / 'site') == after, 'Artefatto caricato diverso dal collaudato')
        subprocess.run(['node', 'scripts/check-vi-editorial.js', str(folder / 'site')], check=True)
        p.live(before)
        fresh()
    elif mode == 'post':
        for attempt in range(12):
            try:
                p.live(expected)
                break
            except OSError:
                if attempt == 11:
                    raise
                time.sleep(5)
            except RuntimeError:
                if attempt == 11:
                    raise
                time.sleep(5)
        p.live(after)
    else:
        raise ValueError(mode)
    (folder / 'vi-verification.json').write_text(json.dumps(diff, ensure_ascii=False, indent=2))
    print(f"PASS: {len(before)} file di base, 1 modificato (4 link), 6 aggiunti, 0 rimossi, {len(before)-1} identici.", flush=True)


if __name__ == '__main__':
    main(sys.argv[1])
