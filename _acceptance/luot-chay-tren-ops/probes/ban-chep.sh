#!/usr/bin/env bash
# ban-chep.sh [chon-nguon] — BT6b AC-9 (E10): đường đọc của trang so với câu đếm riêng trên sổ THẬT, rồi đo thời gian ở cỡ 90 ngày.
# Chỉ chép bảng job_step_runs từ bản chép DB máy thu sang DB của riêng lượt, xoá khi xong; nguồn chỉ được đọc.
# Nguồn (khuôn thuoc-van-hanh-nguon-kho/probes/may-thu.sh): LCO_NGUON có thì dùng; không thì tệp vai máy VAI=may-phat-trien → oneinvest_may_thu;
# còn lại → oneinvest (Mac mini, cần khoá s4 của đợt). Thoát 0 đạt · 1 lệch hay chậm · 2 thiếu nguồn · 3 bản chép chưa có sổ theo lịch.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
TEP="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}"; VAI=""
[ -f "$TEP" ] && VAI=$(sed -n 's/^VAI=//p' "$TEP" | tail -1 | tr -d "\"' ")
if [ -n "${LCO_NGUON:-}" ]; then NGUON="$LCO_NGUON"; elif [ "$VAI" = may-phat-trien ]; then NGUON=oneinvest_may_thu; else NGUON=oneinvest; fi
[[ "$NGUON" =~ ^oneinvest(_[a-z0-9_]+)?$ ]] || { echo "ban-chep: nguồn phải dạng oneinvest hoặc oneinvest_<…>, có «$NGUON»" >&2; exit 2; }
echo "ban-chep: nguồn chép $NGUON"
[ "${1:-}" = chon-nguon ] && exit 0
hoi() { "${DX[@]}" psql -U oneinvest -h localhost -At -v ON_ERROR_STOP=1 -d "$1" -c "$2"; }
[ "$(hoi postgres "SELECT 1 FROM pg_database WHERE datname = '$NGUON'")" = 1 ] || { echo "ban-chep: không có DB $NGUON" >&2; exit 2; }
CO=$(hoi "$NGUON" "SELECT count(*) FROM pg_attribute WHERE attrelid = to_regclass('job_step_runs') AND attname IN ('schedule', 'ends_run') AND NOT attisdropped") || exit 2
[ "$CO" = 2 ] || { echo "ban-chep: bản chép chưa có sổ theo lịch (migration 182), cần bản chép mới hơn"; exit 3; }
TEN="oneinvest_suite_lco_bc_$$"
trap '"${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$TEN" >/dev/null 2>&1 || echo "ban-chep: chưa xoá được $TEN"' EXIT
"${DX[@]}" createdb -U oneinvest -h localhost "$TEN" || exit 2
"${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner -t public.job_step_runs -t public.job_runs $NGUON | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $TEN" >/dev/null || exit 2
hoi "$TEN" "ANALYZE job_step_runs" >/dev/null || exit 2
cd app && DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN" node --import tsx ../_acceptance/luot-chay-tren-ops/probes/ban-chep.ts
