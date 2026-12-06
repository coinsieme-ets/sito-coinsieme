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
MAIN = '59c9ed1342b131e057c7e353e70f47ec8a4ccf49'
PARENT = '88b18e7952df5f95acf33a7f6ccbbd10b3dfd9a8'
INSTALL = '1176e614984b025072867d9597e347d86c251997'
PATCH = '67b93d1b7446389bbd1f3ccccba352309b8ad255256121b2b66cde77e1cfb45f'
FINAL_HOME = '881a2605e38d48e2e8027f874a8d547dd06c2286a50bcbf37025fdc1a897eba4'
FLOW = '.github/workflows/pages-benvenuto.yml'
SCRIPT = 'scripts/pages-benvenuto.py'
BASE_RUN, BASE_JOB, BASE_DEPLOY = 47576475103, 145851787786, 8316778742
ART = 15956950104
ZIP_SHA = '9cd8fabeb7c3196131b9fe38d9301a42363e69a9b243130739a72d8c8140344b'
OLD_HOME = '7933752bd07b42354b825d01d348afecbad6011606806d8328519b5ca6c8aa7a'
PINS = {'index.html':'7faeba9e66da5621cd3ff4662e7ec8255c6f2a4b6a8a39518815484f1961c5b3',
        'benvenuto.jpg':'797439d754ae88d14348b4bce202f2ec0387243a0827dca88b237f1ef41868b7',
        'benvenuto.mp3':'1b39f24a6595d96276914bbc021a8580e0a63191444c564051cac56fea2bbca8'}
FAILED = {8316815892:(47577072909,145852738983),8320074457:(47603179226,145935825897),
          8325835626:(47648932583,146080265788)}
RSS = {47580995033,47622130498}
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
def skipped(run,job):
    info=run_info(run)
    j=api(f'actions/jobs/{job}')
    check(info['head_sha']==MAIN and info['path']=='.github/workflows/sync-rassegna.yml' and
          info['conclusion']=='failure' and j['run_id']==run and j['conclusion']=='failure','Run interposta diversa')
    check([s['conclusion'] for s in j['steps'] if s['name']=='Pubblica su GitHub Pages']==['skipped'],'Pubblicazione non esclusa')
def gate(dry):
    head=os.environ['GITHUB_SHA']; current=int(os.environ['GITHUB_RUN_ID'])
    check(os.environ['GITHUB_REPOSITORY']==REPO and os.environ['GITHUB_REF']=='refs/heads/main' and
          os.environ['GITHUB_WORKFLOW_REF']==f'{REPO}/{FLOW}@refs/heads/main' and
          os.environ['GITHUB_EVENT_NAME']=='workflow_dispatch','Ref o evento inatteso')
    check(api('')['default_branch']=='main' and api('branches/main')['commit']['sha']==head and
          git('rev-list','--parents','-n','1',head).split()==[head,INSTALL] and git('rev-list','--parents','-n','1',INSTALL).split()==[INSTALL,PARENT] and
          set(git('diff','--name-only',PARENT,INSTALL).splitlines())=={FLOW,SCRIPT},'Main o diff procedura cambiato')
    diff=subprocess.check_output(['git','diff','--binary',INSTALL,head,'--','.',':(exclude)'+SCRIPT])
    check(sha(diff)==PATCH,'Patch di persistenza diversa')
    previous=run_info(BASE_RUN); job=api(f'actions/jobs/{BASE_JOB}')
    check(previous['path']=='.github/workflows/pages-sportello.yml' and previous['head_sha']==MAIN and
          previous['conclusion']=='success' and job['run_id']==BASE_RUN and job['conclusion']=='success' and
          [s['conclusion'] for s in job['steps'] if s['name']=='Run actions/deploy-pages@v4']==['success'],'Provenienza Pages')
    seen=set()
    for d in pages('deployments?environment=github-pages'):
        st=api(f"deployments/{d['id']}/statuses?per_page=1")[0]
        log=st['log_url']; state=st['state']
        if d['id']==BASE_DEPLOY:
            check(d['sha']==MAIN and state=='success' and log==f'https://github.com/{REPO}/actions/runs/{BASE_RUN}/job/{BASE_JOB}','Base superata')
            break
        if d['id'] in FAILED:
            run,j=FAILED[d['id']]
            check(d['sha']==MAIN and state=='failure' and log==f'https://github.com/{REPO}/actions/runs/{run}/job/{j}','Deployment interposto ambiguo')
            skipped(run,j);seen.add(d['id'])
        else:
            check(dry and d['sha']==head and state=='in_progress' and re.fullmatch(f'https://github.com/{REPO}/actions/runs/{current}/job/[0-9]+',log),'Deploy estraneo')
    else:raise ValueError('Deployment di base assente')
    check(seen==set(FAILED),'Storico incompleto')
    for r in pages('actions/runs','workflow_runs'):
        rid=r['id']
        if rid==BASE_RUN:break
        if rid==current or rid in {x[0] for x in FAILED.values()}:continue
        if rid in RSS:
            check(r['path'].endswith('/rss-candidates.yml') and r['conclusion']=='success' and r['head_sha']==MAIN,'Raccolta inattesa')
            rss_jobs=list(pages(f'actions/runs/{rid}/jobs','jobs'))
            check(len(rss_jobs)==1 and rss_jobs[0]['name']=='collect' and rss_jobs[0]['conclusion']=='success'
                  and not any('deploy-pages' in s['name'] or 'Pubblica su GitHub Pages' in s['name']
                              for s in rss_jobs[0]['steps']),'Job RSS inatteso')
        elif rid==47657123779:
            check(r['path']=='.github/workflows/daily-briefing-mail.yml' and r['head_sha']==MAIN and r['conclusion']=='success','Briefing diverso')
            jobs=list(pages(f'actions/runs/{rid}/jobs','jobs'))
            check(len(jobs)==1 and jobs[0]['name']=='briefing' and jobs[0]['conclusion']=='success' and not any('deploy' in s['name'].lower() for s in jobs[0]['steps']),'Briefing ambiguo')
        elif rid==47658357401:
            jobs=list(pages(f'actions/runs/{rid}/jobs','jobs'))
            check(r['head_sha']==INSTALL and r['path']==FLOW and r['conclusion']=='success' and r['run_attempt']==1 and {j['name']:j['conclusion'] for j in jobs}=={'prepare':'success','deploy':'skipped'},'Primo collaudo diverso')
        elif dry and str(rid)==dry:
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
    check(len(files)==818 and sha(files['index.html'])==OLD_HOME and not ({'assets/benvenuto.jpg','assets/benvenuto.mp3'}&files.keys()),'Base inattesa')
    return files
