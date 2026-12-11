---
schema_version: 1
feature: "Bước che tên nguồn của sync-cloud chừa khoá và tên tệp ngẫu nhiên của media_public: khoá tình cờ chứa biến thể tên nguồn không làm lượt đồng bộ lùi, không làm ảnh hỏng"
slug: che-nguon-chua-khoa-anh
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: implemented
design_doc: docs/superpowers/specs/2026-12-11-che-nguon-chua-khoa-anh-design.md
lo_trinh_ma: AC2
veto_state:
approved_by: Mạnh
approved_at: 2026-12-11
---

# Acceptance Contract: che-nguon-chua-khoa-anh

## Context

Hàng AC2 (đợt ac1-ngoai-0812, đứng trên AC1 ảnh đầu tin rao). Ngoài-1 của AC1: bước che HT26 che mọi ô chữ của bảng FILL, nên
`media_public.media_key` (22 ký tự ngẫu nhiên) hay `object_key` (tên tệp trong thùng) có lúc bị thay một đoạn bằng mã S0x — CHECK
cloud đỏ, cả lượt lùi; tên tệp sai, ảnh hỏng im lặng. Đo trên từ điển thật (design doc §1): 4,5·10⁻⁵ dòng bị sửa, ≈24% lượt S03 và
≈99% lượt S06 gặp ít nhất một ca. Hai lớp: lệnh dựng sinh lại tới khi sạch; bước che và bộ chặn chừa đúng hai ô ấy khi đúng khuôn máy
sinh. Không ghi cloud, không DDL cloud, không chạy sync-cloud thật, không migration.

## Acceptance Criteria

- **AC-1** Given từ điển tên nguồn có biến thể base64url và bộ sinh ngẫu nhiên tiêm cho ra một chuỗi chứa biến thể rồi một chuỗi
  sạch, When gọi `khoaCongKhai` và `tenTep` của `pipeline/lib/anh-cong-khai.mjs` với từ điển ấy, Then mỗi hàm trả chuỗi sạch
  (`findSourceNames` rỗng) đúng khuôn (22 ký tự base64url; 22 ký tự + `.webp`) sau đúng 2 lần sinh; ma trận viết trước gồm biến thể
  3, 4, 5 và ≥6 ký tự, hoa thường lẫn, đầu chuỗi, giữa, cuối — mỗi ô một assert; bản sao bỏ vòng sinh lại → ca đỏ, thông điệp nêu
  «sinh lại».
- **AC-2** Given từ điển rỗng, hoặc bộ sinh tiêm luôn cho chuỗi trúng, When gọi hai hàm sinh, Then từ điển rỗng → ném nêu «từ điển
  tên nguồn rỗng»; luôn trúng → ném sau đúng trần lần sinh, thông điệp nêu số lần; không hàm nào trả chuỗi trúng.
- **AC-3** (cross-layer) Given DB của riêng lượt đã áp mọi migration, `source_registry` có một tên nguồn thử và bộ sinh tiêm cho
  lệnh dựng (`pipeline/anh-cong-khai.mjs`) trả biến thể của tên ấy ở lần đầu, When lệnh dựng ghi một ảnh `cong_khai`, Then dòng
  `media_public` có `media_key` và `object_key` sạch theo từ điển đọc từ chính DB (không từ hằng), tệp trong thư mục đích mang đúng
  `object_key` ấy; bản sao lệnh dựng không truyền từ điển → ca đỏ nêu cột. Đi trọn vòng: sau khi ghi, thêm vào `source_registry` của
  DB lượt một tên trùng một đoạn 4–5 ký tự của `media_key` vừa sinh (từ điển lớn dần), đọc lại dòng bằng câu đọc thật của sync
  (`localReadSql` + `selectList`), cho qua `cheDuLieu` và `assertNoSourceNames` với từ điển mới → hai ô bằng từng byte giá trị trong
  DB, bộ chặn không ném; bản sao bỏ chừa → ca đỏ nêu ô.
