const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {check}=require('./check-pages-sportello');
const root=path.resolve(__dirname,'..');
// I rilasci mirati lavorano sul pacchetto di produzione e non devono
// ricopiarvi directory dal checkout: verifichiamo le loro guardie in ordine.
const targeted={
 'pages-seo-phase2.yml':{
  prepare:['run: python3 scripts/pages-seo-phase2.py prepare','node scripts/check-pages-sportello.js "$RUNNER_TEMP/site"','node scripts/check-seo-editorial-privacy.js "$RUNNER_TEMP/site"'],
  deploy:['run: python3 scripts/pages-seo-phase2.py recheck'],
  post:['run: python3 scripts/pages-seo-phase2.py post']
 },
 'pages-seo.yml':{
  prepare:['run: python3 scripts/pages-seo.py prepare'],
  deploy:['python3 scripts/pages-seo.py recheck'],
  post:['run: python3 scripts/pages-seo.py post']
 },
 'pages-vi-percorsi.yml':{
  prepare:['run: python3 scripts/pages-vi-percorsi.py prepare'],
  deploy:['run: python3 scripts/pages-vi-percorsi.py recheck'],
  post:['run: python3 scripts/pages-vi-percorsi.py post']
 },
 'pages-apertura.yml':{
  prepare:['run: python3 scripts/pages-apertura.py prepare "$RUNNER_TEMP"','run: python3 scripts/pages-apertura.py check "$RUNNER_TEMP"'],
  deploy:['run: python3 scripts/pages-apertura.py recheck "$RUNNER_TEMP"'],
  post:['run: python3 scripts/pages-apertura.py post "$RUNNER_TEMP"']
 },
 'pages-cinque.yml':{
  prepare:['run: python3 scripts/pages-cinque.py prepare "$RUNNER_TEMP"','run: python3 scripts/pages-cinque.py check "$RUNNER_TEMP"'],
  deploy:['run: python3 scripts/pages-cinque.py recheck "$RUNNER_TEMP"'],
  post:['run: python3 scripts/pages-cinque.py post "$RUNNER_TEMP"']
 },
 'pages-elevatori-isolato.yml':{
  prepare:['run: python3 scripts/pages-elevatori-isolated.py prepare "$RUNNER_TEMP"','run: python3 scripts/pages-elevatori-isolated.py check "$RUNNER_TEMP"'],
  deploy:['run: python3 scripts/pages-elevatori-isolated.py recheck "$RUNNER_TEMP"'],
  post:['run: python3 scripts/pages-elevatori-isolated.py post "$RUNNER_TEMP"']
 },
 'pages-salute-isolato.yml':{
  prepare:['run: python3 scripts/spalla-pages.py capture','run: node scripts/spalla-silvia.cjs "$RUNNER_TEMP"','run: python3 scripts/spalla-pages.py check'],
  deploy:['run: python3 scripts/spalla-pages.py recheck'],
  post:['run: python3 scripts/spalla-pages.py post']
 },
 'pages-buoni.yml':{
  prepare:['bash scripts/pages-buoni-guard.sh','python3 scripts/pages-buoni.py "$RUNNER_TEMP/base.zip" "$RUNNER_TEMP/site"'],
  deploy:['run: bash scripts/pages-buoni-guard.sh']
 },
 'pages-sportello.yml':{
  prepare:['bash scripts/pages-sportello-guard.sh','python3 scripts/pages-sportello.py "$RUNNER_TEMP/site"'],
  deploy:['run: bash scripts/pages-sportello-guard.sh'],
  post:['run: bash scripts/pages-sportello-live.sh']
 },
 'pages-benvenuto.yml':{
  prepare:['run: python3 scripts/pages-benvenuto.py prepare'],
  inspect:['run: python3 scripts/pages-benvenuto.py inspect'],
  deploy:['run: python3 scripts/pages-benvenuto.py recheck'],
  post:['run: python3 scripts/pages-benvenuto.py post']
 }
};
const uploadLine=/^[ \t]*(?:- )?uses: actions\/upload-pages-artifact@v\d+[ \t]*$/m;
const deployLine=/^[ \t]*(?:- )?uses: actions\/deploy-pages@v\d+[ \t]*$/m;
function requireLines(part,lines,label){
 let offset=0;
 const actual=part.split(/\r?\n/).map(line=>line.trim().replace(/^- /,''));
 for(const line of lines){
  const found=actual.indexOf(line,offset);
  assert.ok(found>=0,`${label}: manca ${line}`);
  offset=found+1;
 }
}
function verifyWorkflow(name,body){
 const upload=uploadLine.exec(body);
 assert.ok(upload,`${name}: manca il caricamento Pages`);
 if(name==='msc-fantasia.yml'){
  const deployment=deployLine.exec(body);assert.ok(deployment&&deployment.index>upload.index,'Deploy prima del pacchetto');
  requireLines(body.slice(0,upload.index),['run: node -r ./scripts/test-support/offline.js --test scripts/*.test.js preview/home-dinamica/selection.test.js','run: node scripts/sportello-editorial-snapshot.js capture','run: python3 scripts/pages-rassegna.py capture "$RUNNER_TEMP"','python3 scripts/msc-fantasia-release.py "$RUNNER_TEMP"','node scripts/check-pages-sportello.js _site','node scripts/check-editorial-privacy.js _site','NODE_PATH="$RUNNER_TEMP/browser/node_modules" node scripts/msc-fantasia-browser.cjs'],name);
  requireLines(body.slice(upload.index,deployment.index),['path: _site','run: python3 scripts/pages-artifact-readback.py _site-packed','python3 scripts/pages-rassegna.py recheck "$RUNNER_TEMP"','node scripts/sportello-editorial-snapshot.js check','test "$(gh api repos/$GITHUB_REPOSITORY/git/ref/heads/main --jq .object.sha)" = "$GITHUB_SHA"'],name);
  requireLines(body.slice(deployment.index),['run: python3 scripts/pages-rassegna.py post "$RUNNER_TEMP"'],name);return;
 }
 if(name==='measurement.yml'){
  const deployment=deployLine.exec(body);assert.ok(deployment&&deployment.index>upload.index,'Deploy prima del pacchetto');
  requireLines(body.slice(0,upload.index),['run: node -r ./scripts/test-support/offline.js --test scripts/*.test.js preview/home-dinamica/selection.test.js','run: python3 scripts/pages-rassegna.py capture "$RUNNER_TEMP"','node scripts/measurement-isolate.cjs "$RUNNER_TEMP"','node scripts/check-pages-sportello.js _site','node scripts/check-editorial-privacy.js _site','python3 scripts/measurement-audit.py _site','NODE_PATH="$RUNNER_TEMP/browser/node_modules" node scripts/measurement-browser.cjs'],name);
  requireLines(body.slice(upload.index,deployment.index),['path: _site','run: python3 scripts/pages-artifact-readback.py _site-packed','python3 scripts/pages-rassegna.py recheck "$RUNNER_TEMP"','node scripts/sportello-editorial-snapshot.js check','test "$(gh api repos/$GITHUB_REPOSITORY/git/ref/heads/main --jq .object.sha)" = "$GITHUB_SHA"'],name);
  requireLines(body.slice(deployment.index),['run: python3 scripts/pages-rassegna.py post "$RUNNER_TEMP"'],name);return;
 }
 if(name==='sportello-famiglie.yml'||name==='buoni-lazio-date.yml'||name==='turismo-accessibile.yml'){
  const releaseScript=name==='turismo-accessibile.yml'?'turismo-release.py':name==='buoni-lazio-date.yml'?'buoni-lazio-release.py':'sportello-famiglie-release.py';
  const browserScript=name==='turismo-accessibile.yml'?'turismo-browser.cjs':name==='buoni-lazio-date.yml'?'buoni-lazio-browser.cjs':'sportello-famiglie-browser.cjs';
  const deployment=deployLine.exec(body);assert.ok(deployment&&deployment.index>upload.index,'Deploy prima del pacchetto');
  requireLines(body.slice(0,upload.index),['run: node -r ./scripts/test-support/offline.js --test scripts/*.test.js preview/home-dinamica/selection.test.js','run: python3 scripts/pages-rassegna.py capture "$RUNNER_TEMP"','python3 scripts/'+releaseScript+' "$RUNNER_TEMP"','node scripts/check-pages-sportello.js _site','node scripts/check-editorial-privacy.js _site','NODE_PATH="$RUNNER_TEMP/browser/node_modules" node scripts/'+browserScript],name);
  requireLines(body.slice(upload.index,deployment.index),['path: _site','run: python3 scripts/pages-artifact-readback.py _site-packed','run: python3 scripts/pages-rassegna.py recheck "$RUNNER_TEMP"','git fetch origin main','test "$(git rev-parse HEAD^{tree})" = "$(git rev-parse origin/main^{tree})"'],name);
  requireLines(body.slice(deployment.index),['run: python3 scripts/pages-rassegna.py post "$RUNNER_TEMP"'],name);return;
 }
 const policy=targeted[name];
 if(!policy){
  const prepare=body.slice(0,upload.index);
  assert.match(prepare,/^[ \t]*for dir in .*sportello anteprima-sportello casa-che-si-prende-cura/m,`${name}: copia Sportello`);
  assert.match(prepare,/^[ \t]*node scripts\/check-pages-sportello\.js _site[ \t]*$/m,`${name}: verifica Sportello`);
  assert.match(body.slice(upload.index),/^[ \t]*path: ['"]?_site['"]?[ \t]*$/m,`${name}: percorso artefatto`);
  return;
 }
 const deployment=deployLine.exec(body);
 const deployJob=/^  deploy:[ \t]*$/m.exec(body);
 assert.ok(deployJob&&deployment&&deployment.index>deployJob.index&&deployJob.index>upload.index,`${name}: pubblicazione separata obbligatoria`);
 requireLines(body.slice(0,upload.index),policy.prepare,name);
 requireLines(body.slice(upload.index,deployJob.index),['path: ${{ runner.temp }}/site',...(policy.inspect||[])],name);
 requireLines(body.slice(deployJob.index,deployment.index),['needs: prepare',...policy.deploy],name);
 requireLines(body.slice(deployment.index),policy.post||[],name);
}
test('ogni workflow Pages verifica lo Sportello prima della distribuzione',()=>{
 const dir=path.join(root,'.github/workflows');
 const names=fs.readdirSync(dir);
 for(const name of names){
  const body=fs.readFileSync(path.join(dir,name),'utf8');
  if(!body.includes('actions/upload-pages-artifact@')&&!targeted[name])continue;
  verifyWorkflow(name,body);
 }
});
test('Sportello famiglie: ogni guardia resta obbligatoria e ordinata',()=>{
 const name='sportello-famiglie.yml',body=fs.readFileSync(path.join(root,'.github/workflows',name),'utf8');
 for(const line of ['run: python3 scripts/pages-rassegna.py capture "$RUNNER_TEMP"','python3 scripts/sportello-famiglie-release.py "$RUNNER_TEMP"','node scripts/check-pages-sportello.js _site','node scripts/check-editorial-privacy.js _site','run: python3 scripts/pages-artifact-readback.py _site-packed','run: python3 scripts/pages-rassegna.py recheck "$RUNNER_TEMP"','run: python3 scripts/pages-rassegna.py post "$RUNNER_TEMP"'])assert.throws(()=>verifyWorkflow(name,body.replace(line,'# rimosso')),/manca/);
});
test('Misurazione: nessun rilascio senza isolamento consenso audit integrita e freschezza',()=>{
 const name='measurement.yml',body=fs.readFileSync(path.join(root,'.github/workflows',name),'utf8');
 for(const line of ['node scripts/measurement-isolate.cjs "$RUNNER_TEMP"','node scripts/check-pages-sportello.js _site','python3 scripts/measurement-audit.py _site','NODE_PATH="$RUNNER_TEMP/browser/node_modules" node scripts/measurement-browser.cjs','run: python3 scripts/pages-artifact-readback.py _site-packed','python3 scripts/pages-rassegna.py recheck "$RUNNER_TEMP"','node scripts/sportello-editorial-snapshot.js check','run: python3 scripts/pages-rassegna.py post "$RUNNER_TEMP"'])assert.throws(()=>verifyWorkflow(name,body.replace(line,'# rimosso')),/manca/);
});
test('un rilascio mirato senza la sua guardia o con un altro artefatto non passa',()=>{
 for(const [name,policy] of Object.entries(targeted)){
  const body=fs.readFileSync(path.join(root,'.github/workflows',name),'utf8');
  for(const line of [policy.prepare[0],...policy.deploy,...(policy.inspect||[]),...(policy.post||[]),'path: ${{ runner.temp }}/site']){
   assert.throws(()=>verifyWorkflow(name,body.replace(line,'# controllo rimosso')),/manca/);
  }
  assert.throws(()=>verifyWorkflow(name,body.replace('needs: prepare','needs: bypass')),/manca/);
 }
});
test('aggiornamento rassegna preserva Sportello; dipendenza assente blocca rilascio',()=>{
 const site=fs.mkdtempSync(path.join(os.tmpdir(),'coinsieme-pages-'));
 try{
  fs.cpSync(path.join(root,'anteprima-sportello'),path.join(site,'anteprima-sportello'),{recursive:true});
  const html=fs.readFileSync(path.join(root,'anteprima-sportello/index.html'),'utf8');
  for(const m of html.matchAll(/(?:src|href)="(\/[^"#]+)"/g)){
   const relative=decodeURIComponent(m[1].split(/[?#]/)[0]);
   const target=path.join(site,relative);fs.mkdirSync(path.dirname(target),{recursive:true});
   fs.cpSync(path.join(root,relative),target,{recursive:true});
  }
  require('./test-support/lotti02.cjs')(site);
  require('./sportello-unico-build').apply(site);
  const before=check(root,site);
  fs.writeFileSync(path.join(site,'index.html'),'<main>Rassegna aggiornata</main>');
  assert.equal(check(root,site),before);
  fs.unlinkSync(path.join(site,'anteprima-sportello/index.html'));
  assert.throws(()=>check(root,site),/mancante/);
 }finally{fs.rmSync(site,{recursive:true,force:true});}
});

test('MSC Fantasia: guardie obbligatorie senza indebolire gli altri rilasci',()=>{
 const name='msc-fantasia.yml',body=fs.readFileSync(path.join(root,'.github/workflows',name),'utf8');
 for(const line of ['run: node scripts/sportello-editorial-snapshot.js capture','python3 scripts/msc-fantasia-release.py "$RUNNER_TEMP"','node scripts/check-pages-sportello.js _site','node scripts/check-editorial-privacy.js _site','NODE_PATH="$RUNNER_TEMP/browser/node_modules" node scripts/msc-fantasia-browser.cjs','run: python3 scripts/pages-artifact-readback.py _site-packed','python3 scripts/pages-rassegna.py recheck "$RUNNER_TEMP"','node scripts/sportello-editorial-snapshot.js check','run: python3 scripts/pages-rassegna.py post "$RUNNER_TEMP"'])assert.throws(()=>verifyWorkflow(name,body.replace(line,'# rimosso')),/manca/);
});
