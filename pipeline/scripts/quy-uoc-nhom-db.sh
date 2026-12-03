#!/usr/bin/env bash
# quy-uoc-nhom-db.sh — hồ sơ quy-uoc-nhom-do-theo-nhom (GCQ1) AC-9: thước dữ liệu thật trên DB thử chép từ DB máy thu, không chạm DB nguồn.
#   do          dựng DB thử riêng (mặc định oneinvest_p1_gcq1_do; GCQ1_DB đổi tên, phải dạng oneinvest_<…> khác oneinvest, sai → thoát 2),
#               áp 152, băm năm bảng, dựng nháp cho mọi thẻ đã duyệt, nạp nháp, đo hai lần, so: số thẻ trong bảng = đếm độc lập thẻ đã duyệt,
#               số thẻ 0 dự án bị bỏ bí danh toà = đếm độc lập, hai lượt cùng số, băm năm bảng trước = sau; dòng cuối in số
#               (thẻ × trường) dat / duoi_nguong / thieu_mau. Xoá DB thử khi xong. Bản in chép vào .acceptance-runs/ (gitignored).
#   chon-nguon  chỉ in dòng nguồn chép rồi thoát (cho test)
# Nguồn chép (khuôn chon_nguon của gia-tot-toa-db.sh, CG11): GCQ1_NGUON có thì dùng; không thì tệp vai máy (HAI_MAY_ENV, mặc định
# ~/.config/onehub/hai-may.env) VAI=may-phat-trien và DB oneinvest_may_thu tồn tại → oneinvest_may_thu (M5); còn lại → oneinvest.
# Nguồn oneinvest đi qua db/db-thu.sh; nguồn khác chép bằng pg_dump cùng cờ với db-thu.sh. Stdout chỉ mã thẻ TN-xxx.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
che_do="${1:?dùng: quy-uoc-nhom-db.sh <do|chon-nguon>}"
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)

co_db_may_thu() {
  if [ -n "${GCQ1_CO_DB_THU:-}" ]; then [ "$GCQ1_CO_DB_THU" = 1 ]; return; fi
  "${DX[@]}" psql -U oneinvest -h localhost -At -d postgres -c "SELECT 1 FROM pg_database WHERE datname = 'oneinvest_may_thu'" 2>/dev/null | grep -q 1
}
chon_nguon() {
  if [ -n "${GCQ1_NGUON:-}" ]; then echo "$GCQ1_NGUON env"; return; fi
  local tep="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" vai=""
  [ -f "$tep" ] && vai=$(sed -n 's/^VAI=//p' "$tep" | tail -1 | tr -d "\"' ")
  if [ "$vai" = may-phat-trien ] && co_db_may_thu; then echo "oneinvest_may_thu vai-may"; return; fi
  echo "oneinvest mac-dinh"
}

TEN="${GCQ1_DB:-oneinvest_p1_gcq1_do}"
if ! [[ "$TEN" =~ ^oneinvest_[a-z0-9_]+$ ]]; then
  echo "quy-uoc-nhom-db: DB đích phải dạng oneinvest_<…> (không được là oneinvest), có «$TEN»" >&2
  exit 2
fi

read -r NGUON NGUON_TU < <(chon_nguon)
echo "quy-uoc-nhom-db: nguồn chép $NGUON (từ $NGUON_TU)"
[ "$che_do" = chon-nguon ] && exit 0
[ "$NGUON" != "$TEN" ] || { echo "quy-uoc-nhom-db: DB đích trùng nguồn chép" >&2; exit 2; }

chep() {
  local ten="$1"
  if [ "$NGUON" = oneinvest ]; then
    bash "$ROOT/db/db-thu.sh" "$ten"
    return
  fi
  [[ "$NGUON" =~ ^oneinvest_[a-z0-9_]+$ ]] || { echo "quy-uoc-nhom-db: nguồn chép phải dạng oneinvest_<…>, có «$NGUON»" >&2; exit 2; }
  "${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$ten"
  "${DX[@]}" createdb -U oneinvest -h localhost "$ten"
  "${DX[@]}" bash -c "set -o pipefail; pg_dump -U oneinvest -h localhost --no-owner --exclude-extension=pg_cron --exclude-schema=cron \
    --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights $NGUON \
    | psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 $ten" >/dev/null
  "${DX[@]}" psql -U oneinvest -h localhost -q -d "$ten" -c "ANALYZE" >/dev/null
  echo "quy-uoc-nhom-db: chép $NGUON sang $ten xong"
}
sql() { "${DX[@]}" psql -U oneinvest -h localhost -At -v ON_ERROR_STOP=1 -d "$TEN" -c "$1"; }
hong() { echo "quy-uoc-nhom-db: $1" >&2; exit 1; }

