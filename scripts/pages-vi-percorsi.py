"""Release only the Sportello museum directory over the exact deployed Pages artifact."""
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
from urllib.error import HTTPError
from tempfile import TemporaryDirectory

spec = importlib.util.spec_from_file_location('preserve', Path(__file__).with_name('pages-rassegna.py'))
p = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p)
BASE_RUN = 49523238430
BASE_DEPLOY = 8564861462
ARTIFACT = 16869178256
BASE_DIGEST = 'sha256:4f151528ff5f394dcd01135cd86ac47706b1c93ccc09fabd766617876e1b7837'
FLOW = '.github/workflows/pages-vi-percorsi.yml'
ORIGINAL = {'anteprima-sportello/app/accessibilita.js': 'b71656306c938faf1b31bf25e4cf90f0a0eee2145819093eec0c7a890eb97ace',
 'anteprima-sportello/app/coabitazione.js': '0729e2869d0eccaf1823dc2b3199a0092bc2fb37f1940749b2b99cd5ecb6c4ab',
 'anteprima-sportello/app/esplora.js': '6961c4e8ba9078ced2a60131b17620a81b135f46de6785f322a5655990cccbf9',
 'anteprima-sportello/app/fisioterapia.js': '3c8e863985d469d960dd8ca15ac21b544a9b3946da93827214f890ac98aba5d8',
 'anteprima-sportello/app/socialita.js': 'd8fca83e8a56641595b20445b199d5d5421ee2b3f06a818ade2498e42697c051'}
expected = {'anteprima-sportello/app/accessibilita.js': 'ad91408b37ad59de059e4aef60eef6cd9d03324d08b27a69576e32c3066ef9fb',
 'anteprima-sportello/app/coabitazione.js': '3d7d26bacbc26db3d38656ec28de58ed6f05757ce3f18af6d172d0924354691b',
 'anteprima-sportello/app/esplora.js': '781f0f8cba69b2a237a8d62b3f024617e4094fde48e79b4df521360b58c3cdd0',
 'anteprima-sportello/app/fisioterapia.js': '37f49f13bea8aa20c4fcf9c69536b231e42343bf6306684aae4115428c180777',
 'anteprima-sportello/app/socialita.js': '8fa830dc9500dff561135ad137e94941b958d11b1d527bce3161d62afb59104f'}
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
    p.require(len(before)==867 and 'scripts/farmacie.test.js' not in before and all(before.get(n)==v for n,v in ORIGINAL.items()), 'Catalogo pubblico diverso dal sorgente')
    return before


def compare(before, after):
    p.require(after == before | expected, 'Modifiche estranee o file mancanti')
    p.require(len(after) == len(before), 'Numero file inatteso')
    changed = sorted(n for n in after if before.get(n) != after[n])
    p.require(set(changed) == set(expected), 'Perimetro diverso dal file approvato')
    return {'base_run': BASE_RUN, 'base_artifact': ARTIFACT, 'base_digest': BASE_DIGEST,
            'before': before, 'after': after, 'modified': changed,
            'added': [], 'removed': [], 'unchanged': len(before) - len(changed)}


def proof(run, after):
    info = p.gh(f'actions/runs/{run}')
    p.require(info['path'] == FLOW and info['head_sha'] == os.environ['GITHUB_SHA'] and info['head_branch'] == 'main'
              and info['conclusion'] == 'success' and info['run_attempt'] == 1, 'Collaudo non valido sullo stesso commit')
    jobs = p.gh(f'actions/runs/{run}/jobs?per_page=100')['jobs']
    p.require({j['name']:j['conclusion'] for j in jobs} == {'prepare':'success', 'deploy':'skipped'}, 'Il collaudo deve essere senza deploy')
    file = folder / 'vi-dry-run.zip'
    download(run, 'github-pages', file)
    p.require(unpack(file) == after, 'Candidato diverso dal pacchetto collaudato')


