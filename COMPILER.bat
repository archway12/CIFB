@echo off
chcp 65001 >nul
echo ╔══════════════════════════════════════════════════════════════╗
echo ║   🚀 Compilation de KoboCollect Photo Downloader           ║
echo ║   Développé par ARCHWAY SARL                                ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.
echo ⏳ Préparation de la compilation...
echo.

REM Vérifier si node_modules existe
if not exist "node_modules\" (
    echo ❌ Erreur: Dossier node_modules introuvable
    echo 📦 Veuillez d'abord exécuter: npm install
    pause
    exit /b 1
)

echo [Étape 1/5] 🧹 Nettoyage des anciens builds...
if exist "dist" rmdir /s /q "dist" 2>nul
if exist "dist-electron" rmdir /s /q "dist-electron" 2>nul
echo ✅ Nettoyage terminé
echo.

echo [Étape 2/5] 🔧 Compilation de l'interface React avec Vite...
call npm run build
if errorlevel 1 (
    echo.
    echo ❌ Erreur lors de la compilation Vite
    pause
    exit /b 1
)
echo ✅ Interface compilée avec succès
echo.

echo [Étape 3/5] 📦 Vérification de la structure...
if not exist "dist\index.html" (
    echo ❌ Erreur: dist/index.html introuvable
    pause
    exit /b 1
)
echo ✅ Structure validée
echo.

echo [Étape 4/5] 🏗️ Génération de l'exécutable Windows...
echo    ⚙️  Création de l'installeur NSIS...
echo    ⚙️  Création de la version portable...
call npm run electron:build:win
if errorlevel 1 (
    echo.
    echo ❌ Erreur lors de la génération de l'exécutable
    echo.
    echo 💡 Solutions possibles:
    echo    1. Exécutez cette commande en tant qu'administrateur
    echo    2. Désactivez temporairement l'antivirus
    echo    3. Vérifiez que le dossier n'est pas ouvert dans un autre programme
    pause
    exit /b 1
)
echo.

echo [Étape 5/5] ✅ Vérification des fichiers générés...
if exist "dist-electron\*.exe" (
    echo.
    echo ╔══════════════════════════════════════════════════════════════╗
    echo ║   ✅ COMPILATION RÉUSSIE !                                  ║
    echo ╚══════════════════════════════════════════════════════════════╝
    echo.
    echo 📂 Fichiers générés dans le dossier: dist-electron\
    echo.
    dir /b "dist-electron\*.exe"
    echo.
    echo 📦 Types de fichiers créés:
    echo    • Installeur NSIS (Setup.exe) - Installation classique
    echo    • Version portable (.exe) - Exécution sans installation
    echo.
    echo 🎉 Votre application est prête à être distribuée !
    echo.
    echo 📋 Prochaines étapes:
    echo    1. Testez l'installeur sur une machine propre
    echo    2. Testez la version portable
    echo    3. Distribuez les fichiers à vos utilisateurs
    echo.
) else (
    echo.
    echo ⚠️  Avertissement: Aucun fichier .exe trouvé
    echo    Vérifiez les logs ci-dessus pour plus de détails
    echo.
)

echo.
echo Appuyez sur une touche pour ouvrir le dossier dist-electron...
pause >nul
explorer "dist-electron"
