"""Guardie del rilascio singolo. Nessun accesso editoriale."""
import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import tarfile
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile

REPO = 'coinsieme-ets/sito-coinsieme'
MAIN = '04ebbd23973a2bec26e3667294ea43c443c3c091'
FLOW = '.github/workflows/pages-benvenuto.yml'
FLOW_OID = '99d8d09b2c41bda9005763e3996529a1501db332'
SCRIPT = 'scripts/pages-benvenuto.py'
BASE_FLOW = '.github/workflows/sync-rassegna.yml'
BASE_SHA = 'd75ba704ccfb2f58c528d124ee11682265823372'
BASE_RUN, BASE_JOB, BASE_DEPLOY = 47814610298, 146613469481, 8346920385
ART = 16057720970
ZIP_SHA = '88e2d932245b3485992fc0dd7db2bc238f8399d1c23c37b1cea435db233fd076'
BASE_COUNT, BASE_MANIFEST = 827, '9c871f49dda748547fe6330aa7c5219f3a2d63e94ccbc48e41cbc7800b7b4629'
AFTER_MANIFEST = '5034dcc81ca13f5630052e3c328f6c3e5abc53773f0251a4bae1f95a0aa1fd17'
OLD = {'casa-che-si-prende-cura/index.html': 'cb743ff63959466bf9a66f0e74ebbc5026091c38de8ff507f4b4a8dd49012de9', 'anteprima-sportello/index.html': '882f7f426f09cc99a01ac39e0afd8dc08d14e15c87c4dac036e0ce14e7544ccb'}
APPROVED = {
    'casa-che-si-prende-cura/index.html': ('602406ad83b42c6a36e159eed3168740372b5153', '1fb736cb6ff0ecd0b2438a12c60312918d67bc5a62ec8611ccd39eb697bab6ae'),
    'anteprima-sportello/index.html': ('7358e5273dc54090ef0a1668d708be322a2f2de7', 'd59c9e37a6834ef4617832bdda06479b73b9c1f5582d63bff6131e75a86be76e'),
    'assets/welcome-audio.css': ('7cb92ddf4422a530e5a7384a0cc180de712f0e9c', 'e4d161de28d250f53005082b9614492f7cb3bbaa33f9117ba3f8f51f9d105ff1'),
    'assets/welcome-audio.js': ('05738dfcdcebfc24bf3b0870e564dc4724b3295f', 'fe1f561374ce050ae52a1eeb169e0e31665dc061673f42bb7713e3794845907d'),
    'casa-che-si-prende-cura/assets/Benvenuto-Casa-COINSIEME.mp3': ('23799a5ac825eed753f8fcf8e3e561e6931040cd', '27e56e74c2ef400f4d328bf9093e962420a963ab7048553d6bf82d2008be5554'),
    'anteprima-sportello/audio/Benvenuto-Sportello-COINSIEME.mp3': ('76c7da11d0acfdcb3f53e3c606fd8ff6b1a14e8b', '24e0a51e90ca447458d4e7cfcf6b00f17dfbd7195624ce02c4b03d9ac1bf44cd'),
}
def check(ok, message):
    if not ok: raise ValueError(message)
