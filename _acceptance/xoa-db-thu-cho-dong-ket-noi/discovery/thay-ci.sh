#!/usr/bin/env bash
# thay-ci.sh — bước test của bốn job CI (pipeline, app, scripts, agent) trên macOS ở M5, chế độ CI, mỗi bộ một cụm Postgres dùng một lần.
# Giám sát đòi 02/01 trước vòng chấm 1: hàm sửa nằm dưới mọi bộ test chạm DB. Khác CI thật: macOS arm64, gói cài của máy, không cài lại.
# DBV_PG_SERVER trỏ khung DB thử sang cụm của lượt (trên CI cụm ấy là :5433). Nhật ký trọn: .acceptance-runs/<slug>/thay-ci/<bộ>.log.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2; GOC="$PWD"
vai=$(node --input-type=module -e 'import { vaiMay } from "./scripts/lib/vai-may.mjs"; console.log(vaiMay())')
[ "$vai" = may-phat-trien ] || { echo "thay-ci: vai máy «${vai}», không chạy" >&2; exit 75; }
L="$GOC/.acceptance-runs/xoa-db-thu-cho-dong-ket-noi/thay-ci"; mkdir -p "$L"; rm -f "$L"/*.log "$L"/*.ma
export GOC
mot() { # mot <bộ> <lệnh chạy trong cụm>
  local t0=$SECONDS opts; opts="$(CI=true node scripts/lib/ci-can-du-lieu.mjs "$1")" && [ -n "$opts" ] || { echo "$1: không đọc được phần bỏ qua của CI"; echo 9 > "$L/$1.ma"; return; }
  OPTS="$opts" bash db/db-thu.sh "oneinvest_suite_ht134ci_$1" --chay-trong bash -c 'export DBV_PG_SERVER="${DATABASE_URL%/*}"; '"$2" > "$L/$1.log" 2>&1; echo $? > "$L/$1.ma"
  echo "$1: mã $(cat "$L/$1.ma") · $((SECONDS - t0))s · $(/usr/bin/grep -E '^ℹ (tests|pass|fail|cancelled|skipped) ' "$L/$1.log" | tr '\n' ' ') · lần phải cắt phiên $(/usr/bin/grep -c 'xoaDbThu .*: còn ' "$L/$1.log")"
  /usr/bin/grep -E '^ *✖' "$L/$1.log" | sort -u | head -15 | cut -c1-200
}
PIPE='moi() { node -e "const pg=require(process.env.GOC+\"/app/node_modules/pg\");const c=new pg.Client({connectionString:process.env.DBV_PG_SERVER+\"/postgres\"});c.connect().then(()=>c.query(\"CREATE DATABASE $1\")).then(()=>c.end()).catch((e)=>{console.error(e.message);process.exit(1)})" && DATABASE_URL="$DBV_PG_SERVER/$1" node "$GOC/scripts/ci-db-init.mjs" >/dev/null; }
moi oneinvest_suite_luoc_do && moi oneinvest_suite_hop_dong || exit 9
export LUOC_DO_DATABASE_URL="$DBV_PG_SERVER/oneinvest_suite_luoc_do" HOP_DONG_DATABASE_URL="$DBV_PG_SERVER/oneinvest_suite_hop_dong"
cd "$GOC/pipeline" && NODE_OPTIONS="$OPTS" npm test'
echo "thay-ci: $(git rev-parse HEAD) · $(date -u +%FT%TZ) · tải $(sysctl -n vm.loadavg)"
( mot pipeline "$PIPE" ) & 
( mot scripts 'cd "$GOC" && NODE_OPTIONS="$OPTS" node --test scripts/*.test.mjs'; mot app 'cd "$GOC/app" && NODE_OPTIONS="$OPTS" npm test'; mot agent 'cd "$GOC/agent" && NODE_OPTIONS="$OPTS" npm test' ) &
wait
h=0; for b in pipeline scripts app agent; do [ "$(cat "$L/$b.ma" 2>/dev/null)" = 0 ] || { h=1; echo "ĐỎ $b"; }; done
echo "thay-ci: $(date -u +%FT%TZ) · tải $(sysctl -n vm.loadavg) · mã $h"; exit $h
