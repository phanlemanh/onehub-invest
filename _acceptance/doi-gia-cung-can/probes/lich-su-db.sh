#!/usr/bin/env bash
# GT6 E5 (AC-5): lịch sử giá theo bài trên BẢN CHÉP DB máy thu, đã áp 176, cả hai công tắc bật, lượt nạp S03 thật (đường của máy thu).
#   Tin dựng từ một bài S03 thật có mã căn đầy đủ (gt6-db.mjs bai-mau): bản nhân chữ giá A, A, B dưới một người gửi riêng của probe.
#   Pha 1: nạp A·A·B → đúng 1 dòng price_change (A→B, khoá bài B). Pha 2: thêm bài A, nạp → đúng 2 dòng, dòng B→A mang post_id,
#   posted_at bài cuối (giá tin đã có đổi ở lượt sau: UPDATE price_vnd, trigger 059 bị biến phiên chặn). Pha 3: nạp lại → vẫn 2.
#   Tin S06: đổi price_vnd không biến phiên → +1 dòng; biến bat → +0 (giao dịch lùi).
#   Chiều đỏ (bản nhân sau pha 1): bỏ SET LOCAL ở transform → pha 2 ra 3 dòng, dem-ls thoát 1, thông điệp ghim số dòng; lần chạy đỏ
#   ghi vào .acceptance-runs/doi-gia-cung-can/ làm bằng chứng.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT"
. _acceptance/doi-gia-cung-can/probes/dung-thu.sh
. _acceptance/doi-gia-cung-can/probes/cay-rieng.sh
D=$GT6_DB; RA="$(mktemp -d)"; HAU="${GT6_HAU:-$$}"; BASE=oneinvest_gt6_ls_$HAU; DO=${BASE}_do
cay_rieng CAY || exit 2
F2=$CAY/pipeline/transform-zalo.mjs; B2="$(mktemp)"; cp "$F2" "$B2"
don() { rm -f "$B2"; rm -rf "$RA"; cay_rieng_go "$CAY"; for t in $BASE $DO; do node $D xoa --cho 300 $t >/dev/null || true; done; }
trap don EXIT; trap 'exit 130' INT TERM
RC=0; dbu() { DATABASE_URL="$(U "$1")" node $D "${@:2}"; }
dung_thu $BASE || { echo "ĐỎ: không chép được DB thử"; exit 2; }
dbu $BASE ap db/migrations/176_doi_gia_cung_can.sql || exit 2
dbu $BASE cong-tac gom bat "gt6 e5"; dbu $BASE cong-tac doi-gia bat "gt6 e5"
echo "== trigger 059 trên tin S06"; dbu $BASE s06-trigger || RC=1
echo "== bài mẫu"; dbu $BASE bai-mau "$RA/mau.json" || exit 1
echo "== pha 1: A · A · B"
dbu $BASE cay-bai "$RA/mau.json" A 0; dbu $BASE cay-bai "$RA/mau.json" A 24; dbu $BASE cay-bai "$RA/mau.json" B 48
chay_tz $BASE "$F2" "$RA/log-p1.txt" || exit 1; dbu $BASE dem-ls "$RA/mau.json" --mong 1 || RC=1
node $D nhan $BASE $DO >/dev/null || { echo "ĐỎ: không nhân được $DO"; exit 2; }; cp "$RA/mau.json" "$RA/mau-do.json"
echo "== pha 2: thêm bài A"
dbu $BASE cay-bai "$RA/mau.json" A 72
chay_tz $BASE "$F2" "$RA/log-p2.txt" || exit 1; dbu $BASE dem-ls "$RA/mau.json" --mong 2 || RC=1
if dbu $BASE dem-ls "$RA/mau.json" --mong 2 --dao-gia >"$RA/dao.txt"; then cat "$RA/dao.txt"; echo "ĐỎ: thước mù — đảo giá trước và sau mà dem-ls vẫn xanh"; RC=1
elif [ "$(grep -c "^ĐỎ: dòng của bản nhân [0-9]* ghi giá" "$RA/dao.txt")" = 2 ]; then echo "đạt (chiều đỏ): đảo giá trước và sau thì cả hai dòng đỏ"
else cat "$RA/dao.txt"; echo "ĐỎ: chiều đỏ đảo giá không ghim đủ hai dòng"; RC=1; fi
echo "== pha 3: nạp lại"
chay_tz $BASE "$F2" "$RA/log-p3.txt" || exit 1; dbu $BASE dem-ls "$RA/mau.json" --mong 2 || RC=1
echo "== chiều đỏ: bỏ SET LOCAL (bản nhân sau pha 1)"
python3 - "$F2" <<'PY' || { echo "ĐỎ: không cấy được đột biến (neo lệch)"; exit 2; }
import sys; p=sys.argv[1]; t=open(p).read(); a="if (doiGiaBat) await client.query(SQL_LICH_SU.tatTrigger);"; assert t.count(a)==1
open(p,"w").write(t.replace(a, "if (doiGiaBat) { /* đột biến E5: bỏ SET LOCAL */ }"))
PY
dbu $DO cay-bai "$RA/mau-do.json" A 72
chay_tz $DO "$F2" "$RA/log-do.txt" || { cp "$B2" "$F2"; exit 1; }; cp "$B2" "$F2"
BC="$ROOT/.acceptance-runs/doi-gia-cung-can"; mkdir -p "$BC"; TEP="$BC/e5-chieu-do-$(date -u +%Y%m%dT%H%M%SZ).txt"
if dbu $DO dem-ls "$RA/mau-do.json" --mong 2 >"$TEP" 2>&1; then cat "$TEP"; echo "ĐỎ: thước mù — bỏ SET LOCAL mà pha 2 vẫn đúng 2 dòng"; RC=1
elif grep -q "^ĐỎ: số dòng price_change của tin = 3, mong 2" "$TEP"; then echo "thoát 1 (mong)" >>"$TEP"
  grep "^ĐỎ: số dòng price_change" "$TEP" | sed 's/^ĐỎ/đạt (bỏ SET LOCAL bị bắt)/'; echo "  lần chạy đỏ: ${TEP#$ROOT/}"
else cat "$TEP"; echo "ĐỎ: chiều đỏ thoát 1 mà không phải vì dòng thứ ba (mong «số dòng price_change của tin = 3»)"; RC=1; fi
[ $RC = 0 ] && echo "XANH: lich-su-db" || echo "ĐỎ: lich-su-db"
exit $RC
