---
schema_version: 1
feature: Lập trình viên của khách API mở /docs của data-api, đọc Tổng quan, Bắt đầu nhanh, Xác thực và Tra cứu API, rồi gọi được lời gọi đầu tiên bằng khoá của mình (PB29)
slug: tai-lieu-data-api-bon-trang-vao-viec
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api, ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-12
design_doc: docs/superpowers/specs/2026-12-12-tai-lieu-data-api-bon-trang-vao-viec-design.md
---

# Acceptance Contract: tai-lieu-data-api-bon-trang-vao-viec

## Context

Hàng PB29 (đợt `cong-nha-phat-trien-1212`, ROADMAP §3 mục 76 câu 1, luật 9 «Mặt thứ ba»). Mặt tài liệu tĩnh của data-api,
công khai, không đăng nhập, không gọi DB lúc phục vụ, chung project Vercel của data-api. Hàng này dựng khung và bốn trang vào
việc; năm trang tham chiếu và chính sách là PB30. Phương án: design doc §«Cách phục vụ».

## Criteria

- AC-1: Given app data-api ở chế độ `DATA_API_AUTH=db`, `DATABASE_URL` trỏ một cổng không có DB, When gọi `GET /docs`,
  `/docs/quickstart`, `/docs/authentication`, `/docs/reference` không kèm khoá, Then mỗi đường trả 200 `text/html`, có thanh
  điều hướng chung liên kết đủ bốn đường và đánh dấu trang đang xem; `GET /docs/khong-co` trả 404.
- AC-2: Given cùng app, When gọi bốn đường với khoá sai, Then vẫn 200 và không mang đầu `X-RateLimit-Limit`/`Remaining` — trang
  không qua khoá, lớp, hạn mức và không truy vấn DB (cùng app, `GET /v1/markets` không khoá trả 401 — đối chứng dương).
- AC-3: Given trang Tra cứu API, When đọc HTML, Then trang nạp `/openapi.json` của cùng gốc bằng bộ dựng chốt ở Cổng Phạm vi với
  phiên bản ghim, không thẻ `<script>` nào khác ngoài bộ dựng và khối cấu hình của nó, và cấu hình tắt điều khiển thử gọi
  (thử gọi trên trang là PB34) — trên màn không có nút thử gọi hay gửi yêu cầu.
- AC-4: Given bản chạy cục bộ của data-api, When mở `/docs/reference` trên trình duyệt (cross-layer), Then trang liệt đủ số đường
  của `/openapi.json` mà bản chạy ấy trả (đếm trên màn = đếm `paths` của tệp).
- AC-5: Given hai lời gọi tới `/docs/quickstart` từ hai gốc khác nhau, When đọc ví dụ, Then địa chỉ gốc trong mọi lệnh mẫu bằng
  đúng gốc của lời gọi; lệnh của bước gọi đầu tiên (`GET /v1/markets`, gắn `data-step="first-call"`) đưa khoá bằng
  `Authorization: Bearer YOUR_API_KEY`, còn lệnh `GET /health` không mang khoá.
- AC-6: Given DB mẫu dựng từ `db/schema.sql` + `seed.sql` và một khoá thử tạo bằng `npm run khoa:tao`, When chạy đúng lệnh
  `curl` gắn `data-step="first-call"` trên trang Bắt đầu nhanh (thay `YOUR_API_KEY` bằng khoá thử) vào bản chạy `DATA_API_AUTH=db`,
  Then nhận 200 với thân JSON có `data`, và mọi khoá JSON của kết quả mẫu in trên trang đều có trong thân thật; cùng lệnh
  bỏ khoá nhận 401 `UNAUTHORIZED`.
- AC-7: Given trang Xác thực, When đọc, Then trang nêu hai lối đưa khoá (`Authorization: Bearer`, `X-API-Key`) và mọi mã lỗi trang
  nêu (`UNAUTHORIZED`, `LAYER_NOT_GRANTED`, `DAILY_QUOTA_EXCEEDED`, `AUTH_NOT_CONFIGURED`) có cùng chữ và mã HTTP với hằng trong
  mã data-api.
