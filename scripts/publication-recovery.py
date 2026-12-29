"""Bounded recovery for trusted main workflows; never relax publication checks."""
import datetime,io,json,os,re,subprocess,sys,zipfile
from pathlib import Path
SYNC='350847625'
NETWORK=re.compile(r'(?:HTTP(?: Error)?[ :]+(?:429|500|502|503|504)\b|ECONNRESET|ETIMEDOUT|EAI_AGAIN|Connection reset|timed out|fetch failed|503 Service Unavailable|502 Bad Gateway)',re.I)
INTEGRITY=re.compile(r'Contenuto pubblico differente|Differenze fuori perimetro|SHA-256.*divers|Inventario.*alterat|Pacchetto Pages diverso|Selezione articoli cambiata|non autorizzat|noindex|canonical',re.I)
PHASES={
 'Run npm ci','Registra codice e dati editoriali prima della preparazione',
 'Prepara Notizie pubblica e Segnalazioni da_pubblicare',
 'Compila sito e pagine permanenti della rassegna',
 'Acquisisci il pacchetto pubblico corrente e verifica tutti i file',
 'Isola le sole differenze news sul pacchetto pubblico verificato',
 'Verifica pacchetto, base online e distribuzioni concorrenti',
 'Escludi artefatti obsoleti e richiedi ricostruzione',
 'Verifica sito pubblico e conferma i record ancora autorizzati',
 'Confronta tutti i file dopo la pubblicazione'}
def moment(value):return datetime.datetime.fromisoformat(value.replace('Z','+00:00'))
def read_job_logs(repo,job_id):
 assert re.fullmatch(r'\d+',str(job_id))
 # Capture trusted job logs without rendering terminal controls in the runner.
 command=['gh','api','repos/'+repo+'/actions/jobs/'+str(job_id)+'/logs','--allow-escape-sequences']
 data=subprocess.run(command,stdout=subprocess.PIPE,check=True,timeout=120).stdout.decode('utf-8',errors='replace')
 return re.sub(r'\x1b\[[0-?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)', '', data)
def retryable(step,logs):
 if step['name'] not in PHASES:return False
 start,end=moment(step['started_at']),moment(step['completed_at'])
 lines=[]
 for line in logs.splitlines():
  stamp=line.split(' ',1)[0]
  try:when=moment(stamp)
  except ValueError:continue
  if start<=when<=end:lines.append(line)
 text='\n'.join(lines)
 return bool(NETWORK.search(text)) and not INTEGRITY.search(text)
def trusted(run,repo):
 return run.get('head_branch')=='main' and run.get('repository',{}).get('full_name')==repo and run.get('head_repository',{}).get('full_name')==repo and run.get('event') in ('workflow_dispatch','schedule','repository_dispatch')
def inputs(origin):
 if origin['retry']>=2:raise ValueError('Limite di due recuperi automatici raggiunto')
 assert re.fullmatch(r'\d+',origin['runId']) and re.fullmatch(r'\d+',origin['root'])
 result={'safety_retry':str(origin['retry']+1),'origin_request':origin['root'],'dry_run':origin['dryRun']}
 if origin.get('recordId'):result['record_id']=origin['recordId']
 return result
def main():
 repo=os.environ['GITHUB_REPOSITORY']
 event=json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text())
 source=event['workflow_run'];run_id=str(source['id']);assert re.fullmatch(r'\d+',run_id)
 def raw(endpoint,body=None):
  command=['gh','api','repos/'+repo+'/'+endpoint]
  if body is not None:command+=['--method','POST','--input','-']
  return subprocess.run(command,input=json.dumps(body).encode() if body is not None else None,stdout=subprocess.PIPE,check=True,timeout=120).stdout
 def api(endpoint,body=None):
  value=raw(endpoint,body);return json.loads(value) if value else None
 def report(status,detail):
  result={'status':status,'sourceRun':run_id,'detail':detail}
  print(json.dumps(result,ensure_ascii=False))
  if os.environ.get('GITHUB_STEP_SUMMARY'):
   with open(os.environ['GITHUB_STEP_SUMMARY'],'a',encoding='utf-8') as f:f.write('### Recupero pubblicazione\n'+json.dumps(result,ensure_ascii=False)+'\n')
 run=api('actions/runs/'+run_id)
 if not trusted(run,repo):return report('ignored','Origine non attendibile o non main')
 active=api('actions/workflows/'+SYNC+'/runs?per_page=30')['workflow_runs']
 if any(x['status'] in ('queued','in_progress','pending','waiting') for x in active):return report('queued_existing','Sincronizzazione gia in coda o in corso')
 if str(run['workflow_id'])==SYNC:
  if run['conclusion']!='failure':return report('healthy','Nessun errore da recuperare')
  artifacts=api('actions/runs/'+run_id+'/artifacts')['artifacts']
  candidates=[a for a in artifacts if a['name']=='publication-origin' and not a['expired']]
  if len(candidates)!=1:return report('needs_attention','Provenienza mancante: nessun rilancio alla cieca')
  with zipfile.ZipFile(io.BytesIO(raw('actions/artifacts/'+str(candidates[0]['id'])+'/zip'))) as z:
   assert z.namelist()==['publication-origin.json'] and z.getinfo('publication-origin.json').file_size<16384
   origin=json.loads(z.read('publication-origin.json'))
  assert origin['runId']==run_id and origin['sha']==run['head_sha'] and origin['ref']=='refs/heads/main'
  if origin['retry']>=2:return report('needs_attention','Esauriti due recuperi; controllare il run originario '+origin['root'])
  jobs=api('actions/runs/'+run_id+'/jobs?per_page=100')['jobs']
  for job in jobs:
   failed=[s for s in job.get('steps',[]) if s.get('conclusion')=='failure']
   if not failed:continue
   logs=read_job_logs(repo,job['id'])
   if retryable(failed[0],logs):
    api('actions/workflows/sync-rassegna.yml/dispatches',{'ref':'main','inputs':inputs(origin)})
    return report('retry_accepted','Errore tecnico transitorio; controlli integrali mantenuti, tentativo '+str(origin['retry']+1))
   return report('blocked','Blocco editoriale, di integrita o errore non classificato: nessun aggiramento')
  return report('needs_attention','Errore senza passo identificabile')
 allowed={'.github/workflows/rss-candidates.yml','.github/workflows/daily-briefing-mail.yml'}
 if run.get('path') not in allowed or run['conclusion']!='success':return report('ignored','Non e un completamento cloud ammesso')
 now=datetime.datetime.now(datetime.timezone.utc)
 if active and (now-moment(active[0]['created_at'])).total_seconds()<1200:return report('recent','Sincronizzazione avviata negli ultimi 20 minuti')
 check=subprocess.run(['node','scripts/pending-news.js'],stdout=subprocess.PIPE,check=True,timeout=120)
 pending=json.loads(check.stdout)['pending']
 if not pending:return report('no_pending','Nessuna notizia completa autorizzata in attesa')
 api('actions/workflows/sync-rassegna.yml/dispatches',{'ref':'main','inputs':{'dry_run':False,'origin_request':run_id,'recovery_run':os.environ['GITHUB_RUN_ID']}})
 report('fallback_accepted','Ripresa automatica dopo processo cloud; record in attesa: '+','.join(pending))
if __name__=='__main__':main()
