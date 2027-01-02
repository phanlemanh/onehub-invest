#!/usr/bin/env bash
# do-chi-tieu-thu.sh — đo chỉ tiêu thu theo nguồn. CHỈ ĐỌC DB, chỉ mã S0x.
# Lịch com.oneinvest.do-chi-tieu-thu chạy `--dang` lúc 07:00 VN (Mạnh duyệt 01/12). BT31 chép vào kho từ tệp bọc ở research-local/ops: phép đo, thứ tự và
# chữ của tệp ngày giữ nguyên; mới: in giờ từng bước (scripts/lib/job-step.sh) và thoát khác 0 khi có phép đo không chạy được.
#
#   do-chi-tieu-thu.sh          # đo, in ra màn, lưu tệp ngày; KHÔNG đăng kênh, KHÔNG ghi BOARD
#   do-chi-tieu-thu.sh --dang   # như trên + một dòng BOARD + BÁO ô đỏ tới đúng làn trên kênh (lượt máy 07:00)
#
# Ba phần đo: 1 độ tươi (check-freshness --json; S09 đo lại trên stg_s09_danh_ba tới khi GS sửa thước),
# 2 số lượng/chất lượng (do-chi-tieu-thu.sql), 3 độ trễ đăng → hiện ngày trọn gần nhất (thuoc-dang-den-invest.mjs).
# Hậu xử lý (do-chi-tieu-thu-xu-ly.mjs): bỏ ô trong chi-tieu/da-biet.txt còn hạn, đếm số ngày đỏ liền, gom ô đỏ theo làn.
# Câu đo, bộ hậu xử lý và danh sách «đã biết» ở research-local/ops, ngoài kho.
# Có nguồn quá hạn hay ô đỏ là KẾT QUẢ đo, thoát 0. Phép đo không chạy được thì các bước sau vẫn chạy, cuối lượt thoát bằng mã hỏng đầu tiên.
set -uo pipefail
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
ROOT="$HOME/dev/onehub-invest"
OPS="$ROOT/research-local/ops"
cd "$ROOT" || exit 2
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
PSQL=(docker exec -i one-invest-db psql "postgres://oneinvest:oneinvest@localhost:5432/oneinvest" -F'|' -A)
mkdir -p "$OPS/chi-tieu"
NGAY=$(TZ=Asia/Ho_Chi_Minh date +%F)
OUT="$OPS/chi-tieu/$NGAY.txt"

# Thư viện in giờ vắng hay hỏng thì chạy đủ bước như thường, chỉ không có dòng giờ.
JOB_RC=0
if bash -n "$ROOT/scripts/lib/job-step.sh" 2>/dev/null; then . "$ROOT/scripts/lib/job-step.sh"; else
  job_run() { shift 2; "$@"; local rc=$?; [ "$rc" -eq 0 ] || [ "$JOB_RC" -ne 0 ] || JOB_RC=$rc; return 0; }
fi

