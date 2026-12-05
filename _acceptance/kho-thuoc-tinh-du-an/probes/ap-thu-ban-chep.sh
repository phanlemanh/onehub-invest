#!/usr/bin/env bash
# ap-thu-ban-chep.sh — E9 (AC-9): chép DB máy thu ra một DB riêng, áp 162 hai lần, đo, lùi, so lại. DB máy thu chỉ bị đọc (pg_dump).
#   bash ap-thu-ban-chep.sh            dựng bản chép, chạy, xoá bản chép khi xong (khoảng 1,4 GB; chỉ chạy khi giữ s4)
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
HS="$ROOT/_acceptance/kho-thuoc-tinh-du-an/ap-may-thu"
TEN="${KTT_BAN_CHEP:-oneinvest_ktt_ban_chep}"
[[ "$TEN" =~ ^oneinvest_ktt_ban_chep[a-z0-9_]*$ ]] || { echo "ĐỎ: «$TEN» không phải tên bản chép — dừng trước khi ghi"; exit 2; }
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
PSQL=("${DX[@]}" psql -U oneinvest -h localhost -d "$TEN" -q -At -v ON_ERROR_STOP=1)
Q() { "${PSQL[@]}" -c "$1"; }
P() { "${PSQL[@]}" "${@:2}" <"$1"; }
do_() { echo "ĐỎ: $1"; exit 1; }
bang() { [ "$2" = "$3" ] || do_ "$1: chờ «$2», đo «$3»"; echo "$1 = $3"; }
trap 'bash "$ROOT/db/db-thu.sh" "$TEN" --xoa >/dev/null 2>&1 || echo "chưa xoá được $TEN"' EXIT
bash "$ROOT/db/db-thu.sh" "$TEN"

PB="SELECT count(*) || ':' || md5(coalesce(string_agg(md5(f::text), '' ORDER BY id), '')) FROM field_assertions f WHERE resource_name NOT IN ('Subdivision', 'Complex')"
META="SELECT md5(string_agg(id || ':' || coalesce(meta::text, ''), '|' ORDER BY id)) FROM asset_nodes"
# Cặp bỏ legal_note: meta khác của mọi nút phải nguyên sau khi áp.
META2="SELECT md5(string_agg(id || ':' || coalesce((meta - 'legal_note')::text, ''), '|' ORDER BY id)) FROM asset_nodes"
SO="SELECT md5(string_agg(r::text, '|' ORDER BY r::text)) FROM ref_lookup r"
dau() { P "$ROOT/db/dau-luoc-do.sql"; }

pb0=$(Q "$PB"); meta0=$(Q "$META"); meta20=$(Q "$META2"); so0=$(Q "$SO"); dau0=$(dau)
nut=$(Q "SELECT count(*) FROM asset_nodes WHERE NOT coalesce((meta ->> 'nghi')::boolean, false)")
echo "trước khi áp: phát biểu $pb0 · nút đang dùng $nut"

MIG="$ROOT/db/migrations/162_kho_thuoc_tinh_du_an.sql"
P "$MIG"; dau1=$(dau); P "$MIG"
bang "dấu lược đồ sau lần áp hai" "$dau1" "$(dau)"
[ "$dau1" != "$dau0" ] || do_ "áp xong mà dấu lược đồ không đổi"
bang "phát biểu cũ (số:băm)" "$pb0" "$(Q "$PB")"
bang "meta khác legal_note" "$meta20" "$(Q "$META2")"
bang "nút còn legal_note" 0 "$(Q "SELECT count(*) FROM asset_nodes WHERE meta ? 'legal_note'")"
bang "phát biểu nút" 0 "$(Q "SELECT count(*) FROM field_assertions WHERE resource_name IN ('Subdivision', 'Complex')")"
bang "dòng v_project_attributes" "$nut" "$(Q "SELECT count(*) FROM v_project_attributes")"
P "$HS/kiem-sau.sql"

URL="postgres://oneinvest:oneinvest@localhost:5433/$TEN"
for co in "" --ghi; do
  ra=$(cd "$ROOT/pipeline" && DATABASE_URL="$URL" node ke-thua-chu-dau-tu.mjs $co)
  echo "kế thừa ${co:-(chỉ đếm)}: $ra"
