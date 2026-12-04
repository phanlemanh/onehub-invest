# Thiết kế: nơi gắn đọc theo một tin (noi-gan-doc-theo-mot-tin)

Ngày 2026-12-04 · dãy P3 · T3 (chạm `db/migrations/**`, `scripts/cloud-sync.sh`) · GS phán lối (b) 04/12.

## Vấn đề (số đo 04/12, DB Mac mini, `statement_timeout`)

`getPublicOffer` (app/src/lib/offers-public.ts) gọi `postAndRegistryNames` mỗi tin; câu này đọc `offer_registry_link`
(VIEW của migration 148) nối `registry_buildings` (VIEW 148) và `asset_nodes`. Trên máy thu VIEW không đẩy được điều kiện
`offer_id` xuống: ba CTE `MATERIALIZED` (offer_project, offer_building, offer_unit) tính trọn trước, và chính offer_unit lại
tính trọn offer_building bên trong. Trên cloud cả hai là bảng nên câu nhanh.

| Đường | Thời gian |
|---|---|
| Một tin, đường cũ (offer_5dcda039f4e86d3a) | 14,9 s |
| Đọc trọn view | 14,0 s (26.275 dòng) |
| Một tin: offer_project / offer_building / offer_unit | 0,6 ms / 708 ms / 772 ms |
| Trọn: offer_project / offer_building / offer_unit | 1,6 s / 0,6 s / 10,9 s |
| Dựng bảng từ view (CREATE TABLE AS) = giá một lượt làm tươi | 18,5 s, 26.275 dòng, offer_id duy nhất |
| Bảng có chỉ mục, chỉ đọc link | 0,02 ms |
| Bảng + nối view `registry_buildings` + `asset_nodes` (tin có toà) | ~42 ms |
| Bảng + nối `registry_buildings` dạng bảng | 0,077 ms |
| Đọc trọn bảng (đường sync-cloud) | ~1 ms |

Tin có `building_key`: 3.777 / 26.275 dòng link, trên 179.475 dòng `sale_offers`. Bình quân một lời gọi
≈ 0,02 ms + 2,1 % × 42 ms ≈ 0,9 ms; 78.776 tin ≈ 70 s, dưới xa trần 45′ của E8 HG1 (≤ ~34 ms/lời gọi).
→ **`registry_buildings` giữ dạng view** (937 dòng, đọc trọn 59 ms, một khoá 1,4 ms). Lật lại nếu E6 vượt trần.

## Lối chọn

Bảng `offer_registry_link` tính sẵn trên máy thu, cùng tên và cột như view hôm nay — cùng hình với cloud (bảng). Không câu
đọc nào đổi: app, sync-cloud, data-api, probe đọc đúng tên cũ.

- Migration mới (số xin LL ở đầu S3), tên `NNN_gan_tin_bang_tinh_san.sql`:
  1. `ALTER VIEW offer_registry_link RENAME TO v_offer_registry_link` (thân 148 nguyên vẹn; không view nào phụ thuộc — đo
     `pg_depend` 04/12: 0).
  2. `CREATE TABLE offer_registry_link (LIKE …)` đúng cột, kiểu, thứ tự của view; `PRIMARY KEY (offer_id)`.
  3. Hàm `lam_tuoi_offer_registry_link() RETURNS TABLE(them int, sua int, xoa int)`: `pg_advisory_xact_lock(<hằng>)`; dựng
     bảng tạm từ view một lần; `DELETE` dòng không còn hay khác, `INSERT` dòng mới hay khác (ghi chênh lệch — tránh 26 nghìn
     dòng chết mỗi 15′); một giao dịch, MVCC nên người đọc không bị chặn và thấy bản cũ trọn vẹn tới lúc commit.
  4. Gọi hàm một lần để có dữ liệu (~19 s trên máy thu).
  5. `COMMENT ON TABLE` nêu nguồn là `v_offer_registry_link` và điểm làm tươi.
