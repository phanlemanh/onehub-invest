#!/usr/bin/env bash
# E6 (AC-6): đo trên DB thử chép từ DB máy thu (db/db-thu.sh), không ghi DB `oneinvest`. Áp 121 nếu bản chép chưa có, chấm bằng
# xep-hang-gia, rồi probes/do-may-thu.mts đi hết danh sách bán không lọc và đếm căn có số dòng ≠ min(số tab, 20) ở bản trước hàng và
# bản sau hàng. Đối chứng: --truoc-hang dùng bản trước hàng làm bản «sau», phải thoát khác 0 khi có căn suy ra. Xoá DB thử khi xong.
set -euo pipefail
goc="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
TEN=oneinvest_cg22_do_$$
export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
trap 'bash "$goc/db/db-thu.sh" "$TEN" --xoa >/dev/null 2>&1 || echo "do-may-thu: chưa xoá được $TEN"' EXIT
bash "$goc/db/db-thu.sh" "$TEN"
cd "$goc/app"
node --import tsx "$goc/_acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/do-may-thu.mts" "$@"