def manifest(files):return {n:sha(b) for n,b in files.items()}
def compare(before,after):
    check(len(before)==818 and before.keys()-after.keys()==set() and
          after.keys()-before.keys()=={'assets/benvenuto.jpg','assets/benvenuto.mp3'} and
          {n for n in before if before[n]!=after[n]}=={'index.html'} and
          after.get('index.html')==FINAL_HOME and all(after.get('assets/'+n)==v for n,v in PINS.items() if n!='index.html'),'Diff o digest non approvato')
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
    objects=json.loads(os.environ['BLOBS'])
    check(objects=={'index.html':'5229e1b160410623fa8814783a28ea0560673b8b','benvenuto.jpg':'e6a20575e853b9d255945796437f6a2f538e9b31','benvenuto.mp3':'851272ff0c71684c7f818521938aaacf3c8ecd4a'},'Tre OID richiesti')
    for name,oid in objects.items():
        check(isinstance(oid,str) and re.fullmatch('[0-9a-f]{40}',oid),'OID non valido')
        obj=api('git/blobs/'+oid); check(obj['sha']==oid and obj['encoding']=='base64','Blob inatteso')
        body=base64.b64decode(''.join(obj['content'].split()),validate=True)
        check(sha(body)==PINS[name],'Payload diverso: '+name)
        if name=='index.html':
            for media in ('benvenuto.jpg','benvenuto.mp3'):
                src=('src="'+media+'"').encode()
                check(body.count(src)==1,'Sorgente media inattesa')
                body=body.replace(src,('src="/assets/'+media+'"').encode())
            check(sha(body)==FINAL_HOME,'Homepage diversa')
        else:
            name='assets/'+name
            check(Path(name).read_bytes()==body,'Media sorgente diverso')
        files[name]=body
    after=manifest(files);compare(before,after)
    print('818 -> 820; cambiato index.html; aggiunti assets/benvenuto.jpg e assets/benvenuto.mp3; 817 identici; zero rimossi')
    print('Manifest base',sha(canonical(before)),'candidato',sha(canonical(after)),flush=True)
    if args.step=='post':live(after);return
    live(before|{'assets/benvenuto.jpg':None,'assets/benvenuto.mp3':None})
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
