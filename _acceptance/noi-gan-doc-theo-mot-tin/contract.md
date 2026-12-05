---
schema_version: 1
feature: Trang tin trên máy thu đọc nơi gắn (toà, phân khu) của một tin trong mili giây nhờ bảng offer_registry_link tính sẵn, cùng hình với cloud
slug: noi-gan-doc-theo-mot-tin
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, db]
status: implemented
design_doc: docs/superpowers/specs/2026-12-04-noi-gan-doc-theo-mot-tin-design.md
approved_by: Mạnh
approved_at: 2026-12-05
---

# Acceptance Contract: noi-gan-doc-theo-mot-tin

## Context

Trên máy thu, `offer_registry_link` là VIEW (migration 148). VIEW tính trọn ba view gắn trước khi lọc theo tin, nên một lời gọi
`getPublicOffer` mất 14,9 s (đo 04/12). Vì thế probe quét cả tập của HG1 không chạy nổi trong trần, và trang tin máy thu chậm. Trên
cloud cùng tên là bảng nên nhanh. Hàng này đổi máy thu sang bảng tính sẵn cùng tên, cùng cột. View cũ đổi tên thành
`v_offer_registry_link` và giữ vai nguồn tính. Bảng được làm tươi ở bước đầu `cloud-sync.sh`, trước `sync-cloud`. Câu truy vấn của
app, sync-cloud và data-api giữ nguyên.

## Criteria

- AC-1: Given DB lượt đã áp mọi migration, When soát lược đồ, Then `offer_registry_link` là bảng (`relkind = 'r'`) có khoá chính
  `offer_id`, cột và kiểu trùng từng cột, đúng thứ tự với `v_offer_registry_link`; `v_offer_registry_link` có thân trùng view của
  migration 148; migration 148 không đổi byte nào; hàm `lam_tuoi_offer_registry_link()` tồn tại.
- AC-2: Given ma trận cấy của gan-tin-len-cloud (9 ô mức gắn) trên DB lượt, When gọi `lam_tuoi_offer_registry_link()`, Then bảng
  trùng view từng dòng (`EXCEPT` hai chiều = 0). Đổi đầu vào (thêm, sửa, gỡ một phát biểu gắn; tin nghỉ) thì bảng lệch view trước lần
  làm tươi kế và trùng lại sau đó. Hàm trả số dòng thêm, sửa, xoá đúng bằng số đổi đã cấy. Lần làm tươi không đổi gì trả 0, 0, 0.
- AC-3: Given một phiên đọc mở trong lúc phiên khác làm tươi, When phiên đọc truy vấn bảng, Then nó nhận bản cũ trọn vẹn, không bị
  chặn quá 1 s, và không thấy bảng rỗng hay nửa chừng. Hai lần làm tươi cùng lúc thì chạy nối nhau (khoá tư vấn), không lỗi khoá trùng.
- AC-4: Given `scripts/cloud-sync.sh`, When lượt chạy, Then bước `lam-tuoi-gan-tin` chạy trước `sync-cloud`. Trên DB chưa áp migration
  mới, bước in đúng một dòng «bỏ qua» và thoát 0. Bước lỗi thì `job_run` ghi `fail` và `sync-cloud` vẫn chạy. Mỗi lần làm tươi ghi
  giờ vào chú thích bảng (hay một dòng sổ), để đọc được tuổi bản làm tươi; lệnh kiểm sau áp in tuổi ấy và đỏ khi quá 30′. Hàm gọi
  tay được độc lập bằng hai lối công khai: `node pipeline/lam-tuoi-gan-tin.mjs` và SQL `SELECT * FROM lam_tuoi_offer_registry_link()`,
  để probe, lượt chấm và người vận hành gọi sau GT0 hay ghi toà khi cần số ngay.
- AC-5: Given bản chép DB máy thu đã áp migration mới, When đọc nơi gắn của ≥ 1.000 tin, Then mỗi lời gọi câu của
  `postAndRegistryNames` < 300 ms. Mẫu gồm mọi tin có `building_key` và một mẫu ngẫu nhiên có hạt giống cố định. Tên toà và tên phân
  khu trùng từng tin với đường cũ (đọc `v_offer_registry_link`). Đọc trọn bảng (đường sync-cloud) cho số dòng bằng view và in thời
  gian hai đường cạnh nhau. Lần làm tươi đầu ≤ 60 s. `do-gan-tin-cloud.mjs --chi-may-thu --doi-chieu` thoát 0.
