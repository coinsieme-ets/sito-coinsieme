from urllib.request import urlopen
from concurrent.futures import ThreadPoolExecutor
import subprocess,re,html
urls=["https://www.aslroma2.it/index.php/strutture-6d/centri-prelievi-6","https://www.policlinicocasilino.it/prenotazioni/","https://www.usi.it/le-sedi/borghesiana","https://www.usi.it/le-sedi/cinecitta","https://www.usi.it/le-sedi/numidio-quadrato","https://www.ematolab.com/","https://www.gazzettaufficiale.it/atto/serie_generale/caricaDettaglioAtto/originario?atto.codiceRedazionale=26A04955&atto.dataPubblicazioneGazzetta=2026-09-19","https://www.gazzettaufficiale.it/do/gazzetta/downloadPdf?dataPubblicazioneGazzetta=20260919&edizione=0&estensione=pdf&numPagina=4&numeroGazzetta=218&numeroSupplemento=0&progressivo=0&tipoSerie=SG&tipoSupplemento=GU","https://www.aslroma2.it/index.php/component/content/article/1334-servizi-on-line-cittadini-new?Itemid=1794&catid=45","https://www.aslroma2.it/attachements/j4/com_content.article/Faq-Prelievi-ematici-a-domicilio.pdf#page=1","https://www.aslroma2.it/index.php/servizi/assistenza-domiciliare-mn?id=12&view=page","https://www.ematolab.com/prelievi-a-domicilio/","https://www.ematolab.com/prenotazione-esami-online/","https://www.emmepilab.com/prelievi-a-domicilio-roma/","https://www.policlinicocasilino.it/","https://www.usi.it/le-sedi/colle-prenestino","https://www.policlinicocasilino.it/elenco-esami-di-laboratorio-regime-ssn/","https://salutelazio.it/it/servizi/referto-con-un-click","https://salutelazio.it/it/servizi/deleghe-per-l-accesso-all-fse"]
def check(u):
 try:
  with urlopen(u,timeout=30) as r:
   b=r.read()
   assert r.status==200 and r.url.startswith('https://')
   if '.pdf' in u or 'downloadPdf' in u:
    assert b.startswith(b'%PDF'),b[:40]
    if 'downloadPdf' in u:
     import fitz; t='\n'.join(page.get_text(sort=True) for page in fitz.open(stream=b,filetype='pdf'))
     for l in t.splitlines():
      if re.search('PRELIEVO DI SANGUE VENOSO|EMOCROMO:|90.27.1 |90.14.1 |90.09.2 |90.62.2 |91.49.2 |21 settembre 2026',l,re.I):print(l[:175],l[-12:])
   else:
    t=' '.join(html.unescape(re.sub('<[^>]*>',' ',b.decode(errors='ignore'))).split())
    assert len(t)>400 and 'checking your browser' not in t.lower()
   print('OK',u,len(b))
   return True
 except Exception as e:print('FAIL',u,str(e)[:100]);return False
with ThreadPoolExecutor(4) as pool:results=list(pool.map(check,urls))
assert all(results)
