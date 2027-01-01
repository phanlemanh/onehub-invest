---
schema_version: 1
feature: Bốn phép đo đã ký chạy đúng theo sổ tiền mới của HT87, và mỗi phép vẫn đỏ khi có lại lỗi nó canh
slug: phep-do-cu-theo-so-tien-moi
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-27
design_doc: docs/superpowers/specs/2026-12-26-phep-do-cu-theo-so-tien-moi-design.md
lo_trinh_ma: HT97
---

# Acceptance Contract: phep-do-cu-theo-so-tien-moi

## Context

Hàng HT97. Khi ký Cổng Bằng chứng HT87 trần chung tiền model (24/12), Mạnh gõ «Ngoài-1: mở hợp đồng mới». Đây là hợp đồng ấy.

HT87 đổi sổ cuộc gọi AI (migration 183), nên hai phép đo đã ký dựng dữ liệu theo khuôn cũ thì đỏ, dù sản phẩm không sai. Hai phép nữa của cùng nhóm đã đỏ
từ trước: một phép cắt đầu ra dài, một phép so nhầm nhánh. Hàng này sửa phép đo, không sửa sản phẩm.

Bốn phép đo: E5 của `nhip-song-db-khong-ghi-cay-kho` (HT68 test nhịp sống không ghi vào cây kho); E7, E8, E12 của `so-cuoc-goi-ai` (PL29 sổ cuộc gọi AI).

Source input: dòng sổ `d-20261224T151411Z-33` của `tran-chung-tien-model` và `docs/plan/lo-trinh.json` hàng HT97. Hàng nền, miễn số trên màn.

«DB thử» là DB tạo riêng cho lượt chạy, không phải DB máy thu.

## Criteria

- **AC-1** (E5 của HT68) Given DB thử, When chạy `pipeline/lib/ops-facts-moc.test.mjs`, Then 3/3 ca xanh, không ca nào bị bỏ qua, các số mong giữ nguyên. Given bản
  sao không áp 183, Then ca hai và ca ba đỏ, nêu khối `aiCalls` không đo được.
- **AC-2** (E7 của PL29) Given DB thử, When chạy `probes/trang.mjs`, Then thoát 0 và in «TRANG OK»: số trên trang Cuộc gọi AI bằng số của hàm tổng hợp. Given thêm một
  cuộc gọi, Then phép đo thấy lệch số. Given bản sao không áp 183, Then thoát khác 0.
- **AC-3** (E8 của PL29) Given DB thử chép từ DB có dữ liệu, DB ấy đã có 183 hay chưa, When chạy `probes/facts.mjs`, Then thoát 0 và in «FACTS OK» với trang
  dựng ra dài hơn 64 KB. Given chèn chữ tự do, đổi tên một khoá, bộ dựng thoát trước khi in hết, hay DB thử không có bảng của 183, Then phép đo đỏ.
- **AC-4** (E12 của PL29) Given bất kỳ nhánh nào có `main`, When chạy `probes/pham-vi.sh`, Then thoát 0 và in «PHAM-VI OK» trên đúng 57 tệp của nhánh gốc PL29. Given một tệp
  ngoài danh sách nằm trong khoảng ấy, Then thoát 1, gọi tên tệp. Given thiếu commit mốc, Then thoát 2.
- **AC-5** (chỉ sửa phép đo) Then so với commit gốc `39f0e333a`, tệp đổi ngoài hồ sơ này chỉ gồm: `pipeline/lib/ops-facts-moc.test.mjs`; sáu tệp `_db.mjs`, `trang.mjs`,
  `facts.mjs`, `seed.mjs`, `_render.mts`, `pham-vi.sh` trong `_acceptance/so-cuoc-goi-ai/probes/`; `run-log.jsonl` và `evidence-report.md` của `so-cuoc-goi-ai`; tài liệu thiết
  kế và kế hoạch của hàng này; `PRODUCT-MAP.md`, `LO-TRINH.html`. Hợp đồng và danh sách phép đo của hai hồ sơ đã ký giống từng chữ. Phép đo của PL29 chỉ ghi vào DB tên
  `oneinvest_p4_sca_*`, riêng bộ test app (E9) ghi vào DB của lượt (`oneinvest_suite_app_*`). Một ngoại lệ có tên: E1 (`probes/migration.mjs`) mặc định nối DB
  `oneinvest`, nhưng chỉ ghi vào lược đồ tạm trong giao dịch luôn hoàn tác nên không để lại gì. Test của HT68 chỉ ghi vào lược đồ tạm trong DB của lượt (`oneinvest_suite_*`).
