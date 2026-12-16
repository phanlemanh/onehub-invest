---
schema_version: 1
feature: "Sổ thực thể máy đọc khai 12 thực thể lõi (nguồn, snapshot, tin, căn, toà, phân khu, dự án, khu vực, người, tổ chức, ảnh, phát biểu) với định nghĩa, khoá, nơi giữ, quan hệ, tên RESO, ADR căn cứ và thuật ngữ CONTEXT.md; một lệnh kiểm đỏ khi sổ lệch DB dựng từ migration, CONTEXT.md hay docs/adr"
slug: so-thuc-the
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Manh Phan
approved_at: 2026-12-16
design_doc: docs/superpowers/specs/2026-12-16-so-thuc-the-design.md
---

# Acceptance Contract: so-thuc-the

## Context

Hàng BT2 «sổ thực thể», đợt `nen-ba-tang-1512` (bản phạm vi §5; ROADMAP §3 mục 77 điều 6 và mục 78 cho làm sớm vì chỉ thêm tài
liệu và một lệnh kiểm). Hàng nền, miễn số trên màn. Hôm nay thực thể và quan hệ chỉ nằm trong văn xuôi (ADR-0013, ADR-0016, mô
hình danh bạ); không gì báo khi migration làm mô hình lệch. Số thực thể có định nghĩa máy đọc hôm nay: 0. Thiết kế: `design_doc`.

## Criteria

- AC-1: Given tệp `pipeline/so-thuc-the/so-thuc-the.yaml`, When chạy `node pipeline/so-thuc-the/kiem.mjs` trên DB dựng từ migration,
  Then lệnh thoát 0 và in «12 thực thể có định nghĩa máy đọc»; sổ có đúng 12 `id` nguon, snapshot, tin, can, toa, phan_khu, du_an,
  khu_vuc, nguoi, to_chuc, anh, phat_bieu, mỗi mục đủ thuật ngữ, định nghĩa một câu, nơi giữ, khoá (hay lý do không có khoá),
  quan hệ, RESO (hay lý do không có), ADR.
- AC-2: Given một bản sao sổ có một trường bắt buộc vắng hay rỗng (thuật ngữ, định nghĩa, giữ, khoá hay lý do không khoá, quan hệ,
  RESO hay lý do không RESO, ADR), một kiểu nơi giữ hay kiểu quan hệ ngoài danh sách cho phép, `id` trùng, hay thiếu một trong 12
  thực thể lõi, When chạy lệnh kiểm, Then lệnh thoát 1 và in dòng nêu `id` thực thể và tên trường sai.
- AC-3 (cross-layer): Given sổ nhắc một bảng, một cột hay một khoá không có trong DB dựng từ migration, một cột khoá không phải
  PRIMARY KEY hay UNIQUE, hay một giá trị lọc (`asset_nodes.node_type`) không có trong ràng buộc CHECK của cột ấy, hay thực thể giữ ở tệp mà tài liệu không
  có hoặc không chứa tên khoá, When chạy lệnh kiểm, Then lệnh thoát 1 và in dòng nêu `id` thực thể, bảng và cột (hay tệp) sai.
- AC-4 (cross-layer): Given một quan hệ khai khoá ngoại mà DB không có ràng buộc khoá ngoại từ đúng cột ấy tới bảng và khoá của
  thực thể đích (vd căn «thuộc» dự án qua `units.building_key`), một quan hệ trỏ `id` không có trong sổ, cột `qua` không có, hay
  quan hệ mảng khai trên cột không phải mảng,
  When chạy lệnh kiểm, Then lệnh thoát 1 và dòng lỗi nêu tên thực thể và tên quan hệ.
- AC-5: Given sổ nêu một thuật ngữ không phải nhãn in đậm của `CONTEXT.md`, một tên RESO không có trong dòng RESO của khối thuật
  ngữ ấy (so nguyên từ, không so chuỗi con), một ADR không có tệp trong `docs/adr/`, hay một quan hệ qua phát biểu mà trường không có trong trục `assertion_field` của
  `pipeline/mappings.yaml`, When chạy lệnh kiểm (kể cả `--chi-tinh`), Then lệnh thoát 1 và nêu `id` thực thể cùng giá trị sai.
- AC-6: Given DB không nối được hay `DATABASE_URL` vắng, When chạy lệnh kiểm không có `--chi-tinh`, Then lệnh thoát 2 với thông
  điệp nêu không kiểm được DB, không bao giờ thoát 0 và không rơi về DB mặc định; Given DB nối được mà tên không phải DB thử
  `oneinvest_suite_*` và không chạy trong CI (`CI=true`) — gồm DB chung `oneinvest` và bản chép máy thu `oneinvest_may_thu*` —,
  Then lệnh thoát 2 nêu tên DB bị từ chối; Given `--chi-tinh`, Then lệnh chỉ kiểm phần không cần DB và in rõ «chưa kiểm DB».
