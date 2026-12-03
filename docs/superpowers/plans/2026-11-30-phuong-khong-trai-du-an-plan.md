# Kế hoạch thi công DV5 — phường không trái dự án (phuong-khong-trai-du-an)

Hồ sơ `_acceptance/phuong-khong-trai-du-an/` (T3, Mạnh duyệt Cổng Phạm vi 30/11, nhận khuyến nghị Hỏi-1..3). Thiết kế:
`docs/superpowers/specs/2026-11-30-phuong-khong-trai-du-an-design.md`. Dãy N1, nhánh `feat/phuong-khong-trai-du-an`.

Vùng sửa (GS cấp riêng cho DV5): `db/migrations/143_phuong_khong_trai_du_an.sql`, `pipeline/sql/450_dq_checks.sql`,
`app/src/lib/dq-labels.ts`, `pipeline/scripts/phuong-khong-trai-du-an.test.mjs`, `pipeline/test-nua.json` (một dòng),
`_acceptance/phuong-khong-trai-du-an/**`, ROADMAP §2/§4. Không sửa 099, 102, 105, transform-zalo, `market_codes`.

## Nền đã đọc

- Hàm 102 (`resolve_offer_area_du_an(text[])`, `LANGUAGE sql`): G = `goc` của nhãn khi `v` của nhãn bằng cột (so `IS NOT
  DISTINCT FROM`), ngược lại G = cột; tập phường kế thừa `ws` từ `field_assertions` (registry_inherit, inferred, phường còn ở
  `areas` cấp submarket); G là phường → giữ; `cardinality(ws)=1` → W1 + nhãn; còn lại → G; gỡ nhãn khi `la_nhan` mà không còn
  nhãn mới.
- `areas`: `region_type` country | market (tỉnh) | submarket (phường), `parent_id`. Tỉnh của G = G nếu market, `parent_id` nếu
  submarket.
- Dự án gốc: khuôn view 105 (bài của tin → phát biểu `project_node_id` sống → đi `parent_id` tới `node_type='project'`, ≤16 tầng;
  đúng một gốc). `asset_nodes.area_ids` text[] (phường hay tỉnh).
- `dq_check_results.detail` là **text** (012): ghi `jsonb_build_object(...)::text`; test đọc `detail::jsonb`.
- Test DA9 (`phuong-tu-du-an.test.mjs`) là khuôn: DB thử `oneinvest_dbv_*` dựng bằng `taoDbThu`, đột biến migration bằng tệp
  thay cùng tên (`opts.thay`), phát biểu kế thừa sinh bằng `phuong-tu-du-an.mjs --ghi`, phát biểu dự án chèn tay theo khuôn DV6.

## Task 1 — Bộ test, fixture, chiều đỏ trước (E1–E6 khung)

Tệp mới `pipeline/scripts/phuong-khong-trai-du-an.test.mjs`, thêm vào nửa `a` của `pipeline/test-nua.json`.

- Fixture hằng trong tệp (không đọc mã nguồn): tỉnh P, Q, R (market); phường W1, W2 ∈ P, G1 ∈ Q, R1 ∈ R; dự án D1 `area_ids=[W1]`
  (một tỉnh, một phường), D2 `[W1,W2]` (một tỉnh, hai phường), D3 `[W1,R1]` (hai tỉnh), D0 `{}` (không vùng).
- Tin S03 ghi qua `writeOffers` như DA9; phát biểu `project_node_id` chèn theo khuôn DV6; phát biểu kế thừa sinh bằng `--ghi`.
- Ma trận AC-1, AC-2 (kể cả hai kế thừa), AC-3 (11 tin), AC-4 (A, B, C) viết dạng mảng hằng; mỗi ca so cột + `field_provenance->
  'area_id'` với thông điệp ghim đúng chữ trong `evals.yaml`.
- Chạy trên DB dựng từ chuỗi migration của nhánh **chưa có 143** → AC-1, AC-2 đỏ đúng ghim (chiều đỏ thật trước khi viết hàm).
- Kết: `npm test` (qua `db-thu.sh`) cho riêng tệp — đỏ ở PKT-AC-1/2/4/5, xanh ở PKT-AC-3 (thân 102 = chính nó).

## Task 2 — Migration 143: hàm mới

`db/migrations/143_phuong_khong_trai_du_an.sql`, đầu tệp theo khuôn 102 (lý do, thứ tự áp 099 → 102 → 143, áp lại được, áp máy
thu là bước riêng). `CREATE OR REPLACE FUNCTION resolve_offer_area_du_an(p_offer_ids text[])` định nghĩa lại trọn, giữ nguyên
các CTE `o`, `g`, `sk`, `k` của 102, thêm:

- `bai_du_an`: (offer_id, root_id) cho tin S03 trong phạm vi — `unnest(post_ids)` → phát biểu `project_node_id` sống → đệ quy
  `parent_id` **chỉ từ các nút được trỏ tới** (không gọi view 105); `du_an` = tin có đúng một gốc.
- `tinh_du_an`: tập tỉnh của gốc từ `area_ids` (market → chính nó, submarket → `parent_id`); dự án không vùng → không dòng.
- `muc`: thêm nhánh đứng trước luật 102 — `trai_tinh = source='S03' AND goc IS NOT NULL AND du_an có dòng AND tinh(goc) NOT IN
  tinh_du_an`:
  - `cardinality(ws)=1` → W1;
  - còn lại, dự án đúng một tỉnh → tỉnh đó;
  - còn lại → NULL.
  Nhãn `{method registry_inherit, tier inferred, nguon du-an, goc G, v <cột mới>, ly_do trai-tinh-du-an}` (`v` JSON null khi
  trống). Không trái tỉnh → biểu thức 102 nguyên văn.
