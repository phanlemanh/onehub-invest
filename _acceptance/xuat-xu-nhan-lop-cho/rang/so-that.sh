#!/usr/bin/env bash
# so-that.sh: áp 188 rồi ghi xuất xứ nhãn cũ trên DB của riêng lượt, chép từ bản DB máy thu ở M5 (E9). Tệp rút gọn từ sổ thật nằm ngoài kho; đường dẫn và băm
# truyền bằng NB2_TEP_RUT_GON, NB2_BAM_RUT_GON. Thoát 0 đạt · 1 lệch số · 2 thiếu biến, thiếu tệp, sai băm hay không có DB để chép. Chỉ in số đếm.
set -uo pipefail
goc=$(cd "$(dirname "$0")/../../.." && pwd) || exit 2
[ -n "${NB2_TEP_RUT_GON:-}" ] && [ -n "${NB2_BAM_RUT_GON:-}" ] || { echo "so-that: thiếu NB2_TEP_RUT_GON hoặc NB2_BAM_RUT_GON" >&2; exit 2; }
[ -f "$NB2_TEP_RUT_GON" ] || { echo "so-that: không thấy tệp rút gọn" >&2; exit 2; }
[ "$(shasum -a 256 "$NB2_TEP_RUT_GON" | cut -d' ' -f1)" = "$NB2_BAM_RUT_GON" ] || { echo "so-that: tệp rút gọn sai băm" >&2; exit 2; }
unset DATABASE_URL CI
bash "$goc/db/db-thu.sh" oneinvest_suite_nb2 --chay node "$goc/_acceptance/xuat-xu-nhan-lop-cho/rang/so-that.mjs"
ma=$?
[ "$ma" = 3 ] && exit 2
exit "$ma"
