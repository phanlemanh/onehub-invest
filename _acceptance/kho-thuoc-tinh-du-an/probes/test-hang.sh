#!/usr/bin/env bash
# test-hang.sh — E1–E8 của DA15: mã thật xanh, bốn bộ đúc nút xanh, rồi từng bản đột biến phải làm đỏ đúng ca.
# Hai chặng: bộ S06 đọc danh bạ thật nên chạy trên DB của riêng lượt chép từ DB máy này (db-thu.sh --chay: DB ấy ở one-invest-db, xoá khi
# xong; DB oneinvest chỉ bị đọc), có áp 171 trước; phần còn lại chạy trong cụm PostGIS dùng một lần (--chay-trong).
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
if [ "${1:-}" = "--s06" ]; then
  cd "$ROOT/pipeline"
  KTT_171="$ROOT/db/migrations/171_kho_thuoc_tinh_du_an.sql" node --input-type=module -e '
    import { readFileSync } from "node:fs"; import pg from "pg";
    if (!/\/oneinvest_suite_ms6_[0-9]+$/.test(process.env.DATABASE_URL ?? "")) { console.error("ĐỎ: không phải DB của riêng lượt"); process.exit(2); }
    const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
    await c.query(readFileSync(process.env.KTT_171, "utf8"));
    const { rows } = await c.query("SELECT count(*)::int n FROM pg_trigger WHERE tgname = $1", ["asset_nodes_meta_162"]);
    await c.end(); if (rows[0].n !== 1) { console.error("ĐỎ: áp 171 xong mà thiếu trigger asset_nodes_meta_162"); process.exit(1); }'
  exec node --test --test-concurrency=1 tests/noi-du-an-s06.itest.mjs
fi
if [ -z "${DB_THU_CONTAINER:-}" ]; then
  L6="$(mktemp -t ktt-s06)"
  # Ca đỏ sẵn ở bản gốc 798a7c734 (PB đo trên M5, log đường nền; GS mở hàng riêng): MS6-AC-1 đỏ với đúng lời dưới và số 640.
  # Chỉ chấp nhận đúng ca ấy, đúng lời ấy; ca khác đỏ, hay ca ấy đỏ với lời khác, là đỏ của lượt này.
  DO_SAN_CA="MS6-AC-1 migration 100: chạy hai lần, lược đồ không đổi, khoá nút, CHECK và rào chỉ-thêm"
  DO_SAN_LOI="MS6-AC-1: nút có sẵn không mang xac_minh"
  r6=0; env -u DATABASE_URL bash "$ROOT/db/db-thu.sh" oneinvest_suite_ms6 --chay bash "${BASH_SOURCE[0]}" --s06 >"$L6" 2>&1 || r6=$?
  s06_do() { cat "$L6"; rm -f "$L6"; echo "ĐỎ: bộ đúc nút S06 — $1"; exit 1; }
  grep -qE '^ℹ skipped 0$' "$L6" && grep -qE '^ℹ pass [1-9]' "$L6" || s06_do "không chạy hết ca (mã $r6)"
  if [ "$r6" -ne 0 ]; then
    grep -qE '^ℹ fail 1$' "$L6" || s06_do "đỏ ngoài ca đỏ sẵn (mã $r6)"
    do_ten=$(sed -n '/^✖ failing tests:/,$p' "$L6" | grep -E '^✖ ' | grep -v '^✖ failing tests:' | sort -u)
    [ "$(printf '%s\n' "$do_ten" | sed -E 's/ \([0-9.]+ms\)$//')" = "✖ $DO_SAN_CA" ] || s06_do "ca đỏ không phải ca đỏ sẵn: $do_ten"
    grep -qF -- "$DO_SAN_LOI" "$L6" && grep -qF -- "640 !== 0" "$L6" || s06_do "MS6-AC-1 đỏ với lời khác lời đỏ sẵn (chờ «$DO_SAN_LOI», 640 !== 0)"
    echo "bộ đúc nút S06: ca đỏ sẵn MS6-AC-1 đỏ đúng như bản gốc (640 !== 0), không tính"
  fi
  echo "bộ đúc nút S06 (bản chép dữ liệu, đã áp 171): $(grep -E '^ℹ pass ' "$L6") $(grep -E '^ℹ fail ' "$L6")"
  rm -f "$L6"
  exec bash "$ROOT/db/db-thu.sh" oneinvest_suite_ktt --chay-trong bash "${BASH_SOURCE[0]}"
fi
cd "$ROOT/pipeline"
export DBV_PG_SERVER="${DATABASE_URL%/*}"
TAM="$(mktemp -d -t ktt-dot-bien)"; LOG="$TAM/log"
trap 'rm -rf "$TAM"' EXIT
trap 'exit 130' INT TERM
TEP=scripts/kho-thuoc-tinh-du-an.test.mjs
MIG="$ROOT/db/migrations/171_kho_thuoc_tinh_du_an.sql"
LIB="$ROOT/pipeline/lib/ke-thua-chu-dau-tu.mjs"
SO="$ROOT/pipeline/mappings.yaml"