# Mỗi phép đo tự nối vào tệp ngày: dòng giờ in ở ngoài, không lẫn vào tệp mà bộ hậu xử lý đọc.
do_tuoi() {
  local s09 ma_s09 nhip phut ma
  echo "== 1. Độ tươi (giờ từ lượt thu cuối / hạn)"
  s09=$("${PSQL[@]}" -t -c "select round(extract(epoch from now()-max(s.collected_at))/3600) from stg_s09_danh_ba d join airbnb_snapshots s using(snapshot_id)")
  ma_s09=$?
  [ -n "$s09" ] || [ "$ma_s09" -ne 0 ] || ma_s09=1
  nhip=$(mktemp)   # stderr của thước: dòng «Nhịp sống S03 … N phút» đọc thẳng thư mục bản thu
  node scripts/check-freshness.mjs --json 2>"$nhip" | S09_THAT="$s09" node -e '
  const r = JSON.parse(require("fs").readFileSync(0));
  for (const x of r) {
    let h = Math.round(x.ageHours), ghi = "";
    if (x.code === "S09" && process.env.S09_THAT) { h = Number(process.env.S09_THAT); ghi = " (đo lại trên danh bạ; thước chính lệch bảng)"; }
    // sàn riêng của bảng chỉ tiêu (chặt hơn registry) cho S03.
    // S02: từ #642 thước đo tuổi thị trường CŨ NHẤT so SLO 192h; ghép 36h (nhịp đêm) vào số đó là sai
    // (s02-0212-1) — giữ SLO của registry; lỡ nhịp đêm do s02 canh mỗi sáng, vòng quay đo ở ô «thị trường ≤ 8 ngày».
    // 27/12: đêm chỉ nạp một lần lúc 00:00, lượt nạp nhanh đầu tiên cùng phút 07:00 với bộ đo, nên ô S03 theo bản ĐÃ NẠP luôn chừng 4h.
    // Tách: ô kho sàn 8h ở đây; ô thu (thư mục bản thu, sàn 3h) in ngay dưới.
    const san = { S03: 8 }[x.code] ?? x.sloHours;
    if (x.code === "S03") ghi = " (bản đã nạp vào kho)";
    const phan = h > san ? "ĐỎ" : h > 0.75 * san ? "vàng" : "xanh";
    console.log(`${x.code}|độ tươi ${x.city}|${h}h / ${san}h|${phan}${ghi}`);
  }'
  ma=${PIPESTATUS[1]} # thước thoát 1 cả khi có nguồn quá hạn lẫn khi không nối được DB; chỉ ca sau không ra JSON
  # Câu S09 hỏng (dòng S09 rơi về số của thước chính) hay không đọc được nhịp S03 là phép đo không chạy được, không phải kết quả đo.
  [ "$ma" -ne 0 ] || ma=$ma_s09
  phut=$(grep "Nhịp sống S03" "$nhip" | grep -oE "[0-9]+ phút" | head -1 | grep -oE "[0-9]+")
  if [ -z "$phut" ]; then echo "S03|độ tươi thu|không đo được / 3h|ĐỎ (thư mục bản thu)"; [ "$ma" -ne 0 ] || ma=1
  elif [ "$phut" -gt 180 ]; then echo "S03|độ tươi thu|${phut} phút / 3h|ĐỎ (thư mục bản thu)"
  else echo "S03|độ tươi thu|${phut} phút / 3h|xanh (thư mục bản thu)"; fi
  rm -f "$nhip"
  return "$ma"
} >> "$OUT" 2>&1

do_so_luong() {
  echo "== 2. Số lượng, chất lượng"
  "${PSQL[@]}" -v ON_ERROR_STOP=1 -f - < "$OPS/do-chi-tieu-thu.sql"
} >> "$OUT" 2>&1

do_tre() {
  echo "== 3. Độ trễ đăng → hiện (phút, ngày trọn gần nhất)"
  node scripts/thuoc-dang-den-invest.mjs --so-ngay 1 2>&1 | grep -E "^(S03|S06)" | grep -v "dở ngày"
  local ma=("${PIPESTATUS[@]}")
  # Thước thoát 1 khi có ô đỏ và cả khi chết lúc nạp; chỉ ca đầu có dòng của ngày trọn (grep cuối ra 0).
  [ "${ma[0]}" -le 1 ] || return "${ma[0]}"
  [ "${ma[2]}" -eq 0 ]
} >> "$OUT" 2>&1

# Đăng hỏng thì vẫn in tóm tắt ra nhật ký bằng lần chạy không cờ, như tệp cũ; bước giữ mã của lần đăng.
dang() {
  [ "${1:-}" = "--dang" ] || { node "$OPS/do-chi-tieu-thu-xu-ly.mjs" "$OUT"; return; }
  node "$OPS/do-chi-tieu-thu-xu-ly.mjs" "$OUT" --dang && return 0
  local ma=$?
  node "$OPS/do-chi-tieu-thu-xu-ly.mjs" "$OUT"
  return "$ma"
}

echo "# Đo chỉ tiêu thu $NGAY $(TZ=Asia/Ho_Chi_Minh date +%H:%M) VN" > "$OUT"
job_run do-chi-tieu-thu do-tuoi do_tuoi
job_run do-chi-tieu-thu do-so-luong do_so_luong
job_run do-chi-tieu-thu do-tre do_tre
cat "$OUT"
job_run do-chi-tieu-thu dang dang "${1:-}"
exit "$JOB_RC"
