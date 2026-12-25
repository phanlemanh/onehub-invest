#!/usr/bin/env bash
# m5-an-toan.sh — chạy một lệnh chạm bản chép trên M5 dưới ba rào của giám sát (25/12): ổ đĩa ≥ 60 GB lúc khởi; dưới 40 GB giữa chừng thì
# dừng lượt của chính hồ sơ này (db-thu tự xoá bản chép); bản mẫu oneinvest_suite_mau phải còn dùng được, vì db-thu dựng lại mẫu cũ bằng
# một lượt pg_dump dài từ oneinvest_may_thu. Không lệnh → chỉ in tình trạng. Không phải lượt chấm.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.."
VAI_TEP="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}"
grep -Eq '^(export +)?VAI="?may-phat-trien' "$VAI_TEP" 2>/dev/null || { echo "dừng: chỉ chạy trên M5"; exit 3; }
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
hoi() { "${DX[@]}" psql -U oneinvest -h localhost -q -At -d postgres -c "$1"; }
o_may() { df -g "$HOME" | awk 'NR==2 {print $4}'; }
o_vm() { "${DX[@]}" df -BG --output=avail /var/lib/postgresql | tail -1 | tr -dc '0-9'; }
nho() { local a b; a=$(o_may); b=$(o_vm); [ "${a:-0}" -lt "${b:-0}" ] && echo "${a:-0}" || echo "${b:-0}"; }
echo "ổ còn: máy $(o_may) GB, VM $(o_vm) GB; tải $(sysctl -n vm.loadavg)"
hoi "SELECT datname, pg_size_pretty(pg_database_size(oid)) FROM pg_database WHERE datname IN ('oneinvest_may_thu', 'oneinvest_suite_mau') OR datname ~ '^oneinvest_suite_.*_[0-9]+$' ORDER BY 1"
echo "phiên đang nối:"; hoi "SELECT datname, state, left(query, 60), now() - query_start FROM pg_stat_activity WHERE datname LIKE 'oneinvest%'"
NGUON=$(sed -nE 's/^(export[[:space:]]+)?DB_THU_NGUON=//p' "$VAI_TEP" | tail -1 | tr -d "\"' \r"); NGUON=${NGUON:-oneinvest}
t0=$(date +%s); DAU=$(bash db/db-thu.sh --dau | sed -nE "/^[0-9a-f]{32}$/p"); echo "nguồn chép $NGUON, đọc dấu $(( $(date +%s) - t0 )) s"
[ "$NGUON" = oneinvest ] || DAU="$NGUON:$DAU"
GHI=$(hoi "SELECT shobj_description(oid, 'pg_database') FROM pg_database WHERE datname = 'oneinvest_suite_mau'")
echo "dấu nguồn $DAU; mẫu ghi $GHI"
CON=$(( 86400 - ($(date +%s) - ${GHI##* }) ))
if [ -n "$GHI" ] && [ "${GHI%% *}" = "$DAU" ] && [ "$CON" -gt 0 ]; then echo "mẫu: dùng được thêm $((CON / 60)) phút"; else echo "mẫu: KHÔNG dùng được (cùng dấu: $([ "${GHI%% *}" = "$DAU" ] && echo có || echo không), hạn còn $((CON / 60)) phút) — db-thu sẽ dựng lại"; CON=0; fi
[ "$#" -gt 0 ] || exit 0
[ "$(nho)" -ge 60 ] || { echo "dừng: ổ dưới 60 GB"; exit 5; }
[ "$CON" -gt 600 ] || { echo "dừng: mẫu không dùng được, chạy thì db-thu dựng lại"; exit 6; }
"$@" & LENH=$!
( while sleep 20; do g=$(nho); if [ "$g" -lt 40 ]; then echo "ổ còn $g GB, dưới 40 — dừng lượt PB44"; pkill -TERM -f 'db/db-thu.sh oneinvest_suite_pb44_'; exit; fi; done ) & CANH=$!
wait "$LENH"; r=$?
kill "$CANH" 2>/dev/null; wait "$CANH" 2>/dev/null
echo "xong mã $r; ổ còn: máy $(o_may) GB, VM $(o_vm) GB; DB PB44 còn lại: $(hoi "SELECT count(*) FROM pg_database WHERE datname LIKE 'oneinvest_suite_pb44_%'")"
exit $r
