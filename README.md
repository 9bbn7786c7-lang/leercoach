# Leercoach

Een AI-taalcoach voor op je gsm. Je leert Frans, Spaans of Duits in sessies van 5 minuten: je leest een korte tekst over het lichaam of mindset, praat er daarna met de AI over en krijgt je fouten verbeterd. Die fouten komen terug in een herhaalronde, en met je vriend vergelijk je jullie streaks.

Gebouwd met React + Vite (PWA), Firebase Auth, Firestore en Gemini via Firebase AI Logic. Alles draait op het gratis Spark-plan.

## Wat er in de app zit

- **Login** met e-mail/wachtwoord of Google
- **Taalkeuze** (Frans, Spaans, Duits) en een **instaptest** die je niveau bepaalt (A1–B2)
- **Sessie**: een tekst op jouw niveau + gesprek van 4 beurten met correcties
- **Foutengeheugen**: elke fout wordt per persoon en per taal bewaard
- **Herhaalronde**: oefen je fouten opnieuw, zonder AI. Na 3 keer juist is een fout gekend
- **Vrienden**: deel je code, en jullie zien elkaars streak en voortgang (nooit elkaars fouten)
- **Instellingen**: taal wisselen, niveau aanpassen, naam, uitloggen

## Eenmalig instellen (± 15 minuten)

### 1. Firebase-project maken

1. Ga naar <https://console.firebase.google.com> en klik **Project maken**. Google Analytics heb je niet nodig.
2. Laat het project op het **Spark-plan** (gratis). **Koppel nooit een kredietkaart of factuuraccount**, dan kan het ook nooit iets kosten.

### 2. Web-app toevoegen

1. Klik in je project op het **</>**-icoon (web-app toevoegen) en geef een naam, bv. `leercoach`.
2. Je krijgt een `firebaseConfig` met waarden zoals `apiKey`, `projectId` enz.
3. Kopieer in de projectmap `.env.example` naar `.env` en open het:

   ```bash
   cp .env.example .env
   code .env
   ```

4. Vul de waarden uit `firebaseConfig` in.

### 3. Inloggen aanzetten

**Build → Authentication → Aan de slag** en schakel in:

- **E-mailadres/wachtwoord**
- **Google**

### 4. Database maken

**Build → Firestore Database → Database maken**, kies regio `europe-west1` (België) en start in **productiemodus**. De regels uit `firestore.rules` zet je in stap 7 online.

### 5. AI aanzetten

**AI Services → AI Logic → Get started** en kies **Gemini Developer API**. Dat is de gratis laag.

### 6. Lokaal testen

```bash
npm install
npm run dev
```

Open <http://localhost:5173>, maak een account en doe de instaptest.

### 7. Online zetten

```bash
npm install -g firebase-tools
firebase login
firebase use --add        # kies je project
npm run build
firebase deploy
```

Je app staat dan op `https://<jouw-project-id>.web.app`. Open die link op je gsm en kies **Zet op beginscherm** (iPhone: deelknop in Safari; Android: menu in Chrome).

### 8. Afsluiten voor anderen (aanrader)

Als jij en je vriend allebei een account hebben: **Authentication → Settings → User actions** en zet **Enable create (sign-up)** uit. Dan kan niemand anders nog een account maken en jullie AI-limiet opgebruiken.

## Als iets niet werkt

| Probleem | Oplossing |
| --- | --- |
| Scherm "Bijna klaar" | `.env` ontbreekt of is niet volledig. Na het aanpassen `npm run dev` opnieuw starten. |
| "De AI reageert niet" | Check of AI Logic aanstaat (stap 5). De app probeert zelf een paar gratis Flash-modellen. Werkt geen enkel, zoek in [Google AI Studio](https://aistudio.google.com) een gratis model op en zet de naam in `.env` als `VITE_GEMINI_MODEL=...`. |
| "De gratis AI-limiet is even bereikt" | Wacht een minuutje. De herhaalronde werkt altijd, ook zonder AI. |
| Google-login werkt niet online | **Authentication → Settings → Authorized domains**: je `.web.app`-domein moet erin staan (staat er normaal standaard in). |
| "Missing or insufficient permissions" | De Firestore-regels zijn nog niet online: `firebase deploy --only firestore:rules`. |

**Privacy:** Google mag gesprekken uit de gratis Gemini-laag gebruiken om zijn modellen te verbeteren. Typ dus geen persoonlijke gegevens in de chat.

## Code-overzicht

```
src/
  firebase.js        Firebase-koppeling (leest .env)
  ai.js              Alle AI-prompts: instaptest, tekst maken, gesprek
  db.js              Firestore: profiel, streak, fouten, vrienden
  languages.js       Talen, niveaus en onderwerpen (lichaam + mindset)
  screens/           Login, Onboarding, Home, Session, Review, Friends, Settings
firestore.rules      Wie wat mag lezen en schrijven
firebase.json        Hosting + regels
```

Onderwerpen toevoegen of aanpassen doe je in `src/languages.js` (lijst `TOPICS`). Het aantal beurten per gesprek staat bovenaan `src/screens/Session.jsx` (`TURNS`).

## Data in Firestore

- `users/{uid}`: naam, actieve taal, per taal niveau/sessies/woorden, streak, vrienden. Leesbaar voor ingelogde gebruikers (zo ziet je vriend je voortgang), alleen jij schrijft.
- `users/{uid}/mistakes/{id}`: je fouten, met taal, correctie, uitleg en tellers. Alleen voor jou.
- `users/{uid}/sessions/{id}`: je sessies. Alleen voor jou.
