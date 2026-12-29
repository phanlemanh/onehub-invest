#!/bin/bash
# DA83 E10: bản chạy của worktree này trên DB của riêng lượt (Mac mini, giữ khoá s4). Gọi: man-hinh.sh <thư mục ra> [tệp dừng]
#   Không có tệp dừng: tự chụp bốn ảnh E10-step1..4.png, đo bề rộng 390 px, rồi tắt.
#   Có tệp dừng: in ba địa chỉ ở <thư mục ra>/url.txt và giữ máy chủ tới khi tệp ấy xuất hiện (cho tác tử chấm).
# Phải chạy bằng Turbopack: Tailwind của kho chỉ khai ở đó, chạy --webpack thì trang ra không kiểu dáng. Turbopack không theo liên kết trỏ ra
# ngoài worktree, nên app/node_modules phải là thư mục thật (cp -Rc từ checkout chính).
set -euo pipefail
RANG=$(cd "$(dirname "$0")" && pwd); GOC=$(cd "$RANG/../../.." && pwd); CONG=3467; B=http://localhost:$CONG
CHINH=$(dirname "$(git -C "$GOC" rev-parse --path-format=absolute --git-common-dir)")
if [ "${1:-}" != --trong ]; then
  /usr/bin/grep -qs '"slug": *"phan-khu-thay-cum"' "$CHINH"/.acceptance-runs/dieu-phoi-*/khoa/s4/chu.json || { echo "man-hinh.sh: hồ sơ này không giữ khoá s4, không chạy"; exit 2; }
  [ -d "$GOC/app/node_modules" ] && [ ! -L "$GOC/app/node_modules" ] || { echo "man-hinh.sh: app/node_modules phải là thư mục thật"; exit 2; }
  lsof -ti tcp:$CONG >/dev/null && { echo "man-hinh.sh: cổng $CONG đang bận"; exit 2; }
  mkdir -p "$1"; RA=$(cd "$1" && pwd); cd "$GOC"
  exec env -u DATABASE_URL bash db/db-thu.sh oneinvest_suite_da83m --chay bash "$RANG/man-hinh.sh" --trong "$RA" "${2:-}"
fi
RA="$2"; DUNG="${3:-}"
case "${DATABASE_URL:-}" in */oneinvest_suite_da83m*) ;; *) echo "man-hinh.sh: DB không phải của lượt"; exit 2 ;; esac
cd "$GOC/app"
SNAPSHOTS_DIR="$CHINH/collector/snapshots" node node_modules/next/dist/bin/next dev -p $CONG > "$RA/may-chu.log" 2>&1 & MC=$!
trap 'kill $MC 2>/dev/null || true; lsof -ti tcp:$CONG | xargs kill 2>/dev/null || true' EXIT
for _ in $(seq 90); do curl -sf -o /dev/null -m 5 $B/login && break; sleep 1; done
# Tin gắn thẳng cụm S1 của Ocean Park 1 (nút dự án 1): tin đầu tiên mở được.
node -e 'const{Client}=require("pg");(async()=>{const c=new Client({connectionString:process.env.DATABASE_URL});await c.connect();
const r=await c.query(`WITH RECURSIVE cay AS (SELECT 1::bigint id UNION ALL SELECT n.id FROM asset_nodes n JOIN cay ON n.parent_id=cay.id)
 SELECT l.offer_id FROM offer_registry_link l JOIN asset_nodes n ON n.id=l.subzone_node_id JOIN sale_offers o ON o.offer_id=l.offer_id
 WHERE n.id IN (SELECT id FROM cay) AND n.name=$1 ORDER BY o.last_seen DESC NULLS LAST LIMIT 15`,["S1"]);
console.log(r.rows.map(x=>x.offer_id).join("\n"));await c.end()})()' > "$RA/ma-tin.txt"
TIN=
while read -r id; do [ -n "$id" ] || continue; [ "$(curl -s -o /dev/null -w '%{http_code}' -m 120 "$B/listing/$id")" = 200 ] && { TIN="$B/listing/$id"; break; }; done < "$RA/ma-tin.txt"
[ -n "$TIN" ] || { echo "man-hinh.sh: không mở được tin nào gắn cụm S1"; exit 1; }
cuoi() { curl -sfL -o /dev/null -w '%{url_effective}' -m 240 "$1"; } # sai thị trường thì trang tự chuyển về đúng nơi
P=$(cuoi "$B/vn/hanoi/projects/vinhomes-ocean-park-1"); G=$(cuoi "$B/vn/hanoi/projects/vinhomes-grand-park")
printf '%s\n' "$P" "$G" "$TIN" | tee "$RA/url.txt"
if [ -n "$DUNG" ]; then echo "máy chủ sẵn sàng"; until [ -e "$DUNG" ]; do sleep 3; done; exit 0; fi
cd "$GOC"
UI_CAPTURE_SIZE=1280x900 bash scripts/ui-capture.sh "$P" "$RA/E10-step1.png"
UI_CAPTURE_SIZE=1280x900 bash scripts/ui-capture.sh "$G" "$RA/E10-step2.png"
UI_CAPTURE_SIZE=390x844 UI_CAPTURE_SCHEME=dark bash scripts/ui-capture.sh "$P" "$RA/E10-step3.png"
UI_CAPTURE_SIZE=1280x900 bash scripts/ui-capture.sh "$TIN" "$RA/E10-step4.png"
bash "$RANG/be-rong.sh" "$P" 390 844