- AC-6: Given bản chép máy thu như AC-5, When gọi `getPublicOffer` (app/src/lib/offers-public.ts, không sửa) cho mọi tin công khai
  theo kiểu probe E8 của HG1, Then lượt chạy xong trong 45′, p95 mỗi lời gọi ≤ 300 ms, không ca nào hết giờ, và in tổng thời gian
  cùng p50, p95, max. Vượt một trong hai ngưỡng thì `registry_buildings` phải bảng hoá cùng khuôn (GS 04/12) — vòng không qua S4.
- AC-7: Given nhánh so với `origin/main`, When soát diff, Then không đổi `app/src/lib/offers-public.ts`, `app/src/components/listing/**`,
  `db/migrations/148_*`, `docs/ops/cloud-schema-catchup-*-gan-tin.sql`, và không đổi câu đọc `offer_registry_link`, `registry_buildings`
  trong `pipeline/sync-cloud.mjs`.
- AC-8: Given các suite đang đọc tên cũ (vt1_view, vt1_ddl, vt1_sync, pl37_db), When chạy trên DB lượt có migration mới, Then cả bốn
  thoát 0. Test nào cấy đầu vào rồi đọc link thì gọi làm tươi trước khi đọc.
- AC-9: Given hồ sơ áp, When soát, Then `ap.md` có đủ năm mục có tên: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau,
  và ghi thứ tự: áp migration → làm tươi lần đầu (trong migration) → lệnh kiểm sau → mới để lượt cloud-sync kế chạy.
  `lui.sql` áp trên DB lượt sau migration đưa `offer_registry_link` về view (`relkind = 'v'`) có thân trùng 148. Áp lại migration sau
  khi lùi cũng chạy được.
- AC-10: Given danh sách test cấy nguồn gắn rồi đọc lại qua app hay qua link, rút bằng một lệnh grep đặt trong probe (tệp test có
  `INSERT INTO` một trong field_assertions, buildings, asset_nodes, units, stacks, registry_aliases VÀ đọc `getPublicOffer`,
  `offer_registry_link` hay trang tin), When chạy từng test trên DB lượt có migration mới, Then danh sách in ra kèm số đếm; mỗi test
  trong diện gọi làm tươi trong bước dựng (soát bằng grep tên hàm hay helper làm tươi); mọi test thoát 0. Hôm nay (grep 04/12):
  app/tests che-ten-cho-doc-app, s03-len-cong, tin-rao-doi-chieu, tin-rao-doi-chieu-mot-anh; pipeline/tests gan-tin-len-cloud,
  nguyen-van-theo-tin. Hàng mở (HG1, CG11) vào main trước thì danh sách tự cập nhật vì lệnh rút chạy lúc chấm.
- AC-11: Given DB lượt dựng bằng `db/db-thu.sh --chay` (chép từ DB máy thu), `--chay-trong` (DB trống từ migration) và bản chép M5,
  When soát ngay sau bước dựng, Then `offer_registry_link` là bảng và trùng view từng dòng sau một lần làm tươi trong bước dựng; bản
  chép từ dump chưa có bảng thì áp migration mới, và migration tự làm tươi lần đầu.

## Coverage

Trục (vật «một lần đọc nơi gắn của một tin trên máy thu»):
- Hình quan hệ: bảng · view nguồn · hàm làm tươi · migration 148 nguyên vẹn → AC-1, AC-7.
- Độ đúng sau làm tươi: 9 ô mức gắn × {thêm, sửa, gỡ, tin nghỉ, không đổi} → AC-2, AC-5 (đối chiếu trên dữ liệu thật).
- Đồng thời: đọc trong lúc làm tươi · hai lần làm tươi cùng lúc → AC-3.
- Điểm làm tươi: cloud-sync trước sync-cloud · DB chưa áp · bước lỗi → AC-4.
- Người đọc tên cũ: app (AC-5, AC-6) · sync-cloud (AC-5 đọc trọn, AC-7, AC-8 vt1_sync) · đo hai phía (AC-5) · test (AC-8) ·
  data-api (chỉ chú thích, không đọc) · probe HT (chép bảng tạm, không phụ thuộc kiểu).