- **AC-4** Given dòng `media_public` (JSON như câu đọc của sync) có `media_key` và `object_key` đúng khuôn máy sinh mà chứa một đoạn
  trùng biến thể tên nguồn dài tối đa 5 ký tự (`TRAN_DOAN_CHUA`), When `cheDuLieu` chạy, Then hai ô giữ nguyên từng byte, bộ đếm
  che không có `media_public.media_key` hay `media_public.object_key`; ma trận viết trước: ô media_key/object_key × biến thể 3/4/5
  ký tự × đầu/giữa/cuối × hoa thường — mỗi ô một assert; bản sao bỏ chừa → ca đỏ nêu tên ô bị đổi.
- **AC-5** Given cùng dòng ấy (đoạn trùng ≤ 5 ký tự), When `assertNoSourceNames` chạy, và When `syncOnce` chạy ở chế độ khô (`kho: true`, DB giả, không
  gọi cloud) trên dòng ấy, Then bộ chặn không ném và dữ liệu lượt trả ra có hai ô bằng từng byte giá trị cấy; bản sao chỉ chừa ở bước
  che mà không chừa ở bộ chặn → ca đỏ «lượt dừng ở pha scan».
- **AC-6** Given biến thể tên nguồn đặt ở chỗ KHÔNG được chừa, When bước che rồi bộ chặn chạy, Then mỗi chỗ bị che (hoặc chặn như
  cũ) — ma trận viết trước, mỗi ô một assert: `media_public.resource_record_key`; `media_key` 21 và 23 ký tự; `media_key` có khoảng
  trắng hay ký tự ngoài base64url; `object_key` đuôi `.jpg` hay không đuôi; `object_key` 22 ký tự + `.webp` ở bảng KHÁC (cột cùng
  tên); khoá json lồng trùng tên cột; tên nguồn trọn ở trường chữ kế bên một ô chừa (khớp cụm qua ranh ô không bị ô chừa che mất).
  Bộ chặn vẫn ném khi cấy tên vào trường chữ của `media_public` mà không qua bước che. Khoá ĐÚNG khuôn mà chứa đoạn trùng từ 6
  ký tự (tên nguồn trọn hay biến thể dài): bước che không sửa ô (sửa là gãy khoá) và bộ chặn ném, thông điệp nêu
  `media_public.<cột>` và «đoạn trùng dài» — không dòng nào rời máy; đối chứng dương cùng dòng với đoạn 5 ký tự thì qua.
- **AC-7** Given nhánh so với main, When phép kiểm ranh giới chạy, Then mọi tệp đổi ngoài `_acceptance/che-nguon-chua-khoa-anh/`,
  design doc, `_acceptance/config.yaml`, `PRODUCT-MAP.md`, `LO-TRINH.html` nằm trong {`pipeline/lib/anh-cong-khai.mjs`,
  `pipeline/anh-cong-khai.mjs`, `pipeline/sync-cloud.mjs`, test đi kèm dưới `pipeline/tests/` hay `pipeline/scripts/*.itest.mjs`};
  mọi khối đổi của `pipeline/sync-cloud.mjs` nằm trong mục HT26 (từ dòng mở «Che + soát mọi bảng FILL» tới `class PhaseError`);
  `leakGate`, `CLOUD_ALLOW`, `FILL`, `BANG_TUY_CHON`, `selectList` giữ nguyên thân; cây tạm đổi một dòng ngoài mục → đỏ nêu dòng.
- **AC-8** Given từ điển thật đọc từ bản chép DB máy thu trên M5 (chỉ đọc), When phép đo sinh 200.000 khoá và 200.000 tên tệp bằng
  hàm mới và cho 200.000 dòng `media_public` cấy khoá cũ (sinh như AC1) qua bước che mới, Then 0 chuỗi sinh trúng `findSourceNames`;
  0 ô khoá bị sửa; đếm đoạn trùng theo độ dài (3 · 4 · 5 · ≥6) trên khoá sinh như AC1 để thấy ngưỡng 5 phủ bao nhiêu ca; cùng lượt, khoá cũ qua bước che với bảng chừa rỗng (đúng hành vi trước vòng) bị sửa ≥ 1 ô (đối chứng: thước nhìn thấy lỗi); cấy tên vào
  `resource_record_key` bị che 1/1; đầu ra chỉ số đếm, không tên nguồn.

