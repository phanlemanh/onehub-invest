#!/bin/bash
# VHZ3 mục 0: kiểm trước khi cài và khởi động lại. CHỈ ĐỌC, không cài, không khởi động lại. Chạy từ checkout chính, HAI lượt cách nhau ít nhất 60 phút.
# Lượt một in ba dòng MAS3_…; đặt ba giá trị ấy làm biến môi trường rồi chạy lượt hai. Lượt hai thoát 0 mới được làm tiếp.
# Dùng lại tám điều kiện của tien-kiem.mjs. Riêng điều kiện 6 (so dist từng byte với bản không vá) không hợp với bản có mã album: cai.sh bước 1.2 làm thay.
set -uo pipefail
KHO="${KHO:-$HOME/dev/onehub-invest}"
export MAS3_PATCH="$KHO/collector/openclaw/hoi-phien-s03-extension.patch"
RA="$(node "${TIEN_KIEM:-$KHO/collector/openclaw/tests/ma-album/tien-kiem.mjs}" 2>&1)"
grep -E "^(ok  |ĐỎ  ) E7 |^MAS3_" <<< "$RA"
SO="$(grep -cE "^(ok  |ĐỎ  ) E7 [1-8]\." <<< "$RA")"
[ "$SO" = 8 ] || { echo "DỪNG 0: chỉ đọc được $SO/8 điều kiện. KHÔNG cài, KHÔNG khởi động lại: $(tail -1 <<< "$RA")"; exit 1; }
DO="$(grep -E "^ĐỎ   E7 " <<< "$RA" | grep -vE "^ĐỎ   E7 6\.")"
[ -z "$DO" ] || { echo "DỪNG 0: KHÔNG cài, KHÔNG khởi động lại. Còn đỏ:"; echo "$DO"; exit 1; }
echo "ĐỦ ĐIỀU KIỆN (bảy điều; điều 6 do cai.sh kiểm). Giữ ba dòng MAS3_ của lượt này cho tệp mốc của lệnh phán lùi."
