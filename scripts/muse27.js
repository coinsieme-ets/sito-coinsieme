'use strict';
// Only the approved Muse item has inline store links. Never trust HTML from the CMS.
const links={
  "video natalizio della Fondazione": "https://www.coinsieme.it/articoli/facciamoci-posto-un-natale-per-chi-abita-accanto/",
  "muse.ai": "https://muse.ai/",
  "Google Play per Android": "https://play.google.com/store/apps/details?id=com.facebook.aura&hl=it&gl=IT",
  "App Store per iPhone e iPad": "https://apps.apple.com/it/app/muse-di-meta/id6760173601",
  "ANSA": "https://www.ansa.it/canale_tecnologia/notizie/future_tech/2026/12/07/arriva-in-italia-muse-lagente-ia-personale-di-meta_d0db80a1-b98e-451e-aae4-b7654a7f8396.html",
  "Italian Tech": "https://www.italian.tech/2026/12/07/news/muse-meta-assistente-ia-come-funziona-425778624/",
  "Altroconsumo": "https://www.altroconsumo.it/hi-tech/intelligenza-artificiale/news/muse-meta-whatsapp-facebook",
  "Guida ufficiale di Meta alla modalità vocale": "https://www.meta.com/help/superintelligence/1331373868832401/",
  "Meta · disponibilità in Europa": "https://about.fb.com/news/2026/12/meet-muse-your-personal-ai-agent-now-in-the-eu/"
};
const match=item=>item.id==='meta-muse-barriere-20261227'&&item.url_fonte==='https://about.fb.com/news/2026/12/introducing-muse-image-2-muse-video-2-new-ai-features/'&&item.sezione==='domotica_innovazione';
function body(item,escape){
 let text=escape(item.sintesi_editoriale);
 if(!match(item))return text;
 const anchor=([label,url])=>'<a href="'+escape(url)+'">'+escape(label)+'</a>';
 const entries=Object.entries(links);
 for(const pair of entries.slice(0,4))text=text.replace(escape(pair[0]),()=>anchor(pair));
 return text.split(/\r?\n\r?\n/).join('</p> <p style="font-size:1.15rem;line-height:1.7;margin:24px 0">')+
  '</p><p>Per approfondire</p><ul>'+entries.slice(4).map(pair=>'<li>'+anchor(pair)+'</li>').join('')+'</ul><p>Fonte primaria del 16 dicembre 2026';
}
module.exports={body,match};
