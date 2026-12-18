#!/usr/bin/env bash
# sau-ap.sh AC-4 — ghi-tam-do-sau-co-han E4, đo SAU khi áp (HT63, Mạnh 09/12 «E4: lối B — viết lại thành phép đo sau khi áp 129»).
# ban-chep.sh đo bản chép TRƯỚC 129 và giữ làm hồ sơ lượt áp; 129 đã áp lên máy thu nên phép đo sống đọc trạng thái SAU áp:
# chép DB máy thu sang DB thử (db/db-thu.sh: pg_dump chỉ đọc nguồn; M5 chép từ oneinvest_may_thu), kiểm 129 đã có mặt, so ba lô
# với số viết tay của AC-4 bằng những bất biến không trôi theo ngày (số giá trị theo lo_id ở mọi trạng thái — rút lô không xoá lo_id;
# hạn đo bù tính từ mo_luc của lô, không từ current_date), áp 129 lần nữa không đổi dòng, rồi ba đột biến dữ liệu phải đỏ.
set -euo pipefail
[ "${1:-}" = "AC-4" ] || { echo "dùng: sau-ap.sh AC-4"; exit 2; }
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
TEN=oneinvest_nb10_sau_ap
cd "$GOC"
P=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$TEN" -q -At -v ON_ERROR_STOP=1)
trap 'bash db/db-thu.sh "$TEN" --xoa >/dev/null 2>&1 || true' EXIT

# Một dòng cho mỗi chỗ lệch; rỗng = khớp AC-4. Số mỗi lô là TRẦN (≤ số đếm 26/11) và > 0, không phải bằng (HT63, GS 09/12):
# lượt chạy thử đầu trên M5 09/12 đếm lô đọc toàn bộ 1992 < 1993 — mọi dòng của cửa sổ điền lùi đều applied và có lô, dòng thứ
# 1993 không còn trong bảng; không có số áp thật 28/11 để so. Bù lại, kiểm hai chiều theo cửa sổ: dòng trong cửa sổ đều có lô
# (dòng cuối), và không dòng nào mang một trong ba lô mà nằm ngoài cửa sổ hay sai lô theo luật gắn của 129 (dòng «ngoài cửa sổ»).
LECH="WITH mong (ma, n, doc_lap) AS (VALUES ('doc-toan-bo-loai-hinh', 1993, true), ('truoc-doc-lap-loai-hinh', 187, false),
                                          ('truoc-doc-lap-toa', 110, false)),
          thuc AS (SELECT g.ma, g.doc_lap, g.ghi_boi, g.trang_thai, g.han_do_bu - g.mo_luc::date AS han,
                          (SELECT count(*) FROM enrichment_proposals e WHERE e.lo_id = g.ma) AS n,
                          (SELECT count(*) FROM enrichment_proposals e WHERE e.lo_id = g.ma AND e.status = 'applied' AND NOT e.ghi_tam) AS mat_co
                     FROM ghi_tam_lo g)
     SELECT m.ma || ': ' || CASE WHEN t.ma IS NULL THEN 'thiếu lô' ELSE concat_ws(', ',
              CASE WHEN t.n > m.n OR t.n = 0 THEN 'có ' || t.n || ' giá trị, mong trong 1..' || m.n END,
              CASE WHEN t.doc_lap <> m.doc_lap THEN 'doc_lap ' || t.doc_lap || ', mong ' || m.doc_lap END,
              CASE WHEN t.han <> 14 THEN 'hạn đo bù = ngày mở + ' || t.han || ', mong + 14' END,
              CASE WHEN t.ghi_boi <> 'migration:129' THEN 'ghi_boi ' || t.ghi_boi || ', mong migration:129' END,
              CASE WHEN t.trang_thai = 'dang-ghi' AND t.mat_co > 0 THEN t.mat_co || ' giá trị applied của lô đang ghi thiếu cờ ghi tạm' END) END
       FROM mong m LEFT JOIN thuc t USING (ma)
      WHERE t.ma IS NULL OR t.n > m.n OR t.n = 0 OR t.doc_lap <> m.doc_lap OR t.han <> 14 OR t.ghi_boi <> 'migration:129'
         OR (t.trang_thai = 'dang-ghi' AND t.mat_co > 0)
     UNION ALL
     SELECT lo_id || ': ' || count(*) || ' giá trị mang lô này nằm ngoài cửa sổ điền lùi hay sai lô theo luật gắn của 129'
       FROM enrichment_proposals e
      WHERE e.lo_id IN ('doc-toan-bo-loai-hinh', 'truoc-doc-lap-loai-hinh', 'truoc-doc-lap-toa')
        AND NOT (e.route = 'corroborated' AND e.applied_at < '2026-11-24' AND e.lo_id IS NOT DISTINCT FROM CASE
                   WHEN e.run_id LIKE 'enrich-%' AND e.field = 'property_type' THEN 'truoc-doc-lap-loai-hinh'
                   WHEN e.run_id LIKE 'enrich-%' AND e.field = 'block_raw' THEN 'truoc-doc-lap-toa'
                   WHEN e.run_id LIKE 'doc%' AND e.field = 'property_type' THEN 'doc-toan-bo-loai-hinh' END)
      GROUP BY lo_id
     UNION ALL
     SELECT 'giá trị tự ghi trước 24/11 thiếu lô: ' || c FROM (
       SELECT count(*) AS c FROM enrichment_proposals WHERE status = 'applied' AND route = 'corroborated' AND applied_at < '2026-11-24'
          AND lo_id IS NULL AND ((run_id LIKE 'enrich-%' AND field IN ('property_type','block_raw'))
                                 OR (run_id LIKE 'doc%' AND run_id NOT LIKE 'enrich-%' AND field = 'property_type'))) x WHERE c > 0"
