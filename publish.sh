#!/usr/bin/env bash
# Publie le site mehdiworkshop.github.io sur GitHub.
set -o pipefail
REPO="/home/mehdi/Bureau/AI-Job-Reel/mehdiworkshop.github.io"
cd "$REPO" || { echo "Dossier du projet introuvable : $REPO"; read -p "Entrée pour fermer..."; exit 1; }

echo "=============================================="
echo "   Publication de  mehdiworkshop.github.io"
echo "=============================================="
echo

# 1) GitHub CLI installé ?
if ! command -v gh >/dev/null 2>&1; then
  echo "[1/3] Installation de GitHub CLI (ton mot de passe admin sera demandé)..."
  sudo apt update && sudo apt install -y gh || { echo "Echec de l'installation de gh."; read -p "Entrée pour fermer..."; exit 1; }
else
  echo "[1/3] GitHub CLI deja installe. OK"
fi
echo

# 2) Connecté à GitHub ?
if ! gh auth status >/dev/null 2>&1; then
  echo "[2/3] Connexion a GitHub."
  echo "      -> Choisis : GitHub.com  /  HTTPS  /  Yes (authenticate Git)  /  Login with a web browser"
  echo
  gh auth login || { echo "Connexion annulee."; read -p "Entrée pour fermer..."; exit 1; }
else
  echo "[2/3] Deja connecte a GitHub. OK"
fi
gh auth setup-git >/dev/null 2>&1 || true
echo

# 3) Envoi vers GitHub
echo "[3/3] Envoi du site vers GitHub..."
# met a jour la date "Last edited" (heure de Paris) dans index.html
STAMP="$(LC_TIME=en_US.UTF-8 TZ='Europe/Paris' date '+%d %b %Y, %H:%M (Paris)')"
sed -i -E "s#(id=\"edited\">)[^<]*(</span>)#\1${STAMP}\2#" index.html
echo "      Last edited: ${STAMP}"
git add -A
git commit -m "Update site" >/dev/null 2>&1 || echo "      (rien de nouveau a committer)"
if git push -u origin main; then
  echo
  echo "=============================================="
  echo " OK ! Ton site sera en ligne ici dans ~1 min :"
  echo "        https://mehdiworkshop.github.io"
  echo "=============================================="
else
  echo
  echo "!! Le push a echoue. Verifie la connexion et relance le script."
fi

echo
read -p "Appuie sur Entrée pour fermer..."
