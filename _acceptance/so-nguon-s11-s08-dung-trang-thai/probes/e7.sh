#!/usr/bin/env bash
# e7.sh <chuan-bi|dung|chup [thư mục ảnh]|xoa> — bản chạy và ảnh của E7 (thẻ S08, S07 trên /ops/collections, cổng 3463).
#   chuan-bi  app/node_modules thành thư mục thật (Turbopack không nhận liên kết ra ngoài cây); không chạm DB, làm trước khi có khoá
#   dung      DB oneinvest_ht11 chép từ DB máy thu + 179 + một lượt đo + bảng đối chiếu + dev server. Cần khoá s4 trên Mac mini.
#   chup      hai ảnh vào thư mục ảnh (mặc định .acceptance-runs/<hồ sơ>/e7-anh; kit cấm người chấm ghi thẳng vào evidence/), chữ và bề rộng ra .acceptance-runs/<hồ sơ>/e7-*.json, so với bảng đối chiếu; lệch thoát 1
#   xoa       tắt đúng dev server do dung khởi, trả lại tệp next dev tự ghi, xoá DB oneinvest_ht11; gọi cả khi dung hay chup đỏ
# Mỗi bước in số giây. Đích ghi duy nhất là oneinvest_ht11.
set -uo pipefail
HS=so-nguon-s11-s08-dung-trang-thai; CONG=3463; TEN=oneinvest_ht11
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$GOC" || exit 2
RA=".acceptance-runs/$HS"; mkdir -p "$RA"
CT=one-invest-db
if [ -n "${E7_DIEN_TAP:-}" ]; then  # diễn tập trong db-thu.sh --chay-trong: DB $TEN của container dùng một lần, không chép, không xoá DB
  CT="${DB_THU_CONTAINER:-}"
  [[ "$CT" == one-invest-db-thu-* && "${DATABASE_URL:-}" =~ @127\.0\.0\.1:[0-9]+/$TEN$ && "$DATABASE_URL" != *:5433/* ]] || { echo "e7: diễn tập chỉ chạy trên container dùng một lần" >&2; exit 2; }
else export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"; fi
unset WEBHOOK_URL
buoc() { local t0 n="$1" r; t0=$(date +%s); shift; "$@"; r=$?; echo "e7: $n mã $r, $(( $(date +%s) - t0 )) giây"; return $r; }
ap179() { docker exec -i -e PGPASSWORD=oneinvest "$CT" psql -U oneinvest -h localhost -q -d "$TEN" -v ON_ERROR_STOP=1 -1 < db/migrations/179_so_nguon_s08_s07.sql; }
# next dev tự ghi app/next-env.d.ts và tạo app/AGENTS.md; để lại thì lưới «cây đổi trong lượt chấm» đỏ.
giu_tep() { cp app/next-env.d.ts "$RA/e7-next-env.giu"; [ -e app/AGENTS.md ] && : > "$RA/e7-agents.co" || rm -f "$RA/e7-agents.co"; }
tra_tep() { [ -f "$RA/e7-next-env.giu" ] || return 0; cmp -s "$RA/e7-next-env.giu" app/next-env.d.ts || cp "$RA/e7-next-env.giu" app/next-env.d.ts
  [ -e "$RA/e7-agents.co" ] || rm -f app/AGENTS.md; rm -f "$RA/e7-next-env.giu" "$RA/e7-agents.co"; }
chep_db() { [ -n "${E7_DIEN_TAP:-}" ] || bash db/db-thu.sh "$TEN"; }
xoa_db() { [ -n "${E7_DIEN_TAP:-}" ] || bash db/db-thu.sh "$TEN" --xoa; }
cho_app() { local i; for i in $(seq 1 90); do curl -fsS -o /dev/null "http://localhost:$CONG/login" 2>/dev/null && return 0; sleep 1; done; tail -5 "$RA/e7-dev.log"; return 1; }
case "${1:-}" in
  chuan-bi)
    [ -L app/node_modules ] || { echo "e7: app/node_modules đã là thư mục thật"; exit 0; }
    NGUON="$(cd app/node_modules && pwd -P)"
    buoc "chép node_modules" cp -cR "$NGUON" app/node_modules.moi && rm app/node_modules && mv app/node_modules.moi app/node_modules ;;
  dung)
    [ -L app/node_modules ] && { echo "e7: chạy chuan-bi trước" >&2; exit 2; }
    lsof -nP -iTCP:$CONG -sTCP:LISTEN >/dev/null 2>&1 && { echo "e7: cổng $CONG đang có người nghe" >&2; exit 2; }
    giu_tep
    python3 -c 'import subprocess,sys
p=subprocess.Popen(["npm","--prefix","app","run","dev","--","-p",sys.argv[1]],stdin=subprocess.DEVNULL,stdout=open(sys.argv[2]+"/e7-dev.log","w"),stderr=subprocess.STDOUT,start_new_session=True)
open(sys.argv[2]+"/e7-dev.pid","w").write(str(p.pid))' $CONG "$RA"
    buoc "chép DB" chep_db && buoc "áp 179" ap179 \
      && buoc "đo nguồn kho" node pipeline/do-lam-giau.mjs --write > "$RA/e7-do.log" 2>&1; r=$?; grep '^e7:' "$RA/e7-do.log"; [ $r -eq 0 ] || exit 1
    # bước nguồn kho không bao giờ ném: hỏng chỉ thành một dòng JOB WARN, thoát 0 mà không ghi số
    grep 'JOB WARN \[nguon-kho\]' "$RA/e7-do.log" && { echo "e7: bước nguồn kho không ghi số" >&2; exit 1; }
    buoc "bảng đối chiếu" app/node_modules/.bin/tsx --tsconfig app/tsconfig.json _acceptance/$HS/probes/ban-chep.mts doi-chieu || exit 1
    buoc "chờ app" cho_app || exit 1
    P=$(lsof -nP -tiTCP:$CONG -sTCP:LISTEN | head -1); echo "e7: pid $P · cwd $(lsof -a -p "$P" -d cwd -Fn | sed -n 's/^n//p') · sha $(git rev-parse HEAD)" ;;
  chup)
    ANH="${2:-$RA/e7-anh}"; mkdir -p "$ANH"
    buoc "ảnh 1440 sáng" node _acceptance/$HS/probes/e7-chup.mjs step1 "$ANH" || exit 1
    buoc "ảnh 375 tối" node _acceptance/$HS/probes/e7-chup.mjs step2 "$ANH" || exit 1 ;;
  xoa)
    P=$(cat "$RA/e7-dev.pid" 2>/dev/null)
    if [ -n "$P" ] && [ "$(lsof -a -p "$P" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p')" = "$GOC" ]; then kill -TERM -- "-$P"; sleep 2; fi
    tra_tep
    rm -f "$RA/e7-dev.pid" .claude/ops-test-account.json
    lsof -nP -iTCP:$CONG -sTCP:LISTEN >/dev/null 2>&1 && echo "e7: cổng $CONG vẫn có người nghe" >&2
    buoc "xoá DB" xoa_db ;;
  *) echo "cách dùng: e7.sh <chuan-bi|dung|chup|xoa>" >&2; exit 2 ;;
esac
