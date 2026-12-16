#!/bin/bash
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Installeer eerst Node.js via https://nodejs.org"; open https://nodejs.org; exit 1; }
npx -y firebase-tools@latest login
npx -y firebase-tools@latest deploy --only hosting,firestore:rules --project leercoach-a5649
open https://leercoach-a5649.web.app