- **AC-6** (bằng chứng PL29 còn mới) When ghim lại `so-cuoc-goi-ai` trên M5, Then mọi bộ kiểm và cả 12 phép đo máy (E1 đến E5, E7 đến E13) đạt, chữ ký của Mạnh 29/10 giữ nguyên.

## Out of scope

- Ghim lại bằng chứng của HT68: nhánh này không sửa tệp nào trong thư mục hồ sơ ấy nên lưới không đòi. AC-1 chạy đúng phép đo E5 của nó.
- Khoảng 85 tệp đo của hồ sơ khác cũng so theo nhánh đang đứng như E12. Chúng chỉ đỏ khi chạy lại ở nhánh khác.
- Chấm lại giao diện trang Cuộc gọi AI (E6 của PL29): trang đổi ở HT87 và đã được chấm ở hồ sơ HT87.
- Mọi thay đổi ở mã sản phẩm, migration hay trần tiền.

## Coverage

- Trục phép đo: E5 HT68 · E7 · E8 · E12 [thước CE: đợt quét của HT87 ngày 24/12 chạy lại 97 lệnh của 29 hồ sơ và 69 phép đo còn lại, không phép nào khác đỏ do HT87] —
  AC-1 đến AC-4.
- Trục chiều: xanh trên mã mới · đỏ khi có lại lỗi nó canh · đỏ khi thiếu 183 (AC-1 đến AC-3) [thước CE: mục «Bảng phủ» của design doc] — AC-1 đến AC-4.
- Trục phạm vi: phép đo · sản phẩm · lời đã ký · DB máy thu [thước CE: danh sách tệp và tên DB viết trước trong AC-5] — AC-5, AC-6.

## Notes

- AC-4 đổi cách đo của một phép đã ký (E12): từ «nhánh đang đứng» sang «nhánh gốc của PL29». Vì thế hàng này cần Mạnh duyệt phạm vi. Sau khi ghim, phép đo ấy là bằng chứng của lúc ký, không canh thay đổi mới.
- AC-5 sửa ngày 28/12, sau khi lượt chấm vòng 1 trả lại: Mạnh chọn «Ghi ngoại lệ» cho E1 của PL29. Vế nói rõ DB của E9 do máy thêm khi soát đủ 13 phép đo, chờ Mạnh phê ở Cổng Bằng chứng.
- Mọi phép đo chạm DB chạy trên M5, không chạy trên Mac mini.
- `probes/pham-vi.sh` cần hai commit `48cfb8473` và `a30e4bc52`; bản chép kho cạn lịch sử sẽ thoát 2.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-29:
  - AC-5 (mục trong hợp đồng, vòng 2): E5 chỉ kiểm tên DB của test HT68, không kiểm lược đồ. Khi bản chép DB thiếu cột của migration 122 hay 140, test còn ghi vào lược đồ `public` của chính DB thử ấy; DB chung không bị đụng vì test từ chối mọi DB không phải DB thử.
  - Ngoài-1: bước «ai-calls.test.mjs không nối DB nào» luôn báo đạt, nên không báo được nếu sau này test ấy bắt đầu nối DB.
  - Ngoài-2: danh sách tệp của E1 và E5 còn thiếu, nên khi các tệp ấy đổi, lưới không đòi đo lại.
  - Ngoài-3: cùng một lỗi với Ngoài-1, do làn soát khác tìm ra.
  - Ngoài-4: hai bước thử cố ý gây lỗi của phép đo trang có thể tính là bắt được lỗi cả khi trang chỉ không đọc được sổ.
  - Ngoài-5: E5 có thử nối cổng 5433 vào một DB không tồn tại dù nói không chạm máy chủ nào, và vẫn báo đạt khi hai trong ba ca bên trong đỏ.
  - Ngoài-6: phép đo trang Cuộc gọi AI chưa đối chiếu từng con số hiện trên màn; trang hiện nhầm cột hay sai đơn vị tiền vẫn có thể báo đạt.
  - Ngoài-7: phép đo không nhận ra nếu cảnh báo «số đã cũ» biến mất khỏi trang.
