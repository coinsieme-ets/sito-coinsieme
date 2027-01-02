const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),build=require('./sportello-unico-build');
process.env.MEASUREMENT_CANDIDATE='1';
test('Sportello unico: canonical pubblico privacy e nota onesta',()=>{
 const html=build.render();assert.match(html,/content="index,follow"/);assert.doesNotMatch(html,/noindex|Anteprima privata/);
 assert.match(html,/rel="canonical" href="https:\/\/www.coinsieme.it\/sportello\/"/);assert.match(html,/connect-src https:\/\/\*\.iubenda.com https:\/\/\*\.google-analytics.com https:\/\/\*\.analytics.google.com/);assert.match(html,/form-action 'none'/);assert.match(html,/data-iub-purposes="4"/);assert.doesNotMatch(html,/script-src[^;]*unsafe-inline/);assert.match(html,/Esempi ispirati a richieste reali, nomi di fantasia\./);assert.equal((html.match(/data esemplificativa/g)||[]).length,6);
 assert.equal((html.match(/class="sp-example"/g)||[]).length,6);assert.match(html,/src="\/sportello\/audio\//);assert.match(html,/href="\/sportello\/municipio-vi\/caregiver.html"/);
});
test('Sportello unico: redirect conserva parametri e ancore senza richieste remote',()=>{
 const js=fs.readFileSync(path.join(root,'sportello/app/redirect.js'),'utf8');
 for(const [search,hash]of [['',''],['?a=1&b=2','#bambini-famiglie'],['?x=%C3%A8','#cerca=domicilio/ambito/domicilio']]){
  let actual;vm.runInNewContext(js,{window:{location:{search,hash,replace:value=>actual=value}}});assert.equal(actual,'/sportello/'+search+hash);
 }
 assert.doesNotMatch(js,/fetch\(|localStorage|sendBeacon/);assert.match(build.bridge(),/http-equiv="refresh"/);assert.match(build.bridge(),/href="\/sportello\/"/);
});
test('Sportello unico: assemblaggio deterministico e protezione da corruzione',t=>{
 const site=fs.mkdtempSync(path.join(os.tmpdir(),'coinsieme-unico-'));t.after(()=>fs.rmSync(site,{recursive:true,force:true}));
 fs.cpSync(path.join(root,'anteprima-sportello'),path.join(site,'anteprima-sportello'),{recursive:true});
 for(const m of fs.readFileSync(path.join(root,'content/sportello/catalogo-unico.html'),'utf8').matchAll(/(?:src|href)="(\/[^"#]+)"/g)){
  const name=m[1].split(/[?#]/)[0],p=path.join(root,name);if(!fs.existsSync(p))continue;fs.mkdirSync(path.dirname(path.join(site,name)),{recursive:true});fs.cpSync(p,path.join(site,name),{recursive:true});
 }
 require('./test-support/lotti02.cjs')(site);
 build.apply(site);const one=fs.readFileSync(path.join(site,'sportello/index.html'));build.apply(site);assert(one.equals(fs.readFileSync(path.join(site,'sportello/index.html'))));
 require('./check-pages-sportello').check(root,site);
 fs.appendFileSync(path.join(site,'sportello/app/redirect.js'),'/* corruzione */');assert.throws(()=>require('./check-pages-sportello').check(root,site),/alterato/);
});
test('Sportello unico: le due catene esistenti conservano la migrazione senza cambiare orari',()=>{
 for(const name of ['build-articoli','sync-rassegna']){const y=fs.readFileSync(path.join(root,'.github/workflows',name+'.yml'),'utf8');assert.match(y,/node scripts\/sportello-unico-build.js _site\s+python3 scripts\/sitemap-public.py _site\s+node scripts\/check-pages-sportello.js _site/);assert.match(y,/group: pages/);assert.match(y,/cancel-in-progress: false/);}
});