- AC-7: Given bộ test pipeline, When CI hay lượt chấm chạy `npm test` của pipeline trên PostGIS dựng từ migration (`db/db-thu.sh
  --chay-trong`), Then `pipeline/so-thuc-the/kiem.test.mjs` chạy, có trong `pipeline/test-nua.json` và danh sách `npm test`
  (bộ canh chia nửa xanh).
- AC-8: Given `CONTEXT.md` so với nhánh chính, Then mọi dòng đổi là dòng thêm và nằm liền trong đúng một khối mới bắt đầu
  `**Tổ chức**:`; khối có định nghĩa, dòng Code, dòng RESO chứa `BuilderName`, dòng `_Avoid_` và nói hiện trạng: chưa có khoá
  riêng, chủ đầu tư là phát biểu `builder_name` (ADR-0016 §8); test sinh từ vựng vẫn xanh.
- AC-9 (judgment): Given sổ, Then mười hai định nghĩa khớp nghĩa của ADR-0013, ADR-0016 và bảng luật L1–L12 (toà là một công
  trình; khu thấp tầng là phân khu; tin gắn vật thể qua phát biểu ở mức sâu nhất; người thuộc đúng một nguồn).
- AC-10: Given nhánh của hàng so với nhánh chính, Then mọi tệp đổi nằm trong danh sách được phép (`pipeline/so-thuc-the/**`,
  `CONTEXT.md`, `pipeline/test-nua.json`, `pipeline/package.json`, `_acceptance/config.yaml`, `_acceptance/so-thuc-the/**`,
  `docs/**`, `PRODUCT-MAP.md`), không tệp nào dưới `db/migrations/` và không tệp kiểu hay mã sinh từ sổ.

## Coverage

Quét không gian (Zwicky, tự dựng trục — đây là bộ kiểm lược đồ, không phải tính năng quanh một thực thể). Chân sản phẩm:
[SUY-TỪ-REPO: docs/plan/pham-vi-nen-ba-tang-1512.md §5] · [SUY-TỪ-REPO: db/migrations/] · [SUY-TỪ-REPO: CONTEXT.md]. Chân ngành:
[NGÀNH: dbt — kiểm lược đồ khai trong schema.yml: `unique`, `not_null`, `relationships`] làm thước cho trục «loại tham chiếu»
(dbt kiểm khoá và quan hệ khai bằng tay so với kho thật — đúng hình của lệnh này).

| Trục | Giá trị | Thước CE | AC |
|---|---|---|---|
| Loại tham chiếu tới DB | bảng · cột · khoá (PK/UNIQUE) · giá trị lọc · khoá ngoại · cột mảng | câu giao «bảng, cột hay khoá» + dbt `unique`/`relationships` | AC-3, AC-4 |
| Loại tham chiếu văn bản | thuật ngữ · RESO · ADR · thực thể đích · trường phát biểu · tài liệu tệp | bảng bảy trường §5 bản phạm vi | AC-4, AC-5 |
| Trạng thái tham chiếu | đúng · không có · có mà sai vai · vắng trường | câu giao «quan hệ cấy sai bị bắt có tên» | AC-2..AC-5 |
| Nơi giữ thực thể | bảng · bảng + view (tin) · bảng lọc theo cột (dự án, phân khu) · tệp (snapshot) · phát biểu (tổ chức) | migration tới 172 (đọc 16/12) | AC-1, AC-3 |
| Môi trường chạy | DB từ migration · DB vắng · chỉ tĩnh · CI | luật DB thử (`db/db-thu.sh`) | AC-6, AC-7 |

Core chọn ở trên (một AC gom nhiều ô cùng thước). Later: trục, thửa, cụm vào sổ; đếm dòng mồ côi trên dữ liệu thật; trang đọc
cho người. Never: sinh kiểu hay migration (luật 11); kiểm trên DB chung hay DB máy thu.

[GIẢ ĐỊNH] «Tổ chức» là thực thể của sổ dù hôm nay chưa có khoá riêng — câu giao liệt nó; sổ khai nơi giữ là phát biểu
`builder_name` thay vì bỏ thực thể.

## Ngân sách

Lệnh kiểm: một lượt đọc `information_schema` + `pg_constraint` (dưới 2 giây); test chạy trong cụm dùng một lần của nửa pipeline.

## Out of scope

- Sinh kiểu TypeScript, migration, hay tài liệu từ sổ (luật 11; bản phạm vi §7 «Sinh mã từ sổ thực thể»).
- Dời hay chép sổ từ vựng (`CONTEXT.md`, `pipeline/mappings.yaml`) — sổ chỉ trỏ tới.
- Trục, thửa, cụm, người dùng app; thực thể ngoài bất động sản.
- Kiểm dữ liệu (dòng mồ côi, giá trị thật) — lệnh chỉ kiểm lược đồ.

