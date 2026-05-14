@echo off
echo ========================================
echo KoboCollect Photo Downloader - Build Windows
echo ========================================
echo.

REM Vérifier si Node.js est installé
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] Node.js n'est pas installé !
    echo Téléchargez-le depuis https://nodejs.org/
    pause
    exit /b 1
)

echo [1/4] Vérification de Node.js...
node --version
npm --version
echo.

echo [2/4] Installation des dépendances...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] Installation des dépendances échouée !
    pause
    exit /b 1
)
echo.

echo [3/4] Build du frontend avec Vite...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] Build Vite échoué !
    pause
    exit /b 1
)
echo.

echo [4/4] Génération de l'exécutable Windows...
call npm run electron:build:win
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] Build Electron échoué !
    pause
    exit /b 1
)
echo.

echo ========================================
echo ✅ BUILD RÉUSSI !
echo ========================================
echo.
echo Les exécutables sont disponibles dans le dossier dist-electron/
echo.
echo Fichiers générés :
echo - KoboCollect Photo Downloader Setup 1.0.0.exe (Installeur)
echo - KoboCollect Photo Downloader 1.0.0.exe (Portable)
echo.
pause
