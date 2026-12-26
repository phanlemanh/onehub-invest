#!/usr/bin/env bash
# px1-cu.sh — HT98: bộ test px1_cu của PX1 chạy trên cùng bản chép DB từ ba cây: f173b6062 (cũ), cây của vòng (mới), cây của vòng cấy hàm
# dò xã hỏng (hong). Cũ và mới phải cho cùng kết quả từng ca, cùng lời lỗi; cây hỏng phải khác. Ca đỏ ở cả hai cây chỉ được là đúng một
# ca có tên dưới đây với đúng lỗi vượt trần gỡ tin bài ảnh (nợ có sẵn của PX1); ca đỏ nào khác thì đỏ. Ca reassign so hai danh sách theo
# thứ tự dòng mà câu truy vấn chỉ xếp theo số đếm, nên chập chờn: bộ in px1-cu-doc.mjs xếp lại rồi so nội dung. Bộ test luôn ROLLBACK. CHỈ ở M5.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL
VAI=$(sed -n 's/^VAI=//p' "$HOME/.config/onehub/hai-may.env" 2>/dev/null | tail -1 | tr -d "\"' ")
[ "$VAI" = may-phat-trien ] || { echo "chỉ chạy trên M5" >&2; exit 2; }
T=$(mktemp -d) || exit 2; trap 'rm -rf "$T"' EXIT
mkdir "$T/cu" "$T/hong"; node _acceptance/do-xa-cu-nhanh/probes/px1-cu-doc.mjs --tu-kiem || exit 1
git archive f173b6062 pipeline db scripts _acceptance/danh-ba-phuong-xa-toan-quoc | tar -x -C "$T/cu" || exit 2
git archive HEAD pipeline db scripts _acceptance/danh-ba-phuong-xa-toan-quoc | tar -x -C "$T/hong" || exit 2
[ -d pipeline/node_modules ] || { echo "cây chưa có pipeline/node_modules" >&2; exit 2; }
for k in cu hong; do ln -s "$PWD/pipeline/node_modules" "$T/$k/pipeline/node_modules"; done
cmp -s "$T/cu/pipeline/lib/dvhc.mjs" pipeline/lib/dvhc.mjs && { echo "ĐỎ: hai cây cùng một dvhc.mjs"; exit 1; }
for f in lib/dvhc.test.mjs scripts/nap-dvhc.test.mjs scripts/nap-dvhc-cu.test.mjs scripts/nap-dvhc-do.mjs; do
  cmp -s "$T/cu/pipeline/$f" "pipeline/$f" || { echo "ĐỎ: câu kiểm của PX1 đã bị sửa: $f"; exit 1; }; done; echo "bốn tệp đo của PX1 y nguyên bản f173b6062"
node -e 'const fs=require("fs");const s=fs.readFileSync("pipeline/lib/dvhc.mjs","utf8");const n=s.replace(/(export function matchXaCuCoTienTo\([^)]*\)\s*\{)/,"$1 throw new Error(\"cấy hỏng\");");if(n===s)process.exit(1);fs.writeFileSync(process.argv[1],n)' "$T/hong/pipeline/lib/dvhc.mjs" || { echo "ĐỎ: không cấy được hàm hỏng"; exit 1; }
# Ca reassign đọc origin/main qua git; hai cây rút ra không có .git nên mượn kho của cây chính.
GIT_DIR=$(git rev-parse --absolute-git-dir) || exit 2; export GIT_DIR T GOC_CAY="$PWD" BAO="$PWD/_acceptance/do-xa-cu-nhanh/probes/px1-cu-doc.mjs"
(cd pipeline && bash ../db/db-thu.sh oneinvest_suite_px1cu --chay bash -c '
  for k in cu moi hong; do [ $k = moi ] && d="$GOC_CAY/pipeline" || d="$T/$k/pipeline"
    (cd "$d" && node --test --test-concurrency=1 --test-reporter="$BAO" scripts/nap-dvhc-cu.test.mjs) >"$T/$k.ca" 2>"$T/$k.txt"; echo $? >"$T/$k.ma"
  done') || exit 2
for k in cu moi hong; do [ -s "$T/$k.ca" ] || { echo "ĐỎ: không đọc được kết quả cây $k"; tail -5 "$T/$k.txt"; exit 1; }; done
echo "cây cũ: mã $(cat "$T/cu.ma") · cây mới: mã $(cat "$T/moi.ma") · cây cấy hỏng: mã $(cat "$T/hong.ma")"
cat "$T/moi.ca"
[ "$(/usr/bin/grep -cE '^(not )?ok ' "$T/moi.ca")" = 7 ] || { echo "ĐỎ: không đủ 7 ca"; tail -5 "$T/moi.txt"; exit 1; }
/usr/bin/grep -q '# SKIP' "$T/moi.ca" && { echo "ĐỎ: có ca bị bỏ qua"; exit 1; }
if ! diff "$T/cu.ca" "$T/moi.ca"; then echo "ĐỎ: hai cây cho kết quả khác nhau"; exit 1; fi
cmp -s "$T/hong.ca" "$T/moi.ca" && { echo "ĐỎ: cấy hàm hỏng mà kết quả không đổi, phép so không thấy gì"; exit 1; }
echo "cây cấy hỏng khác ở:"; diff "$T/moi.ca" "$T/hong.ca" | /usr/bin/grep '^>' | cut -c1-200
/usr/bin/grep '^  lỗi:' "$T/hong.ca" | /usr/bin/grep -q 'cấy hỏng' || { echo "ĐỎ: cây cấy hỏng đỏ vì lý do khác lỗi đã cấy"; tail -20 "$T/hong.txt"; exit 1; }
if /usr/bin/grep -q '^not ok ' "$T/moi.ca"; then
  [ "$(/usr/bin/grep -c '^not ok ' "$T/moi.ca")" = 1 ] && /usr/bin/grep -qE '^not ok [0-9]+ - PX1-AC-10 gán S06, S03 bằng code mới = giá trị nguồn ghi$' "$T/moi.ca" \
    && /usr/bin/grep -qE "^  lỗi: PX1-AC-10 gỡ thêm [0-9]+ tin S03 .* vượt trần " "$T/moi.ca" || { echo "ĐỎ: có ca đỏ ngoài nợ đã biết"; exit 1; }
  echo "nợ có sẵn của PX1: ca trên đỏ y hệt ở mã trước vòng"
fi
echo "ĐẠT: 7 ca cho cùng kết quả ở hai cây; cấy hàm hỏng thì kết quả khác"
