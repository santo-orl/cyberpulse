# CyberPulse v0.3
Piattaforma di Cyber Threat Intelligence personale — struttura statica a costo iniziale zero.

## Prova locale
Apri public/demo.html per il prototipo con dati esplicitamente fittizi. Apri public/index.html per la modalità ufficiale (vuota fino al primo aggiornamento). Per aggiornare:
```bash
python scripts/update_data.py
python scripts/update_news.py
python -m http.server 8000 --directory public
```
Visita http://localhost:8000. È necessario Python 3.10+ e accesso Internet alle fonti; nessuna dipendenza pip.

## Fonti
- NVD: https://nvd.nist.gov/developers/vulnerabilities — CVE pubblicate negli ultimi 14 giorni, non l'intero NVD. CVSS primario quando disponibile. Il prodotto include dati NVD ma non è approvato o certificato da NVD.
- CISA: https://www.cisa.gov/known-exploited-vulnerabilities-catalog — intero catalogo KEV, unito alle CVE NVD per identificatore. I record storici KEV possono non avere CVSS o data NVD.
- FIRST: https://www.first.org/epss/data — CSV giornaliero, join per CVE. EPSS stima la probabilità di sfruttamento nei prossimi 30 giorni. Valore mancante distinto da 0.
- CVSS indica severità, non rischio del singolo ente. Presenza KEV indica sfruttamento noto, assenza non prova il contrario. Priorità ordinata per KEV, criticità, EPSS >= 50%, alta severità e restanti record, con EPSS e CVSS come criteri di spareggio. Soglia 50% scelta editoriale, non standard ufficiale.

L'aggiornamento è atomico: se una fonte fallisce, il file precedente non viene sovrascritto. La data dello snapshot resta visibile. Lo script può utilizzare una chiave NVD facoltativa via NVD_API_KEY (non inserire mai chiavi nel codice).

## Threat News e Focus Italia
- Threat News: titoli, date e URL originali di BleepingComputer e SANS Internet Storm Center.
- Focus Italia: feed RSS CSIRT Italia / ACN e collegamento diretto alla pagina ufficiale Alert e Bollettini.
- Il workflow **Update CyberPulse news** si avvia ogni quattro ore, al primo caricamento del workflow, e manualmente. Se un feed non risponde, conserva gli ultimi risultati; il catalogo CVE è indipendente.
- Daily Briefing: riepilogo automatico di CVE, notizie e avvisi; non utilizza IA e non è un bollettino di rischio aziendale.

## Pubblicazione
1. Crea un repository GitHub pubblico e carica questa cartella mantenendo .github/workflows/update.yml.
2. Abilita GitHub Actions, autorizza il workflow a scrivere nel repository, esegui manualmente Update CyberPulse data e verifica il risultato. La schedulazione è giornaliera alle 05:17 UTC; i job possono partire in ritardo. GitHub può disabilitare le schedulazioni di repository pubblici inattivi da 60 giorni.
3. Collega il repository a Cloudflare Pages oppure a Vercel (Hobby solo per progetti personali non commerciali). Configura framework "None", directory output public, nessun build command. Verifica che i nuovi commit avviino il deploy.
4. Per la prima versione non servono FastAPI, Supabase né Next.js: lo snapshot statico è sufficiente. In futuro si può migrare senza cambiare la pipeline di acquisizione.
5. Verifica quote e condizioni dei servizi prima di attivare una versione commerciale.

## Test
```bash
python -m unittest discover -s tests -v
node --check public/app.js
node tests/test_ui.js
```
I test usano esclusivamente fixture sintetiche; nessuna fixture viene pubblicata in modalità ufficiale. La versione distribuita parte senza dati reali se il primo download non è stato eseguito.

## In lavorazione
Traduzione delle descrizioni; account/watchlist sincronizzati e Supabase opzionali. Daily Briefing calcolato da dati strutturati, senza costi AI. Watchlist salvata nel browser; indicizzazione completa e cronologia persistente non sono ancora implementate.
