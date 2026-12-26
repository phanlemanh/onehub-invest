#!/usr/bin/env bash
# GT17: xét nhật ký của ĐÚNG một lượt nạp trong buổi áp: kiem-luot.sh <nhật ký> chang-mot|chang-hai|tat
# Dòng «BẬT» in trước khi ghi, nên lượt đụng khoá rồi lùi vẫn có dòng ấy và vẫn thoát 0 ở chế độ nhanh. Ở đây đòi đủ sáu bước mã 0, không «bỏ lượt».
# Thoát: 0 lượt trọn, đúng trạng thái công tắc · 1 chưa trọn hay sai trạng thái · 2 sai cờ, thiếu nhật ký.
L="${1:-}"; M="${2:-}"; RC=0; GOM="gom hai tầng: BẬT"; GIA="đổi giá (GT6): BẬT"
case "$M" in chang-mot) CO=("$GOM"); KHONG=("$GIA");; chang-hai) CO=("$GOM" "$GIA"); KHONG=();; tat) CO=(); KHONG=("$GOM" "$GIA");; *) echo "kiem-luot: chặng phải là chang-mot | chang-hai | tat"; exit 2;; esac
[ -r "$L" ] || { echo "kiem-luot: không đọc được nhật ký «${L}»"; exit 2; }
do_() { echo "ĐỎ: $*"; RC=1; }
for c in "BỎ LƯỢT" "bỏ lượt" "JOB FAIL" "TIMEOUT"; do grep -qF -- "$c" "$L" && do_ "nhật ký có «${c}»: $(grep -m1 -F -- "$c" "$L" | cut -c1-160)"; done
for b in truoc-lan-claude transform-zalo phuong-tu-du-an transform-media refresh-bait-gap xep-hang-gia; do
  grep -qE "^JOB STEP \[zalo-import-daily\] bước $b mã 0 " "$L" || do_ "bước $b không ra mã 0"; done
for c in ${CO[@]+"${CO[@]}"}; do grep -qF -- "$c" "$L" || do_ "nhật ký thiếu «${c}»"; done
for c in ${KHONG[@]+"${KHONG[@]}"}; do grep -qF -- "$c" "$L" && do_ "nhật ký có «${c}» trong khi công tắc phải tắt"; done
[ $RC = 0 ] && echo "XANH: lượt nạp trọn, đúng $M"; exit $RC
