#!/usr/bin/env bash
# GT17 E3 (AC-3): ca DB của lượt nạp trên DB lượt, exit 0; rồi hai ca bài muộn trên trọn cây PR 842 với tệp test của nhánh: cả hai phải đỏ ở phép so dòng lịch sử.
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
. _acceptance/bat-doi-gia-cung-can/probes/khung.sh
cay_ma NAY HEAD; cay_ma LOI842 $PR842; T=tests/doi-gia-transform.itest.mjs
chay() { (cd "$1/pipeline" && bash ../db/db-thu.sh "$2" --chay node --test --test-reporter=tap "${@:3}" $T); }
cp "$NAY/pipeline/$T" "$LOI842/pipeline/$T"
chay "$LOI842" oneinvest_suite_g17l --test-name-pattern="bài muộn" > "$X/do.log" 2>&1 & DO=$!
chay "$NAY" oneinvest_suite_g17n > "$X/nay.log" 2>&1 || { echo "ĐỎ: ca DB của lượt nạp"; grep -E "^not ok|expected:|actual:|Error" "$X/nay.log" | head -20 | cut -c1-240; RC=1; }
wait $DO; MA=$?
grep -E "^(not )?ok " "$X/nay.log" | cut -c1-200; [ "$(grep -cE '^ok .*bài muộn' "$X/nay.log")" = 2 ] || { echo "ĐỎ: không thấy đủ hai ca bài muộn chạy xanh"; RC=1; }
if grep -qE "ERR_MODULE_NOT_FOUND|SyntaxError|does not provide an export" "$X/do.log"; then dung "tệp test không nhập được vào cây ${PR842} — chiều đỏ không đo được"; fi
N="$(grep -cE '^not ok .*bài muộn' "$X/do.log")"; L="$(grep -c "code: 'ERR_ASSERTION'" "$X/do.log")"; S="$(grep -c "operator: 'deepStrictEqual'" "$X/do.log")"
if [ $MA != 0 ] && [ "$N" = 2 ] && [ "$L" = 2 ] && [ "$S" = 2 ]; then echo "  chiều đỏ, mã PR 842: 2 ca bài muộn đỏ ở phép so dòng lịch sử"
else echo "ĐỎ: chiều đỏ mã PR 842: thoát ${MA}, ca đỏ ${N}/2, lỗi so dòng ${S}/2"; grep -E "^(not )?ok|Error|operator" "$X/do.log" | head -12 | cut -c1-240; RC=1; fi
ket ba-loi