- AC-8: Given chữ bốn trang đã dựng, When quét, Then 0 tên nguồn thật (so với `source_registry` của DB máy, chỉ in số đếm),
  0 từ cấm ra API (ngày sinh, giới tính, mã tài khoản Zalo, tin S02, S08 — mô tả lớp L3 lấy nguyên từ `DATA_LAYERS` được
  phép), và 0 chuỗi đúng khuôn khoá `ohk_` ở bất kỳ chỗ nào trên trang — ví dụ khoá chỉ là `YOUR_API_KEY`.
- AC-9: Given bộ test data-api đầy đủ, When chạy sau thay đổi, Then xanh; bảng đường → lớp có bốn dòng `none` cho `/docs`, và
  `/openapi.json` không thêm đường `/docs`.
- AC-10 (judgment): Given chữ ba trang viết tay (`data-api/src/docs/pages.ts`) cạnh `data-api/src/contract/route-layers.ts`,
  `data-api/src/middleware/auth.ts` và `data-api/src/app.ts`, When người chấm đọc, Then Tổng quan nói đúng API phục vụ gì,
  bốn lớp L0–L3, địa chỉ gốc, phiên bản `API_VERSION` và dẫn tới ba trang kia; Bắt đầu nhanh nói khoá do owner cấp, không hứa
  bản dữ liệu mẫu hay khoá thử tự lấy (chưa có — PB31, PB32); Xác thực khớp hai lối đưa khoá của `auth.ts`; ba trang viết bằng
  ngôn ngữ chốt ở Cổng Phạm vi; không câu nào hứa điều mã chưa làm (thử gọi trên trang, bảng điều khiển khách, khoá tự cấp).

## Coverage

Trục: trang (Tổng quan · Bắt đầu nhanh · Xác thực · Tra cứu) × lời gọi (không khoá · khoá sai · khoá đúng · chế độ mở) × lớp
quan sát (HTML máy đọc · màn trình duyệt · lời gọi thật trên DB mẫu). Mỗi trang × không khoá/khoá sai: AC-1, AC-2. Khoá đúng chỉ có
nghĩa cho lời gọi `/v1` theo Bắt đầu nhanh: AC-6. Chế độ mở: không đo riêng — trang không đọc chế độ (AC-2 đo chế độ khó nhất).
Màn trình duyệt chỉ đo trang Tra cứu (AC-4) vì ba trang kia là HTML tĩnh máy đọc đủ (AC-1, AC-5, AC-7). Quét không gian AC bằng
tay, không qua bộ quét hình thái — sổ quyết định ghi dòng bỏ.

## Đường đo

- Ngưỡng «bốn trang và điều hướng chung» ← test `data-api/test/docs.test.ts` (AC-1, AC-2).
- Ngưỡng «Tra cứu dựng từ /openapi.json và liệt đủ số đường» ← AC-3 (máy đọc HTML) + AC-4 (màn).
- Ngưỡng «Bắt đầu nhanh trên DB mẫu với khoá thử ra 200» ← script `scripts/data-api-docs-bat-dau-nhanh.sh` (AC-6).
- Ngưỡng «0 tên nguồn thật, 0 trường cấm» ← AC-8. Ngưỡng «/docs không qua khoá; /v1 không đổi» ← AC-2, AC-9.

## Out of scope

- Năm trang tham chiếu và chính sách (Lớp dữ liệu và hạn mức, Mã lỗi, Nhật ký thay đổi, Điều khoản, Trạng thái) — hàng PB30.
- Triển khai lên Vercel, đặt `PUBLIC_URL`, DNS `vnre.io`, `/sync-public`, cấp khoá thật — lời riêng của Mạnh (mục 76).
- Thử gọi trên trang, SDK (PB34); bảng điều khiển có đăng nhập cho khách (PB33); đường `/v1/me` (PB28).
- Sửa `servers` của `/openapi.json` (PB27): trang Tra cứu hiện đúng tệp đang trả.

## Notes

