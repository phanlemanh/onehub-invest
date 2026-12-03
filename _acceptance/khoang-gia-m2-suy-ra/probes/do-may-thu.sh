#!/usr/bin/env bash
# E4 (AC-4): đo trên DB thử chép từ DB máy thu (db/db-thu.sh), không ghi DB `oneinvest`. Dựng DB thử riêng, áp migration mới của
# hàng, chấm hai lần bằng xep-hang-gia (có và không bước 425), rồi đếm độc lập bằng SQL viết riêng trong
# pipeline/scripts/khoang-gia-suy-ra-do.mjs (không dùng 425): số nhãn, băm offer_price_rank hai lần chấm, kiểm ngược.
# Đối chứng: --doi-chung-diem-giua (nhãn theo điểm giữa dải) phải ra số nhãn khác và thoát khác 0. Xoá DB thử khi xong.
set -euo pipefail
goc="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
TEN=oneinvest_cg16_do_$$
export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
trap 'bash "$goc/db/db-thu.sh" "$TEN" --xoa >/dev/null 2>&1 || echo "do-may-thu: chưa xoá được $TEN"' EXIT
bash "$goc/db/db-thu.sh" "$TEN"
cd "$goc/pipeline"
node scripts/khoang-gia-suy-ra-do.mjs "$@"
