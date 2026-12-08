# Lumina · Calendario dell’Avvento

App web: calendario dell’Avvento, regali, compagnia, cartoline con QR.

## Contenuto

- `public/index.html` — frontend completo
- `index.html` — copia di comodo del frontend
- `server/server.js` — backend Node (nomi, presenza, Luce community)
- `server/data/names.json` — archivio nomi (dev locale)
- `server/package.json` — script di avvio locale
- `api/` — handler Vercel (names, presence, luce, health, prefs)
- `package.json` — dipendenza `@vercel/kv` per il deploy

## Avvio

```bash
cd server
PORT=3847 node server.js
```

Apri nel browser: **http://localhost:3847**

## Configurazione cartolina / QR

In `public/index.html` cerca:

```js
const SITE_URL='';
```

Imposta l’indirizzo pubblico HTTPS, ad esempio:

```js
const SITE_URL='https://tuodominio.it/';
```

Sulla cartolina scaricata compariranno QR code e indirizzo https del sito.

## API nomi

| Metodo | Path | Descrizione |
|--------|------|-------------|
| POST | `/api/names` | Registra un nome |
| GET | `/api/names/:key` | Verifica se esiste |
| DELETE | `/api/names/:key` | Libera un nome |
| GET | `/api/names` | Conteggio |
| GET | `/api/health` | Stato servizio |
| GET/POST | `/api/luce` | Totale Luce community (POST `{delta}`) |

I nomi sono unici a livello globale (normalizzati: minuscole, senza accenti).



## Vercel KV (persistenza nomi e presenza)

1. Su Vercel: **Storage → Create → KV** e collega il progetto.
2. Le env `KV_REST_API_URL` e `KV_REST_API_TOKEN` vengono create in automatico.
3. In root (o `public/`) c’è `package.json` con `@vercel/kv`.
4. Deploy: nomi unici e conteggio persone restano salvati su KV.

Senza KV configurato le API usano un fallback in memoria/file (solo per dev locale).

## Luce della community

Il totale di Luce accesa da tutti gli utenti è salvato globalmente (`/api/luce`, su Vercel via KV). Nella sezione **Luce della community** compare il contatore totale e il numero di persone.


## Notifiche

L’app usa le **Browser Notifications** (nessun server push richiesto):

- interruttore **Notifiche: sì/no** nelle impostazioni in alto
- promemoria se non hai ancora aperto la casella del giorno (1–24 dicembre)
- avviso quando la community raggiunge l’obiettivo di Luce
- al massimo una notifica al giorno per la casella; il permesso va concesso dal browser

Su iOS Safari le notifiche web richiedono l’aggiunta alla schermata Home in alcuni casi; su desktop Chrome/Firefox/Edge funzionano dopo il consenso.
