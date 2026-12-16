# Portale ospiti — Podere Altafonte

Portale web per una struttura ricettiva, realizzato per la task finale JESAP.
Gli ospiti fanno il **pre check-in online** prima di arrivare e consultano la **guida della struttura**.
Il gestore, da un'**area riservata**, vede gli arrivi e gestisce le richieste di servizi extra.

> "Podere Altafonte" è una struttura d'esempio: indirizzo, telefono e Wi-Fi mostrati nel portale sono dati dimostrativi.

**Portale online:** https://marco04giovagnoni-rgb.github.io/Task_finale/
**Backend (API):** https://task-finale.vercel.app/api/status

---

## Indice

1. [Cosa fa il portale](#cosa-fa-il-portale)
2. [Come è fatto](#come-è-fatto)
3. [File della repository](#file-della-repository)
4. [API del backend](#api-del-backend)
5. [Database](#database)
6. [Avviare il progetto in locale](#avviare-il-progetto-in-locale)
7. [Pubblicazione online](#pubblicazione-online)
8. [Scelte di progetto](#scelte-di-progetto)
9. [Limiti noti e lavori da fare](#limiti-noti-e-lavori-da-fare)
10. [Cronologia del progetto](#cronologia-del-progetto)

---

## Cosa fa il portale

### Per l'ospite

**Pre check-in in tre passaggi**
1. **Soggiorno:** date di arrivo e partenza, numero di ospiti (da 1 a 10), fascia oraria di arrivo, email del referente, canale di prenotazione e mezzo di trasporto.
2. **Ospiti:** per ogni persona nome, cognome, sesso, data e luogo di nascita, cittadinanza e residenza. Solo per il referente (il primo ospite) si chiedono anche i dati del documento d'identità. Sono i dati che la struttura deve comunicare alla Questura per legge.
3. **Conferma:** riepilogo modificabile e consenso al trattamento dei dati (obbligatorio).

Altre funzioni del pre check-in:
- **Bozza automatica:** se l'ospite si interrompe, ritrova i dati sullo stesso dispositivo.
- **Controlli:** ogni campo viene verificato e gli errori sono elencati con un link al campo da correggere.
- **Riferimento:** dopo l'invio l'ospite riceve il codice della prenotazione.

**Guida ospite**
- Wi-Fi, orari, indicazioni per arrivare, contatti.
- **Concierge:** domande frequenti con risposte immediate (risposte già scritte nella pagina, nessuna intelligenza artificiale).
- **Servizi extra** prenotabili inserendo il riferimento della prenotazione: colazione, late check-out, degustazione di olio, transfer.

### Per il gestore

- **Accesso protetto** con username e password (login reale sul backend, sessione di 2 ore).
- **Arrivi:** elenco dei pre check-in ricevuti con tutti i dati degli ospiti.
- **Richieste extra:** elenco delle richieste, con la possibilità di segnarle come *Confermata* o *Da confermare*.
- **Esportazione CSV** del riepilogo ospiti, apribile con Excel.

---

## Come è fatto

```
 Browser dell'ospite / del gestore
              │
              ▼
 ┌──────────────────────────────┐
 │  FRONTEND                    │   GitHub Pages
 │  portale-ospiti_v2.html      │   marco04giovagnoni-rgb.github.io/Task_finale/
 └──────────────┬───────────────┘
                │  richieste HTTP con dati in JSON (fetch)
                ▼
 ┌──────────────────────────────┐
 │  BACKEND                     │   Vercel
 │  Node.js + Express (src/)    │   task-finale.vercel.app
 └──────────────┬───────────────┘
                │  SQL
                ▼
 ┌──────────────────────────────┐
 │  DATABASE                    │   Neon
 │  PostgreSQL                  │
 └──────────────────────────────┘
```

| Parte | Tecnologie |
|---|---|
| Frontend | Un unico file HTML con CSS e JavaScript, senza framework. Font Jost e Italiana incorporati nel file. |
| Backend | Node.js, Express 5, `pg` (PostgreSQL), `bcrypt` (password), `jsonwebtoken` (login), `cors`, `dotenv`, `i18n-iso-countries` (codici dei Paesi). |
| Database | PostgreSQL su Neon. |
| Hosting | GitHub Pages per il frontend, Vercel per il backend. |

---

## File della repository

```
Task_finale/
├── index.html                  Rimanda automaticamente al portale (link corto)
├── portale-ospiti_v2.html      IL PORTALE: frontend attuale, collegato al backend
├── portale-ospiti.html         Prima versione del prototipo (archivio, non più usata)
├── package.json                Dipendenze e comando di avvio del backend
├── package-lock.json           Versioni esatte delle dipendenze (generato da npm)
├── scripts/
│   └── create-admin.js         Crea l'utente gestore nel database
└── src/
    ├── server.js               Avvio del server, CORS, collegamento delle rotte
    ├── db.js                   Connessione al database Neon
    ├── countries.js            Converte i nomi dei Paesi in codici ISO (es. Italia → IT)
    ├── middleware/
    │   └── auth.js             Controlla il token di accesso del gestore
    └── routes/
        ├── auth.js             Login del gestore
        ├── bookings.js         Salvataggio e lettura dei pre check-in
        ├── service-requests.js Richieste di servizi extra degli ospiti
        └── admin.js            Dati per l'area gestore (protetti da login)
```

### In dettaglio

- **`index.html`** — pagina minima che porta subito a `portale-ospiti_v2.html`. Serve perché GitHub Pages apre `index.html` quando si visita l'indirizzo base del sito. Così funzionano sia il link corto sia quello completo.
- **`portale-ospiti_v2.html`** — tutto il frontend: pre check-in, guida ospite, area gestore. L'indirizzo del backend è nella costante `API_BASE`, all'inizio dello script.
- **`portale-ospiti.html`** — primo prototipo, che salvava i dati solo nel browser. Resta come archivio.
- **`src/server.js`** — crea l'app Express, accetta richieste solo dagli indirizzi autorizzati (CORS), collega le rotte ed espone due endpoint di controllo. Esporta l'app per Vercel; in locale la avvia sulla porta 3000.
- **`src/db.js`** — crea il collegamento al database usando la variabile `DATABASE_URL`.
- **`src/countries.js`** — il portale usa nomi italiani ("Germania"), il database codici ISO ("DE"). Questo file fa la conversione e gestisce i casi particolari, come il Kosovo (`XK`).
- **`src/middleware/auth.js`** — blocca le richieste all'area gestore che non hanno un token valido.
- **`src/routes/*.js`** — la logica di ogni gruppo di API (vedi sotto).
- **`scripts/create-admin.js`** — chiede username e password da terminale e salva il gestore nel database con la password cifrata (bcrypt). La password deve avere almeno 12 caratteri.

---

## API del backend

Tutte le risposte sono in JSON.

| Metodo | Indirizzo | A cosa serve | Login |
|---|---|---|---|
| `GET` | `/api/status` | Controlla che il backend sia acceso | No |
| `GET` | `/api/db-status` | Controlla il collegamento al database | No |
| `POST` | `/api/bookings` | Salva un pre check-in | No |
| `GET` | `/api/bookings/:id` | Legge date e riferimento di una prenotazione | No |
| `GET` | `/api/bookings/:id/requests` | Richieste extra di una prenotazione | No |
| `POST` | `/api/bookings/:id/requests` | Crea una richiesta extra | No |
| `POST` | `/api/auth/login` | Login del gestore, restituisce un token | No |
| `GET` | `/api/admin/bookings` | Tutti i pre check-in con gli ospiti | **Sì** |
| `GET` | `/api/admin/requests` | Tutte le richieste extra | **Sì** |
| `PATCH` | `/api/admin/requests/:id` | Cambia lo stato di una richiesta | **Sì** |

Le rotte con login richiedono l'intestazione `Authorization: Bearer <token>`, con il token restituito da `/api/auth/login`.

### Esempio: invio di un pre check-in

`POST /api/bookings`

```json
{
  "email": "ospite@example.com",
  "arrivalDate": "2027-06-10",
  "departureDate": "2027-06-15",
  "arrivalTime": null,
  "arrivalWindow": "17:00–19:00",
  "bookingChannel": "Booking.com",
  "transport": "Auto",
  "consent": true,
  "guests": [
    {
      "firstName": "Mario",
      "lastName": "Rossi",
      "birthDate": "1995-04-20",
      "gender": "M",
      "birthCountry": "Italia",
      "birthCity": "Roma",
      "birthProvince": "RM",
      "citizenship": "Italia",
      "residenceCountry": "Italia",
      "residenceCity": "Roma",
      "residenceProvince": "RM",
      "isReferent": true,
      "document": {
        "type": "Carta d'identità",
        "number": "AB123456",
        "issueCountry": "Italia",
        "issueCity": "Roma",
        "issueProvince": "RM"
      }
    }
  ]
}
```

Il backend controlla i dati prima di salvarli:
- `consent` deve essere `true`;
- la partenza deve essere dopo l'arrivo;
- gli ospiti devono essere da 1 a 10 e il primo deve essere l'unico referente;
- per l'Italia comune e provincia sono obbligatori;
- il documento è obbligatorio per il referente e non è ammesso per gli altri ospiti.

Se tutto va bene salva prenotazione, ospiti e documento **in un'unica transazione** (o tutto o niente) e risponde `201` con l'`id` della prenotazione. Se un dato non va bene risponde `400` con un messaggio che spiega il problema.

---

## Database

PostgreSQL su Neon, con cinque tabelle. Le colonne qui sotto sono ricostruite dalle query del backend.

| Tabella | Contenuto | Colonne principali |
|---|---|---|
| `bookings` | Un pre check-in | `id` (UUID), `email`, `arrival_date`, `departure_date`, `arrival_time`, `arrival_window`, `booking_channel`, `transport`, `consent`, `created_at` |
| `guests` | Gli ospiti di una prenotazione | `id`, `booking_id`, `first_name`, `last_name`, `birth_date`, `gender`, `birth_country`, `birth_city`, `birth_province`, `citizenship`, `residence_country`, `residence_city`, `residence_province`, `is_referent` |
| `guest_documents` | Documento del referente | `guest_id`, `document_type`, `document_number`, `issue_country`, `issue_city`, `issue_province` |
| `service_requests` | Richieste di servizi extra | `id` (UUID), `booking_id`, `requester_name`, `service_name`, `requested_date`, `notes`, `status`, `created_at` |
| `users` | Account del gestore | `id`, `username`, `password_hash` |

I Paesi sono salvati come codici ISO a due lettere (`IT`, `DE`, …).

---

## Avviare il progetto in locale

**Serve:** [Node.js](https://nodejs.org) 18 o più recente e un database PostgreSQL (per esempio un progetto Neon gratuito).

1. Scarica la repository e installa le dipendenze:
   ```bash
   git clone https://github.com/marco04giovagnoni-rgb/Task_finale.git
   cd Task_finale
   npm install
   ```
2. Crea nella cartella principale un file `.env` con:
   ```
   DATABASE_URL=postgresql://utente:password@host.neon.tech/nome_db?sslmode=require
   JWT_SECRET=una-frase-lunga-e-segreta
   ```
   Il file `.env` contiene password: **non va mai caricato su GitHub**.
3. Crea il gestore:
   ```bash
   node scripts/create-admin.js
   ```
4. Avvia il backend:
   ```bash
   npm start
   ```
   Il server risponde su `http://localhost:3000`. Prova `http://localhost:3000/api/status`.
5. Per usare il portale con il backend locale, metti `const API_BASE='http://localhost:3000'` in `portale-ospiti_v2.html` e apri il file con un piccolo server (per esempio Live Server di VS Code, sulla porta 5500, già autorizzata nel CORS).

---

## Pubblicazione online

- **Frontend — GitHub Pages:** pubblica i file del ramo `main`. Ogni commit genera un nuovo *deployment* visibile in *Settings → Pages* e nella sezione *Deployments* della repository. Dopo 1–2 minuti la modifica è online.
- **Backend — Vercel:** usa l'app esportata da `src/server.js`. Nelle impostazioni del progetto Vercel vanno inserite le variabili `DATABASE_URL` e `JWT_SECRET`.
- **CORS:** il backend accetta richieste solo da `https://marco04giovagnoni-rgb.github.io` e da `http://127.0.0.1:5500` (sviluppo locale). Un nuovo indirizzo del frontend va aggiunto in `allowedOrigins` dentro `src/server.js`.

---

## Scelte di progetto

- **Un solo file per il frontend:** si apre ovunque senza installare niente e si pubblica facilmente su GitHub Pages.
- **Design:** stile editoriale minimale, con toni neutri, titoli leggeri e etichette in maiuscoletto. L'obiettivo è un aspetto pulito e professionale, non da modello già visto.
- **Pensato per il telefono:** molti ospiti compilano dal cellulare. Per questo ci sono i pulsanti − e + per il numero di ospiti, campi grandi e la barra dei pulsanti sempre raggiungibile.
- **Accessibilità:** etichette su ogni campo, messaggi di errore letti dagli screen reader, navigazione da tastiera.
- **Avviso senza JavaScript:** se il file viene aperto in un'anteprima che non esegue script (per esempio WhatsApp o Google Drive), compare un avviso che invita ad aprirlo nel browser.
- **Fascia oraria invece dell'orario preciso:** all'ospite si chiede una fascia ("17:00–19:00"), salvata in `arrival_window`. L'orario preciso (`arrival_time`) resta vuoto.
- **Sicurezza:**
  - password del gestore cifrate con bcrypt;
  - token di accesso con scadenza di 2 ore;
  - query SQL parametrizzate, contro l'SQL injection;
  - controllo dei dati anche sul server, non solo nel browser.

---

## Limiti noti e lavori da fare

- [ ] **Paesi non riconosciuti dal backend:** Stati Uniti, Repubblica Ceca, Moldova, Bahrein e Panama hanno nella libreria un nome diverso da quello del menu, per esempio "Stati Uniti d'America" o "Moldavia". Chi li sceglie riceve un errore. Vanno aggiunti in `src/countries.js`.
- [ ] **"Altro Stato"** compare nel menu, ma il backend lo rifiuta. Va tolto o sostituito con un campo libero.
- [ ] **Schema del database:** manca un file `.sql` per ricreare le tabelle. Servono anche `.env.example` e `.gitignore` (`node_modules`, `.env`).
- [ ] **Testi della demo:** la pagina di login mostra ancora le vecchie credenziali demo, che non funzionano più.
- [ ] **"Elimina dati"** nell'area gestore cancella solo i dati salvati nel browser, non quelli nel database.
- [ ] **Usabilità:** per i servizi extra l'ospite deve digitare un riferimento lungo (UUID). Gli errori di invio compaiono in un avviso che sparisce dopo 4 secondi.

---

## Cronologia del progetto

1. **Prototipo:** prima versione del portale con i dati salvati solo nel browser (`portale-ospiti.html`).
2. **Revisione del design:** analisi dell'interfaccia e tre redesign successivi, fino allo stile editoriale minimale attuale.
3. **Ottimizzazione per telefono:** selettore degli ospiti, spaziature, avviso per le anteprime senza JavaScript, funzione "Elimina dati".
4. **Consenso privacy:** il valore della casella privacy viene inviato come booleano (`consent`).
5. **Backend e database:** API in Node.js + Express e database PostgreSQL su Neon. Il frontend è stato collegato al backend per pre check-in, login del gestore, arrivi e servizi extra.
6. **Pubblicazione:** backend su Vercel, frontend su GitHub Pages, con `index.html` per il link corto.

### Team

| Chi (GitHub) | Contributo principale |
|---|---|
| [marco04giovagnoni-rgb](https://github.com/marco04giovagnoni-rgb) | Frontend e design del portale, pubblicazione su GitHub Pages |
| [MichCima](https://github.com/MichCima) | Backend, database e collegamento del frontend alle API, deploy su Vercel |