## Đường đo

- «Lệnh kiểm đỏ khi sổ nhắc bảng, cột hay khoá không có trong DB dựng từ migration» → AC-3, đo bằng ca cấy sai trong
  `kiem.test.mjs` trên cụm dùng một lần.
- «Thuật ngữ không có trong CONTEXT.md» → AC-5.
- «Một quan hệ cấy sai bị bắt có tên» → AC-4 (thông điệp ghim `<thực thể>.<quan hệ>`).
- «Số thực thể có định nghĩa máy đọc từ 0 lên khoảng 12» → AC-1, dòng tổng kết của lệnh in 12.

## Known limits

- Quan hệ khoá ngoại tới thực thể giữ chung bảng có lọc (dự án, phân khu cùng `asset_nodes`) chỉ kiểm được tới bảng: đổi đích
  phân khu thành dự án vẫn xanh. Lệnh in số quan hệ «chỉ kiểm tới bảng» trong dòng tổng kết; ca test ghim hành vi này.
- Máy không kiểm tên nguồn thật trong sổ (kho không giữ danh sách tên thật); sổ chỉ viết mã `S0x` và người đọc ở Cổng Bằng chứng.
- Quan hệ kiểu `khoa_van_ban`, `ma_nguon`, `phat_bieu` chỉ kiểm được cột hay trường có mặt, không kiểm được dòng trỏ đúng (không
  có khoá ngoại trong DB; cần dữ liệu thật).

## Notes

- Hạng T2: không chạm `t3_paths`; không migration.
- Tệp ngoài vùng `pipeline/so-thuc-the/**` mà hàng chạm: `CONTEXT.md` (khối «Tổ chức»), `pipeline/test-nua.json`,
  `pipeline/package.json` (danh sách `npm test`), `_acceptance/config.yaml` (bảy khoá `executors.script.so_thuc_the*`).
- Phản biện context sạch 16/12: 0 P0, 3 P1, 2 P2 — đã sửa vào hợp đồng và bộ chấm (`gap-probe.md`).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-16:
  - Ngoài-1: Một dòng mô tả trong bộ chấm gọi sai tên ca thử, nên hồ sơ nghiệm thu có thể ghi phần kiểm chiều đỏ là không xác minh được; tính năng không đổi.
  - Ngoài-3: Ở lượt chấm 2 và 3, hội đồng và người ký đọc câu hỏi phần định nghĩa bị cắt dở; lượt 4 đã chấm lại trên câu đủ, nhưng hai lượt trước vẫn nằm trong hồ sơ với câu cắt.
  - Ngoài-4: Chạy bộ thử bằng tay với cờ CI bật mà quên chỉ DB riêng thì bộ thử nối vào kho dữ liệu thật của máy và tạo rồi xoá bảng, DB tạm ở đó; lệnh test chuẩn không bị.
  - Ngoài-5: Cùng đường chạy tay ấy, máy thu có thể bị khoá bảng ngắn trong lúc bộ thử dựng và xoá; người dùng cuối không thấy gì.
  - Ngoài-6: Bộ thử chạy mà không có kho dữ liệu thì 25 ca kiểm kho bị bỏ qua mà vẫn báo xanh.
  - Ngoài-7: Bộ thử chạy DDL trên DB mà biến môi trường trỏ tới, không có rào theo tên DB, nên trỏ nhầm vào kho máy thu có thể tạm khoá một bảng quan trọng.
  - Ngoài-9: Gọi bộ kiểm khối thuật ngữ qua đường dẫn tắt thì nó báo xanh mà không kiểm gì.
  - Ngoài-10: Khi một tệp tài liệu hỏng hay mất, lệnh kiểm báo như thể sổ bị lệch thay vì báo hạ tầng lỗi.
  - Ngoài-11: Thẻ Cổng Phạm vi nói không có từ vựng mới, trong khi hàng thêm thuật ngữ «Tổ chức» vào sổ từ vựng.
  - Ngoài-12: Phần kiểm khoá của thực thể giữ ở tệp chưa có ca thử, nên làm hỏng nó sau này thì bài thử vẫn xanh.
  - Ngoài-13: Bài thử chưa chứng minh kho thử hợp lệ luôn được nhận khi chạy ngoài CI, nên một lỗi chặn nhầm có thể lọt.
  - Ngoài-14: Hồ sơ nói mọi kiểu tham chiếu được thử ở bốn trạng thái, nhưng một số kiểu chưa có ca thử.
  - Ngoài-15: Một sổ đúng cú pháp nhưng sai hình dạng có thể làm lệnh kiểm chết bằng lỗi khó hiểu mà bài thử không bắt.
  - Ngoài-17: Hai ca thử dùng dữ liệu tự dựng thay vì dữ liệu thật từ git như hồ sơ ghi, nên một số lỗi định dạng thực tế có thể lọt.