SO="SELECT string_agg(g.ma || '=' || (SELECT count(*) FROM enrichment_proposals e WHERE e.lo_id = g.ma) || ':' || g.doc_lap || ':+'
                      || (g.han_do_bu - g.mo_luc::date) || ':' || g.trang_thai, ' ' ORDER BY g.ma)
      FROM ghi_tam_lo g WHERE g.ghi_boi = 'migration:129'"
BAM="SELECT md5(string_agg(id || ':' || coalesce(lo_id,'') || ':' || ghi_tam, ',' ORDER BY id)) FROM enrichment_proposals"

kiem() {  # in số và mọi chỗ lệch; trả 0 khi khớp AC-4
  local lech; lech="$("${P[@]}" -c "$LECH")"
  echo "lô: $("${P[@]}" -c "$SO")"
  [ -z "$lech" ] || { echo "$lech"; return 1; }
}

echo "== bản chép DB máy thu (đã áp 129)"
bash db/db-thu.sh "$TEN" >/dev/null
co="$("${P[@]}" -c "SELECT to_regclass('ghi_tam_lo') IS NOT NULL AND EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'revert_enrichment' AND prosrc ~ '129 \\(NB10 Hỏi-4\\)')")"
[ "$co" = "t" ] || { echo "ĐỎ AC-4: bản chép chưa có 129 (thiếu bảng ghi_tam_lo hay bản vá revert_enrichment) — nguồn chép không phải DB máy thu sau áp"; exit 1; }
kiem || { echo "ĐỎ AC-4: trạng thái sau áp lệch số viết tay"; exit 1; }

echo "== áp 129 lần nữa trên bản chép"
b1="$("${P[@]}" -c "$BAM")"; n1="$("${P[@]}" -c "SELECT count(*) FROM ghi_tam_lo")"
"${P[@]}" < "$GOC/db/migrations/129_ghi_tam_lo.sql"
b2="$("${P[@]}" -c "$BAM")"; n2="$("${P[@]}" -c "SELECT count(*) FROM ghi_tam_lo")"
[ "$b1" = "$b2" ] && [ "$n1" = "$n2" ] || { echo "ĐỎ AC-4: áp lại đổi dòng (băm $b1 → $b2, lô $n1 → $n2)"; exit 1; }
kiem >/dev/null || { echo "ĐỎ AC-4: áp lại làm lệch ba lô"; exit 1; }
echo "áp lại: không đổi (băm $b1, $n1 lô)"

hong=0
dotbien() {  # $1 tên, $2 câu đột biến, $3 câu hoàn, $4 tên lô thông điệp phải nêu
  local out
  "${P[@]}" -c "$2"
  if out="$(kiem)"; then echo "HỎNG đột biến «$1»: thước vẫn xanh"; hong=1
  elif printf '%s\n' "$out" | /usr/bin/grep -q "^$4: "; then echo "đỏ đúng AC-4 «$1»: $(printf '%s\n' "$out" | /usr/bin/grep "^$4: " | head -1)"
  else echo "HỎNG đột biến «$1»: đỏ nhưng thông điệp không nêu lô $4"; printf '%s\n' "$out"; hong=1; fi
  "${P[@]}" -c "$3"
}
ID="$("${P[@]}" -c "SELECT id FROM enrichment_proposals WHERE lo_id = 'truoc-doc-lap-toa' ORDER BY id LIMIT 1")"
dotbien "gộp một giá trị lô toà sang lô loại hình" \
  "UPDATE enrichment_proposals SET lo_id = 'truoc-doc-lap-loai-hinh' WHERE id = '$ID'" \
  "UPDATE enrichment_proposals SET lo_id = 'truoc-doc-lap-toa' WHERE id = '$ID'" "truoc-doc-lap-loai-hinh"
dotbien "đảo doc_lap lô đọc toàn bộ" \
  "UPDATE ghi_tam_lo SET doc_lap = NOT doc_lap WHERE ma = 'doc-toan-bo-loai-hinh'" \
  "UPDATE ghi_tam_lo SET doc_lap = NOT doc_lap WHERE ma = 'doc-toan-bo-loai-hinh'" "doc-toan-bo-loai-hinh"
dotbien "lùi hạn đo bù một ngày" \
  "UPDATE ghi_tam_lo SET han_do_bu = han_do_bu - 1 WHERE ma = 'truoc-doc-lap-loai-hinh'" \
  "UPDATE ghi_tam_lo SET han_do_bu = han_do_bu + 1 WHERE ma = 'truoc-doc-lap-loai-hinh'" "truoc-doc-lap-loai-hinh"
kiem >/dev/null || { echo "ĐỎ thước: hoàn đột biến không về trạng thái khớp"; exit 1; }
exit $hong
