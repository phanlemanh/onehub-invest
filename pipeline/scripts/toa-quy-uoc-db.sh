#!/usr/bin/env bash
# toa-quy-uoc-db.sh — hồ sơ ghi-suy-ra-tu-quy-uoc-nhom (GCQ2) AC-9 / E9: thước dữ liệu thật trên DB thử chép từ DB máy thu, không chạm DB
# nguồn. Chạy trên M5 ở S4 (luật GS: không chạy ca chạm DB :5433 trên Mac mini khi không giữ s4).
#   do          dựng DB thử riêng (mặc định oneinvest_p1_gcq2_do; GCQ2_DB đổi tên, phải dạng oneinvest_<…> khác oneinvest, sai → thoát 2),
#               áp 152 + 155; quy ước phải là bản ĐÃ DUYỆT: bản chép có sẵn thì dùng, bảng rỗng thì nạp tệp GCQ2_QUY_UOC (tệp đã duyệt,
#               gitignored ở máy), không có tệp thì thoát 2 — không bao giờ tự dựng nháp; đo bằng lệnh GCQ1; rồi toa-quy-uoc-do.mjs: số tin
#               S03 căn hộ muc='toa' trước / sau lần một / sau lần hai / sau tắt, nhóm bật kèm n và tỉ lệ, đè (SQL riêng của thước),
#               băm phát biểu tin nhóm chưa bật; đỏ theo AC-9 («0 nhóm bật toà — con số trên màn không đổi», «bật mà không tin nào lên
#               toà», «quy ước đè chữ bài»…). Cuối cùng hai đối chứng: cấy một phát biểu quy ước cho tin đã ghép toà phải đỏ «quy ước đè
#               chữ bài»; nháp dựng từ chính bản chép phải đỏ «thước đang đo bằng nháp» (không nạp). Xoá DB thử khi xong. Bản in chép vào .acceptance-runs/ (gitignored).
#   chon-nguon  chỉ in dòng nguồn chép rồi thoát (cho test)
# Nguồn chép (khuôn chon_nguon của gia-tot-toa-db.sh, CG11 — như quy-uoc-nhom-db.sh): GCQ2_NGUON có thì dùng; không thì tệp vai máy
# (HAI_MAY_ENV, mặc định ~/.config/onehub/hai-may.env) VAI=may-phat-trien và DB oneinvest_may_thu tồn tại → oneinvest_may_thu (M5);
# còn lại → oneinvest. Nguồn oneinvest đi qua db/db-thu.sh; nguồn khác chép bằng pg_dump cùng cờ với db-thu.sh. Stdout chỉ mã thẻ.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
che_do="${1:?dùng: toa-quy-uoc-db.sh <do|chon-nguon>}"
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)

co_db_may_thu() {
  if [ -n "${GCQ2_CO_DB_THU:-}" ]; then [ "$GCQ2_CO_DB_THU" = 1 ]; return; fi
  "${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT 1 FROM pg_database WHERE datname = 'oneinvest_may_thu'" 2>/dev/null | grep -q 1
}
chon_nguon() {
  if [ -n "${GCQ2_NGUON:-}" ]; then echo "$GCQ2_NGUON env"; return; fi
  local tep="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" vai=""
  [ -f "$tep" ] && vai=$(sed -n 's/^VAI=//p' "$tep" | tail -1 | tr -d "\"' ")
  if [ "$vai" = may-phat-trien ] && co_db_may_thu; then echo "oneinvest_may_thu vai-may"; return; fi
  echo "oneinvest mac-dinh"
}

TEN="${GCQ2_DB:-oneinvest_p1_gcq2_do}"
if ! [[ "$TEN" =~ ^oneinvest_[a-z0-9_]+$ ]]; then
  echo "toa-quy-uoc-db: DB đích phải dạng oneinvest_<…> (không được là oneinvest), có «$TEN»" >&2
  exit 2
fi

read -r NGUON NGUON_TU < <(chon_nguon)
echo "toa-quy-uoc-db: nguồn chép $NGUON (từ $NGUON_TU)"
[ "$che_do" = chon-nguon ] && exit 0
[ "$NGUON" != "$TEN" ] || { echo "toa-quy-uoc-db: DB đích trùng nguồn chép" >&2; exit 2; }