- Không đổi `db/migrations/148_*` (luật 2).
- Không materialized view: `pipeline/tests/gan-tin-ddl.itest.mjs:51` đọc cột qua `information_schema.columns`, không liệt
  cột của matview; và sync-cloud đối chiếu kiểu quan hệ (`kieuBangSql`, `KIEU_DICH_CHO_QUA=["r","p"]`) ở phía cloud — bảng
  thường giữ máy thu cùng hình cloud.

## Điểm làm tươi và độ trễ chấp nhận

Đầu vào của view được ghi ở: resolve-properties (chotot-daily, làn ZCode giữ script), reassign-areas (finalize-hanoi),
transform S03 (zalo-import-daily 15′ ban ngày, làn ZCode giữ script), lượt nhỏ PL38, GT0/ghi toà, bộ ghép căn
(field_assertions). Gắn hook vào từng chỗ chạm bốn script, hai trong đó là làn ZCode.

**Chọn: một điểm** — bước `lam-tuoi-gan-tin` trong `scripts/cloud-sync.sh`, ngay TRƯỚC `sync-cloud` (launchd mỗi 900 s).
- Cloud nhận đúng bản vừa làm tươi → máy thu và cloud cùng một bản ở mỗi lượt sync.
- Độ trễ trên máy thu ≤ 15′ + ~19 s sau một lượt ghi đầu vào. Hôm nay cloud đã trễ đúng chừng ấy, nên trang tin máy thu
  không tụt dưới cloud.
- Bước chạy `node pipeline/lam-tuoi-gan-tin.mjs`: thiếu hàm (migration chưa áp) → in một dòng «bỏ qua: chưa áp NNN», thoát 0;
  lỗi khác → thoát ≠ 0, `job_run` ghi `fail`, `sync-cloud` vẫn chạy với bản cũ (không mất lượt sync vì làm tươi hỏng).
- Lời gọi tay có sẵn sau mỗi lượt lớn: `node pipeline/lam-tuoi-gan-tin.mjs` (ghi ở runbook gắn tin).

GS phán 04/12 (Hỏi-1): chọn một điểm, kèm ba điều kiện:
- a. Gọi tay độc lập: `node pipeline/lam-tuoi-gan-tin.mjs` hay `SELECT * FROM lam_tuoi_offer_registry_link()` (AC-4).
- b. Test cấy nguồn gắn rồi đọc lại (luật grep trong probe, chạy lúc chấm; 04/12: app che-ten-cho-doc-app, s03-len-cong,
  tin-rao-doi-chieu, tin-rao-doi-chieu-mot-anh; pipeline gan-tin-len-cloud, nguyen-van-theo-tin) gọi làm tươi trong bước dựng;
  eval E13 chạy đúng các tệp ấy (AC-10).
- c. DB lượt có bảng tươi: `--chay` chép bảng từ nguồn rồi bước dựng gọi làm tươi; `--chay-trong` và dump chưa có bảng thì
  migration tự làm tươi lần đầu (AC-11). Tờ áp ghi thứ tự áp migration → làm tươi lần đầu → kiểm sau → cloud-sync kế (AC-9).

cloud-sync.sh chạy mọi bước kể cả khi bước trước hỏng (job-step.sh), nên không có lối thoát sớm bỏ qua bước làm tươi.

GS phán 04/12 (Hỏi-2): giữ `registry_buildings` dạng view; lật sang bảng khi E6 cho tổng > 45′ hoặc p95 > 300 ms (tiêu chí AC-6).

## Ai đọc hai tên (git grep 04/12, trừ migration và docs)

