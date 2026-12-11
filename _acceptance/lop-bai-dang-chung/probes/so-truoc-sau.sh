#!/usr/bin/env bash
# so-truoc-sau.sh — E11 (AC-9): bảng số của do-lan-dang (cách ghép bài ảnh; «Ghép sai» trước / sau, Wilson hay «chưa đủ mẫu»)
# và bộ soát đầu ra. Trên bản chép DB máy thu: bảng media ghi bằng transform của nhánh, lát mới ghép theo lớp, cấy một nhãn Ghép sai để nhóm sau có ít nhất một.
#   Chiều đỏ 1: bớt một nhãn Ghép sai → tổng Ghép sai in ra giảm đúng 1.
#   Chiều đỏ 2: cấy một đoạn chữ bài vào bản sao đầu ra → bộ soát thoát 1, ghim post_id.
# Chạm DB (ghi trên DB thử): chạy trên M5 (soát) hoặc khi giữ s4.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
P=_acceptance/lop-bai-dang-chung/probes
. $P/dung-thu.sh
DB=oneinvest_gt2_st
W=$(mktemp -d "${TMPDIR:-/tmp}/gt2-st.XXXXXX")
trap 'rm -rf "$W"; xoa_thu $DB' EXIT
dung_thu $DB || exit 1
export DATABASE_URL; DATABASE_URL=$(url_thu $DB)
# Vòng 3 (REJECT vòng 2: transform thừa 8 thiếu 9 trên 11611 tin): bảng media của bản chép do bản main ghi (chưa biết album), nên
# ghi lại bằng transform-media của nhánh trước khi đo — như E10 (ba-noi.sh).
node pipeline/transform-media.mjs S03 >/dev/null || { echo "ĐỎ: transform-media của nhánh lỗi"; exit 1; }
node $P/gan-nhan.mjs dung || exit 1
node pipeline/label-ghep.mjs --lat gt2-moi >/dev/null || { echo "ĐỎ: label-ghep lát mới lỗi"; exit 1; }
node $P/nhan-ghep-sai.mjs cay gt2-moi || exit 1
tong() { node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8")); console.log(j.nhan.truoc.ghep_sai + j.nhan.sau.ghep_sai)'; }
node pipeline/do-lan-dang.mjs >"$W/ra.txt" 2>"$W/loi.txt"; rc=$?; cat "$W/ra.txt"
[ $rc = 0 ] || { echo "ĐỎ: do-lan-dang thoát $rc"; cat "$W/loi.txt"; exit 1; }
for nhan in "ghép theo album [0-9]" "ghép suy ra [0-9]" "không lần đăng [0-9]" "có từ 2 bài chữ trong cửa sổ [0-9]" "album thắng luật thời gian [0-9]" \
  "trước: [0-9]* thẻ" "sau: [0-9]* thẻ"; do
  grep -q "$nhan" "$W/ra.txt" || { echo "ĐỎ: thiếu dòng «$nhan»"; exit 1; }
done
grep -Eq "sau: .*(chưa đủ mẫu|Wilson 95%)" "$W/ra.txt" || { echo "ĐỎ: nhóm sau thiếu tỉ lệ + Wilson hay «chưa đủ mẫu»"; exit 1; }
node $P/soat-dau-ra.mjs "$W/ra.txt" || { echo "ĐỎ: đầu ra thật lộ chữ bài, tên hay chuỗi kết nối"; exit 1; }
a=$(node pipeline/do-lan-dang.mjs --json | tong) || exit 1
echo "== chiều đỏ 1: bớt một nhãn Ghép sai"
node $P/nhan-ghep-sai.mjs bot || exit 1
b=$(node pipeline/do-lan-dang.mjs --json | tong) || exit 1
echo "  Ghép sai: $a → $b"
[ "$b" = "$((a - 1))" ] || { echo "ĐỎ: bớt một nhãn mà số in không giảm đúng 1"; exit 1; }
echo "== chiều đỏ 2: cấy một đoạn chữ bài vào bản sao đầu ra"
cp "$W/ra.txt" "$W/cay.txt"
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d $DB -At -c \
  "SELECT substr(text, 1, 40) FROM stg_zalo_posts WHERE length(text) >= 60 AND text !~ '^https?://' ORDER BY post_id LIMIT 1" >"$W/doan.txt"
[ -s "$W/doan.txt" ] || { echo "ĐỎ: không lấy được đoạn chữ bài để cấy"; exit 1; }
cat "$W/doan.txt" >>"$W/cay.txt"
# Vòng 3 (REJECT: chiều đỏ nhận mọi mã khác 0): đòi đúng mã 1, có post_id đầu, và bài đó thật chứa đoạn vừa cấy (soát lại bằng hàm soat).
o=$(node $P/soat-dau-ra.mjs "$W/cay.txt"); rc=$?; echo "$o"
[ $rc = 1 ] || { echo "ĐỎ: bộ soát thoát $rc trên bản cấy, cần đúng 1"; exit 1; }
pid=$(sed -n 's/.* · post_id đầu \(.*\)$/\1/p' <<<"$o" | head -1)
[ -n "$pid" ] || { echo "ĐỎ: bộ soát đỏ nhưng không ghim post_id"; exit 1; }
# post_id đi qua biến psql (stdin mới nội suy :'pid'); chữ bài chỉ nằm trong tệp tạm của lượt, không in ra.
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d $DB -At -v pid="$pid" \
  >"$W/bai-ghim.txt" <<'SQL'
SELECT text FROM stg_zalo_posts WHERE post_id = :'pid' LIMIT 1;
SQL
[ -s "$W/bai-ghim.txt" ] || { echo "ĐỎ: post_id đầu $pid không có trong stg_zalo_posts"; exit 1; }
# Đường tệp đi qua biến môi trường, không qua argv: argv[1] trỏ soat-dau-ra.mjs sẽ làm khối main của nó chạy.
SOAT="$(pwd)/$P/soat-dau-ra.mjs" DOAN="$W/doan.txt" BAI="$W/bai-ghim.txt" node --input-type=module -e '
  import { readFileSync } from "node:fs";
  const { soat } = await import(process.env.SOAT);
  const co = soat(readFileSync(process.env.DOAN, "utf8"), [{ post_id: "x", text: readFileSync(process.env.BAI, "utf8") }]);
  process.exit(co.chu_bai === 1 ? 0 : 1);' \
  || { echo "ĐỎ: post_id đầu $pid không chứa đoạn chữ bài vừa cấy"; exit 1; }
echo "  chiều đỏ 2 ghim post_id $pid"
echo "E11 xanh · chiều đỏ đúng"
