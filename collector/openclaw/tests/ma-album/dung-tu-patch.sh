#!/bin/bash
# dung-tu-patch.sh (ma-album-s03, S4 vòng 2 finding AC-10) — dựng extension từ TỆP .patch trong kho này, không từ checkout ~/dev/openclaw.
# dung_tu_patch <thư mục mới>: chép kho nguồn ở OPENCLAW_SRC vào thư mục mới (chỉ đọc nguồn), về 568ed825b, áp .patch. node_modules
# là thư mục THẬT gồm link tới từng gói của nguồn, nên vitest và build không ghi gì vào nguồn.
# build_tu_patch <thư mục>: build plugin zalouser trong bản chép; dist ở <thư mục>/extensions/zalouser/dist.
# Thư mục tạm luôn là ĐƯỜNG THẬT (tam_that): trên macOS /tmp là lối tắt tới /private/tmp, bộ build so đường gói người gọi đưa với đường
# thật của tệp nên tưởng tệp nằm ngoài gói (script A đỏ 03/12 12:54Z). MAS3_TMP_GOC chỉ cho bài thử đổi gốc thư mục tạm.
# Không gọi npm hay npx: vitest chạy thẳng từ node_modules; ba biến dưới chặn mọi lối npm đi mạng nếu công cụ nào đó vẫn gọi npm.
export npm_config_registry=http://127.0.0.1:9 npm_config_update_notifier=false npm_config_offline=true
MAS3_BASE=568ed825b
tam_that() { # $1 tiền tố → in đường thật của một thư mục tạm mới
  local d
  d="$(mktemp -d "${MAS3_TMP_GOC:-/tmp}/$1-XXXX")" && (cd "$d" && pwd -P)
}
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
  local src d="$1"
  src="$(cd "${OPENCLAW_SRC:-$HOME/dev/openclaw}" 2>/dev/null && pwd -P)" || { echo "không vào được kho nguồn"; return 1; }
  [ -s "$MAS3_PATCH_TEP" ] || { echo "thiếu tệp .patch"; return 1; }
  git clone -q --no-hardlinks "$src" "$d" || { echo "không chép được kho nguồn"; return 1; }
  git -C "$d" checkout -q "$MAS3_BASE" || { echo "không về được $MAS3_BASE"; return 1; }
  git -C "$d" apply "$MAS3_PATCH_TEP" || { echo ".patch không áp được lên $MAS3_BASE"; return 1; }
  [ -n "$(git -C "$d" status --porcelain -- extensions/zalouser)" ] || { echo ".patch không đổi gì ở extensions/zalouser"; return 1; }
  noi_goi "$src/node_modules" "$d/node_modules" && noi_goi "$src/extensions/zalouser/node_modules" "$d/extensions/zalouser/node_modules" || { echo "không nối được node_modules"; return 1; }
}
# chay_vitest <thư mục> <tệp test> <tệp json ra>: chạy vitest của gói, in «N/M ca»; không đọc được số ca, 0 ca hay có ca hỏng → thoát khác 0.
chay_vitest() {
  local bin="$1/extensions/zalouser/node_modules/.bin/vitest"
  [ -x "$bin" ] || bin="$1/node_modules/.bin/vitest"
  [ -x "$bin" ] || { echo "không có vitest trong node_modules"; return 1; }
  (cd "$1/extensions/zalouser" && "$bin" run "$2" --reporter=json --outputFile="$3") > "$3.log" 2>&1
  local rc=$?
  tail -3 "$3.log"
  node -e '
const fs = require("fs");
let r; try { r = JSON.parse(fs.readFileSync(process.argv[1], "utf8")); } catch { console.log("không đọc được số ca vitest"); process.exit(1); }
const n = r.numTotalTests, d = r.numPassedTests;
if (!Number.isInteger(n) || !Number.isInteger(d)) { console.log("không đọc được số ca vitest"); process.exit(1); }
console.log(`vitest: ${d}/${n} ca đạt`);
process.exit(n > 0 && d === n ? 0 : 1);' "$3" || return 1
  return $rc
}
build_tu_patch() {
  (cd "$1/extensions/zalouser" && node --import ../../scripts/tsx.mjs -e "
import { buildPluginNpmRuntime } from '$1/scripts/lib/plugin-npm-runtime-build.mts';
const r = await buildPluginNpmRuntime({ repoRoot: '$1', packageDir: 'extensions/zalouser', logLevel: 'error' });
if (!r) process.exit(1);
") && [ -d "$1/extensions/zalouser/dist/.setup" ]
}
