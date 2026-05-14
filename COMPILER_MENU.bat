@echo off
chcp 65001 >nul
title Compilation KoboCollect Photo Downloader
color 0B

:MENU
cls
echo.
echo ╔══════════════════════════════════════════════════════════════════╗
echo ║                                                                  ║
echo ║      🚀 KOBOCOLLECT PHOTO DOWNLOADER - COMPILATION              ║
echo ║                                                                  ║
echo ║      Développé par ARCHWAY SARL                                 ║
echo ║      Version 1.0.0                                              ║
echo ║                                                                  ║
echo ╚══════════════════════════════════════════════════════════════════╝
echo.
echo.
echo    Choisissez une option :
echo.
echo    [1] 🚀 Compilation Rapide (Recommandé)
echo    [2] 🧹 Compilation Complète (avec nettoyage)
echo    [3] 🔧 Compilation Manuelle Étape par Étape
echo    [4] 📂 Ouvrir le dossier des exécutables
echo    [5] ❌ Quitter
echo.
echo.
set /p choice="    Votre choix (1-5) : "

if "%choice%"=="1" goto QUICK_BUILD
if "%choice%"=="2" goto FULL_BUILD
if "%choice%"=="3" goto MANUAL_BUILD
if "%choice%"=="4" goto OPEN_FOLDER
if "%choice%"=="5" goto END

echo.
echo    ❌ Choix invalide. Appuyez sur une touche pour continuer...
pause >nul
goto MENU


:QUICK_BUILD
cls
echo.
echo ╔══════════════════════════════════════════════════════════════════╗
echo ║   🚀 COMPILATION RAPIDE                                         ║
echo ╚══════════════════════════════════════════════════════════════════╝
echo.
echo    Cette option compile directement sans nettoyage préalable.
echo    Durée estimée : 3-5 minutes
echo.
echo    Lancement...
echo.

call npm run electron:build:win

if errorlevel 1 (
    echo.
    echo    ❌ Erreur lors de la compilation
    echo.
    echo    💡 Essayez l'option [2] Compilation Complète
    echo.
    pause
    goto MENU
)

goto BUILD_SUCCESS


:FULL_BUILD
cls
echo.
echo ╔══════════════════════════════════════════════════════════════════╗
echo ║   🧹 COMPILATION COMPLÈTE (avec nettoyage)                      ║
echo ╚══════════════════════════════════════════════════════════════════╝
echo.
echo    Cette option nettoie tous les anciens builds avant de compiler.
echo    Durée estimée : 3-5 minutes
echo.

echo    [1/4] 🧹 Nettoyage des anciens builds...
if exist "dist" rmdir /s /q "dist" 2>nul
if exist "dist-electron" rmdir /s /q "dist-electron" 2>nul
echo    ✅ Nettoyage terminé
echo.

echo    [2/4] 🔧 Compilation de l'interface React...
call npm run build
if errorlevel 1 (
    echo.
    echo    ❌ Erreur lors de la compilation React
    pause
    goto MENU
)
echo    ✅ Interface compilée
echo.

echo    [3/4] 📦 Génération de l'exécutable Windows...
call npm run electron:build:win
if errorlevel 1 (
    echo.
    echo    ❌ Erreur lors de la génération de l'exécutable
    echo.
    echo    💡 Solutions :
    echo       - Exécutez en tant qu'administrateur
    echo       - Désactivez temporairement l'antivirus
    echo       - Activez le Mode Développeur Windows
    echo.
    pause
    goto MENU
)

goto BUILD_SUCCESS


:MANUAL_BUILD
cls
echo.
echo ╔══════════════════════════════════════════════════════════════════╗
echo ║   🔧 COMPILATION MANUELLE ÉTAPE PAR ÉTAPE                       ║
echo ╚══════════════════════════════════════════════════════════════════╝
echo.

echo    [Étape 1/5] Nettoyage...
pause
if exist "dist" rmdir /s /q "dist" 2>nul
if exist "dist-electron" rmdir /s /q "dist-electron" 2>nul
echo    ✅ Terminé
echo.

echo    [Étape 2/5] Vérification de node_modules...
pause
if not exist "node_modules\" (
    echo    ⚠️  node_modules introuvable, installation...
    call npm install
)
echo    ✅ Terminé
echo.

echo    [Étape 3/5] Build Vite...
pause
call npm run build
echo    ✅ Terminé
echo.

echo    [Étape 4/5] Génération exécutable...
pause
call npm run electron:build:win
echo    ✅ Terminé
echo.

goto BUILD_SUCCESS


:BUILD_SUCCESS
cls
echo.
echo ╔══════════════════════════════════════════════════════════════════╗
echo ║                                                                  ║
echo ║   ✅ COMPILATION RÉUSSIE !                                      ║
echo ║                                                                  ║
echo ╚══════════════════════════════════════════════════════════════════╝
echo.
echo    📂 Fichiers générés dans : dist-electron\
echo.

if exist "dist-electron\" (
    echo    📦 Fichiers trouvés :
    echo.
    dir /b "dist-electron\*.exe" 2>nul
    echo.
)

echo.
echo    🎉 Votre application est prête à être distribuée !
echo.
echo    📋 Types de fichiers :
echo       • Setup.exe      → Installeur avec assistant
echo       • Portable.exe   → Version sans installation
echo.
echo.
echo    [1] 📂 Ouvrir le dossier dist-electron
echo    [2] 🔄 Retour au menu
echo    [3] ❌ Quitter
echo.
set /p next="    Votre choix (1-3) : "

if "%next%"=="1" goto OPEN_FOLDER
if "%next%"=="2" goto MENU
if "%next%"=="3" goto END

goto MENU


:OPEN_FOLDER
if exist "dist-electron\" (
    explorer "dist-electron"
) else (
    echo.
    echo    ❌ Le dossier dist-electron n'existe pas encore
    echo    Compilez d'abord l'application
    pause
)
goto MENU


:END
cls
echo.
echo    👋 Au revoir !
echo.
timeout /t 2 >nul
exit