node --test "$TEP" >"$LOG" 2>&1 || { cat "$LOG"; echo "ĐỎ: mã thật không xanh"; exit 1; }
grep -E '^ℹ (tests|pass|fail|skipped) ' "$LOG"
grep -qE '^ℹ skipped 0$' "$LOG" || { echo "ĐỎ: có ca bị bỏ qua"; exit 1; }
for n in 1 2 3 4 5 6 7 8; do grep -qE "^✔ KTT-AC-$n " "$LOG" || { echo "ĐỎ: không thấy ca KTT-AC-$n"; exit 1; }; done

# AC-7: ba bộ đúc nút còn lại dùng fixture viết tay, tự dựng lược đồ. Bộ S16 gốc dừng ở 110 nên không thấy 171: chạy thêm bản dựng đủ migration
# (thay nguồn lúc nạp, không sửa tệp test).
bo() {
  local ten="$1"; shift
  "$@" >"$LOG" 2>&1 || { cat "$LOG"; echo "ĐỎ: bộ đúc nút $ten không xanh"; exit 1; }
  grep -qE '^ℹ skipped 0$' "$LOG" && grep -qE '^ℹ pass [1-9]' "$LOG" || { cat "$LOG"; echo "ĐỎ: bộ đúc nút $ten bỏ qua ca"; exit 1; }
  echo "bộ đúc nút $ten: $(grep -E '^ℹ pass ' "$LOG")"
}
S16="$ROOT/pipeline/scripts/phan-khu-s16-noi.itest.mjs"
sed -e 's/taoDbThu(TEN, { hetSo: 110 })/taoDbThu(TEN)/' -e '/^  apTep(TEN, join(GOC, "db\/migrations\/11[14]_/d' "$S16" >"$TAM/s16.mjs"
! grep -qE 'hetSo: 110|^  apTep\(TEN, join' "$TAM/s16.mjs" || { echo "ĐỎ: không thay được lược đồ của bộ S16"; exit 1; }
bo S08 node --test scripts/noi-du-an-s08-luat.itest.mjs
bo S09 node --test scripts/danh-ba-s09.itest.mjs
bo "S16 (tới 114)" node --test "$S16"
bo "S16 (đủ migration, có 171)" env THAY_NGUON_GOC="$S16" THAY_NGUON_TEP="$TAM/s16.mjs" NODE_OPTIONS="--import $ROOT/pipeline/tests/thay-nguon-hook.mjs" node --test "$S16"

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
dot "bỏ kiểm nơi ghi ở phân khu" "ở Complex không bị từ chối đúng tên" "$MIG" "OR (NEW.resource_name = 'Complex' AND NEW.field NOT IN (" "OR (false AND NEW.field NOT IN ("
dot "bỏ kiểm dạng khoá nút" "KTT-AC-2 khoá node:abc ở Subdivision không bị từ chối đúng lời" "$MIG" "IF NEW.subject_key !~ '^node:[1-9][0-9]{0,17}\$' THEN" "IF false THEN"
dot "giấy tờ nút theo chín mã của tin" "KTT-AC-2 giấy tờ dự án ở Subdivision không ghi được" "$MIG" "IF NEW.field = 'documents_available' AND NEW.resource_name IN ('Subdivision', 'Complex', 'Building') THEN" "IF false THEN"
dot "bỏ đòi mã nguồn" "KTT-AC-2 thiếu mã nguồn ghi được" "$MIG" "IF NEW.resource_name <> 'Building' AND NEW.method <> 'hitl'" "IF false AND NEW.method <> 'hitl'"
# E3
dot "bỏ floor_raw khỏi CHECK" "KTT-AC-3 đổi luật cũ: Property.floor_raw=12" "$MIG" "  ds := ds || ARRAY(SELECT x FROM unnest(moi)" "  ds := array_remove(ds, 'floor_raw') || ARRAY(SELECT x FROM unnest(moi)"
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
    RAISE EXCEPTION '171: legal_note" "  IF false THEN
    RAISE EXCEPTION '171: legal_note"
# E8
dot "kiểm đêm xét giấy tờ ở tin theo trục dự án" "KTT-AC-8 giấy tờ ở tin (169) bị coi là lệch" "$ROOT/pipeline/dq-enum-vocab.mjs" "WHERE retracted_at IS NULL AND resource_name IN ('Subdivision', 'Complex', 'Building') AND field = \$1" "WHERE retracted_at IS NULL AND field = \$1"
dot "đổi field RESO thành tên không có" "KTT-AC-8 sai field RESO: parcel_number" "$SO" "parcel_number: { dd: ParcelNumber" "parcel_number: { dd: ParcelNo"
dot "bỏ điều kiện thứ sáu" "KTT-AC-8 thiếu điều kiện: Subdivision" "$SO" "(5) khai ở mappings này; (6) DQ: kiểm nơi ghi" "(5) khai ở mappings này; DQ: kiểm nơi ghi"
echo "test-hang: xanh"
