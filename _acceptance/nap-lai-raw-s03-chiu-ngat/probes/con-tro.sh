#!/usr/bin/env bash
# con-tro.sh — ZC25 AC-11: con trỏ nạp hỏng thì dừng; ghi con trỏ không mất mốc cũ. Chạy chính hai tệp bọc với node giả, không DB.
# Chiều đỏ trên bản sao: tệp bọc của commit gốc · ghi thẳng bằng echo · không nhận mốc 0 · bỏ qua lỗi ghi con trỏ. Thoát 0 đạt · 1 đỏ.
set -uo pipefail
source "$(dirname "$0")/chung.sh"
lay_cay_cu
chay() { CON_TRO_GOC="$1" node --test --test-reporter=spec scripts/zalo-import-con-tro.test.mjs > "$2" 2>&1; }
pha() { chep_cay "$T/$1"; for f in zalo-import-daily apify-facebook-daily; do thay "$T/$1/scripts/$f.sh" "$2" "$3" || exit 2; done; }
pha ghi-thang "printf '%s\n' \"\$2\" > \"\$1.tam\" && mv -f \"\$1.tam\" \"\$1\" ||" "echo \"\$2\" > \"\$1\" ||"
pha khong-moc-0 '[ "$moc" = "00000000T000000" ] || [[ "$moc" =~ $khuon ]] || return 3' '[[ "$moc" =~ $khuon ]] || return 3'
chep_cay "$T/nuot-loi"; for f in zalo-import-daily apify-facebook-daily; do thay "$T/nuot-loi/scripts/$f.sh" '— lượt sau nạp lại từ mốc cũ" >&2; return 1; }' '— lượt sau nạp lại từ mốc cũ" >&2; return 0; }' || exit 2; done
chay "$R" "$T/nay"; MA=$?; /usr/bin/grep -E '^ *[✔✖]|^ℹ (tests|pass|fail|skipped)' "$T/nay"
[ $MA = 0 ] && [ "$(dem "$T/nay" pass)" = 43 ] && [ "$(dem "$T/nay" skipped)" = 0 ] && dat "43 ca con trỏ trên hai tệp bọc" || hong "con trỏ: mã $MA, đạt $(dem "$T/nay" pass)/43"
# do <bản> <nhãn> <mẫu tên ca>: bản ấy phải đỏ ở đúng ca nêu tên
do_ca() { chay "$1" "$T/do" && { hong "chiều đỏ: $2 mà mọi ca vẫn xanh"; return; }
  /usr/bin/grep -qE "^ *✖ .*($3)" "$T/do" && dat "chiều đỏ: $2 → $(/usr/bin/grep -E "^ *✖ .*($3)" "$T/do" | head -1 | tr -s ' ')" || hong "chiều đỏ: $2 không đỏ ở ca «$3»"; }
do_ca "$GOC_CU" "tệp bọc của commit gốc với con trỏ rỗng" "con trỏ tin, zalo-import-daily, rỗng"
do_ca "$T/ghi-thang" "ghi thẳng bằng echo" "mỗi lần ghi là một tệp mới"
do_ca "$T/nuot-loi" "bỏ qua lỗi ghi con trỏ" "ghi con trỏ hỏng thì lượt không được xanh"
do_ca "$T/khong-moc-0" "không nhận mốc 0" "mốc 0: nạp như thường"
exit $FAIL
