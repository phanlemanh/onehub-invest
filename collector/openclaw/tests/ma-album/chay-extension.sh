#!/bin/bash
# E1/AC-1 (ma-album-s03): bản build mới từ ~/dev/openclaw —
#   1) test album (extractAlbumMeta các tập khoá + normalize) qua vitest;
#   2) build plugin zalouser đơn lẻ (khuôn 22/10: buildPluginNpmRuntime);
#   3) dist build mới chứa albumMeta (monitor) + extractAlbumMeta (zalo-js);
#   3b) dist không import gói @openclaw/* nào ra ngoài (runtime phát hành không có các gói đó — S4 vòng 2: dist build khi
#       node_modules gốc của ~/dev/openclaw thiếu link @openclaw/normalization-core để import trần, monitor không nạp được);
#   4) monitor.group-gating.test.ts (nhóm requireMention: hook 1 lần, dispatch 0) — đỏ hay không chạy được đều là FAIL
#      (S4 vòng 1: bản trước in WARN rồi vẫn PASS).
set -uo pipefail
OC="${OPENCLAW_SRC:-$HOME/dev/openclaw}"
HERE_E1="$(cd "$(dirname "$0")" && pwd)"
cd "$OC/extensions/zalouser" || exit 2

echo "== E1.1 test album (vitest)"
npx vitest run src/zalo-js.album.test.ts 2>&1 | tail -3
[ "${PIPESTATUS[0]}" -ne 0 ] && { echo "E1 FAIL: test album đỏ"; exit 1; }

echo "== E1.2 build plugin zalouser (buildPluginNpmRuntime)"
node --import ../../scripts/tsx.mjs -e "
import { buildPluginNpmRuntime } from '$OC/scripts/lib/plugin-npm-runtime-build.mts';
const r = await buildPluginNpmRuntime({ repoRoot: '$OC', packageDir: 'extensions/zalouser', logLevel: 'error' });
if (!r) process.exit(1);
console.log('dist:', 'extensions/zalouser/dist');
" || { echo "E1 FAIL: build plugin"; exit 1; }

echo "== E1.3 dist mới chứa mã album"
MON=$(ls dist/.setup/monitor-*.mjs | head -1)
ZJS=$(ls dist/.setup/zalo-js-*.mjs | head -1)
grep -q "albumMeta" "$MON" || { echo "E1 FAIL: monitor dist không có albumMeta"; exit 1; }
grep -q "extractAlbumMeta\|albumMeta" "$ZJS" || { echo "E1 FAIL: zalo-js dist không có album"; exit 1; }
NGOAI=$(grep -rhoE "from \"@openclaw/[a-z0-9-]+" dist | sort -u)
[ -n "$NGOAI" ] && { echo "E1 FAIL: dist import gói @openclaw ra ngoài (runtime không có): $NGOAI — link gói vào node_modules/@openclaw của $OC rồi build lại"; exit 1; }
echo "dist OK: $(basename "$MON") · không import @openclaw/* ra ngoài"

echo "== E1.4 monitor.group-gating.test.ts"
# config ở cạnh script: trỏ channel-test-helpers và gói trong kho về mã nguồn (môi trường dev thiếu exports đó)
npx vitest run --config "$HERE_E1/vitest.group-gating.config.mjs" 2>&1 | tail -8
[ "${PIPESTATUS[0]}" -ne 0 ] && { echo "E1 FAIL: monitor.group-gating.test.ts đỏ hoặc không chạy được"; exit 1; }
echo "E1 PASS"
