#!/bin/bash

# Couleurs pour l'affichage
BLUE='\033[0;34m'
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║   🚀 Compilation de KoboCollect Photo Downloader           ║"
echo "║   Développé par ARCHWAY SARL                                ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

# Vérifier si node_modules existe
if [ ! -d "node_modules" ]; then
    echo -e "${RED}❌ Erreur: Dossier node_modules introuvable${NC}"
    echo "📦 Veuillez d'abord exécuter: npm install"
    exit 1
fi

echo -e "${BLUE}[Étape 1/5]${NC} 🧹 Nettoyage des anciens builds..."
rm -rf dist dist-electron
echo -e "${GREEN}✅ Nettoyage terminé${NC}"
echo ""

echo -e "${BLUE}[Étape 2/5]${NC} 🔧 Compilation de l'interface React avec Vite..."
npm run build
if [ $? -ne 0 ]; then
    echo ""
    echo -e "${RED}❌ Erreur lors de la compilation Vite${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Interface compilée avec succès${NC}"
echo ""

echo -e "${BLUE}[Étape 3/5]${NC} 📦 Vérification de la structure..."
if [ ! -f "dist/index.html" ]; then
    echo -e "${RED}❌ Erreur: dist/index.html introuvable${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Structure validée${NC}"
echo ""

echo -e "${BLUE}[Étape 4/5]${NC} 🏗️ Génération de l'exécutable..."

# Détecter le système d'exploitation
OS="$(uname -s)"
case "${OS}" in
    Linux*)
        echo "   ⚙️  Création de l'AppImage et du package DEB..."
        npm run electron:build:linux
        ;;
    Darwin*)
        echo "   ⚙️  Création du DMG et du ZIP..."
        npm run electron:build:mac
        ;;
    *)
        echo -e "${RED}❌ Système d'exploitation non supporté: ${OS}${NC}"
        exit 1
        ;;
esac

if [ $? -ne 0 ]; then
    echo ""
    echo -e "${RED}❌ Erreur lors de la génération de l'exécutable${NC}"
    echo ""
    echo "💡 Solutions possibles:"
    echo "   1. Vérifiez que tous les prérequis sont installés"
    echo "   2. Vérifiez les permissions du dossier"
    echo "   3. Consultez les logs ci-dessus pour plus de détails"
    exit 1
fi
echo ""

echo -e "${BLUE}[Étape 5/5]${NC} ✅ Vérification des fichiers générés..."

if [ "$(ls -A dist-electron 2>/dev/null)" ]; then
    echo ""
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║   ✅ COMPILATION RÉUSSIE !                                  ║"
    echo "╚══════════════════════════════════════════════════════════════╝"
    echo ""
    echo "📂 Fichiers générés dans le dossier: dist-electron/"
    echo ""
    ls -lh dist-electron/ | grep -E '\.(dmg|AppImage|deb|zip)$'
    echo ""
    
    if [ "${OS}" = "Linux" ]; then
        echo "📦 Types de fichiers créés:"
        echo "   • AppImage - Exécutable universel Linux"
        echo "   • DEB - Package pour Debian/Ubuntu"
    elif [ "${OS}" = "Darwin" ]; then
        echo "📦 Types de fichiers créés:"
        echo "   • DMG - Image disque pour installation"
        echo "   • ZIP - Archive de l'application"
    fi
    
    echo ""
    echo "🎉 Votre application est prête à être distribuée !"
    echo ""
    echo "📋 Prochaines étapes:"
    echo "   1. Testez l'exécutable sur une machine propre"
    echo "   2. Distribuez les fichiers à vos utilisateurs"
    echo ""
else
    echo ""
    echo -e "${YELLOW}⚠️  Avertissement: Aucun fichier trouvé dans dist-electron${NC}"
    echo "   Vérifiez les logs ci-dessus pour plus de détails"
    echo ""
fi

echo "✨ Terminé !"
