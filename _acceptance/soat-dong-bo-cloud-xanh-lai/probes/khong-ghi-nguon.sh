#!/usr/bin/env bash
# khong-ghi-nguon.sh — HT107 AC-6: chạy một lệnh, đòi số ghi của các DB dùng chung trước và sau bằng nhau. Gọi bên trong `db/db-thu.sh … --chay`:
#   bash db/db-thu.sh oneinvest_suite_<bộ> --chay bash _acceptance/soat-dong-bo-cloud-xanh-lai/probes/khong-ghi-nguon.sh <lệnh…>
# Số ghi = tổng dòng thêm, sửa, xoá của mọi bảng người dùng (pg_stat_user_tables), của DB nguồn chép và của `oneinvest` (chỗ test rơi về khi thiếu
# DATABASE_URL). Đối chứng: cùng phép đếm ấy trên DB của lượt phải thấy đúng một dòng vừa ghi. Chỉ in số.
# Thoát: mã của lệnh khi lệnh đỏ · 1 DB dùng chung bị ghi, hay phép đếm mù · 0 đạt.
set -uo pipefail
cd "$(dirname "$0")/../../.."
LUOT="${DATABASE_URL:-}"; LUOT="${LUOT%%\?*}"; LUOT="${LUOT##*/}"
[[ "$LUOT" =~ ^oneinvest_suite_ ]] || { echo "khong-ghi-nguon: DATABASE_URL phải trỏ DB của riêng lượt, có «${LUOT}»"; exit 1; }
NGUON="${DB_THU_NGUON:-}"
TEP_VAI="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}"
[ -z "$NGUON" ] && [ -f "$TEP_VAI" ] && NGUON=$(sed -nE 's/^(export[[:space:]]+)?DB_THU_NGUON=//p' "$TEP_VAI" | tail -1 | tr -d "\"' \r")
CHUNG="${NGUON:-oneinvest}"; [ "$CHUNG" = oneinvest ] || CHUNG="$CHUNG oneinvest"
CHUNG="${KGN_DB:-$CHUNG}"  # KGN_DB: lối thử chiều đỏ, chỉ nhận DB của lượt
[ -z "${KGN_DB:-}" ] || [ "$KGN_DB" = "$LUOT" ] || { echo "khong-ghi-nguon: KGN_DB chỉ nhận DB của lượt"; exit 1; }
hoi() { local db="$1"; shift; docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -q -At -v ON_ERROR_STOP=1 -d "$db" "$@"; }
# Bộ đếm được tiến trình phục vụ đẩy ra khi ngắt kết nối; chờ 2 giây cho mọi kết nối vừa đóng đẩy xong.
dem() { hoi "$1" -c "SELECT coalesce(sum(n_tup_ins + n_tup_upd + n_tup_del), 0) FROM pg_stat_user_tables"; }
sleep 2
truoc=()
for d in $CHUNG; do n=$(dem "$d") || { echo "khong-ghi-nguon: không đọc được số ghi của $d"; exit 1; }; truoc+=("$n"); done
"$@"; ma=$?
sleep 2
hong=0; i=0
for d in $CHUNG; do
  n=$(dem "$d") || { echo "khong-ghi-nguon: không đọc lại được số ghi của $d"; exit 1; }
  if [ "$n" = "${truoc[$i]}" ]; then echo "PASS không ghi $d: số ghi trước ${truoc[$i]}, sau $n"; else echo "FAIL $d bị ghi: số ghi trước ${truoc[$i]}, sau $n"; hong=1; fi
  i=$((i + 1))
done
# Đối chứng: ghi một dòng vào DB của lượt, phép đếm phải tăng đúng một.
hoi "$LUOT" -c "CREATE TABLE public.kgn_doi_chung (x int)" >/dev/null || hong=1
a=$(dem "$LUOT"); hoi "$LUOT" -c "INSERT INTO public.kgn_doi_chung VALUES (1)" >/dev/null; sleep 2; b=$(dem "$LUOT")
hoi "$LUOT" -c "DROP TABLE public.kgn_doi_chung" >/dev/null
if [ "$((b - a))" = 1 ]; then echo "PASS đối chứng: ghi một dòng vào DB của lượt thì số ghi tăng 1"; else echo "FAIL phép đếm mù: ghi một dòng mà số ghi đổi từ $a sang $b"; hong=1; fi
[ "$ma" = 0 ] || exit "$ma"
exit "$hong"
