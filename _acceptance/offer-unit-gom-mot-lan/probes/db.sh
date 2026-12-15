#!/usr/bin/env bash
# db.sh — phép đo chạy trên DB không phải bản chép máy thu: E1 (view, AC-1 a) và E6 (ap, AC-5).
#   bash _acceptance/offer-unit-gom-mot-lan/probes/db.sh view|ap
# DATABASE_URL đã trỏ oneinvest_suite_* (bản chép ở M5) thì chạy thẳng trên đó; không thì dựng cụm dùng một lần, DB trống từ
# migration (db/db-thu.sh --chay-trong). Không bao giờ chạm DB chung oneinvest.
# Mã thoát: 0 đạt · 1 đỏ · 2 không đủ điều kiện đo.
set -euo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
P="$GOC/_acceptance/offer-unit-gom-mot-lan/probes"
VIEC="${1:-}"
case "$VIEC" in view|ap) ;; *) echo "db.sh: cần view hoặc ap"; exit 2 ;; esac

if [ "${OUG_TRONG_CUM:-}" != "1" ]; then
  if [[ "${DATABASE_URL:-}" =~ /oneinvest_suite_[a-z0-9_]+$ ]]; then
    OUG_TRONG_CUM=1 exec bash "$0" "$VIEC"
  fi
  OUG_TRONG_CUM=1 exec bash "$GOC/db/db-thu.sh" oneinvest_suite_oug --chay-trong bash "$0" "$VIEC"
fi

echo "db.sh $VIEC: DB $(echo "$DATABASE_URL" | sed 's#.*@##')"
if [ "$VIEC" = view ]; then
  exec node "$P/db-view.mjs"
fi

node "$P/db-ap.mjs"
# Bộ test ghép trục, căn (131) với 138 + 160 ghép làm một: đường «áp thêm 160 sau 138» của AC-5. Không sửa bộ test.
TAM="$(mktemp -t oug-138-160.XXXXXX)"
trap 'rm -f "$TAM"' EXIT
cat "$GOC/db/migrations/138_offer_unit_can_tu_phat_bieu.sql" "$GOC/db/migrations/160_offer_unit_gom_mot_lan.sql" > "$TAM"
NHAT="$(mktemp -t oug-ghep.XXXXXX)"
r=0
GHEP_MIG_138="$TAM" node --test --test-concurrency=1 "$GOC/pipeline/tests/ghep-tin-truc-can-131.itest.mjs" > "$NHAT" 2>&1 || r=$?
tail -12 "$NHAT"
bo=$(sed -nE 's/^(#|ℹ) skipped //p' "$NHAT" | tail -1)
rm -f "$NHAT"
[ "$r" -eq 0 ] || { echo "db.sh ap: bộ test ghép trục, căn đỏ khi áp 160 sau 138 (mã $r)"; exit 1; }
if [ "${bo:-0}" != "0" ]; then
  echo "db.sh ap: bộ test ghép xanh nhưng bỏ qua $bo ca vì DB không có dữ liệu toà, trục — chạy trên bản chép máy thu để đủ ca"
fi
echo "db.sh ap: đạt"
