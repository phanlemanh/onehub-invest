#!/usr/bin/env bash
# ui.sh — E11 của NB5 trong MỘT lệnh: cụm PostGIS dùng một lần, dữ liệu bịa, next dev ở cổng 3468, tài khoản thử vai Vận hành tạo trong chính DB ấy, rồi
# ui.mjs đi trọn đường soát và chụp. Không chạm DB :5433, không khoá cloud. Ảnh, nhật ký: .acceptance-runs/chap-thuan-lo-bo-sung-tin/ui/.
# Thoát 0 đạt · 1 đỏ · 2 gọi sai hay cổng bận · 3 thiếu playwright-cli.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
P=_acceptance/chap-thuan-lo-bo-sung-tin/probes; CONG=3468; RA=$PWD/.acceptance-runs/chap-thuan-lo-bo-sung-tin/ui
if [ "${1:-}" != trong ]; then
  command -v playwright-cli >/dev/null || { echo "ui.sh: máy này thiếu playwright-cli" >&2; exit 3; }
  if env | cut -d= -f1 | /usr/bin/grep -qE '^(SUPABASE|CLOUD|VERCEL)_'; then echo "ui.sh: còn khoá cloud trong môi trường, dừng" >&2; exit 2; fi
  lsof -nP -iTCP:$CONG -sTCP:LISTEN >/dev/null 2>&1 && { echo "ui.sh: cổng $CONG đang bận" >&2; exit 2; }
  unset DATABASE_URL; rm -rf "$RA"; mkdir -p "$RA"
  bash db/db-thu.sh oneinvest_suite_nb5ui --chay-trong bash $P/ui.sh trong; exit $?
fi
exec > >(tee "$RA/nhat-ky.txt") 2>&1
echo "sha $(git rev-parse HEAD) · $(date -u +%FT%TZ)"
export DBV_PG_SERVER="${DATABASE_URL%/*}"
URL=$(cd app && node --import tsx tests/helpers/lo-ui-gieo.mts) || { echo "ĐỎ  không gieo được"; exit 1; }
export DATABASE_URL="${URL#DATABASE_URL=}"
# Dọn: chỉ tiến trình và tệp của lượt này. Tệp tài khoản thử có sẵn thì cất đi rồi trả lại.
LK=""; DEV=""; CAT="$(mktemp -d)"; TK=ops-role-test-account.json; cp app/next-env.d.ts "$CAT/"; CO_AG=0; [ -e app/AGENTS.md ] && CO_AG=1
don() { [ -n "$DEV" ] && { kill "$DEV" 2>/dev/null; wait "$DEV" 2>/dev/null; }
  cp "$CAT/next-env.d.ts" app/next-env.d.ts; [ $CO_AG = 1 ] || rm -f app/AGENTS.md
  if [ -n "$LK" ] && [ ! -L app/node_modules ]; then rm -rf app/node_modules; ln -s "$LK" app/node_modules; fi
  rm -f ".claude/$TK"; [ -e "$CAT/$TK" ] && mv "$CAT/$TK" ".claude/$TK"; rm -rf "$CAT"; }
trap don EXIT; trap 'exit 143' TERM; trap 'exit 130' INT
[ -e ".claude/$TK" ] && mv ".claude/$TK" "$CAT/$TK"
node scripts/dev-ops-account.mjs --vai ops >/dev/null || { echo "ĐỎ  không tạo được tài khoản thử"; exit 1; }
# Turbopack không nhận node_modules là liên kết: chép bản sao theo khối, xong thì trả lại liên kết.
if [ -L app/node_modules ]; then LK="$(readlink app/node_modules)"; rm app/node_modules; cp -Rc "$LK" app/node_modules || { echo "ui.sh: không chép được node_modules"; exit 1; }; fi
( cd app && unset CI && NEXT_TELEMETRY_DISABLED=1 exec node node_modules/next/dist/bin/next dev -p $CONG ) >"$RA/dev.log" 2>&1 & DEV=$!
for _ in $(seq 1 90); do curl -sf -o /dev/null "http://localhost:$CONG/login" && break; kill -0 $DEV 2>/dev/null || break; sleep 2; done
curl -sf -o /dev/null "http://localhost:$CONG/login" || { echo "ĐỎ  bản chạy không lên"; tail -5 "$RA/dev.log"; exit 1; }
UI_BASE="http://localhost:$CONG" node $P/ui.mjs "$RA"
