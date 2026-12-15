const {test}=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const python=process.platform==='win32'?'python':'python3';
test('SEO: sitemap pubblica aggiornata, idempotente, nessuna bozza o anteprima',()=>{
 execFileSync(python,['-c',String.raw`
import importlib.util,tempfile
from pathlib import Path
def load(name,file):
 s=importlib.util.spec_from_file_location(name,'scripts/'+file);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
m=load('seo','sitemap-public.py')
with tempfile.TemporaryDirectory() as d:
 root=Path(d)
 def page(name,url,extra=''):
  f=root/name;f.parent.mkdir(parents=True,exist_ok=True);f.write_text('<link rel="canonical" href="https://www.coinsieme.it'+url+'">'+extra)
 page('index.html','/','<a href="/articoli/nuovo/">Nuovo</a><a href="/articoli/bozza/">Non pubblicare</a>')
 page('articoli/nuovo/index.html','/articoli/nuovo/')
 page('articoli/bozza/index.html','/articoli/bozza/','<meta name="robots" content="noindex">')
 page('anteprima-sportello/index.html','/anteprima-sportello/','<meta name="robots" content="index,follow">')
 page('preview/segreto/index.html','/preview/segreto/')
 page('anteprima-sportello/municipio-vi/facsimile.html','/anteprima-sportello/municipio-vi/facsimile.html')
 page('sportello/index.html','/sportello/','<meta name="robots" content="noindex,nofollow">')
 f=root/'sitemap.xml';f.write_text('<urlset xmlns="'+m.NS+'"><url><loc>https://www.coinsieme.it/</loc></url></urlset>')
 result=m.refresh(root);assert result['urls']==3,result
 first=f.read_bytes();m.refresh(root);assert f.read_bytes()==first
 assert b'bozza' not in first and b'preview' not in first and b'facsimile' not in first
 page('articoli/nuovo/index.html','/articoli/nuovo/','<meta name="googlebot" content="none">')
 assert m.refresh(root)['urls']==2
 f.write_text('<urlset xmlns="'+m.NS+'"><url><loc>https://www.coinsieme.it/mancante.html</loc></url></urlset>')
 try:m.refresh(root)
 except ValueError:pass
 else:raise AssertionError('Pagina mancante accettata')
`],{cwd:path.join(__dirname,'..')});
});
test('HTTPS: retry limitati per 503, mai accettare hash divergenti o errori 404',()=>{
 execFileSync(python,['-c',String.raw`
import importlib.util
from urllib.error import HTTPError
s=importlib.util.spec_from_file_location('r','scripts/pages-rassegna.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class Response:
 def __enter__(self):return self
 def __exit__(self,*args):pass
 def read(self):return b'esatto'
attempts=[];pauses=[]
def open503(request,timeout):
 attempts.append(1)
 if len(attempts)<3:raise HTTPError('https://www.coinsieme.it/x',503,'retry',{},None)
 return Response()
assert m.read_public(None,open503,pauses.append)==b'esatto'
assert len(attempts)==3 and pauses==[2,4]
def fail(request,timeout):raise HTTPError('https://www.coinsieme.it/x',404,'missing',{},None)
try:m.read_public(None,fail,lambda _: (_ for _ in ()).throw(AssertionError('404 retried')))
except HTTPError as e:assert e.code==404
else:raise AssertionError('404 accepted')
m.read_public=lambda _:b'diverso'
try:m.live({'index.html':m.sha(b'atteso')})
except RuntimeError as e:assert 'differente' in str(e)
else:raise AssertionError('Hash errato accettato')
`],{cwd:path.join(__dirname,'..')});
});
test('base effettiva: post-controllo fallito non fa tornare a un deploy obsoleto',()=>{
 execFileSync(python,['-c',String.raw`
import importlib.util
s=importlib.util.spec_from_file_location('r','scripts/pages-rassegna.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
def gh(endpoint):
 if endpoint.startswith('deployments?'):return [{'id':2},{'id':1}]
 if endpoint=='deployments/2/statuses':return [{'state':'failure','log_url':'https://github.com/x/y/actions/runs/22/job/1'}]
 if endpoint=='actions/runs/22/jobs?per_page=100':return {'jobs':[{'steps':[{'name':'Pubblica su GitHub Pages','conclusion':'success'},{'name':'Verifica','conclusion':'failure'}]}]}
 raise AssertionError('Lettura base obsoleta: '+endpoint)
m.gh=gh;assert m.latest()=={'deployment':2,'run':22}
`],{cwd:path.join(__dirname,'..')});
});
test('workflow SEO isolato: due fasi, dry-run obbligatorio e concorrenza protetta',()=>{
 const text=fs.readFileSync(path.join(__dirname,'../.github/workflows/pages-seo.yml'),'utf8');
 assert.match(text,/group: pages/);assert.match(text,/cancel-in-progress: false/);
 assert.match(text,/if: inputs.dry_run_id != ''/);assert.match(text,/pages-seo.py recheck/);assert.match(text,/pages-seo.py post/);
 assert.doesNotMatch(text,/schedule:|AIRTABLE|continue-on-error|METRICOOL/i);
});
