#!/usr/bin/env bash
# scripts/verify-audit-fixes.sh
# Script pour vérifier que toutes les corrections de l'audit sont en place

echo "🔍 Vérification des corrections d'audit..."
echo ""

# Couleurs
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

check_file() {
  if [ -f "$1" ]; then
    echo -e "${GREEN}✅ $1${NC}"
    return 0
  else
    echo -e "${RED}❌ $1${NC}"
    return 1
  fi
}

check_content() {
  if grep -q "$2" "$1" 2>/dev/null; then
    echo -e "${GREEN}✅ $1 contient '$2'${NC}"
    return 0
  else
    echo -e "${RED}❌ $1 ne contient pas '$2'${NC}"
    return 1
  fi
}

number_check=0
number_passed=0

echo "📁 Vérification fichiers créés:"
echo ""

files=(
  "frontend/src/context/AuthContext.jsx"
  "frontend/src/components/ProtectedRoute.jsx"
  "frontend/src/components/ErrorBoundary.jsx"
  "frontend/src/components/Layout.jsx"
  "frontend/src/config/routes.config.js"
  "frontend/src/pages/LandingPage.jsx"
  "frontend/src/pages/LoginPage.jsx"
  "frontend/src/pages/SignupPage.jsx"
  "frontend/src/pages/NotFoundPage.jsx"
)

for file in "${files[@]}"; do
  ((number_check++))
  if check_file "$file"; then
    ((number_passed++))
  fi
done

echo ""
echo "✨ Vérification contenu App.jsx:"
echo ""

((number_check++))
if check_content "frontend/src/App.jsx" "React.lazy"; then
  ((number_passed++))
else
  echo "  App.jsx should use React.lazy() for code splitting"
fi

((number_check++))
if check_content "frontend/src/App.jsx" "ErrorBoundary"; then
  ((number_passed++))
else
  echo "  App.jsx should wrap routes in ErrorBoundary"
fi

((number_check++))
if check_content "frontend/src/App.jsx" "ProtectedRoute"; then
  ((number_passed++))
else
  echo "  App.jsx should use ProtectedRoute for protected routes"
fi

((number_check++))
if check_content "frontend/src/App.jsx" "ROUTES"; then
  ((number_passed++))
else
  echo "  App.jsx should import ROUTES from config"
fi

echo ""
echo "🔄 Vérification main.jsx:"
echo ""

((number_check++))
if check_content "frontend/src/main.jsx" "BrowserRouter"; then
  ((number_passed++))
else
  echo "  main.jsx should have BrowserRouter"
fi

((number_check++))
if check_content "frontend/src/main.jsx" "AuthProvider"; then
  ((number_passed++))
else
  echo "  main.jsx should have AuthProvider"
fi

echo ""
echo "📊 Résultats:"
echo ""
echo "Vérifications réussies: ${GREEN}$number_passed/$number_check${NC}"

if [ $number_passed -eq $number_check ]; then
  echo -e "${GREEN}✅ Toutes les corrections d'audit sont en place!${NC}"
  exit 0
else
  echo -e "${RED}⚠️  Certaines corrections manquent${NC}"
  exit 1
fi