def mobile_check():
    # Anonymous Chrome, no credentials inherited from the Actions step.
    with TemporaryDirectory() as directory:
        script = Path(directory) / 'verify.cjs'
        script.write_text(r'''const {spawn}=require('node:child_process'),assert=require('node:assert/strict');
const browser=spawn('google-chrome',['--headless','--remote-debugging-pipe','--user-data-dir='+process.argv[2],'--no-first-run','about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
let buffer='',seq=0,sessionId;
const pending=new Map();
browser.stdio[4].setEncoding('utf8').on('data',data=>{
  buffer+=data;
  while(buffer.includes('\0')){
    const i=buffer.indexOf('\0'),msg=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);
    if(pending.has(msg.id)){pending.get(msg.id)(msg);pending.delete(msg.id);}
  }
});
function call(method,params={}){
  return new Promise((resolve,reject)=>{
    const id=++seq;
    pending.set(id,m=>m.error?reject(Error(method)):resolve(m.result));
    browser.stdio[3].write(JSON.stringify({method,params,id,sessionId})+'\0');
  });
}
async function evaluate(expression){
  const r=await call('Runtime.evaluate',{expression,returnByValue:true});
  assert(!r.exceptionDetails);return r.result.value;
}
async function check(){
  const {targetId}=await call('Target.createTarget',{url:'about:blank'});
  sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await call('Network.setCacheDisabled',{cacheDisabled:true});
  const url='https://www.coinsieme.it/anteprima-sportello/#musei';
  await call('Page.navigate',{url});
  for(let i=0;i<80;i++){
    await new Promise(r=>setTimeout(r,500));
    if(await evaluate("document.readyState==='complete' && document.querySelectorAll('[data-social-resource]').length===15"))break;
  }
  assert.equal(await evaluate('location.href'),url);
  assert.equal(await evaluate("document.querySelectorAll('[data-social-resource]').length"),15);
  assert.equal(await evaluate('innerWidth'),390);
  assert.deepEqual(await evaluate(`(()=>{const e=document.getElementById('socialita-municipio');e.value='V';e.dispatchEvent(new Event('change'));return Array.from(document.querySelectorAll('[data-social-resource]'),r=>r.dataset.socialResource).sort()})()`),['patrimonio-catacombe-marcellino-pietro','patrimonio-villa-gordiani','social-mausoleo-elena']);
  console.log('Municipio V: 3 schede, incluso Mausoleo OK');
  for(const slug of ['catacombe-marcellino-pietro','villa-gordiani']){
    await call('Page.navigate',{url:url+'/'+slug});
    await new Promise(r=>setTimeout(r,1500));
    assert(await evaluate(`(()=>{const e=document.querySelector('[data-social-resource="patrimonio-${slug}"][open] summary');if(!e)return false;const r=e.getBoundingClientRect();return r.top<innerHeight && r.bottom>0 && document.documentElement.scrollWidth<=390})()`));
    console.log('HTTPS 390px link diretto',slug,'OK');
  }
  for(const [m,n,z,id] of [['VI',4,'Osa','gabii'],['VII',7,'Quadraro','monte-del-grano']]){
    const select=(key,value)=>evaluate(`(()=>{const e=document.getElementById('socialita-${key}');e.value='${value}';e.dispatchEvent(new Event('change'));return document.querySelectorAll('[data-social-resource]').length})()`);
    await select('neighborhood','');assert.equal(await select('municipio',m),n);
    assert.equal(await select('neighborhood',z),1);
    assert(await evaluate(`(()=>{const e=document.querySelector('[data-social-resource="patrimonio-${id}"]');e.querySelector('summary').click();return e.open && e.offsetWidth>0 && document.documentElement.scrollWidth<=390})()`));
    console.log('HTTPS 390px',m,n,z,id,'OK');
  }
  await evaluate("location.hash='comitati/albo-58'");
  await new Promise(r=>setTimeout(r,900));
  assert(await evaluate("!!document.querySelector('[data-social-resource=\"albo-58\"][open]')"));
  console.log('Comitati Mura Latine OK');
  await call('Page.navigate',{url:'about:blank'});
  await new Promise(r=>setTimeout(r,500));
  await call('Page.navigate',{url:url.replace('#musei','#udito')});
  async function waitFor(expr){
    for(let i=0;i<60;i++){
      await new Promise(r=>setTimeout(r,200));
      if(await evaluate(expr))return;
    }
    throw Error(expr);
  }
  await waitFor("document.querySelector('#udito[open] summary')?.offsetWidth>0");
  assert(await evaluate("document.querySelector('#servizio-salute').checked"));
  for(const [key,n] of [['lis',0],['apparecchi',9],['nuance',2]]){
    await evaluate(`document.querySelector('#udito a[href="#udito/${key}"]').click()`);
    await waitFor(`document.querySelector('#udito h3:focus') && document.querySelectorAll('[data-udito]').length===${n} && document.documentElement.scrollWidth<=390`);
    if(!n)assert(await evaluate("!!document.querySelector('#udito a[href*=segnidiintegrazione]')"));
    else for(const m of ['V','VI','VII']){
      assert.equal(await evaluate(`(()=>{const e=document.querySelector('#udito select');e.value='${m}';e.dispatchEvent(new Event('change'));return document.querySelectorAll('[data-udito]').length})()`),n===9?3:m==='V'?0:1);
    }
    if(n===9)assert(await evaluate("(()=>{const q=document.querySelector('#udito input');q.value='don bosco';q.dispatchEvent(new Event('input'));return document.querySelectorAll('[data-udito]').length===1 && !!document.querySelector('[data-udito=audika]')})()"));
    console.log('HTTPS 390px Udito',key,n,'OK');
  }
  for(const id of ['apparecchi/d5','nuance/romaest','nuance/agricola']){
    await evaluate(`location.hash='udito/${id}'`);
    await waitFor(`!!document.querySelector('[data-udito="${id.split('/')[1]}"]:focus')`);
  }
  console.log('HTTPS 390px Udito link diretti OK');
  assert.deepEqual(await evaluate(`(()=>{
    document.getElementById('servizi-azzera').click();
    document.getElementById('servizio-salute').click();
    const group=document.querySelector('[data-group="salute:ospedali"]');
    group.querySelector('summary').click();
    return Array.from(group.querySelectorAll('[data-resource-id]')).filter(e=>e.offsetWidth).map(e=>e.dataset.resourceId);
  })()`),['territorio-tor-vergata','territorio-fabia-mater','territorio-guarnieri','territorio-casilino','territorio-vannini']);
  console.log('HTTPS 390px Salute: ospedali, ordine misto OK');
  assert(await evaluate(`(()=>{
    const cards=Array.from(document.querySelectorAll('#servizi-scelte label'));
    const names=cards.map(e=>e.querySelector('strong').textContent);
    const ordered=a=>a.every((s,i)=>!i||a[i-1].localeCompare(s,'it')<=0);
    const rows=Array.from(document.querySelectorAll('#servizi-risultati>.sp-health-section,#udito'));
    const titles=rows.map(e=>e.firstElementChild.textContent);
    return cards.length===9 && ordered(names) && cards.every((e,i)=>e.offsetWidth&&(!i||cards[i-1].getBoundingClientRect().top<e.getBoundingClientRect().top))
      && titles.length===7 && ordered(titles) && titles[5]==='Udito e sordità'
      && rows.every(e=>e.offsetWidth&&ordered(Array.from(e.querySelectorAll(':scope>details>summary'),s=>s.firstChild.textContent)))
      && document.querySelector('#servizi-risultati').firstElementChild.classList.contains('sp-health-notice')
      && document.documentElement.scrollWidth<=390;
  })()`));
  console.log('HTTPS 390px griglia 9 e Salute A-Z, urgenze prima OK');
  assert(await evaluate(`(()=>{
    const card=document.getElementById('risorsa-territorio-tor-vergata');
    card.querySelector('summary').click();
    card.scrollIntoView({behavior:'instant'});
    return card.open && card.offsetHeight>0 && card.getBoundingClientRect().top<innerHeight;
  })()`));
  console.log('HTTPS 390px apertura risultato Tor Vergata OK');
  assert.deepEqual(await evaluate(`(()=>{
    document.getElementById('servizi-azzera').click();
    document.getElementById('servizio-digitale').click();
    return Array.from(document.querySelectorAll('[data-resource-id^="facilitazione-roma-"]'),e=>e.dataset.resourceId);
  })()`),['facilitazione-roma-v','facilitazione-roma-vi','facilitazione-roma-iv']);
  console.log('HTTPS 390px Accessibilità: V, VI, altro Municipio OK');
}
const timer=setTimeout(()=>{browser.kill();process.exit(1)},80000);
check().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{clearTimeout(timer);browser.kill()});
''')
        subprocess.run(['node', str(script), directory + '/profile'], check=True, timeout=95,
                       env={'PATH': os.environ['PATH'], 'HOME': directory})


