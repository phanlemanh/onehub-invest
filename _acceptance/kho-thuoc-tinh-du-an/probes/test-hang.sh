#!/usr/bin/env bash
# test-hang.sh — E1–E8 của DA15: mã thật xanh, bốn bộ đúc nút xanh, rồi từng bản đột biến phải làm đỏ đúng ca.
# Chạy trong cụm PostGIS dùng một lần (db/db-thu.sh --chay-trong); không nối DB chung.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
if [ -z "${DB_THU_CONTAINER:-}" ]; then
  exec bash "$ROOT/db/db-thu.sh" oneinvest_suite_ktt --chay-trong bash "${BASH_SOURCE[0]}"
fi
cd "$ROOT/pipeline"
export DBV_PG_SERVER="${DATABASE_URL%/*}"
TAM="$(mktemp -d -t ktt-dot-bien)"; LOG="$TAM/log"
trap 'rm -rf "$TAM"' EXIT
trap 'exit 130' INT TERM
TEP=scripts/kho-thuoc-tinh-du-an.test.mjs
MIG="$ROOT/db/migrations/162_kho_thuoc_tinh_du_an.sql"
LIB="$ROOT/pipeline/lib/ke-thua-chu-dau-tu.mjs"
SO="$ROOT/pipeline/mappings.yaml"

node --test "$TEP" >"$LOG" 2>&1 || { cat "$LOG"; echo "ĐỎ: mã thật không xanh"; exit 1; }
grep -E '^ℹ (tests|pass|fail|skipped) ' "$LOG"
grep -qE '^ℹ skipped 0$' "$LOG" || { echo "ĐỎ: có ca bị bỏ qua"; exit 1; }
for n in 1 2 3 4 5 6 7 8; do grep -qE "^✔ KTT-AC-$n " "$LOG" || { echo "ĐỎ: không thấy ca KTT-AC-$n"; exit 1; }; done

# AC-7: đường đúc nút thật của bốn bộ S06, S08, S09, S16 trên lược đồ có 162
for t in tests/noi-du-an-s06.itest.mjs scripts/noi-du-an-s08-luat.itest.mjs scripts/danh-ba-s09.itest.mjs scripts/phan-khu-s16-noi.itest.mjs; do
  node --test "$t" >"$LOG" 2>&1 || { cat "$LOG"; echo "ĐỎ: bộ đúc nút $t không xanh"; exit 1; }
  echo "bộ đúc nút $t: $(grep -E '^ℹ pass ' "$LOG") $(grep -E '^ℹ skipped ' "$LOG")"
done