- **AC-9** Given toàn kho ở nhánh này (pipeline, db/migrations, collector, scripts, app, data-api, agent), When phép quét bộ ghi
  chạy, Then chỉ đúng một tệp ghi vào `media_public.media_key`/`object_key` (INSERT, UPDATE, COPY, upsert): `pipeline/anh-cong-khai.mjs`
  — tệp test và tệp migration dựng bảng được liệt riêng, không tính; cây tạm thêm một bộ ghi thứ hai → đỏ nêu tệp.

## Coverage

Quét hình thái thủ công (không dạng bài toán lớn: bốn trục rời). Trục và giá trị:

- **Lớp**: sinh (lệnh dựng) · che (`cheDuLieu`) · chặn (`assertNoSourceNames`) · lượt khô (`syncOnce`) — AC-1/2/3 · AC-4/6 · AC-5/6 ·
  AC-5.
- **Ô**: `media_key` · `object_key` · trường chữ khác của `media_public` · cột cùng tên ở bảng khác · khoá json lồng — AC-4, AC-6.
- **Khuôn giá trị**: đúng khuôn + có biến thể · đúng khuôn sạch · lệch khuôn + có biến thể — AC-4, AC-6 (sạch: mọi ca đối chứng).
- **Biến thể**: độ dài 3 · 4 · 5 (chừa) · ≥6 (không chừa, chặn); vị trí đầu · giữa · cuối; hoa thường — AC-1, AC-4, AC-6.
- **Từ điển**: rỗng · có · thêm tên sau khi khoá đã sinh (lớp 2 lo, đi trọn vòng trên DB) — AC-2, AC-3, AC-4, AC-5.
- **Bộ ghi**: một bộ ghi duy nhất · bộ ghi thứ hai — AC-9.
- Thước CE: ô «đúng khuôn mà là chữ người viết» không tồn tại vì hai ô chỉ máy ghi — AC-9 đo điều ấy trên cả kho; nếu một bộ ghi
  khác lọt, ngưỡng 5 ký tự vẫn chặn tên nguồn trọn dài và tên miền (base64url không có dấu chấm).

## Đường đo

- «Lệnh dựng không bao giờ ghi khoá trúng» — AC-1, AC-2, AC-3, AC-8 (200.000 mẫu, từ điển thật).
- «Ca đồng bộ cấy khoá chứa biến thể, giá trị gửi lên không đổi» — AC-4, AC-5.
- «Bỏ bước sinh lại → ca đỏ gọi tên» — chiều đỏ của AC-1, AC-3.

## Out of scope

- Ghi cloud, DDL cloud, chạy sync-cloud thật, đẩy ảnh lên thùng — bước cloud của AC1, cần lời riêng của Mạnh.
- Chừa cho cột ngẫu nhiên ở bảng khác: không bảng FILL nào khác có ô khoá máy sinh hôm nay; thêm thì mở hàng riêng.
- Đổi lõi khớp `findSourceNames`, từ điển, `leakGate`, `CLOUD_ALLOW` — không đổi.
- AC3 xét lại ảnh rời tin, AC4 cổng ảnh không giữ dữ liệu, AC5 khuôn trả lời cổng ảnh — hàng riêng, chưa mở.

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-12-11:
  - Ngoài-1: Chỗ gọi mới quên đưa danh sách tên nguồn thì khoá ảnh được tạo mà không soát; bước che và bộ chặn vẫn dừng lượt đồng bộ, không lộ dữ liệu.
  - Ngoài-3: Chiều đỏ của phép kiểm bộ chặn có thể báo xanh nhầm khi lượt dừng vì lý do khác; một ca khác trong bộ kiểm đã bắt đúng chỗ này.
  - Ngoài-4: Phép kiểm bộ chặn chưa tự chứng rằng bộ chặn ném khi bỏ chừa; nếu bộ chặn về sau bỏ sót tên ngắn thì phép kiểm vẫn xanh.
  - object_key dùng lại: Khi hai tin dùng chung một ảnh, tên tệp đã đẩy được dùng lại mà không soát lại tên nguồn; tên cũ trùng một đoạn dài thì lượt đồng bộ dừng, không gửi gì lên.
