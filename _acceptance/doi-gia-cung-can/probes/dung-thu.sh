# dung-thu.sh — nguồn chép DB thử của các probe GT6 (source từ cong-tac.sh, lich-su-db.sh, duong-noi.sh, chi-so.sh, hai-luot.sh).
# Khuôn _acceptance/khoa-gom-hai-tang/probes/dung-thu.sh, đổi tiền tố DB thử thành oneinvest_gt6_* và sổ DB thử riêng.
# dung_thu <oneinvest_gt6_*>:
#   GT6_NGUON vắng → bash db/db-thu.sh: chép DB oneinvest của chính máy (đúng trên máy thu, dưới khoá s4).
#   GT6_NGUON=<db> → CREATE DATABASE <tên> TEMPLATE <db>. Trên M5 đặt GT6_NGUON=oneinvest_may_thu (bản chép DB máy thu đã đẩy sang M5).
#   Chỉ nhận oneinvest_may_thu hoặc oneinvest_suite_*.
# ANALYZE ngay sau khi dựng (bản nhân TEMPLATE không mang thống kê — câu đọc offer_building của transform chọn kế hoạch treo, 04/12).
# Mỗi probe dựng MỘT DB thử, xoá trong trap EXIT; kiểm ổ còn ≥ 2 lần cỡ bản chép trước khi chép (sự cố 18/12).
phan_tich() { local t0=$SECONDS; docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$1" -q -v ON_ERROR_STOP=1 -c "ANALYZE" >/dev/null || { echo "ĐỎ: ANALYZE $1 lỗi"; return 1; }; echo "  ANALYZE $1: $((SECONDS - t0))s"; }
export GT6_CHU_PID="${GT6_CHU_PID:-$$}"
# GT6_NGUON vắng: đọc DB_THU_NGUON như db/db-thu.sh (biến môi trường → tệp vai máy HAI_MAY_ENV, mặc định ~/.config/onehub/hai-may.env).
# Trên M5 tệp vai ghi DB_THU_NGUON=oneinvest_may_thu → đi đường TEMPLATE; máy thu không ghi dòng ấy → giữ đường db-thu.sh.
if [ -z "${GT6_NGUON:-}" ]; then
  _N="${DB_THU_NGUON:-}"; _V="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}"
  [ -z "$_N" ] && [ -f "$_V" ] && _N=$(sed -nE 's/^(export[[:space:]]+)?DB_THU_NGUON=//p' "$_V" | tail -1 | tr -d "\"' \r")
  [ "$_N" = oneinvest_may_thu ] && GT6_NGUON=oneinvest_may_thu
  unset _N _V
fi
GT6_DB=_acceptance/doi-gia-cung-can/probes/gt6-db.mjs
U() { echo "postgres://oneinvest:oneinvest@localhost:5433/$1"; }
# nhan_cho <đích> <nguồn>: CREATE DATABASE … TEMPLATE đòi không ai nối vào nguồn. Phiên khác đang đọc nguồn (vd db-thu.sh pg_dump dựng lại oneinvest_suite_mau,
# 24/12: E5, E7, E8, E9 đỏ vì vậy) thì CHỜ rồi thử lại, tối đa GT6_CHO_NGUON giây; không ngắt phiên của ai. Lỗi khác thì đỏ ngay, không thử lại.
nhan_cho() {
  local han=$((SECONDS + ${GT6_CHO_NGUON:-900})) nghi="${GT6_NGHI_NGUON:-20}" loi t0=$SECONDS
  while :; do
    loi="$(docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d postgres -v ON_ERROR_STOP=1 -q \
      -c "DROP DATABASE IF EXISTS $1 WITH (FORCE)" -c "CREATE DATABASE $1 TEMPLATE $2" 2>&1 >/dev/null)" && { [ $((SECONDS - t0)) -lt "$nghi" ] || echo "  chép $2 xong sau $((SECONDS - t0))s (kể cả chờ)"; return 0; }
    case "$loi" in *"source database \"$2\" is being accessed by other users"*) ;; *) echo "$loi" >&2; return 1;; esac
    [ $SECONDS -lt $han ] || { echo "$loi" >&2; echo "ĐỎ: $2 vẫn có phiên khác nối sau $((SECONDS - t0))s — không ngắt phiên của ai"; return 1; }
    echo "  $2 đang có phiên khác nối — chờ ${nghi}s"; sleep "$nghi"
  done
}
dung_thu() {
  [[ "$1" =~ ^oneinvest_gt6_[a-z0-9_]+$ ]] || { echo "ĐỎ: DB thử phải là oneinvest_gt6_* ($1)"; return 2; }
  node $GT6_DB quet || true
  if [ -z "${GT6_NGUON:-}" ]; then node $GT6_DB du-cho --bo-staging oneinvest || return 2; else node $GT6_DB du-cho "$GT6_NGUON" || return 2; fi
  if [ -z "${GT6_NGUON:-}" ]; then node $GT6_DB ghi-so "$1"; bash db/db-thu.sh "$1" >/dev/null || return; phan_tich "$1"; return; fi
  [[ "$GT6_NGUON" =~ ^oneinvest_(may_thu|suite_[a-z0-9_]+)$ ]] || { echo "ĐỎ: GT6_NGUON chỉ nhận oneinvest_may_thu hay oneinvest_suite_* ($GT6_NGUON)"; return 2; }
  node $GT6_DB ghi-so "$1"
  nhan_cho "$1" "$GT6_NGUON" || return 1
  echo "  DB thử $1 dựng từ $GT6_NGUON"; phan_tich "$1"
}
# chay_tz <db> <tệp transform> <tệp log>: một lượt nạp S03 thật trên DB thử, in giây; lỗi thì in đuôi log và trả 1.
chay_tz() { local t0=$SECONDS; DATABASE_URL="$(U "$1")" node "$2" > "$3" 2>&1 || { tail -5 "$3"; echo "ĐỎ: transform lỗi trên $1"; return 1; }; echo "  transform $1: $((SECONDS - t0))s"; { grep -E "^(gom hai tầng|đổi giá)" "$3" || true; } | sed 's/^/    /'; }