- Trang không đọc tệp đĩa lúc phục vụ: nội dung ba trang viết tay nằm trong `data-api/src/docs/pages.ts`, khung chung và
  trang Tra cứu trong `data-api/src/docs/khung.ts`.
- Đường nền: lấy từ CI của main tại gốc nhánh 7fd8fd3ff7569629177f6a9d732cda6da6eaef0e — ci-test success, job data-api xanh, https://github.com/phanlemanh/onehub-invest/actions/runs/48907819761 (GS phán 12/12; không chạy lượt riêng).
- Ngoài-1 (máy định tuyến 2026-12-12, đề xuất S4 known-limits): Khi kho khoá tạm thời không tới được, khách nhận một mã lỗi 503 mà trang Xác thực không giải thích. Khách vẫn gọi lại được sau ít phút nhưng phải tự đoán ý nghĩa. — `data-api/src/docs/pages.ts`
- Ngoài-2 (máy định tuyến 2026-12-12, đề xuất S4 known-limits): Vài lỗi tạm thời của máy chủ (kho khoá hoặc bộ đếm lượt gọi không tới được) không có trên trang tài liệu. Khách gặp thì không tra được ý nghĩa, nhưng gọi lại sau là thường qua. — `data-api/src/docs/pages.ts`
- Ngoài-3 (máy định tuyến 2026-12-12, đề xuất S4 known-limits): Dòng bằng chứng nói bộ quét bắt được ba dạng tên nguồn thực ra không chứng minh gì thêm. Việc chặn tên nguồn thật trên tài liệu vẫn hoạt động đúng. — `scripts/data-api-docs-ten-nguon.mjs`
- Ngoài-4 (máy định tuyến 2026-12-12, đề xuất S4 known-limits): Bài kiểm tra khẳng định trang tài liệu không chạm cơ sở dữ liệu nhưng bộ đếm của nó chưa được thử là đếm được. Trang hiện vẫn không chạm DB. — `data-api/test/docs.test.ts`
- Ngoài-5 (máy định tuyến 2026-12-12, đề xuất S4 known-limits): Bài kiểm chưa chứng minh một địa chỉ gốc có ký tự lạ được hiển thị an toàn trên trang, chỉ chứng minh ký tự nguy hiểm không xuất hiện nguyên dạng. Khách bình thường không gặp trường hợp này. — `data-api/test/docs.test.ts`
- Ngoài-6 (máy định tuyến 2026-12-12, đề xuất S4 known-limits): Nếu sau này mã trạng thái của API đổi mà trang tài liệu không đổi theo, bài kiểm có thể không báo. Hiện tại trang đang ghi đúng. — `data-api/test/docs.test.ts`
- Known limits — chọn ở Cổng Bằng chứng 2026-12-12:
  - Ngoài-1: Khi kho khoá tạm thời không tới được, khách nhận một mã lỗi 503 mà trang Xác thực không giải thích. Khách vẫn gọi lại được sau ít phút nhưng phải tự đoán ý nghĩa.
  - Ngoài-2: Vài lỗi tạm thời của máy chủ (kho khoá hoặc bộ đếm lượt gọi không tới được) không có trên trang tài liệu. Khách gặp thì không tra được ý nghĩa, nhưng gọi lại sau là thường qua.
  - Ngoài-3: Dòng bằng chứng nói bộ quét bắt được ba dạng tên nguồn thực ra không chứng minh gì thêm. Việc chặn tên nguồn thật trên tài liệu vẫn hoạt động đúng.
  - Ngoài-4: Bài kiểm tra khẳng định trang tài liệu không chạm cơ sở dữ liệu nhưng bộ đếm của nó chưa được thử là đếm được. Trang hiện vẫn không chạm DB.
  - Ngoài-5: Bài kiểm chưa chứng minh một địa chỉ gốc có ký tự lạ được hiển thị an toàn trên trang, chỉ chứng minh ký tự nguy hiểm không xuất hiện nguyên dạng. Khách bình thường không gặp trường hợp này.
  - Ngoài-6: Nếu sau này mã trạng thái của API đổi mà trang tài liệu không đổi theo, bài kiểm có thể không báo. Hiện tại trang đang ghi đúng.
