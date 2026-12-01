#!/usr/bin/env bash
# E8 (AC-8) của NG0: đo trên DB thử chép từ DB máy thu (db/db-thu.sh), không ghi DB `oneinvest`. Dựng DB thử riêng
# oneinvest_ng0_do_<pid>, chạy probes/do-may-thu.mjs (đếm độc lập trước giao dịch → BEGIN → dựng đuổi kịp → bật công tắc S06 +
# dungNguoi → đếm sau → ROLLBACK, in bảng, xét điều kiện E8 và năm mục của ap-may-thu.md). Xoá DB thử khi xong (trap EXIT).
# Đối chứng: `--khong-s06` (bộ dựng từ bản chép lib bỏ S06 khỏi NGUON_GOP) phải thoát khác 0, thông điệp nêu số sau = trước.
set -euo pipefail
goc="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
TEN=oneinvest_ng0_do_$$
export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
trap 'bash "$goc/db/db-thu.sh" "$TEN" --xoa >/dev/null 2>&1 || echo "do-may-thu: chưa xoá được $TEN"' EXIT
bash "$goc/db/db-thu.sh" "$TEN"
node "$goc/_acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/do-may-thu.mjs" "$@"
