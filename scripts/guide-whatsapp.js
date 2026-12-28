'use strict';
const guides = new Set([
  'assistenza-domiciliare-a-chi-rivolgersi-servizi-costi',
  'il-rientro-a-casa-dopo-un-grave-incidente',
  'la-salute-vicino-a-casa-dove-andare-a-roma-est'
]);

function enhance(html,slug){
  if (!guides.has(slug)) return html;
  const url = 'https://www.coinsieme.it/articoli/'+slug+'/';
  if (!html.includes('rel="canonical" href="'+url+'"')) throw Error('Canonico inatteso');
  if (html.includes('id="guide-actions"')) return html;
  const marker = '<!-- Condivisione -->';
  const oldCopy = /<button\s+class="share-link share-copy"[\s\S]*?<\/button>/g;
  if (html.split(marker).length!==2 || html.match(oldCopy)?.length!==1 || !html.includes('</head>'))
    throw Error('Struttura condivisione inattesa');
  const style = `<style>
#guide-actions{padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));gap:16px;margin:36px 0 22px;text-align:left;font:1rem/1.55 var(--font-body)}
#guide-actions>*{display:flex;flex-direction:column;min-width:0;padding:clamp(14px,3vw,22px);background:#edf6f0;border-radius:14px;color:#193f32}
#guide-actions>*+*{background:#fff2e6;color:#522d12}
#guide-actions h2{color:inherit;font:700 1.35rem/1.2 var(--font-heading);margin:0 0 10px;padding:0;border:0}
#guide-actions p{font:inherit;color:inherit;margin:0 0 18px;text-align:left}
#guide-actions .guide-btn{display:flex;gap:9px;align-items:center;justify-content:center;border-radius:9px;background:#15543d;color:white;font:700 1rem/1.35 var(--font-body);padding:12px 10px;margin-top:auto;min-height:48px;text-align:center;text-decoration:none;overflow-wrap:anywhere}
#guide-actions>*+* .guide-btn{background:#883a0d}
#guide-actions .guide-btn:hover{text-decoration:underline}
#guide-actions svg{width:21px;height:21px;flex:none;stroke:currentColor;stroke-width:1.8;fill:none;stroke-linecap:round;stroke-linejoin:round}
#guide-actions a:focus-visible,#guide-copy :focus-visible{outline:3px solid #143c86;outline-offset:3px}
#guide-copy{width:100%;color:#383024;font:1rem/1.5 var(--font-body)}
#guide-copy button,#guide-copy summary{min-height:44px;font:inherit;color:#144f39;cursor:pointer;text-decoration:underline}
#guide-copy button{background:white;border:1px solid currentColor;border-radius:8px;padding:8px 14px}
#guide-copy input{width:100%;box-sizing:border-box;font:inherit;padding:9px}
#guide-copy [hidden]{display:none}
</style>`;
  const block = `<section id="guide-actions" aria-label="Condividi la guida o chiedi aiuto">
  <div><h2>Conosci qualcuno a cui può servire?</h2>
  <p>Passa questa guida a un familiare o a un amico. Scegli tu a chi inviarla.</p>
  <a class="guide-btn" href="https://wa.me/?text=${encodeURIComponent(url)}" rel="noreferrer noopener" target="_blank"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 20c0-8 4-12 11-12V3l8 8-8 8v-5c-5 0-8 2-11 6Z"/></svg>Condividi su WhatsApp</a></div>
  <div><h2>Hai bisogno di orientarti?</h2>
  <p>Scrivi su WhatsApp al <strong style="white-space:nowrap">375 786 9684</strong>. Solo messaggi, niente chiamate. Non inviare documenti o dati sanitari. Il canale non gestisce emergenze.</p>
  <a class="guide-btn" href="https://wa.me/393757869684" rel="noreferrer noopener" target="_blank"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 4h12q3 0 3 3v8q0 3-3 3h-7l-6 4v-4q-2 0-2-3V7q0-3 3-3Z M8 9h8 M8 13h5"/></svg>Chiedi aiuto allo Sportello</a></div>
</section>
<div id="guide-copy">
<button type="button" hidden>Copia link</button> <span role="status"></span>
<details><summary>Mostra il link da copiare</summary><label>Link della guida<input readonly value="${url}"></label></details>
</div>
<script>
(function(){
  const box=document.getElementById('guide-copy'),btn=box.querySelector('button'),field=box.querySelector('input');
  btn.hidden=false;
  btn.addEventListener('click',async function(){
    const status=box.querySelector('[role=status]');
    try{await navigator.clipboard.writeText(field.value);status.textContent='Link copiato.';}
    catch{box.querySelector('details').open=true;field.focus();field.select();status.textContent='Link selezionato. Usa il comando Copia del dispositivo.';}
  });
  document.querySelectorAll('#guide-actions a').forEach(function(link,i){
    link.addEventListener('click',function(event){
      // Evita che il gestore generico registri entrambi come contatto.
      event.stopPropagation();
      if(typeof window.inviaEventoGA4==='function')
        window.inviaEventoGA4(i===0?'guide_whatsapp_share_open':'guide_whatsapp_help_open',
          {method:'whatsapp',content_type:'guide',page_location:field.value,page_referrer:''});
    });
  });
})();
</script>`;
  return html.replace('</head>',style+'</head>').replace(oldCopy,'').replace(marker,block+'\n'+marker);
}
module.exports={guides,enhance};