# dot <tên> <ca phải đỏ> <tệp gốc> <chuỗi gốc> <chuỗi thay>
dot() {
  local ten="$1" ca="$2" goc="$3" tu="$4" thay="$5" tam="$TAM/ban.${3##*.}" mt
  node -e 'const fs = require("fs"); const [g, r, t, m] = process.argv.slice(1); const s = fs.readFileSync(g, "utf8");
    if (!s.includes(t)) { console.error("đột biến không tìm thấy chuỗi gốc: " + t); process.exit(3); } fs.writeFileSync(r, s.replace(t, () => m));' "$goc" "$tam" "$tu" "$thay"
  case "$goc" in
    *.sql) mt=("KTT_MIG=$tam") ;;
    *.yaml) mt=("KTT_SO=$tam") ;;
    *) mt=("THAY_NGUON_GOC=$goc" "THAY_NGUON_TEP=$tam" "NODE_OPTIONS=--import $ROOT/pipeline/tests/thay-nguon-hook.mjs") ;;
  esac
  if env "${mt[@]}" node --test "$TEP" >"$LOG" 2>&1; then echo "ĐỎ: đột biến «$ten» không làm ca nào đỏ"; exit 1; fi
  sed -n '/^✖ failing tests:/,$p' "$LOG" | grep -qF -- "$ca" || { tail -40 "$LOG"; echo "ĐỎ: đột biến «$ten» không làm đỏ «$ca»"; exit 1; }
  echo "đột biến «$ten» → «$ca» đỏ"
}
# E1
dot "bỏ builder_name khỏi Subdivision" "KTT-AC-1 không ghi được builder_name ở Subdivision" "$MIG" "NEW.field NOT IN (
        'builder_name', 'unparsed_address'" "NEW.field NOT IN (
        'unparsed_address'"
# E2
dot "bỏ kiểm nút nghỉ" "KTT-AC-2 nút nghỉ ghi được" "$MIG" "IF COALESCE(nghi, false) THEN" "IF false THEN"
dot "bỏ kiểm loại nút" "KTT-AC-2 sai loại nút ghi được" "$MIG" "IF (NEW.resource_name = 'Subdivision' AND loai <> 'project')" "IF false AND (NEW.resource_name = 'Subdivision' AND loai <> 'project')"
dot "bỏ kiểm ngày" "KTT-AC-2 miền: handover_date=«2026-02-30»" "$MIG" "'YYYY-MM-DD') <> NEW.value;" "'YYYY-MM-DD') IS NULL;"
dot "bỏ kiểm nơi ghi ở phân khu" "KTT-AC-2 nơi ghi: project_scale ở Complex" "$MIG" "OR (NEW.resource_name = 'Complex' AND NEW.field NOT IN (" "OR (false AND NEW.field NOT IN ("
dot "bỏ đòi mã nguồn" "KTT-AC-2 thiếu mã nguồn ghi được" "$MIG" "IF NEW.resource_name <> 'Building' AND NEW.method <> 'hitl'" "IF false AND NEW.method <> 'hitl'"
# E3
dot "bỏ floor_raw khỏi CHECK" "KTT-AC-3 đổi luật cũ: Property.floor_raw=12" "$MIG" "'floor_raw', 'floor_band', 'project_node_id'" "'floor_band', 'project_node_id'"
dot "bỏ luật UPI" "KTT-AC-3 đổi luật cũ: Property.universal_property_id=urn:x" "$MIG" "IF NEW.field = 'universal_property_id' AND NOT EXISTS (" "IF false AND NOT EXISTS ("
# E4
dot "lấy một lời khi lệch" "KTT-AC-4 nguồn tự thắng" "$MIG" "count(DISTINCT khoa) > 1 AND field <> 'documents_available' AS lech" "false AS lech"
dot "nhận lớp suy luận" "KTT-AC-4 lớp suy luận" "$MIG" "AND f.evidence_tier <> 'inferred' AND" "AND"
dot "gom hợp khi có người quyết" "KTT-AC-4 giấy tờ có người quyết" "$MIG" "AND bac_dau <> 0)" ")"
dot "bỏ chỉ mục một nguồn một giá trị" "KTT-AC-4 một nguồn hai giá trị sống" "$MIG" "CREATE UNIQUE INDEX IF NOT EXISTS field_assertions_node_source_uq" "CREATE INDEX IF NOT EXISTS field_assertions_node_source_uq"
# E5
dot "leo qua dự án cha" "KTT-AC-5 leo qua dự án cha" "$LIB" 'if (n.node_type === "project") return null;' ""
dot "nhảy qua nút lệch" "KTT-AC-5 nhảy qua nút lệch" "$LIB" "if (g?.conflict) return { lech: true };" ""
dot "đè toà có giá trị" "KTT-AC-5 đè toà có giá trị" "$LIB" "if (cuaToa.length) {" "if (false) {"
# E6
dot "không rút khi nút lệch" "KTT-AC-6 còn dòng cũ: nút thành lệch" "$LIB" "rutHet(LY_DO.lech); continue;" "continue;"
dot "không rút khi toà có riêng" "KTT-AC-6 còn dòng cũ: toà có chủ đầu tư riêng" "$LIB" "rutHet(LY_DO.rieng);" ""
dot "không rút khi toà gộp" "KTT-AC-6 còn dòng cũ: toà gộp" "$LIB" "rutHet(LY_DO.toa); continue;" "continue;"
dot "bỏ bước rút" "KTT-AC-6 còn dòng cũ" "$LIB" "for (const r of kq.rut) {" "for (const r of []) {"
# E7
dot "bỏ rào INSERT, UPDATE" "KTT-AC-7 rào INSERT hở" "$MIG" "IF k = ANY (cam) AND" "IF false AND"
dot "gỡ legal_note bất kể giá trị" "KTT-AC-7 migration không dừng" "$MIG" "  IF FOUND THEN
    RAISE EXCEPTION '162: legal_note" "  IF false THEN
    RAISE EXCEPTION '162: legal_note"
# E8
dot "đổi field RESO thành tên không có" "KTT-AC-8 sai field RESO: parcel_number" "$SO" "parcel_number: { dd: ParcelNumber" "parcel_number: { dd: ParcelNo"
dot "bỏ điều kiện thứ sáu" "KTT-AC-8 thiếu điều kiện: Subdivision" "$SO" "; (6) DQ" "; DQ"
echo "test-hang: xanh"