def sha(data): return hashlib.sha256(data).hexdigest()
def canonical(obj): return json.dumps(obj,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()
def gh(path):
    return subprocess.check_output(['gh','api','repos/'+REPO+('/'+path if path else '')])
def api(path): return json.loads(gh(path))
def pages(path,key=None):
    for n in range(1,1001):
        data=api(path+('&' if '?' in path else '?')+f'per_page=100&page={n}')
        items=data[key] if key else data
        yield from items
        if len(items)<100:return
    raise ValueError('Paginazione incompleta')
def git(*args):return subprocess.check_output(['git',*args],text=True).strip()
def run_info(run):return api(f'actions/runs/{run}')
def proof(run, head):
    r=run_info(run)
    check(r['path']==FLOW and r['event']=='workflow_dispatch' and r['head_branch']=='main' and
          r['head_sha']==head and r['conclusion']=='success' and r['run_attempt']==1,
          'Dry run non valido sullo stesso SHA')
    jobs=list(pages(f'actions/runs/{run}/jobs','jobs'))
    check(len(jobs)==2 and {j['name']:j['conclusion'] for j in jobs}=={'prepare':'success','deploy':'skipped'},
          'Il dry run deve riuscire senza pubblicare')

def gate(dry):
    head=os.environ['GITHUB_SHA']; current=int(os.environ['GITHUB_RUN_ID'])
    check(os.environ['GITHUB_REPOSITORY']==REPO and os.environ['GITHUB_REF']=='refs/heads/main' and
          os.environ['GITHUB_WORKFLOW_REF']==f'{REPO}/{FLOW}@refs/heads/main' and
          os.environ['GITHUB_EVENT_NAME']=='workflow_dispatch','Ref o evento inatteso')
    check(api('')['default_branch']=='main' and api('branches/main')['commit']['sha']==head and
          git('rev-parse','HEAD')==head and
          git('rev-list','--parents','-n','1',head).split()==[head,MAIN] and
          git('diff','--name-only',MAIN,head)==SCRIPT and
          git('rev-parse',head+':'+FLOW)==FLOW_OID,'Main o procedura diversi')
    previous=run_info(BASE_RUN); job=api(f'actions/jobs/{BASE_JOB}')
    check(previous['path']==BASE_FLOW and previous['head_sha']==BASE_SHA and
          previous['head_branch']=='main' and previous['conclusion']=='success' and
          job['run_id']==BASE_RUN and job['conclusion']=='success' and
          [s['conclusion'] for s in job['steps'] if s['name']=='Pubblica su GitHub Pages']==['success'],
          'Provenienza Pages non verificata')
    for d in pages('deployments?environment=github-pages'):
        st=api(f"deployments/{d['id']}/statuses?per_page=1")[0]
        log=st['log_url']; state=st['state']
        if d['id']==BASE_DEPLOY:
            check(d['sha']==BASE_SHA and state=='success' and
                  log==f'https://github.com/{REPO}/actions/runs/{BASE_RUN}/job/{BASE_JOB}',
                  'Deploy effettivo di base cambiato')
            break
        check(dry and d['sha']==head and state in ('queued','pending','in_progress') and
              re.fullmatch(f'https://github.com/{REPO}/actions/runs/{current}/job/[0-9]+',log),
              f"Deploy estraneo: {d['id']}")
    else: raise ValueError('Deployment di base assente')
    for status in ('requested','pending','queued','waiting','in_progress'):
        for r in pages(f'actions/runs?status={status}','workflow_runs'):
            check(r['id']==current,f"Workflow concorrente {r['id']} ({status})")
    if dry:
        check(re.fullmatch(r'[1-9][0-9]*',dry) and int(dry)!=current,'ID del dry run non valido')
        proof(int(dry),head)

def unpack(raw):
    files={}; total=0
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        check(z.namelist()==['artifact.tar'] and z.infolist()[0].file_size<500_000_000,'Contenitore inatteso')
        with z.open('artifact.tar') as stream,tarfile.open(fileobj=stream,mode='r|') as t:
            for m in t:
                name=m.name.removeprefix('./')
                if m.isdir():continue
                check(m.isfile() and not m.issym() and not m.islnk() and name and
                      all(p not in ('','.','..') for p in name.split('/')) and '\\' not in name and
                      not any(ord(c)<32 for c in name) and name not in files and m.size<=64_000_000,'Voce TAR inattesa')
                total+=m.size
                check(total<=500_000_000,'Dimensione inattesa')
                files[name]=t.extractfile(m).read()
    return files
def base():
    a=api(f'actions/artifacts/{ART}')
    check(a['workflow_run']['id']==BASE_RUN and a['name']=='github-pages' and not a['expired'] and
          a['digest']=='sha256:'+ZIP_SHA,'Artefatto base diverso o scaduto')
    raw=gh(f'actions/artifacts/{ART}/zip')
    check(sha(raw)==ZIP_SHA,'Digest ZIP base')
    files=unpack(raw)
    before=manifest(files)
    check(len(files)==BASE_COUNT and sha(canonical(before))==BASE_MANIFEST and
          set(files).intersection(APPROVED)==set(OLD) and
          all(before.get(p)==h for p,h in OLD.items()),'Manifest o sorgenti pubbliche di base diversi')
    check(not any(n.startswith(('.github/','scripts/')) or n.endswith(('.test.js','.test.py'))
                  for n in files),'Test o script di rilascio nell’artefatto base')
    return files

def manifest(files):return {n:sha(b) for n,b in files.items()}

def approved_blobs():
    def no_duplicates(pairs):
        obj={}
        for p,v in pairs:
            check(p not in obj,'Voce blob ripetuta: '+p); obj[p]=v
        return obj
    values=json.loads(os.environ['BLOBS'],object_pairs_hook=no_duplicates)
    check(values=={p:pair[0] for p,pair in APPROVED.items()},'Mappa OID diversa da quella approvata')
    files={}
    for path,(oid,digest) in APPROVED.items():
        blob=api('git/blobs/'+oid)
        check(blob['sha']==oid and blob['encoding']=='base64' and blob['size']<=1_000_000,
              'Metadati blob diversi: '+path)
        data=base64.b64decode(blob['content'].replace('\n',''),validate=True)
        check(len(data)==blob['size'] and sha(data)==digest,'Hash blob diverso: '+path)
        files[path]=data
    return files

def compare(before,after):
    expected={p:pair[1] for p,pair in APPROVED.items()}
    check(not(before.keys()-after.keys()) and after==before|expected and
          {p for p in after if before.get(p)!=after[p]}==set(APPROVED) and
          sha(canonical(after))==AFTER_MANIFEST,'Diff o digest non approvato')
    for p in sorted(APPROVED):
        print(p,before.get(p,'nuovo'),after[p],flush=True)

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args):return None
def live(expected):
    def read(item):
        name,digest=item
        path=urllib.parse.quote(name,safe='/')
        if path.split('/')[-1]=='index.html':path=path[:-10]
        req=urllib.request.Request('https://www.coinsieme.it/'+path+'?verifica='+str(time.time_ns()),
            headers={'Cache-Control':'no-cache','Accept-Encoding':'identity'})
        try:
            with urllib.request.build_opener(NoRedirect()).open(req,timeout=30) as f:
                check(f.status==200 and f.url==req.full_url and sha(f.read(64_000_001))==digest,'Contenuto live diverso: '+name)
        except urllib.error.HTTPError as e:
            if e.code!=404 or digest is not None:raise
        time.sleep(.15)
    with ThreadPoolExecutor(max_workers=3) as pool:list(pool.map(read,expected.items()))
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('step',choices=['prepare','inspect','recheck','post'])
    args=parser.parse_args();dry=os.environ.get('DRY_RUN','')
    if args.step!='post': gate(dry)
    files=base(); before=manifest(files)
    files.update(approved_blobs())
    after=manifest(files); compare(before,after)
    print(f'{len(before)-len(OLD)} file identici; 2 modificati, 4 aggiunti, 0 rimossi.')
    print('Manifest base',sha(canonical(before)),'candidato',sha(canonical(after)),flush=True)
    if args.step=='post':
        # Prima attendi che le nuove pagine siano servite, poi controlla l’artefatto intero.
        for attempt in range(12):
            try:
                live({p:after[p] for p in APPROVED})
                break
            except (OSError,ValueError):
                if attempt==11:raise
                time.sleep(5)
        live(after)
        return
    if args.step=='recheck':check(dry.isdecimal(),'Dry run obbligatorio')
    compare_runs=([int(dry)] if dry else [])+([int(os.environ['GITHUB_RUN_ID'])] if args.step in ('inspect','recheck') else [])
    for run_id in compare_runs:
        items=list(pages(f'actions/runs/{run_id}/artifacts','artifacts'))
        selected=[a for a in items if a['name']=='github-pages' and not a['expired']]
        check(len(selected)==1,'Artefatto Pages assente')
        a=selected[0]
        check(a['workflow_run']['id']==run_id and a['workflow_run']['head_sha']==os.environ['GITHUB_SHA'],
              'Provenienza artefatto')
        raw=gh(f"actions/artifacts/{a['id']}/zip")
        check(a['digest']=='sha256:'+sha(raw) and manifest(unpack(raw))==after,'Artefatto Pages diverso')
    live(before|dict.fromkeys(APPROVED.keys()-before.keys()))
    if args.step=='prepare':
        dest=Path(os.environ['RUNNER_TEMP'])/'site';dest.mkdir(exist_ok=False)
        for name,body in files.items():
            path=dest/name;path.parent.mkdir(exist_ok=True,parents=True);path.write_bytes(body)
    gate(dry)
if __name__=='__main__':main()