chep() {
  local ten="$1"
  if [ "$NGUON" = oneinvest ]; then
    bash "$ROOT/db/db-thu.sh" "$ten"
    return
  fi
  [[ "$NGUON" =~ ^oneinvest_[a-z0-9_]+$ ]] || { echo "toa-quy-uoc-db: nguồn chép phải dạng oneinvest_<…>, có «$NGUON»" >&2; exit 2; }
  "${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$ten"
  "${DX[@]}" createdb -U oneinvest -h localhost "$ten"
  "${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
    --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON \
    | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $ten" >/dev/null
  "${DX[@]}" psql -U oneinvest -h localhost -q -d "$ten" -c "ANALYZE" >/dev/null
  echo "toa-quy-uoc-db: chép $NGUON sang $ten xong"
}
sql() { "${DX[@]}" psql -U oneinvest -h localhost -At -v ON_ERROR_STOP=1 -d "$TEN" -c "$1"; }
ap() { "${DX[@]}" psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d "$TEN" < "$ROOT/db/migrations/$1"; }

case "$che_do" in
  do)
    export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
    TAM="$(mktemp -d)"
    trap '"${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$TEN" >/dev/null 2>&1 || echo "toa-quy-uoc-db: chưa xoá được $TEN"; rm -rf "$TAM"' EXIT
    RA="$ROOT/.acceptance-runs/ghi-suy-ra-tu-quy-uoc-nhom"
    mkdir -p "$RA"
    chep "$TEN"
    ap 152_group_writing_conventions.sql
    ap 155_offer_building_quy_uoc.sql
    ap 155_offer_building_quy_uoc.sql   # áp lại: idempotent
    cd "$ROOT/pipeline"
    if [ "$(sql "SELECT count(*) FROM group_writing_conventions")" = 0 ]; then
      if [ ! -f "${GCQ2_QUY_UOC:-}" ]; then
        echo "toa-quy-uoc-db: bản chép chưa có quy ước và không có tệp GCQ2_QUY_UOC — không dựng nháp thay" >&2
        exit 2
      fi
      node khai-so-nhom.mjs --quy-uoc "$GCQ2_QUY_UOC" --ghi | tee "$TAM/gcq1.txt"
    fi
    node scripts/do-quy-uoc-nhom.mjs | grep -E '^(TN-[0-9]+ v[0-9]+ building |o: )' | tee -a "$TAM/gcq1.txt"
    set +e
    node scripts/toa-quy-uoc-do.mjs --tep-tat "$TAM/tat.json" | tee "$TAM/do.txt"
    MA=${PIPESTATUS[0]}
    node scripts/toa-quy-uoc-do.mjs --doi-chung | tee "$TAM/doi-chung.txt"
    MA_DC=${PIPESTATUS[0]}
    node scripts/do-quy-uoc-nhom.mjs --nhap --out "$TAM/doi-chung-nhap.json" > "$TAM/dung-nhap.txt"
    node scripts/toa-quy-uoc-do.mjs --doi-chung-nhap "$TAM/doi-chung-nhap.json" | tee "$TAM/doi-chung-nhap.txt"
    MA_DN=${PIPESTATUS[0]}
    set -e
    {
      echo "# GCQ2 AC-9 — đo trên bản chép ($NGUON → $TEN), $(date -u +%Y-%m-%dT%H:%MZ)"
      echo
      echo '```'
      cat "$TAM/gcq1.txt" "$TAM/do.txt" "$TAM/doi-chung.txt" "$TAM/doi-chung-nhap.txt"
      echo '```'
      echo
      echo "mã thoát thước: $MA · mã thoát đối chứng: $MA_DC (phải 1 — đỏ «quy ước đè chữ bài») · mã thoát đối chứng nháp: $MA_DN (phải 1)"
    } > "$RA/do-may-thu.md"
    if [ "$MA_DC" != 1 ] || ! grep -q "quy ước đè chữ bài" "$TAM/doi-chung.txt"; then
      echo "toa-quy-uoc-db: đối chứng không đỏ — thước đè không nhạy" >&2
      exit 1
    fi
    if [ "$MA_DN" != 1 ] || ! grep -q "thước đang đo bằng nháp" "$TAM/doi-chung-nhap.txt"; then
      echo "toa-quy-uoc-db: đối chứng nháp không đỏ — thước không phân biệt nháp với quy ước đã duyệt" >&2
      exit 1
    fi
    exit "$MA"
    ;;
  *) echo "toa-quy-uoc-db.sh: chế độ lạ «$che_do» (do|chon-nguon)"; exit 2 ;;
esac
