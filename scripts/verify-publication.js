'use strict';
const PAGES = ['https://www.coinsieme.it/', 'https://www.coinsieme.it/articoli.html'];
function fetchPublished(url, options = {}) {
  const request = new URL(url);
  request.searchParams.set('_coinsieme_verify', require('node:crypto').randomUUID());
  return fetch(request.href, {...options, cache:'no-store', headers:{...options.headers,'Cache-Control':'no-cache, no-store'}});
}
function decode(s = '') {
  return String(s).replace(/&#(x[0-9a-f]+|\d+);/gi, (_, n) => String.fromCodePoint(n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : Number(n)))
    .replace(/&(amp|quot|apos|lt|gt|nbsp|agrave|egrave|eacute|igrave|ograve|ugrave);/gi,
      (_, n) => ({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' ',agrave:'à',egrave:'è',eacute:'é',igrave:'ì',ograve:'ò',ugrave:'ù'})[n.toLowerCase()]);
}
function sourceUrl(s = '') {
  const match = decode(s).match(/https?:\/\/[^\s<>"]+/i);
  if (!match) return '';
  try { const u = new URL(match[0]); u.hash = ''; return require('./source-url-aliases.json')[u.href] || u.href; } catch { return ''; }
}
function title(s = '') { return decode(String(s).replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim(); }
function visibleHtml(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(section|article|div)\b[^>]*(?:aria-hidden=["']true["']|\shidden(?:\s|=|>)|display\s*:\s*none)[^>]*>[\s\S]*?<\/\1>/gi, '');
}
function inspectPage(html, source, expectedTitle) {
  const clean = visibleHtml(html);
  const headings = [...clean.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)];
  for (const heading of headings) {
    for (const link of heading[1].matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      if (sourceUrl(link[1]) === sourceUrl(source) && title(link[2]) === title(expectedTitle) && title(expectedTitle)) return true;
    }
  }
  return false;
}
// Check the actual component placed by public-refinements, not a loose set of URLs.
function fourPaths(html) {
  const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'home01/four.html'),'utf8');
  if(!html.includes(source))return false;
  const nodes=[];
  function visit(n) {
    if(n.tagName) nodes.push(n);
    for(const child of n.childNodes||[])visit(child);
  }
  visit(require('parse5').parse(html,{sourceCodeLocationInfo:true}));
  const attr=(n,k)=>n.attrs.find(a=>a.name===k)?.value;
  const byId=id=>nodes.filter(n=>attr(n,'id')===id);
  const canonical=nodes.filter(n=>n.tagName==='link'&&attr(n,'rel')==='canonical');
  if(canonical.length!==1||attr(canonical[0],'href')!==PAGES[0])return false;
  const ids=['coinsieme-benvenuto','four','scelte-difficili','community-editorial-title','community-foundation-title'];
  const main=byId('main-content');
  if(main.length!==1||main[0].tagName!=='main')return false;
  let previous=-1;
  for(const id of ids){
    const matches=byId(id);
    if(matches.length!==1||nodes.indexOf(matches[0])<=previous)return false;
    previous=nodes.indexOf(matches[0]);
    let n=matches[0];
    for(;n&&n!==main[0];n=n.parentNode){
      if(!n.attrs||attr(n,'hidden')!==undefined||attr(n,'aria-hidden')==='true')return false;
    }
    if(!n)return false;
  }
  const loc=byId('four')[0].sourceCodeLocation;
  return !!loc?.endTag&&html.slice(loc.startOffset,loc.endOffset)===source.trim();
}
async function fetchPublicPages(fetcher = fetchPublished) {
  const pages = [];
  for (const url of PAGES) {
    const res = await fetcher(url, {headers: {'Cache-Control': 'no-cache'}, signal: AbortSignal.timeout(30000)});
    if (!res.ok) throw new Error('Verifica sito inconclusiva: HTTP ' + res.status + ' ' + url);
    const html = await res.text();
    const visible = visibleHtml(html);
    const community=['class="community-home"','id="coinsieme-benvenuto"','id="community-editorial-title"','id="community-foundation-title"'].every(marker=>visible.includes(marker));
    const layoutPresent = ['id="updates-title"','id="projects-title"'].every(marker=>visible.includes(marker)) ||
      (community && (visible.includes('<nav class="needs" aria-labelledby="scelte">') || fourPaths(visible)));
    const dynamicHome = layoutPresent && /<meta\b[^>]*name="coinsieme-public-state"[^>]*content="[a-f0-9]{64}"/.test(visible) &&
      (visible.match(/<h1\b/gi)||[]).length===1 && /<h1 id="titolo">Di quale aiuto hai bisogno\?<\/h1>/.test(visible) &&
      ['id="main-content"',
        'href="/casa-che-si-prende-cura/"','href="/anteprima-sportello/#esplora-servizi"'].every(marker => visible.includes(marker));
    if (!html.includes('</html>') || !html.includes('COINSIEME') ||
        (url === PAGES[0] && !html.includes('CMS_RASSEGNA_SECTION_END') && !dynamicHome) ||
        (url === PAGES[1] && !html.includes('archivio'))) throw new Error('Struttura sito inattesa: ' + url);
    pages.push({url, status: res.status, html});
  }
  return pages;
}
function verifyPublication(pages, news) {
  const page = pages.find(p => inspectPage(p.html, news.url_fonte, news.titolo_editoriale));
  return {online: Boolean(page), publicUrl: page ? page.url : null};
}
function correctionFields(fields, evidence) {
  if (!evidence.online) return {stato: 'da_pubblicare', data_pubblicazione: null, url_pubblicato: null};
  return {stato: 'pubblicato', url_pubblicato: evidence.publicUrl};
}
module.exports = {PAGES, sourceUrl, title, inspectPage, fetchPublished, fetchPublicPages, verifyPublication, correctionFields};
