#!/usr/bin/env bash
# quet-cloud-e8.sh — DN4 danh-ba-len-cloud E8 (AC-7): quét tên nguồn trên hai trang Danh bạ Ops của app CHẾ ĐỘ CLOUD.
# Chạy dưới DB của riêng lượt (cần khoá s4 trên máy thu): bash db/db-thu.sh oneinvest_suite_dn4q --chay bash _acceptance/danh-ba-len-cloud/probes/quet-cloud-e8.sh
# 1. dung-cloud-e8.mjs dựng lược đồ dn4c từ tệp DDL cloud + payload lượt khô (khuôn E7).
# 2. Tài khoản ops thử trên DB lượt (scripts/dev-ops-account.mjs, không lên cloud).
# 3. App bản build (next start; khoá dn4_quet build trước bằng next build --webpack — app dev biên dịch lúc nhận request, chập chờn khi
#    máy tải cao) với VERCEL=1 và search_path=dn4c,public — cheDoDanhBa phải ra «cloud».
# 4. scripts/quet-ten-nguon-html.mjs --ops: hai trang sạch (thoát 0); rồi --thu-pha cấy token vào một tên toà ở dn4c: app phải che thành mã
#    («<tên toà> S0x» có trên trang nút) và trang vẫn sạch (thoát 0); token lộ là 1, giá trị cấy không tới trang là 3.
# Thoát 0 khi cả hai chiều đúng; khác 0 thì in nguyên nhân. App tắt ở trap EXIT.
set -euo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$GOC"
[[ "${DATABASE_URL:-}" =~ /oneinvest_suite_[a-z0-9_]+$ ]] || { echo "quet-cloud-e8: DATABASE_URL phải trỏ DB lượt oneinvest_suite_*"; exit 2; }
CONG="${DN4_E8_CONG:-3462}"
[ -f app/.next/BUILD_ID ] || { echo "quet-cloud-e8: thiếu bản build app (app/.next/BUILD_ID) — chạy next build --webpack trước"; exit 2; }
if lsof -ti "tcp:$CONG" >/dev/null 2>&1; then echo "quet-cloud-e8: cổng $CONG đang bận"; exit 2; fi
URL_CLOUD="${DATABASE_URL}?options=-c%20search_path%3Ddn4c%2Cpublic"
LOG="$(mktemp -t dn4-e8-app)"

node _acceptance/danh-ba-len-cloud/probes/dung-cloud-e8.mjs
node scripts/dev-ops-account.mjs >/dev/null

app_pid=""
tat() { [ -n "$app_pid" ] && kill "$app_pid" 2>/dev/null; lsof -ti "tcp:$CONG" | xargs kill 2>/dev/null || true; }
trap tat EXIT
(cd app && VERCEL=1 DATABASE_URL="$URL_CLOUD" exec npx next start -p "$CONG" </dev/null >"$LOG" 2>&1) &
app_pid=$!
ma=000
for _ in $(seq 1 36); do ma=$(curl -s -m 10 -o /dev/null -w "%{http_code}" "http://localhost:$CONG/login" || true); [ "$ma" = 200 ] && break; sleep 5; done
echo "quet-cloud-e8: /login $ma"
[ "$ma" = 200 ] || { echo "quet-cloud-e8: app không lên — đuôi log:"; grep -v "upgrade\|advisor\|vulnerab" "$LOG" | tail -20; exit 2; }

# Đối chứng dương của chế độ: trang Danh bạ phải đọc nhánh cloud (không rơi về «vắng» hay máy thu).
U="$URL_CLOUD" node --input-type=module -e "
  const pg = (await import('node:module')).createRequire('$GOC/app/package.json')('pg');
  const c = new pg.Client({ connectionString: process.env.U }); await c.connect();
  const t = ['asset_nodes','areas','buildings','stacks','units','registry_object_aliases','toa_nut_vung','registry_catalog_counts','project_links','s08_project_links','s10_project_links','offer_registry_link','sale_offers'];
  const { rows: [r] } = await c.query('SELECT bool_and(to_regclass(x) IS NOT NULL) AS ok, (SELECT count(*) FROM registry_object_aliases)::int AS bd FROM unnest(\$1::text[]) x', [t]);
  console.log('quet-cloud-e8: mười ba bảng cloud qua search_path ' + (r.ok ? 'đủ' : 'THIẾU') + ', bí danh ' + r.bd);
  await c.end(); process.exit(r.ok ? 0 : 1);" || { echo "quet-cloud-e8: lược đồ cloud thiếu bảng"; exit 1; }

set +e
DATABASE_URL="$URL_CLOUD" node scripts/quet-ten-nguon-html.mjs --ops --base "http://localhost:$CONG"
sach=$?
DATABASE_URL="$URL_CLOUD" node scripts/quet-ten-nguon-html.mjs --ops --thu-pha --bang registry_object_aliases --base "http://localhost:$CONG"
pha=$?
set -e
grep -E "Error|error|⨯" "$LOG" | grep -v "upgrade\|advisor\|vulnerab" | head -20 || true
echo "quet-cloud-e8: quét sạch thoát $sach (kỳ vọng 0) · thử phá thoát $pha (kỳ vọng 0)"
[ "$sach" -eq 0 ] && [ "$pha" -eq 0 ] && { echo "quet-cloud-e8: ĐẠT"; exit 0; }
echo "quet-cloud-e8: ĐỎ"; exit 1
