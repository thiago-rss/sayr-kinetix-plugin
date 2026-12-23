#!/bin/bash
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
echo "=== Instalando Sayr Kinetix (AU + VST3 + Standalone) ==="

mkdir -p "$HOME/Library/Audio/Plug-Ins/Components"
mkdir -p "$HOME/Library/Audio/Plug-Ins/VST3"

killall "Sayr Kinetix" 2>/dev/null || true

rm -rf "$HOME/Library/Audio/Plug-Ins/Components/Sayr Kinetix.component"
rm -rf "$HOME/Library/Audio/Plug-Ins/VST3/Sayr Kinetix.vst3"

cp -R "$DIR/Sayr Kinetix.component" "$HOME/Library/Audio/Plug-Ins/Components/"
cp -R "$DIR/Sayr Kinetix.vst3" "$HOME/Library/Audio/Plug-Ins/VST3/"

xattr -dr com.apple.quarantine "$HOME/Library/Audio/Plug-Ins/Components/Sayr Kinetix.component" 2>/dev/null || true
xattr -dr com.apple.quarantine "$HOME/Library/Audio/Plug-Ins/VST3/Sayr Kinetix.vst3" 2>/dev/null || true
xattr -dr com.apple.quarantine "$DIR/Sayr Kinetix.app" 2>/dev/null || true

echo "Sayr Kinetix instalado com sucesso em ~/Library/Audio/Plug-Ins/."
echo "Abrindo Sayr Kinetix (Standalone)..."
open "$DIR/Sayr Kinetix.app"
