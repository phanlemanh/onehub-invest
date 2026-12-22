#!/usr/bin/env bash
# PB41 chặng A, bước A2b: hỏi khoá thật (không hiện chữ), chụp mã dự án, đo các đường danh bạ. Chạy trên Mac mini:
#   bash kiem-sau.sh [địa chỉ, mặc định https://vnre.io] [--chang-b]
# --chang-b (ap.md bước B4): thêm phép so số của API với sổ máy thu và tra mọi mã đã chụp ở ~/.local/share/onehub/pb41.
# Chỉ đọc. Khoá chỉ sống trong tiến trình này, không in, không ghi tệp. Thoát 0 khi cả hai phép kiểm đạt, 1 khi có ô không
# đạt, 2 khi thiếu thứ để kiểm (chưa gọi API).
set -u
CHANG_B=0
[ "${!#}" = --chang-b ] && { CHANG_B=1; set -- "${@:1:$#-1}"; }
BASE="${1:-https://vnre.io}"
THEM=()
DICH=706 # số dự án API trả ở chặng A, đo 21/12
if [ "$CHANG_B" = 1 ]; then
  export DATABASE_URL="${DATABASE_URL:-postgres://oneinvest:oneinvest@localhost:5433/oneinvest}"
  # Sổ giữ cả dự án đã hết tin nên số chỉ tăng dần: đích lấy từ sổ máy thu, không ghim 706.
  DICH="$(docker exec -e PGPASSWORD=oneinvest -e PGOPTIONS='-c default_transaction_read_only=on' one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc \
    "SELECT count(*) FROM registry_projects WHERE status = 'active'" 2>/dev/null)"
  [[ "$DICH" =~ ^[1-9][0-9]*$ ]] || { echo "Chưa đọc được sổ dự án ở máy thu (bước B1 chưa chạy?) — chưa gọi gì"; exit 2; }
  THEM=(--so-du-an --ma-da-giao "$HOME"/.local/share/onehub/pb41/ma-da-giao-*.json)
fi
# Một mã nguồn có thật, chỉ để thử API có từ chối nó không; không in ra.
MA_NGUON_THU="$(docker exec -e PGPASSWORD=oneinvest -e PGOPTIONS='-c default_transaction_read_only=on' one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc \
  "SELECT regexp_replace(value,'^du_an/','') FROM registry_aliases WHERE kind='ma_nguon' AND retired_at IS NULL AND source ~ '^S[0-9]{2}\$' AND object_key LIKE 'node:%' AND length(value) BETWEEN 12 AND 30 ORDER BY id LIMIT 1" 2>/dev/null)"
[ -n "$MA_NGUON_THU" ] || { echo "Chưa đọc được mã nguồn thử ở máy thu nên không kiểm được khoá danh bạ — chưa gọi gì"; exit 2; }
export MA_NGUON_THU
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
printf 'Dán khoá thật (vnre_live_…) rồi bấm Enter — chữ không hiện ra: '
IFS= read -rs VNRE_KHOA_DO; echo
VNRE_KHOA_DO="$(printf %s "$VNRE_KHOA_DO" | tr -d '[:space:]')"
case "$VNRE_KHOA_DO" in
  vnre_live_*) ;;
  *) echo "Chuỗi vừa dán không phải khoá thật (phải mở đầu bằng vnre_live_) — chưa gọi gì"; exit 2 ;;
esac
export VNRE_KHOA_DO
ma=0
node "$GOC/_acceptance/data-api-du-an-cho-inventory/chang-a/chup-ma.mjs" --base "$BASE" --dich "$DICH" || ma=1
echo "—"
node "$GOC/pipeline/scripts/do-danh-ba-cloud.mjs" --base "$BASE" ${THEM[@]+"${THEM[@]}"} || ma=1
[ "$ma" = 0 ] && echo "XONG: đạt cả hai phép kiểm" || echo "CHƯA ĐẠT: gửi các dòng trên cho phiên PB41"
exit "$ma"
