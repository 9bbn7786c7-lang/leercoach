# Leercoach

AI-taalcoach (Frans, Spaans, Duits) voor de gebruiker en een vriend. React + Vite PWA, Firebase (Auth, Firestore, AI Logic met Gemini, App Check via reCAPTCHA Enterprise). Firebase-project: `leercoach-a5649`, live op https://leercoach-a5649.web.app (Spark-plan, gratis: nooit iets toevoegen dat Blaze/betaling vereist, zoals Cloud Functions).

## Online zetten
Push naar `main` = automatisch online via `.github/workflows/deploy.yml` (secret `FIREBASE_SERVICE_ACCOUNT_LEERCOACH_A5649`). Controleer daarna of de workflow-run groen is.

## Afspraken
- UI-tekst in het Nederlands (Vlaams), de gebruiker praat Nederlands.
- Firebase-config staat in `.env.production` (publieke waarden, mag in git).
- Firestore-regels in `firestore.rules` (worden niet door de workflow gedeployd; publiceer wijzigingen via de Firebase-console).
- AI Logic: authenticated-users mode staat aan. App Check voor AI Logic staat op monitoring en wordt automatisch afgedwongen op 21 jan 2027.
