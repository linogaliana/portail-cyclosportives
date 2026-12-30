#!/usr/bin/env bash
# Prépare l'environnement de développement : Node, dépendances et hooks git.
# Sans droits root, et relançable sans risque.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

NODE_VERSION="v26.15.0"
PRE_COMMIT_VERSION="4.3.0"
BIN="$HOME/.local/bin"

etape() { printf '\n==> %s\n' "$*"; }
erreur() {
  printf 'Erreur : %s\n' "$*" >&2
  exit 1
}

# Versions acceptées par Vite 7 : 20.19+ ou 22.12+.
node_convient() {
  command -v npm >/dev/null && command -v node >/dev/null && node -e '
    const [a, b] = process.versions.node.split(".").map(Number);
    process.exit((a === 20 && b >= 19) || (a === 22 && b >= 12) || a > 22 ? 0 : 1);'
}

installer_node() {
  local os arch nom dossier tmp
  case "$(uname -s)" in
    Linux) os=linux ;;
    Darwin) os=darwin ;;
    *) erreur "système non pris en charge, installez Node 22.12+ : https://nodejs.org" ;;
  esac
  case "$(uname -m)" in
    x86_64) arch=x64 ;;
    aarch64 | arm64) arch=arm64 ;;
    *) erreur "architecture non prise en charge, installez Node 22.12+ : https://nodejs.org" ;;
  esac
  nom="node-$NODE_VERSION-$os-$arch"
  dossier="$HOME/.local/share/$nom"
  if [ ! -x "$dossier/bin/node" ]; then
    tmp="$(mktemp -d)"
    trap 'rm -rf "${tmp:-}"' RETURN
    curl -fsSL --retry 2 -o "$tmp/$nom.tar.gz" "https://nodejs.org/dist/$NODE_VERSION/$nom.tar.gz"
    curl -fsSL --retry 2 -o "$tmp/SHASUMS256.txt" "https://nodejs.org/dist/$NODE_VERSION/SHASUMS256.txt"
    grep " $nom.tar.gz\$" "$tmp/SHASUMS256.txt" >"$tmp/somme"
    if command -v sha256sum >/dev/null; then
      (cd "$tmp" && sha256sum -c --quiet somme)
    else
      (cd "$tmp" && shasum -a 256 -c somme >/dev/null)
    fi || erreur "l'archive de Node est corrompue"
    mkdir -p "$HOME/.local/share"
    tar -xzf "$tmp/$nom.tar.gz" -C "$HOME/.local/share"
  fi
  mkdir -p "$BIN"
  ln -sf "$dossier/bin/node" "$dossier/bin/npm" "$dossier/bin/npx" "$BIN/"
}

command -v uv >/dev/null || erreur "uv est requis : https://docs.astral.sh/uv/"

PATH_INITIAL="$PATH"
export PATH="$BIN:$PATH"

etape "Node"
node_convient || installer_node
echo "node $(node -v), npm $(npm -v)"

etape "Dépendances Python"
uv sync

etape "Dépendances du site"
(cd app && npm ci --no-fund --no-audit)

etape "Hooks git"
UV_TOOL_BIN_DIR="$BIN" uv tool install --quiet "pre-commit==$PRE_COMMIT_VERSION"
# Les hooks sont communs à tous les worktrees : une branche sans configuration reste utilisable.
"$BIN/pre-commit" install --install-hooks --allow-missing-config

# Rend node et npm disponibles dans les prochains terminaux.
recharger=""
case ":$PATH_INITIAL:" in
  *":$BIN:"*) ;;
  *)
    ligne='export PATH="$HOME/.local/bin:$PATH"'
    case "${SHELL:-}" in
      */zsh) rc="$HOME/.zshrc" ;;
      *) rc="$HOME/.bashrc" ;;
    esac
    grep -qxF "$ligne" "$rc" 2>/dev/null || printf '\n%s\n' "$ligne" >>"$rc"
    recharger="source $rc && "
    ;;
esac

etape "Tout est prêt. Pour lancer le site :"
echo "${recharger}cd '$PWD/app' && npm run dev"
