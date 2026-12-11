# Pubblicazione news da Airtable

La tabella Notizie della base appPqa952bdRrQJNI usa `pubblica` come
autorizzazione, non come prova di pubblicazione. Il workflow
`sync-rassegna.yml` seleziona i record autorizzati con data non futura nel
fuso Europe/Rome. Duplicati, metadati insufficienti e titoli di errore
restano esclusi e vengono segnalati negli artifact.

## Cadenza e controllo

GitHub Actions richiede una verifica ai minuti 07, 22, 37 e 52 di ogni ora
UTC, circa ogni 15 minuti. Il provider puo ritardare o saltare eventi:
non esiste una garanzia di consegna entro 15 minuti. Il cambio di stato
in Airtable non genera da solo una chiamata a GitHub.

Controllare Actions > Sincronizzazione Rassegna News da Airtable:
`publication-verification` contiene i risultati e il confronto degli
inventari; il riepilogo del run mostra i blocchi. Un run senza nuove
notizie non avvia il deploy. Dopo la verifica online, il record passa a
`pubblicata`. Gli errori falliscono il run; le email GitHub dipendono
dalle preferenze notifiche del destinatario, non sono nuove email
automatiche predisposte da questo intervento.

L'11 dicembre 2026 risultava un ultimo evento pianificato alle 04:34 UTC
(05:34 italiane), riuscito, e nessun evento successivo nei run visibili.
Il workflow era attivo e il cron era presente: non risultava un errore
di accesso Airtable in quel run. La causa interna di mancata emissione
degli eventi non e dimostrabile dai log del repository.

## Isolamento dei rilasci

La generazione ordinaria resta sottoposta a tutti i test esistenti.
Prima del deploy viene acquisito l'artefatto dell'ultimo deployment
Pages riuscito e vengono confrontati tutti i suoi file con il sito
pubblico. Il candidato preserva quei byte, salvo:

- elenco news e firma editoriale nella homepage;
- inserimento o aggiornamento delle sole card news autorizzate in rassegna;
- relative pagine permanenti e nuove immagini effettivamente richieste.

Articoli, Sportello, Casa, privacy, immagini storiche e resto della home
non sono sostituiti dall'output della build. Un cambio della selezione
degli articoli che non sia gia rappresentato nella home corrente blocca
il rilascio mirato e richiede il rilascio editoriale completo.

Il pacchetto caricato viene scaricato e ricontrollato prima del deploy;
si rileggono base online, deployment corrente, main e dati Airtable.
Un cambio concorrente interrompe o richiede ricostruzione, mai un force.
I vecchi rilasci isolati restano vincolati alle proprie basi: dopo un
nuovo deploy le loro guardie devono rifiutare i pacchetti storici.

Il nuovo artefatto Pages si conserva per 90 giorni. Se l'artefatto
corrente e scaduto, il workflow si ferma: non ricostruisce una base
presunta e non ripubblica contenuti vecchi.

## Collaudo e ripristino

Avvio manuale con `dry_run=true`: stessi test, stessa acquisizione della
base, stessa verifica pacchetto; nessun deploy. Per pubblicare usare
`dry_run=false` oppure attendere un evento pianificato.

Prima di un ripristino verificare l'ultimo deployment e conservare
l'artefatto esatto e SHA-256. Non ridistribuire un vecchio ZIP sopra
notizie piu recenti. In caso di errore lasciare il record in attesa,
correggere il blocco e ricostruire dalla nuova base verificata.
