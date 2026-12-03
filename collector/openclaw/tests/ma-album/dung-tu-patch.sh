#!/bin/bash
# dung-tu-patch.sh (ma-album-s03, S4 vòng 2 finding AC-10) — dựng extension từ TỆP .patch trong kho này, không từ checkout ~/dev/openclaw.
# dung_tu_patch <thư mục mới>: chép kho nguồn ở OPENCLAW_SRC vào thư mục mới (chỉ đọc nguồn), về 568ed825b, áp .patch. node_modules
# là thư mục THẬT gồm link tới từng gói của nguồn, nên vitest và build không ghi gì vào nguồn.
# build_tu_patch <thư mục>: build plugin zalouser trong bản chép; dist ở <thư mục>/extensions/zalouser/dist.
MAS3_BASE=568ed825b
MAS3_PATCH_TEP="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/ma-album-s03-extension.patch"
noi_goi() { # $1 node_modules nguồn · $2 node_modules đích
  local e
  mkdir -p "$2" || return 1
  [ -d "$1" ] || return 0
  ls -A "$1" | while read -r e; do
    case "$e" in .vite|.vitest|.cache) continue;; esac
    ln -s "$1/$e" "$2/$e" || exit 1
  done
}
dung_tu_patch() {
  local src="${OPENCLAW_SRC:-$HOME/dev/openclaw}" d="$1"
  [ -s "$MAS3_PATCH_TEP" ] || { echo "thiếu tệp .patch"; return 1; }
  git clone -q --no-hardlinks "$src" "$d" || { echo "không chép được kho nguồn"; return 1; }
  git -C "$d" checkout -q "$MAS3_BASE" || { echo "không về được $MAS3_BASE"; return 1; }
  git -C "$d" apply "$MAS3_PATCH_TEP" || { echo ".patch không áp được lên $MAS3_BASE"; return 1; }
  [ -n "$(git -C "$d" status --porcelain -- extensions/zalouser)" ] || { echo ".patch không đổi gì ở extensions/zalouser"; return 1; }
  noi_goi "$src/node_modules" "$d/node_modules" && noi_goi "$src/extensions/zalouser/node_modules" "$d/extensions/zalouser/node_modules" || { echo "không nối được node_modules"; return 1; }
}
build_tu_patch() {
  (cd "$1/extensions/zalouser" && node --import ../../scripts/tsx.mjs -e "
import { buildPluginNpmRuntime } from '$1/scripts/lib/plugin-npm-runtime-build.mts';
const r = await buildPluginNpmRuntime({ repoRoot: '$1', packageDir: 'extensions/zalouser', logLevel: 'error' });
if (!r) process.exit(1);
") && [ -d "$1/extensions/zalouser/dist/.setup" ]
}
