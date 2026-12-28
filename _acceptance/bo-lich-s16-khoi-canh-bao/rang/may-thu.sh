#!/usr/bin/env bash
# HT93 AC-2: lượt khô của bộ cảnh báo trên máy thu — đủ 19 job, không dòng nào nhắc S16, không gửi gì. Chỉ đọc launchctl; DB trỏ cổng đóng, gh giả.
# Thoát 2 = không đo được ở đây (không phải máy thu, S16 đang chạy lại, hay một trong 19 job vắng).
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
KHO=_acceptance/don-bao-dong-gia/rang/chay-kho.mjs
S16=s16-thuoc-tinh

DOC='
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const { BANG_JOB, TIEN_TO, bamNhan } = await import(pathToFileURL("scripts/lib/canh-bao/job.mjs").href);
const ds = readFileSync(0, "utf8").split("\n").map((l) => l.split("\t")[2]).filter((n) => n?.startsWith(TIEN_TO));
const thoi = (c) => { console.log("không đo được: " + c); process.exit(2); };
if (!ds.length) thoi("máy này không có lịch nào của kho, không phải máy thu");
if (ds.includes(TIEN_TO + "s16-thuoc-tinh")) thoi("máy đang có lịch s16-thuoc-tinh");
const co = new Set(ds.map(bamNhan));
const vang = BANG_JOB.filter((j) => !co.has(j.bamNhan)).map((j) => j.ten);
if (vang.length) thoi("lịch vắng trên máy: " + vang.join(", "));
'
dieuKien() { node --input-type=module -e "$DOC"; }

# Chiều đỏ của điều kiện: ba danh sách lịch giả đều phải thoát 2 và gọi đúng tên.
that=$(launchctl list 2>/dev/null)
thuDk() { # <tên> <danh sách> <chữ mong>
  local ra ma
  ra=$(dieuKien <<<"$2"); ma=$?
  if [ "$ma" -eq 2 ] && [[ "$ra" == *"$3"* ]]; then echo "điều kiện, $1 → thoát 2: $ra"; else echo "ĐỎ: điều kiện, $1: thoát $ma, «$ra»"; exit 1; fi
}
dieuKien <<<"$that" || exit $?
thuDk "máy lạ" $'PID\tStatus\tLabel' "không phải máy thu"
thuDk "S16 chạy lại" "$that"$'\n-\t0\tcom.oneinvest.'"$S16" "đang có lịch $S16"
thuDk "smoke vắng" "$(grep -v 'com\.oneinvest\.smoke$' <<<"$that")" "lịch vắng trên máy: smoke"

# Hai cây tạm để thử chiều đỏ: cùng mã, một cây thêm lại dòng S16. Cây không sửa là đối chứng (nó đạt thì cái đỏ mới do dòng S16).
T=$(mktemp -d) || exit 2
trap 'rm -rf "${T:?}"' EXIT
git ls-files -z -- scripts agent/config pipeline db/migrations docs/ops _acceptance/don-bao-dong-gia package.json |
  tar --null -T - -cf "$T/cay.tar" || exit 2
for c in dung cay; do
  mkdir -p "$T/$c" && tar -xf "$T/cay.tar" -C "$T/$c" || exit 2
  git -C "$T/$c" init -q && git -C "$T/$c" add scripts/canh-bao-day.test.mjs &&
    git -C "$T/$c" -c user.name=ht93 -c user.email=ht93@example.invalid -c core.hooksPath=/dev/null commit -qm moc &&
    git -C "$T/$c" update-ref refs/remotes/origin/main HEAD || exit 2
done
node -e '
const fs = require("fs"), f = process.argv[1], s = fs.readFileSync(f, "utf8"), moc = "    { nhan: \"thu-so-s06\"";
if (s.split(moc).length !== 2) { console.log("không cấy được dòng S16"); process.exit(2); }
fs.writeFileSync(f, s.replace(moc, "    { nhan: \"s16-thuoc-tinh\", ten: \"s16-thuoc-tinh\", nguong: 1, boQua: [40] },\n" + moc));
' "$T/cay/scripts/lib/canh-bao/job.mjs" || exit 2

node "$KHO" >"$T/that.txt" 2>&1; ma=$?
cat "$T/that.txt"
[ "$ma" -eq 2 ] && exit 2
(cd "$T/dung" && node "$KHO") >"$T/dung.txt" 2>&1; dung=$?
(cd "$T/cay" && node "$KHO") >"$T/cay.txt" 2>&1; cay=$?

loi=0
bao() { echo "ĐỎ: $1"; loi=1; }
[ "$ma" -eq 0 ] || bao "lượt khô thoát $ma"
grep -q 'chay-kho: ĐẠT — 19/19 job' "$T/that.txt" || bao "không thấy «19/19 job»"
grep -q '0 lời gọi gh' "$T/that.txt" || bao "không thấy «0 lời gọi gh»"
if grep -q "$S16" "$T/that.txt"; then bao "còn dòng nhắc $S16"; fi
if [ "$dung" -ne 0 ]; then bao "cây đối chứng không sửa gì mà thoát $dung"; tail -3 "$T/dung.txt"; fi
if [ "$cay" -eq 1 ] && grep -q "KHÔNG ĐẠT .*«$S16» không đo được" "$T/cay.txt"; then
  echo "chiều đỏ: thêm lại dòng S16 → thoát 1, «$S16» không đo được; cây đối chứng đạt"
else
  bao "cây còn dòng S16 không đỏ đúng lý do (thoát $cay)"; tail -3 "$T/cay.txt"
fi
if [ "$loi" -eq 0 ]; then echo "ĐẠT may-thu"; else echo "KHÔNG ĐẠT may-thu"; fi
exit "$loi"
