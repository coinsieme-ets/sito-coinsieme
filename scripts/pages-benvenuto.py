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
MAIN = '254afc42020563f66d35350b595efc73f1ef4c76'
FLOW = '.github/workflows/pages-benvenuto.yml'
SCRIPT = 'scripts/pages-benvenuto.py'
TEMPLATE = 'preview/home-dinamica/benvenuto.html'
TEMPLATE_SHA = '23680f63beff00948d13c8a0607f1eedbd31b199b91098bd5eb147b513aa88c4'
BASE_RUN, BASE_JOB, BASE_DEPLOY = 47659705026, 146115182865, 8327261303
ART = 15991557844
ZIP_SHA = 'f4086d00869e4eaca68c33ecd3a575564cd72b6b3a4aff40c8bd6f000a118835'
OLD_HOME = '881a2605e38d48e2e8027f874a8d547dd06c2286a50bcbf37025fdc1a897eba4'
FINAL_HOME = 'da780a167d2dba6fe4169f0ff322b4484fdbecba4ea9f73b2784d445caa33846'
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
def gate(dry):
    head=os.environ['GITHUB_SHA']; current=int(os.environ['GITHUB_RUN_ID'])
    check(os.environ['GITHUB_REPOSITORY']==REPO and os.environ['GITHUB_REF']=='refs/heads/main' and
          os.environ['GITHUB_WORKFLOW_REF']==f'{REPO}/{FLOW}@refs/heads/main' and
          os.environ['GITHUB_EVENT_NAME']=='workflow_dispatch','Ref o evento inatteso')
    check(api('')['default_branch']=='main' and api('branches/main')['commit']['sha']==head and
          git('rev-list','--parents','-n','1',head).split()==[head,MAIN] and
          set(git('diff','--name-only',MAIN,head).splitlines())=={SCRIPT,TEMPLATE} and
          sha(Path(TEMPLATE).read_bytes())==TEMPLATE_SHA,'Main o sorgente diversi')
    previous=run_info(BASE_RUN); job=api(f'actions/jobs/{BASE_JOB}')
    check(previous['path']==FLOW and previous['head_sha']==MAIN and
          previous['conclusion']=='success' and job['run_id']==BASE_RUN and job['conclusion']=='success' and
          [s['conclusion'] for s in job['steps'] if s['name']=='Run actions/deploy-pages@v4']==['success'],'Provenienza Pages')
    for d in pages('deployments?environment=github-pages'):
        st=api(f"deployments/{d['id']}/statuses?per_page=1")[0]
        log=st['log_url']; state=st['state']
        if d['id']==BASE_DEPLOY:
            check(d['sha']==MAIN and state=='success' and log==f'https://github.com/{REPO}/actions/runs/{BASE_RUN}/job/{BASE_JOB}','Base superata')
            break
        check(dry and d['sha']==head and state=='in_progress' and re.fullmatch(f'https://github.com/{REPO}/actions/runs/{current}/job/[0-9]+',log),'Deploy estraneo')
    else:raise ValueError('Deployment di base assente')
    for r in pages('actions/runs','workflow_runs'):
        rid=r['id']
        if rid==BASE_RUN:break
        if rid==current:continue
        if dry and str(rid)==dry:
            check(r['path']==FLOW and r['head_sha']==head and r['head_branch']=='main' and r['conclusion']=='success' and r['run_attempt']==1,'Dry run non valido')
            jobs=list(pages(f'actions/runs/{rid}/jobs','jobs'))
            check({j['name']:j['conclusion'] for j in jobs}=={'prepare':'success','deploy':'skipped'},'Dry run non dimostrato')
        else:raise ValueError(f'Run imprevista {rid}')
    else:raise ValueError('Storico run incompleto')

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
    check(len(files)==820 and sha(files['index.html'])==OLD_HOME,'Base inattesa')
    return files
def manifest(files):return {n:sha(b) for n,b in files.items()}
def compare(before,after):
    check(len(before)==820 and before.keys()==after.keys() and
          {n for n in before if before[n]!=after[n]}=={'index.html'} and
          after['index.html']==FINAL_HOME,'Diff o digest non approvato')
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
    if args.step!='post':gate(dry)
    files=base();before=manifest(files)
    if dry:
        proof=run_info(int(dry))
        check(proof['head_sha']==os.environ['GITHUB_SHA'] and proof['path']==FLOW and proof['conclusion']=='success' and proof['run_attempt']==1 and proof['event']=='workflow_dispatch' and proof['head_branch']=='main','Dry run obbligatorio sullo stesso SHA')
        jobs=list(pages(f'actions/runs/{dry}/jobs','jobs'))
        check({j['name']:j['conclusion'] for j in jobs}=={'prepare':'success','deploy':'skipped'},'Dry run incompleto')
    check(os.environ['BLOBS']=='{}','Nessun nuovo blob previsto')
    original=subprocess.check_output(['git','show',MAIN+':'+TEMPLATE])
    check(files['index.html'].count(original)==1,'Blocco pubblicato diverso')
    files['index.html']=files['index.html'].replace(original,Path(TEMPLATE).read_bytes())
    after=manifest(files);compare(before,after)
    print('820 file: solo index.html modificato; 819 identici')
    print('Manifest base',sha(canonical(before)),'candidato',sha(canonical(after)),flush=True)
    if args.step=='post':live(after);return
    live(before)
    if args.step=='recheck':check(dry.isdecimal(),'Dry run obbligatorio')
    compare_runs=([int(dry)] if dry else [])+([int(os.environ['GITHUB_RUN_ID'])] if args.step in ('inspect','recheck') else [])
    for run_id in compare_runs:
        items=list(pages(f'actions/runs/{run_id}/artifacts','artifacts'))
        selected=[a for a in items if a['name']=='github-pages' and not a['expired']]
        check(len(selected)==1,'Artefatto dry run assente')
        a=selected[0];raw=gh(f"actions/artifacts/{a['id']}/zip")
        check(a['digest']=='sha256:'+sha(raw) and manifest(unpack(raw))==after,'Artefatto dry run diverso')
    if args.step=='prepare':
        dest=Path(os.environ['RUNNER_TEMP'])/'site';dest.mkdir(exist_ok=False)
        for name,body in files.items():
            path=dest/name;path.parent.mkdir(exist_ok=True,parents=True);path.write_bytes(body)
    else:gate(dry)
if __name__=='__main__':main()