done
bang "dòng kế thừa" 0 "$(Q "SELECT count(*) FROM field_assertions WHERE rule_id = 'ke-thua-chu-dau-tu'")"

# Chiều đỏ: sửa một dòng thì băm phải khác, nếu không phép so ở trên vô nghĩa.
khac=$(Q "BEGIN; UPDATE field_assertions SET retracted_at = now(), retract_reason = 'thử chiều đỏ'
  WHERE id = (SELECT min(id) FROM field_assertions WHERE retracted_at IS NULL); $PB; ROLLBACK;")
[ "$khac" != "$pb0" ] || do_ "sửa một dòng mà băm không đổi"
echo "chiều đỏ: sửa một dòng thì băm khác"

P "$HS/lui-162.sql" -1
bang "lùi lần một: dấu lược đồ" "$dau0" "$(dau)"
bang "lùi lần một: meta" "$meta0" "$(Q "$META")"
bang "lùi lần một: ref_lookup" "$so0" "$(Q "$SO")"
bang "lùi lần một: phát biểu cũ" "$pb0" "$(Q "$PB")"
P "$HS/lui-162.sql" -1
bang "lùi chạy lại: dấu lược đồ" "$dau0" "$(dau)"

# Lùi khi đã có dòng nút.
P "$MIG"
so1=$(Q "SELECT count(*) FROM ref_lookup")
Q "INSERT INTO field_assertions (subject_key, resource_name, field, value, evidence_tier, method, rule_id, evidence, observed_at)
   SELECT 'node:' || id, 'Subdivision', 'builder_name', 'thử lùi', 'fact', 'source_field', 'S08:thu-lui', '{\"nguon\": \"S08\"}', now() FROM asset_nodes
    WHERE node_type = 'project' AND NOT coalesce((meta ->> 'nghi')::boolean, false) ORDER BY id LIMIT 1"
# Building ghi trường cũ mà chỉ 162 mở (131 chỉ cho builder_name, area_id): lùi phải rút (S4 vòng 1, AC-9).
Q "INSERT INTO field_assertions (subject_key, resource_name, field, value, evidence_tier, method, rule_id, evidence, observed_at)
   SELECT building_key, 'Building', 'street_raw', 'thử lùi', 'fact', 'source_field', 'S08:thu-lui', '{\"nguon\": \"S08\"}', now() FROM buildings
    WHERE status = 'active' ORDER BY building_key LIMIT 1"
bang "lùi lần hai: cấy dòng Building street_raw" 1 "$(Q "SELECT count(*) FROM field_assertions WHERE resource_name = 'Building' AND rule_id = 'S08:thu-lui' AND retracted_at IS NULL")"
P "$HS/lui-162.sql" -1
bang "lùi lần hai: dòng Building trường mới sống" 0 "$(Q "SELECT count(*) FROM field_assertions WHERE resource_name = 'Building' AND field NOT IN ('builder_name', 'area_id') AND retracted_at IS NULL")"
bang "lùi lần hai: dòng nút sống" 0 "$(Q "SELECT count(*) FROM field_assertions WHERE resource_name = 'Subdivision' AND retracted_at IS NULL")"
bang "lùi lần hai: dòng nút đã rút" 1 "$(Q "SELECT count(*) FROM field_assertions WHERE resource_name = 'Subdivision' AND retracted_at IS NOT NULL")"
bang "lùi lần hai: ref_lookup giữ" "$so1" "$(Q "SELECT count(*) FROM ref_lookup")"
bang "lùi lần hai: meta" "$meta0" "$(Q "$META")"
bang "lùi lần hai: phát biểu cũ" "$pb0" "$(Q "$PB AND rule_id IS DISTINCT FROM 'S08:thu-lui'")"
P "$MIG"
bang "áp lại sau khi lùi: dòng v_project_attributes" "$nut" "$(Q "SELECT count(*) FROM v_project_attributes")"
echo "ap-thu-ban-chep: xanh"
