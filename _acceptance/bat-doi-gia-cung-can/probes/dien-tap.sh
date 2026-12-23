#!/usr/bin/env bash
# GT17: diễn tập buổi áp trên bản chép, theo đúng thứ tự của ho-so-ap.md: kiểm → 176 → chặng một → kiểm → chặng hai → kiểm → lùi chặng hai → kiểm → lùi chặng một → kiểm.
# In số cho bảng ở mục 5 và thời gian từng bước. Chạy lại trên bản chép lấy trong 24 giờ trước buổi áp. Không phải eval: số ở đây để điền hồ sơ.
# Lệnh kiểm kiem-sau.sql chạy nguyên tệp. Chiều đỏ của nó: gỡ một đường nối, chuỗi hai bước cụt, vòng tròn, một tin quá 1 tỷ/m²,
# một dòng lịch sử giá sửa sai, và có lượt nạp đang chạy. Đối chứng xanh: chuỗi hai bước tới một tin sống.
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
. _acceptance/bat-doi-gia-cung-can/probes/khung.sh
A=oneinvest_gt6_g17a_$$
sql() { docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$A" -At -v ON_ERROR_STOP=1 "$@"; }
kiem_tho() { sql -v tu="'$TU'" < _acceptance/bat-doi-gia-cung-can/kiem-sau.sql; }
kiem() { local t0=$SECONDS; echo "-- lệnh kiểm: $1"; kiem_tho > "$X/kiem.log" 2>&1 || { tail -5 "$X/kiem.log"; dung "lệnh kiểm lỗi ở $1"; }; grep -vE '^(BEGIN|DO|COMMIT)$' "$X/kiem.log" | sed 's/^/  /'; echo "  lệnh kiểm mất $((SECONDS - t0))s"
  [ "$(grep -cE '^BATBIEN [a-z0-9_]+=0$' "$X/kiem.log")" = 3 ] || { echo "ĐỎ: bất biến khác 0 ở $1"; RC=1; }
  cong $A "$1"; }
kiem_do() { kiem_tho > "$X/do-kiem.log" 2>&1; grep -E '^BATBIEN' "$X/do-kiem.log"; ! grep -qE '^BATBIEN [a-z0-9_]+=[1-9]' "$X/do-kiem.log"; }
kiem_khoa() { kiem_tho 2>&1 && return 0; return 1; }
cay_ma NAY HEAD; db_moi $A; TU="$(date -u +%Y-%m-%dT%H:%M:%SZ)"; echo "mã $(git rev-parse --short HEAD) · máy $(hostname -s) · bài mới nhất $(sql -c 'SELECT max(captured_at) FROM stg_zalo_posts')"
kiem chua-bat
t0=$SECONDS; ap $A $M176; echo "  176 mất $((SECONDS - t0))s"; chup $A chua-bat; echo "  cặp chỉ khác giá, chưa bật:"; g6 $A dem-cap | grep -E 'nhóm|đạt'
bat $A "$NAY" hai-tang bat; t0=$SECONDS; chuoi $A "$NAY" chang-mot; echo "  lượt nạp và bước sau nạp: $((SECONDS - t0))s"; kiem chang-mot; echo "  cặp chỉ khác giá, chặng một:"; g6 $A dem-cap | grep -E 'nhóm|đạt'
TU2="$(date -u +%Y-%m-%dT%H:%M:%SZ)"; bat $A "$NAY" doi-gia bat; t0=$SECONDS; chuoi $A "$NAY" chang-hai; echo "  lượt nạp và bước sau nạp: $((SECONDS - t0))s"; kiem chang-hai; echo "  cặp chỉ khác giá, chặng hai:"; t0=$SECONDS; dem_sau_ap $A "$TU2"; echo "  ba phép đếm sau chặng hai: $((SECONDS - t0))s"
echo "== chiều đỏ của lệnh kiểm"
ID="$(sql -c "SELECT r.offer_id FROM sale_offer_records r JOIN sale_offer_records s ON s.offer_id = r.superseded_by AND s.retired_at IS NULL WHERE r.source = 'S03' AND r.retired_at >= '$TU' AND r.post_ids && s.post_ids ORDER BY 1 LIMIT 1")"; NOI="$(sql -c "SELECT superseded_by FROM sale_offer_records WHERE offer_id = '$ID'")"
sql -q -c "UPDATE sale_offer_records SET superseded_by = NULL WHERE offer_id = '$ID'"; do_ghim "gỡ một đường nối" "^BATBIEN mat_duong_noi=1 \{$ID\}" kiem_do
ID2="$(sql -c "SELECT r.offer_id FROM sale_offer_records r JOIN sale_offer_records s ON s.offer_id = r.superseded_by AND s.retired_at IS NULL WHERE r.source = 'S03' AND r.retired_at >= '$TU' AND r.post_ids && s.post_ids AND r.offer_id <> '$ID' ORDER BY 1 LIMIT 1")"; NOI2="$(sql -c "SELECT superseded_by FROM sale_offer_records WHERE offer_id = '$ID2'")"
sql -q -c "UPDATE sale_offer_records SET superseded_by = '$ID2' WHERE offer_id = '$ID'"; kiem_do > "$X/hai-buoc.log" && echo "  đối chứng xanh «nối hai bước tới tin sống»: $(head -1 "$X/hai-buoc.log")" || { echo "ĐỎ: nối hai bước tới tin sống mà lệnh kiểm báo lệch"; cat "$X/hai-buoc.log"; RC=1; }
sql -q -c "UPDATE sale_offer_records SET superseded_by = NULL WHERE offer_id = '$ID2'"; do_ghim "chuỗi hai bước cụt ở tin đã nghỉ" "^BATBIEN mat_duong_noi=2 \\{" kiem_do
sql -q -c "UPDATE sale_offer_records SET superseded_by = '$ID' WHERE offer_id = '$ID2'"; do_ghim "hai tin nghỉ nối vòng tròn" "^BATBIEN mat_duong_noi=2 \\{" kiem_do
sql -q -c "UPDATE sale_offer_records SET superseded_by = CASE offer_id WHEN '$ID' THEN '$NOI' ELSE '$NOI2' END WHERE offer_id IN ('$ID', '$ID2')"
ID="$(sql -c "SELECT offer_id FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL AND price_perm2 IS NOT NULL ORDER BY 1 LIMIT 1")"; CUM2="$(sql -c "SELECT price_perm2 FROM sale_offer_records WHERE offer_id = '$ID'")"
sql -q -c "UPDATE sale_offer_records SET price_perm2 = 1000000001 WHERE offer_id = '$ID'"; do_ghim "đặt một tin quá 1 tỷ/m²" "^BATBIEN qua_1_ty_m2=1 \{$ID\}" kiem_do; sql -q -c "UPDATE sale_offer_records SET price_perm2 = $CUM2 WHERE offer_id = '$ID'"
DONG="$(sql -F ' ' -c "SELECT h.id, h.resource_record_key, h.new_value FROM history_transactional h JOIN sale_offer_records r ON r.offer_id = h.resource_record_key AND r.source = 'S03' WHERE h.originating_system_history_key IS NOT NULL ORDER BY h.id DESC LIMIT 1")"; read -r HID ID MOI <<< "$DONG"
sql -q -c "UPDATE history_transactional SET new_value = (new_value::bigint + 1)::text WHERE id = $HID"; do_ghim "sửa một dòng lịch sử giá" "^BATBIEN lich_su_lech=1 \{$ID\}" kiem_do; sql -q -c "UPDATE history_transactional SET new_value = '$MOI' WHERE id = $HID"
v $A giu-khoa sleep 60 & GIU=$!; for _ in 1 2 3 4 5 6 7 8 9 10; do [ "$(sql -c "SELECT count(*) FROM pg_locks l JOIN pg_database d ON d.oid = l.database WHERE l.locktype = 'advisory' AND l.granted AND d.datname = current_database()")" != 0 ] && break; sleep 1; done
do_ghim "có lượt nạp đang giữ khoá" "DANGNAP: có lượt nạp S03 đang chạy" kiem_khoa; giet_cay $GIU; wait $GIU 2>/dev/null
kiem "chặng hai, sau khi trả lại các chỗ phá"
bat $A "$NAY" doi-gia tat; t0=$SECONDS; chuoi $A "$NAY" lui-hai; echo "  lượt nạp và bước sau nạp: $((SECONDS - t0))s"; kiem "lùi chặng hai"
bat $A "$NAY" hai-tang tat; chuoi $A "$NAY" lui-mot; kiem "lùi chặng một"
ket dien-tap
