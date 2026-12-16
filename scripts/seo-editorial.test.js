const {test}=require('node:test'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),path=require('node:path'),fs=require('node:fs');
function python(code){return execFileSync(process.platform==='win32'?'python':'python3',['-c',code],{cwd:path.join(__dirname,'..'),encoding:'utf8'});}
test('SEO persistente: 30 URL unici, titolo editoriale escluso dai campi sovrascritti',()=>{
 const rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../content/seo-priorita.json'),'utf8'));
 assert.equal(rows.length,30);assert.equal(new Set(rows.map(x=>x.url)).size,30);
 for(const r of rows){assert(r.title&&r.description);assert(!('body' in r)&&!('author' in r)&&!('h1' in r));}
 const build=fs.readFileSync(path.join(__dirname,'build-seo.js'),'utf8');assert.match(build,/seo-editorial.py/);assert.match(build,/--visible-stdin/);
});
test('SEO: metadati idempotenti, testo e firma immutati, privacy fail-closed',()=>{
 python(String.raw`
import importlib.util
s=importlib.util.spec_from_file_location('seo','scripts/seo-editorial.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
row={'url':m.ORIGIN+'/articoli/prova/','path':'articoli/prova/index.html','title':'SEO e autonomia','description':'Descrizione verificata','original_title_tag':'<title>Editoriale</title>','original_description_tag':None}
old='<html><head><title>Editoriale</title><link rel="canonical" href="'+row['url']+'"></head><body><main><h1>Titolo editoriale</h1><p>Firma e testo invariati.</p></main></body></html>'
first=m.transform(old,row);second=m.transform(first,row)
assert first==second
assert m.restore(first,row)==old
assert '<h1>Titolo editoriale</h1>' in first and 'Firma e testo invariati.' in first
assert first.count('data-coinsieme-seo-resources')==1
for extra in ['<meta name="robots" content="noindex,follow">','<meta name="googlebot" content="none">','<meta http-equiv="refresh" content="0;url=/">']:
 try:m.transform(old.replace('</head>',extra+'</head>'),row)
 except ValueError:pass
 else:raise AssertionError('Pagina riservata/redirect indicizzata')
try:m.transform(old.replace(row['url'],'https://example.org/'),row)
except ValueError:pass
else:raise AssertionError('Canonical errato accettato')
`);
});
test('SEO: due build con HTML rigenerato ripristinano override, senza anticipare bozze',()=>{
 python(String.raw`
import importlib.util,tempfile
from pathlib import Path
s=importlib.util.spec_from_file_location('seo','scripts/seo-editorial.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
row={'url':m.ORIGIN+'/articoli/prova/','path':'articoli/prova/index.html','title':'SEO stabile','description':'Descrizione stabile'}
with tempfile.TemporaryDirectory() as d:
 root=Path(d);f=root/row['path'];f.parent.mkdir(parents=True)
 original='<head><title>Editoriale rigenerato</title><link rel="canonical" href="'+row['url']+'"></head><body><main><h1>Editoriale</h1><p>Autore</p></main></body>'
 f.write_text(original)
 result=m.apply(root,[row],visible=set());assert f.read_text()==original and not result['changed']
 m.apply(root,[row],visible={'prova'});first=f.read_bytes()
 assert not m.apply(root,[row],visible={'prova'})['changed']
 f.write_text(original);m.apply(root,[row],visible={'prova'});assert f.read_bytes()==first
 f.write_text(original.replace('</head>','<meta name="robots" content="noindex"></head>'))
 before=f.read_bytes()
 try:m.apply(root,[row],visible={'prova'})
 except ValueError:pass
 else:raise AssertionError('Bozza non bloccata')
 assert f.read_bytes()==before
`);
});
test('SEO: hash storici delle pagine VI verificati rimuovendo solo gli effetti autorizzati',()=>{
 const rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../content/seo-priorita.json'),'utf8'));
 for(const r of rows.filter(x=>x.path.startsWith('anteprima-sportello/'))){
  const html=fs.readFileSync(path.join(__dirname,'..',r.path),'utf8');
  assert.match(html,/COINSIEME_SEO_V2/);assert.match(require('./seo-editorial').restoreHistorical(html,r.path),/<h1>/);
 }
});
test('collaudo remoto del secondo blocco: nessun deploy, segreto editoriale o permesso di scrittura',()=>{
 const text=fs.readFileSync(path.join(__dirname,'../.github/workflows/seo-phase2-validation.yml'),'utf8');
 assert.match(text,/branches: \[seo\/fase2-20261215\]/);
 assert.match(text,/test scripts\/\*\.test.js/);
 assert.match(text,/seo-phase2-package.py/);
 assert.doesNotMatch(text,/deploy-pages|upload-pages-artifact|:\s*write|AIRTABLE|secrets\./i);
});

test('rilascio SEO isolato: coda condivisa, prova obbligatoria e nessuna scrittura editoriale',()=>{
 const workflow=fs.readFileSync(path.join(__dirname,'../.github/workflows/pages-seo-phase2.yml'),'utf8');
 assert.match(workflow,/group: pages/);assert.match(workflow,/cancel-in-progress: false/);
 assert.match(workflow,/if: inputs.dry_run_id != ''/);
 assert.match(workflow,/pages-seo-phase2.py recheck/);assert.match(workflow,/pages-seo-phase2.py post/);
 assert.doesNotMatch(workflow,/contents: write|schedule:/i);
 assert.match(workflow,/check-seo-editorial-privacy.js/);
 const privacy=fs.readFileSync(path.join(__dirname,'check-seo-editorial-privacy.js'),'utf8');
 assert.doesNotMatch(privacy,/\.sync\(|\.main\(|materializeImages|excludeHiddenImages|'POST'|'PATCH'|'DELETE'/);
 assert.match(privacy,/check-editorial-privacy/);
 const script=fs.readFileSync(path.join(__dirname,'pages-seo-phase2.py'),'utf8');
 assert.match(script,/receipt\['after'\]/);assert.match(script,/p.live\(receipt\['before'\]\)/);
 assert.match(script,/release.fresh\(receipt\)/);assert.match(script,/dry==receipt/);
 assert.match(script,/info\['head_sha'\]==os.environ\['GITHUB_SHA'\]/);
});

test('SEO isolato: autorizzazioni mancanti o duplicate bloccano, bozze restano private',()=>{
 const {snapshot}=require('./check-seo-editorial-privacy');
 const articles=[{name:'a.json',hash:'verificato'}];
 assert.throws(()=>snapshot([],articles),/assente/);
 const record={fields:{id_cms:'a.json',stato:'bozza',data_pubblicazione:'2026-12-16'}};
 assert.throws(()=>snapshot([record,record],articles),/duplicata/);
 assert.equal(snapshot([record],articles).articles['a.json'].visible,false);
});