| Đường | Tệp | Đọc gì | Sau đổi |
|---|---|---|---|
| App | app/src/lib/offers-public.ts `postAndRegistryNames` (gọi bởi listing/[id]/page.tsx, api/v1/listings/route.ts, components/listing/offers-region.tsx) | link theo offer_id + rb + asset_nodes | không đổi câu; 14,9 s → ~0,02–42 ms |
| sync-cloud | pipeline/sync-cloud.mjs FILL (dòng 70, 76), CHILD_OF_LIVE (272) | đọc trọn link, rb | không đổi; 14 s → ~1 ms cho link |
| Đo hai phía | pipeline/scripts/do-gan-tin-cloud.mjs `--doi-chieu`, `viewTuMig` | so link với ba view gốc; rút thân 148 bằng regex | đối chiếu chạy trên bảng sau làm tươi; `viewTuMig` (lối --thu-pha) dựng lại view từ 148 — cần đổi tên đích sang `v_offer_registry_link` |
| Test | pipeline/tests/gan-tin-len-cloud.itest.mjs (60, 123, 222) | cấy đầu vào rồi đọc link | gọi `lam_tuoi_offer_registry_link()` sau cấy, hoặc đọc `v_` khi kiểm logic view |
| Test | pipeline/tests/gan-tin-ddl.itest.mjs | cột qua information_schema | bảng có cùng cột → không đổi |
| Test | pipeline/tests/nguyen-van-theo-tin.itest.mjs (28 áp 148 nếu thiếu, 157 đọc) | cấy rồi đọc | gọi làm tươi trước khi đọc |
| Test | pipeline/sync-cloud-gan-tin.test.mjs | cloud giả | không đổi |
| Test | app/tests/hien-toa-phan-khu-nguyen-van.test.tsx | tự dựng bảng | không đổi |
| Probe | _acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts | chép hai quan hệ vào bảng tạm có chỉ mục | không đổi (vẫn đúng) |
| data-api | data-api/src/lib/ten-toa.ts | chỉ chú thích | không đổi |
| Đầu vào view | `v_toa_nut_vung` (offer_building, registry_buildings đọc) — DA59 sẽ thay view này (38 toà The Rainbow, The Origami sang nút cụm; 815 tin đổi subzone_node_id) | nút vùng của toà | bảng chỉ thấy đổi sau lần làm tươi kế: DA59 gộp trước thì E5 đo lại trên main mới; DA59 áp sau hàng này thì lệnh kiểm sau áp của DA59 gọi `lam_tuoi_offer_registry_link()` rồi mới đếm |

## Áp lên DB máy thu (năm thứ, sau khi PR gộp, từ `main`)

1. Lệnh áp: `psql … -v ON_ERROR_STOP=1 -f db/migrations/NNN_gan_tin_bang_tinh_san.sql` qua `docker exec one-invest-db`.
2. Số chạy thử: trên bản chép máy thu (E5) — thời gian áp, số dòng bảng = số dòng view, 0 dòng lệch hai chiều.
3. Sao lưu trước: `pg_dump -s -t offer_registry_link` (định nghĩa view hôm nay) vào `.acceptance-runs/noi-gan-doc-theo-mot-tin/`;
   bảng là dữ liệu suy ra, không cần sao dữ liệu.
4. Cách lùi: tệp `_acceptance/noi-gan-doc-theo-mot-tin/lui.sql` — `DROP FUNCTION`, `DROP TABLE offer_registry_link`,
   `ALTER VIEW v_offer_registry_link RENAME TO offer_registry_link`; bước cloud-sync tự «bỏ qua» khi thiếu hàm.
5. Lệnh kiểm sau: `relkind = 'r'`, đếm bảng = đếm view, `EXCEPT` hai chiều = 0, một lời gọi `getPublicOffer` < 300 ms,
   `do-gan-tin-cloud.mjs --chi-may-thu --doi-chieu` thoát 0.

Cloud: không đổi gì (đã là bảng). Không DDL cloud.

## Ngoài phạm vi

- Đổi câu truy vấn app hay `offers-public.ts` (GS: nằm trong paths của HG1, CG11, CG12).
- `components/listing/**` (HG1, CG11 đang mở).
- Bảng hoá `registry_buildings` (số đo không cần; lật lại nếu E6 vượt trần).
- Bảng hoá offer_project / offer_building / offer_unit.
- Gắn hook làm tươi vào script làn ZCode.
