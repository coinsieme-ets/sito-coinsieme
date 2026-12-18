const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
process.env.MEASUREMENT_CANDIDATE='1';
const m=require('./measurement-build');
const html='<html><head><link rel="canonical" href="https://www.coinsieme.it/sportello/"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\'; form-action \'none\'; object-src \'none\'"></head><body>Testo intatto</body></html>';
test('measurement adds one consent-gated tag and preserves content/security boundaries',()=>{
 const out=m.rewrite(html,'sportello/index.html');
 assert.match(out,/data-iub-purposes="4"/);assert.match(out,/measurement-consent.js/);
 assert.match(out,/form-action 'none'/);assert.match(out,/object-src 'none'/);
 assert.doesNotMatch(out,/script-src[^;]*unsafe-inline/);assert.match(out,/Testo intatto/);
 assert.equal(m.rewrite(out,'sportello/index.html'),out);
});
test('private pages bridges facsimiles and noncanonical pages receive no measurement',()=>{
 for(const name of ['preview/index.html','anteprima-sportello/index.html','sportello/municipio-vi/facsimile.html'])assert.equal(m.rewrite(html,name),html);
 const hidden=html.replace('</head>','<meta name="robots" content="noindex,nofollow"></head>');
 assert.equal(m.rewrite(hidden,'articoli/bozza/index.html'),hidden);
 assert.equal(m.rewrite('<html><head></head></html>','index.html'),'<html><head></head></html>');
});
test('existing GA4 pair replaced, existing CMP retained once',()=>{
 const old=html.replace('</head>','<script src="https://cdn.iubenda.com/cs/iubenda_cs.js"></script><script data-suppressedsrc="https://www.googletagmanager.com/gtag/js?id=G-YY3TEDJ68N" type="text/plain"></script><script type="text/plain">gtag("config","G-YY3TEDJ68N");</script></head>');
 const out=m.rewrite(old,'index.html');assert.equal((out.match(/iubenda_cs.js/g)||[]).length,1);assert.doesNotMatch(out,/gtag\("config"/);assert.equal((out.match(/measurement-start.js/g)||[]).length,1);
});
function fixture(){
 let allowed=false;const handlers=[],calls=[],scripts=[];
 const document={referrer:'https://example.org/private?email=private@example.org',addEventListener:(name,fn)=>handlers.push(fn),createElement:()=>({}),head:{appendChild:x=>scripts.push(x)}};
 const window={_iub:{cs:{api:{getPreferences:()=>({purposes:{4:allowed}})}},csConfiguration:{}},gtag:(...args)=>calls.push(args)};
 const context=vm.createContext({window,document,URL,location:new URL('https://www.coinsieme.it/sportello/?utm_source=whatsapp&utm_medium=invito&utm_campaign=inviti-dicembre&text=segreto#salute')});
 const code=fs.readFileSync(require.resolve('../js/measurement.js'),'utf8');vm.runInContext(code,context);
 const click=href=>handlers[0]({target:{closest:()=>({getAttribute:()=>href,closest:()=>null})}});
 return{window,calls,scripts,handlers,context,code,click,allow:v=>{allowed=v;}};
}
test('no tag or click without explicit purpose 4; start and listener idempotent',()=>{
 const f=fixture();assert.equal(f.window.coinsiemeMeasurement.start(),false);f.click('tel:061234');assert.equal(f.calls.length,0);assert.equal(f.scripts.length,0);
 f.allow(true);assert.equal(f.window.coinsiemeMeasurement.start(),true);assert.equal(f.window.coinsiemeMeasurement.start(),false);vm.runInContext(f.code,f.context);assert.equal(f.handlers.length,1);assert.equal(f.scripts.length,1);
});
test('three contact events exactly once each with no numbers emails messages hashes or unknown query',()=>{
 const f=fixture();f.allow(true);f.window.coinsiemeMeasurement.start();
 f.click('https://wa.me/393757869684?text=segreto');f.click('mailto:segreteria@coinsieme.it?body=segreto');f.click('tel:061234');
 const events=f.calls.filter(x=>x[0]==='event');assert.deepEqual(events.map(x=>x[1]),['page_view','contact_whatsapp_sportello','contact_email_segreteria','contact_phone']);
 const json=JSON.stringify(f.calls);for(const word of ['segreto','393757869684','061234','private@example.org','#salute','text='])assert(!json.includes(word),word);
 assert(json.includes('utm_source=whatsapp'));assert(json.includes('utm_medium=invito'));
 f.allow(false);f.click('tel:061234');assert.equal(f.calls.filter(x=>x[0]==='event').length,4);
 f.window._iub.csConfiguration.callback.onPreferenceExpressedOrNotNeeded();assert.equal(f.window['ga-disable-G-YY3TEDJ68N'],true);
});
test('external WhatsApp sharing and newsletter are not contact conversions',()=>{
 const f=fixture();f.allow(true);f.window.coinsiemeMeasurement.start();f.click('https://api.whatsapp.com/send?text=article');f.click('mailto:other@example.org');f.click('tel:112');f.click('tel:800440022');
 assert.deepEqual(f.calls.filter(x=>x[0]==='event').map(x=>x[1]),['page_view','contact_email']);assert(!JSON.stringify(f.calls).includes('newsletter'));assert(!JSON.stringify(f.calls).includes('other@example.org'));
});
