#!/usr/bin/env bash
# GT17 E8 (AC-7): lệnh bật có kiểm trên DB thử, đếm dòng ops_audit trước và sau mỗi lần gọi. Hồ sơ đã ký hay chưa ký là tệp dựng trong cây riêng, hồ sơ thật không đổi.
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
. _acceptance/bat-doi-gia-cung-can/probes/khung.sh
A=oneinvest_gt6_g17a_$$
cay_ma NAY HEAD
db_moi $A
lenh() { DATABASE_URL="$(U $A)" node "$NAY/pipeline/cong-tac-gom-tin.mjs" "$@" --ly-do "phép đo GT17"; }
# o <ô> <mã thoát mong> <số dòng tăng mong> <điều kiện thiếu mong, - là không có> <đối số của lệnh>: điều kiện thiếu phải đúng một mình nó.
o() { local n0 n1 ma th; n0=$(v $A dem-cong-tac); lenh "${@:5}" > "$X/o.log" 2>&1; ma=$?; n1=$(v $A dem-cong-tac)
  th="$(sed -nE 's/^KHÔNG BẬT — ([a-z0-9-]+):.*/\1/p' "$X/o.log" | paste -sd, -)"
  if [ $ma = "$2" ] && [ $((n1 - n0)) = "$3" ] && [ "${th:--}" = "$4" ]; then echo "  ${1}: thoát ${ma}, +$((n1 - n0)) dòng, thiếu ${th:--}"
  else echo "ĐỎ: ${1}: thoát ${ma} (mong ${2}), +$((n1 - n0)) dòng (mong ${3}), thiếu ${th:--} (mong ${4})"; tail -3 "$X/o.log" | cut -c1-300; RC=1; fi; }
for hs in bat-doi-gia-cung-can ghep-tin-vao-danh-muc ro-quang-cao-ngoai-so-tin; do f="$NAY/_acceptance/$hs/contract.md"; cp "$f" "$X/hs"
  printf -- '---\nstatus: approved\n---\nKý xong thì đầu tệp ghi status: signed-off.\n' > "$f"; o "hồ sơ ${hs} chưa ký" 3 0 ho-so-chua-ky hai-tang bat
  grep -q "_acceptance/${hs} " "$X/o.log" || { echo "ĐỎ: lệnh không nêu tên hồ sơ ${hs}"; RC=1; }; cp "$X/hs" "$f"; done
ap $A $M176; o "hai tầng đang tắt" 3 0 gt5-chua-bat doi-gia bat
o "chỉ thử, đủ điều kiện" 0 0 - hai-tang bat --thu
# Lượt nạp thật (transform-zalo.mjs của cây đang chấm) đang mở giao dịch: lệnh bật phải thấy khoá của chính nó. Đủ rồi thì giết, giao dịch tự lùi.
DATABASE_URL="$(U $A)" node "$NAY/pipeline/transform-zalo.mjs" > "$X/nap.log" 2>&1 & NAP=$!
v $A cho-khoa 120 || { RC=1; tail -3 "$X/nap.log" | cut -c1-200; }
o "lượt nạp thật đang chạy" 3 0 dang-nap hai-tang bat
kill -0 $NAP 2>/dev/null || { echo "ĐỎ: lượt nạp đã dừng trước khi đo xong"; RC=1; }
kill -KILL $NAP 2>/dev/null; wait $NAP 2>/dev/null; v $A cho-ranh 120 || RC=1
o "đủ điều kiện, hai tầng" 0 1 - hai-tang bat
ap $A $L176; o "chưa có 176" 3 0 chua-ap-176 doi-gia bat; ap $A $M176
o "đủ điều kiện, đổi giá" 0 1 - doi-gia bat
o "đổi giá đang bật mà bật hai tầng" 3 0 doi-gia-dang-bat hai-tang bat
o "tắt hai tầng khi đổi giá còn bật" 0 1 - hai-tang tat
ket lenh-bat