def verify_site(manifest):
    # Keep the original HTTPS and SHA checks. Limit simultaneous requests
    # and retry only a failed pair instead of re-fetching the entire site.
    names = sorted(manifest)
    p.require(names, 'Manifest vuoto')
    for start in range(0, len(names), 2):
        pair = {name: manifest[name] for name in names[start:start+2]}
        for attempt in range(4):
            try:
                p.live(pair)
                break
            except HTTPError as error:
                if error.code != 503 or attempt == 3:
                    raise
                print('HTTP 503, riprovo', error.url.split('?')[0], flush=True)
                time.sleep(5 * (attempt + 1))
    print('HTTPS:', len(names), 'file verificati', flush=True)


def main(mode):
    before = base()
    after = before | expected
    diff = compare(before, after)
    dry = os.environ.get('DRY_RUN_ID', '')
    if mode == 'prepare':
        fresh()
        verify_site(before)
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
        verify_site(before)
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
        verify_site(after)
        mobile_check()
    else:
        raise ValueError(mode)
    (folder / 'vi-verification.json').write_text(json.dumps(diff, ensure_ascii=False, indent=2))
    print(f"PASS: {len(before)} file di base, {len(expected)} modificati (categorie A-Z), 0 aggiunti, 0 rimossi, {len(before)-len(expected)} identici.", flush=True)


if __name__ == '__main__':
    main(sys.argv[1])
