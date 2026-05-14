@echo off
echo ================================================================================
echo ARCHWAY SARL - Générateur de Clés de Licence
echo KoboCollect Photo Downloader
echo ================================================================================
echo.
echo Génération des clés de licence en cours...
echo.

cd /d "%~dp0"

node electron/generate-licenses.cjs

echo.
echo ================================================================================
echo Terminé ! Les licences ont été sauvegardées dans LICENSE_KEYS.json
echo ================================================================================
echo.
pause