- Hiệu năng: một tin (AC-5) · cả tập kiểu HG1 E8 (AC-6) · đọc trọn (AC-5) · giá làm tươi (AC-5).
- Áp và lùi: năm thứ · thứ tự áp → làm tươi → cloud-sync · lùi về view · áp lại → AC-9.
- Test cấy nguồn gắn rồi đọc lại (grep lúc chấm) → AC-10.
- Cách dựng DB lượt: --chay · --chay-trong · bản chép M5 · dump chưa có bảng → AC-11.
- [CE chưa kiểm chứng] Độ phình bảng sau nhiều lượt làm tươi liên tiếp: chỉ đo bằng số dòng chết sau 3 lần gọi ở AC-2. Autovacuum
  thật trên máy thu không đo trong vòng này.

## Đường đo

- «một lời gọi getPublicOffer trên bản chép máy thu < 300 ms» → AC-5 (câu của postAndRegistryNames), AC-6 (trọn getPublicOffer).
- «tên toà, phân khu trùng từng tin với đường cũ trên mẫu ≥ 1.000 tin» → AC-5.
- «bảng trùng view từng dòng tại thời điểm làm tươi» → AC-2 (cấy), AC-5 (dữ liệu thật).
- «probe E8 kiểu HG1 chạy trong trần đã khai» → AC-6.
- «cloud không đổi câu truy vấn» → AC-7.

## Out of scope

- Sửa `app/src/lib/offers-public.ts` hay câu truy vấn của app (GS 04/12: tệp nằm trong paths của HG1, CG11, CG12).
- `app/src/components/listing/**` (HG1, CG11 đang mở).
- Bảng hoá `registry_buildings`: số đo 04/12 cho bình quân ~0,9 ms mỗi lời gọi. Lật lại nếu AC-6 vượt trần.
- Bảng hoá offer_project, offer_building, offer_unit.
- Gắn bước làm tươi vào script làn ZCode (chotot-daily, zalo-import-daily).
- DDL hay ghi lên cloud: cloud đã là bảng, không đổi.

## Notes

- Hỏi-1 — GS phán 04/12: một điểm làm tươi đầu cloud-sync, kèm ba điều kiện (gọi tay độc lập — AC-4; test cấy nguồn gắn — AC-10;
  DB lượt có bảng tươi và thứ tự áp — AC-11, AC-9).
- Hỏi-2 — GS phán 04/12: giữ `registry_buildings` dạng view; ngưỡng lật là tiêu chí của AC-6.
- E5, E6 chạy trên M5 (soát M5) sau khi Mạnh duyệt Cổng Phạm vi; GS giao phiên M5. T3: có Cổng 1.5 (kế hoạch).
- Test app đọc DB qua localDbUrl() có thể rơi về DB chung (ghi nhớ 03/12): probe AC-10 phải soát DB đích là DB lượt trước khi chạy.
- Số migration: xin LL ở đầu S3.
- AC-5, AC-6 cần chép DB máy thu (giữ s4 trên Mac mini, hay soát M5). Cho tới khi hàng này vào main, probe quét cả tập chạy trên DB
  lượt đã dựng bảng như cloud. Ca hết giờ quanh getPublicOffer ghi «hạ tầng» và chạy lại riêng (GS 04/12).
- DA59 (P2, 04/12) thay `v_toa_nut_vung`, giữ cột: 815 tin đổi `subzone_node_id`. Thứ tự: DA59 gộp trước, hàng này đo lại
  E5 sau đó; nếu hàng này vào main trước, áp DA59 phải gọi `lam_tuoi_offer_registry_link()` trước lệnh kiểm sau của nó.
- VHZ4 đứng sau hàng này.
- Known limits — GS phán 05/12 khi gộp với HT10 (bước làm tươi chạy MỖI lượt cloud-sync, ngay trước sync-cloud):
  - Khi HT10 sang nhịp 2′, nếu một lần làm tươi dài hơn 20 s thì chuyển bước vào nhóm phụ và nới trần tuổi trước khi đổi nhịp.
