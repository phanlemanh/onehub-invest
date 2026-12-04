#!/usr/bin/env bash
# that.sh — hồ sơ db-thu-nguon E5, trên Postgres thật :5433 của máy có DB nguồn khác oneinvest (M5: oneinvest_may_thu).
# Đo bằng chính DB: bản chép một DB có lược đồ trùng nguồn và có thống kê (pg_stats); bản mẫu của --chay dựng từ nguồn,
# dấu mang tiền tố nguồn, DB của lượt trùng lược đồ nguồn. Đối chứng cùng nguồn: bản chép bằng script bỏ bước ANALYZE
# thì pg_stats rỗng — thước phân biệt được. Nguồn chỉ được đọc; mọi DB thử tên oneinvest_suite_dn*, xoá khi xong.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
SH="$ROOT/db/db-thu.sh"
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
hoi() { docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$1" -q -At -v ON_ERROR_STOP=1 -c "$2"; }
co_db() { hoi postgres "SELECT count(*) FROM pg_database WHERE datname = '$1'"; }
dau_cua() { docker exec -i -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db \
  psql -U oneinvest -h localhost -q -At -v ON_ERROR_STOP=1 -d "$1" -c "$(cat "$ROOT/db/dau-luoc-do.sql")"; }
thong_ke() { hoi "$1" "SELECT count(*) FROM pg_stats WHERE schemaname = 'public' AND tablename = 'sale_offers'"; }
unset DATABASE_URL TEST_DATABASE_URL_ADMIN CI

TEP_VAI="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}"
NGUON="${DB_THU_NGUON:-}"
[ -n "$NGUON" ] || { [ -f "$TEP_VAI" ] && NGUON=$(sed -n 's/^DB_THU_NGUON=//p' "$TEP_VAI" | tail -1 | tr -d "\"' "); } || true
[ -n "$NGUON" ] && [ "$NGUON" != oneinvest ] || { echo "E5 thiếu nguồn: máy này không khai DB_THU_NGUON khác oneinvest"; exit 2; }
[ "$(co_db "$NGUON")" = 1 ] || { echo "E5 thiếu nguồn: không có DB $NGUON trên :5433"; exit 2; }
export DB_THU_NGUON="$NGUON"
DAU_NGUON=$(dau_cua "$NGUON")
[ "$(thong_ke "$NGUON")" -gt 0 ] || { echo "E5 thước hỏng: chính nguồn $NGUON không có thống kê sale_offers"; exit 3; }

A=oneinvest_suite_dna_$$; B=oneinvest_suite_dnb_$$
T=$(mktemp -d)
don() { for x in "$A" "$B"; do "${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$x" >/dev/null 2>&1 || true; done; rm -rf "$T"; }
trap don EXIT

# 1. Đường chép một DB.
t0=$SECONDS
bash "$SH" "$A" >/dev/null
echo "chép một DB từ $NGUON: $((SECONDS - t0)) s"
[ "$(dau_cua "$A")" = "$DAU_NGUON" ] || { echo "E5 lược đồ bản chép khác nguồn $NGUON"; exit 1; }
[ "$(thong_ke "$A")" -gt 0 ] || { echo "E5 bản chép một DB thiếu thống kê"; exit 1; }

# 2. Đối chứng cùng nguồn: script bỏ bước ANALYZE thì pg_stats rỗng. Chỉ đi đường một DB với tên riêng của probe: không bao giờ
#    --chay, để bản mẫu dùng chung không mang dấu đúng mà thiếu thống kê.
sed '/-d "\$TEN" -c "VACUUM ANALYZE"/,+1d' "$SH" > "$ROOT/db/.db-thu-doi-chung-$$.sh"
trap 'rm -f "$ROOT/db/.db-thu-doi-chung-$$.sh"; don' EXIT
! /usr/bin/grep -q 'VACUUM ANALYZE $TEN lỗi' "$ROOT/db/.db-thu-doi-chung-$$.sh" || { echo "E5 thước hỏng: không cắt được bước ANALYZE"; exit 3; }
bash "$ROOT/db/.db-thu-doi-chung-$$.sh" "$B" >/dev/null
[ "$(thong_ke "$B")" = 0 ] || { echo "E5 thước hỏng: bản chép không ANALYZE vẫn có thống kê"; exit 3; }
"${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$B" >/dev/null

# 3. Đường --chay: mẫu dựng từ nguồn (dấu mang tiền tố), DB của lượt trùng lược đồ nguồn và có thống kê.
export -f hoi dau_cua thong_ke; export ROOT
bash "$SH" oneinvest_suite_dnc --chay bash -c 'd=${DATABASE_URL##*/}; { echo "$d"; thong_ke "$d"; dau_cua "$d"; } > "$0"' "$T/luot"
DL=$(sed -n 1p "$T/luot"); TK=$(sed -n 2p "$T/luot"); DAU_LUOT=$(sed -n '3,$p' "$T/luot")
[[ "$DL" =~ ^oneinvest_suite_dnc_[0-9]+$ ]] || { echo "E5 lượt --chay không chạy tới lệnh"; exit 1; }
GHI=$(hoi postgres "SELECT shobj_description(oid, 'pg_database') FROM pg_database WHERE datname = 'oneinvest_suite_mau'")
[ "${GHI%% *}" = "$NGUON:$DAU_NGUON" ] || { echo "E5 bản mẫu không dựng từ $NGUON (dấu «${GHI%% *}»)"; exit 1; }
[ "$DAU_LUOT" = "$DAU_NGUON" ] || { echo "E5 DB của lượt --chay khác lược đồ nguồn $NGUON"; exit 1; }
[ "${TK:-0}" -gt 0 ] || { echo "E5 DB của lượt --chay thiếu thống kê"; exit 1; }
[ "$(co_db "$DL")" = 0 ] || { echo "E5 DB của lượt còn sót"; exit 1; }
[ "$(dau_cua "$NGUON")" = "$DAU_NGUON" ] || { echo "E5 lược đồ nguồn đổi trong lúc đo"; exit 1; }
# Không để lại bản chép cỡ DB máy thu: xoá hai bản của probe rồi đếm mọi DB mang tiền tố của probe.
"${DX[@]}" dropdb -U oneinvest -h localhost --force --if-exists "$A" >/dev/null
[ "$(hoi postgres "SELECT count(*) FROM pg_database WHERE datname ~ '^oneinvest_suite_dn[abc]_[0-9]+\$'")" = 0 ] || { echo "E5 sót bản chép"; exit 1; }
echo "E5 đạt"