- `upd`: điều kiện ghi như 102, so nhãn bằng `IS DISTINCT FROM` trên jsonb (nhãn v null vẫn so đúng).
- Thân `resolve_offer_fields` không đổi (E7 so `pg_get_functiondef`).

Kết: Task 1 xanh ở AC-1, AC-2, AC-3, AC-4; DA9 (`phuong-tu-du-an.test.mjs`) xanh không sửa.

## Task 3 — AC-3 so với thân 102, AC-4 gỡ và chạy lại

- Ca PKT-AC-3: rút nguyên văn thân 102 từ tệp, đổi tên hàm thành `resolve_offer_area_du_an_102` trong DB thử; hai bản sao dữ liệu
  (hai DB nhân bản cùng mẫu), chạy mỗi thân một bên, so tập (offer_id, area_id, fp) cho 11 tin; đối chứng dương một tin AC-1 khác
  nhau; ba ca G trống có ghim riêng.
- Ca PKT-AC-4: phân xử lần hai trả 0, nhãn A, B, C giữ; rút `project_node_id` của A (`retracted_at`), đổi `area_ids` dự án B sang
  tỉnh Q; phân xử → cột về G, không còn khoá `area_id`; lần ba trả 0.

## Task 4 — Kiểm `s03-phuong-trai-du-an` + nhãn Ops

- `pipeline/sql/450_dq_checks.sql`: khối giữa marker `-- DV5 s03-phuong-trai-du-an` và `-- /DV5`, đặt trước «Tổng kết»: DELETE
  dòng cũ; INSERT một dòng `('s03-phuong-trai-du-an','S03', pass|fail, detail)`. `con_trai_tinh` đếm độc lập (tin S03 đang rao,
  một dự án gốc theo view 105, tỉnh của cột ngoài tập tỉnh dự án); `da_xu` đếm nhãn `ly_do='trai-tinh-du-an'` theo dạng cột
  (phường / tỉnh / trống).
- `app/src/lib/dq-labels.ts`: `"s03-phuong-trai-du-an": "Phường S03 trái tỉnh dự án"`.
- Ca PKT-AC-5 rút khối giữa marker, chạy trên DB thử trước và sau phân xử, chạy hai lần, tiêm một tin trái tỉnh.

## Task 5 — Đột biến và áp lại (AC-6, AC-7)

- PKT-AC-6: hai đột biến 143 bằng tệp thay cùng tên — (a) thân 102 thay thân mới, (b) tỉnh của G lấy bằng chính mã thay cho
  `parent_id` — mỗi cái làm đúng ca AC-1 / AC-3 đỏ với ghim của ca đó. Thêm các đột biến E2 (bỏ nhánh về tỉnh), E4 (bỏ gỡ nhãn;
  «=» thay `IS NOT DISTINCT FROM`), E5 (kiểm báo pass khi còn tin).
- PKT-AC-7: áp 143 lần hai bằng `apTep`, không lỗi, `pg_get_functiondef(resolve_offer_fields)` bằng nhau trước/sau.
- Kết: `cd pipeline && npm test` xanh trên nhánh (chạy trên M5 qua GS; Mac mini cần khoá s4 + báo GS trước).

## Task 6 — Hồ sơ áp máy thu (AC-8, E8)

`_acceptance/phuong-khong-trai-du-an/ap-may-thu/`:

- `README.md` — năm thứ: lệnh áp (từ `main` sau gộp: psql 143, rồi `SELECT resolve_offer_fields(<id S03>)`, rồi 450); sao lưu
  trước (`pg_dump -t sale_offer_records -t dq_check_results` + `pg_get_functiondef` của hàm cũ); cách lùi (`143-lui.sql` = thân
  102 nguyên văn + `resolve_offer_fields(NULL)` cho tin S03 có nhãn `ly_do`), ghi đã chạy trên DB thử và kết quả; lệnh kiểm sau
  (`probes/dem-phu-ca.sql` dòng `khac_tinh` = 0, dòng kiểm trên `dq_check_results`).
- `143-lui.sql`, `chay-thu.sql` (BEGIN … ROLLBACK: số trái tỉnh, số tin có khu vực, ô Định vị, `clock_timestamp` quanh lời gọi
  toàn S03, trước và sau).
- `chay-thu.md` — số thật từ DB máy thu. Chạy thử ROLLBACK ghi trong giao dịch trên :5433 nên **xin khoá s4 và báo GS trước**
  (không chạy lẻ ngoài lượt). Ngưỡng: trái tỉnh sau = 0; thời gian sau ≤ trước × 1,25; ô Định vị 9.610/10.139 không đổi.

## Task 7 — Đóng S3

ROADMAP §2 as-built + §4 trạng thái DV5; contract `status: implemented`; vẽ lại PRODUCT-MAP; đẩy nhánh, báo GS sha40 để soát M5
rồi xin lượt S4.

## Rủi ro và cách giữ

- Hiệu năng: tập dự án chỉ tính cho tin trong phạm vi; đo ở chạy thử, quá 25% thì dừng và báo, không nới ngưỡng.
- Hai luồng gọi hàm (transform-zalo, `phuong-tu-du-an --ghi`): cùng hàm nên cùng luật; DA9 xanh không sửa là chốt.
- Cloud: không DDL; 28 tin đổi `area_id` đi sync thường; `dq_check_results` lên cloud chỉ mang số đếm.
