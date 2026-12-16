@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo === Leercoach online zetten ===
echo.
if not exist "firebase.json" (
  echo FOUT: firebase.json niet gevonden in deze map.
  echo Je hebt dit bestand waarschijnlijk vanuit de zip geopend.
  echo Rechtsklik op Leercoach-klaar.zip, kies "Alles uitpakken",
  echo open de uitgepakte map "leercoach" en dubbelklik daar op deploy.bat.
  pause
  exit /b 1
)
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is nog niet geinstalleerd. Installeer de LTS-versie via https://nodejs.org
  start https://nodejs.org/
  pause
  exit /b 1
)
echo Stap 1/2: inloggen bij Firebase...
call npx -y firebase-tools@latest login
echo.
echo Stap 2/2: app online zetten...
call npx -y firebase-tools@latest deploy --only hosting,firestore:rules --project leercoach-a5649
if errorlevel 1 (
  echo.
  echo Er ging iets mis bij het online zetten. Maak een screenshot van dit venster voor Claude.
  pause
  exit /b 1
)
echo.
echo Klaar! Je app staat op https://leercoach-a5649.web.app
start https://leercoach-a5649.web.app
pause