case "$che_do" in
  do)
    export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
    TAM="$(mktemp -d)"
    trap '"${DX[@]}" dropdb -U oneinvest -h localhost --if-exists "$TEN" >/dev/null 2>&1 || echo "quy-uoc-nhom-db: chưa xoá được $TEN"; rm -rf "$TAM"' EXIT
    RA="$ROOT/.acceptance-runs/quy-uoc-nhom-do-theo-nhom"
    mkdir -p "$RA"
    chep "$TEN"
    "${DX[@]}" psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d "$TEN" < "$ROOT/db/migrations/152_group_writing_conventions.sql"
    cd "$ROOT/pipeline"
    BAM_TRUOC=$(node scripts/do-quy-uoc-nhom.mjs --bam-nam-bang)
    # Đếm độc lập bằng SQL, không qua mã của vòng.
    SO_THE=$(sql "SELECT count(*) FROM group_address_cards WHERE status = 'da_duyet' AND retired_at IS NULL")
    SO_THE_0=$(sql "SELECT count(*) FROM group_address_cards WHERE status = 'da_duyet' AND retired_at IS NULL AND cardinality(project_node_ids) = 0")
    node scripts/do-quy-uoc-nhom.mjs --nhap --out "$TAM/nhap.json" | tee "$TAM/nhap.txt"
    grep -qx "thẻ 0 dự án bỏ bí danh toà: $SO_THE_0" "$TAM/nhap.txt" || hong "số thẻ 0 dự án bị bỏ bí danh toà lệch đếm độc lập ($SO_THE_0)"
    node khai-so-nhom.mjs --quy-uoc "$TAM/nhap.json" --ghi
    node scripts/do-quy-uoc-nhom.mjs > "$TAM/do1.txt"
    node scripts/do-quy-uoc-nhom.mjs > "$TAM/do2.txt"
    diff -q "$TAM/do1.txt" "$TAM/do2.txt" >/dev/null || hong "hai lượt đo khác số"
    BAM_SAU=$(node scripts/do-quy-uoc-nhom.mjs --bam-nam-bang)
    [ "$BAM_TRUOC" = "$BAM_SAU" ] || hong "băm năm bảng đổi sau lượt nháp, nạp, đo — chạy thử đã ghi dữ liệu"
    SO_THE_BANG=$(grep -E '^TN-[0-9]+ v[0-9]+ ' "$TAM/do1.txt" | cut -d' ' -f1 | sort -u | wc -l | tr -d ' ')
    [ "$SO_THE_BANG" = "$SO_THE" ] || hong "số thẻ trong bảng ($SO_THE_BANG) lệch đếm độc lập thẻ đã duyệt ($SO_THE)"
    {
      echo "# GCQ1 AC-9 — đo trên bản chép ($NGUON → $TEN), $(date -u +%Y-%m-%dT%H:%MZ)"
      echo
      echo "thẻ đã duyệt: $SO_THE · thẻ 0 dự án bỏ bí danh toà: $SO_THE_0 · hai lượt cùng số · băm năm bảng trước = sau"
      echo
      echo '```'
      cat "$TAM/nhap.txt" "$TAM/do1.txt"
      echo '```'
    } > "$RA/do-may-thu.md"
    grep -vE '^o: ' "$TAM/do1.txt"
    echo "thẻ đã duyệt $SO_THE (bằng đếm độc lập) · thẻ 0 dự án bỏ bí danh toà $SO_THE_0 · hai lượt cùng số · năm bảng không đổi"
    grep -E '^o: ' "$TAM/do1.txt" | tail -1
    ;;
  *) echo "quy-uoc-nhom-db.sh: chế độ lạ «$che_do» (do|chon-nguon)"; exit 2 ;;
esac
