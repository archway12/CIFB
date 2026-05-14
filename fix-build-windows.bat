@echo off
echo ========================================
echo Correction du problème de build Windows
echo ========================================
echo.

echo [1/3] Nettoyage du cache electron-builder...
rmdir /s /q "%LOCALAPPDATA%\electron-builder\Cache" 2>nul
echo Cache nettoyé !
echo.

echo [2/3] Nettoyage du dossier dist-electron...
rmdir /s /q dist-electron 2>nul
echo Dossier dist-electron nettoyé !
echo.

echo [3/3] Lancement du build...
call npm run electron:build:win

echo.
echo ========================================
echo Build terminé !
echo ========================================
pause
