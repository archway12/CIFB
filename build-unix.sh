#!/bin/bash

echo "========================================"
echo "KoboCollect Photo Downloader - Build"
echo "========================================"
echo ""

# Vérifier si Node.js est installé
if ! command -v node &> /dev/null; then
    echo "❌ [ERREUR] Node.js n'est pas installé !"
    echo "Téléchargez-le depuis https://nodejs.org/"
    exit 1
fi

echo "[1/4] Vérification de Node.js..."
node --version
npm --version
echo ""

echo "[2/4] Installation des dépendances..."
npm install
if [ $? -ne 0 ]; then
    echo "❌ [ERREUR] Installation des dépendances échouée !"
    exit 1
fi
echo ""

echo "[3/4] Build du frontend avec Vite..."
npm run build
if [ $? -ne 0 ]; then
    echo "❌ [ERREUR] Build Vite échoué !"
    exit 1
fi
echo ""

# Détecter le système d'exploitation
OS_TYPE=$(uname)

if [ "$OS_TYPE" = "Darwin" ]; then
    echo "[4/4] Génération de l'exécutable macOS..."
    npm run electron:build:mac
    BUILD_TYPE="macOS"
    GENERATED_FILES="- KoboCollect Photo Downloader-1.0.0.dmg\n- KoboCollect Photo Downloader-1.0.0-mac.zip"
elif [ "$OS_TYPE" = "Linux" ]; then
    echo "[4/4] Génération de l'exécutable Linux..."
    npm run electron:build:linux
    BUILD_TYPE="Linux"
    GENERATED_FILES="- KoboCollect Photo Downloader-1.0.0.AppImage\n- kobo-photo-downloader_1.0.0_amd64.deb"
else
    echo "❌ [ERREUR] Système d'exploitation non supporté : $OS_TYPE"
    exit 1
fi

if [ $? -ne 0 ]; then
    echo "❌ [ERREUR] Build Electron échoué !"
    exit 1
fi
echo ""

echo "========================================"
echo "✅ BUILD RÉUSSI !"
echo "========================================"
echo ""
echo "Les exécutables sont disponibles dans le dossier dist-electron/"
echo ""
echo "Fichiers générés ($BUILD_TYPE) :"
echo -e "$GENERATED_FILES"
echo ""
