---
schema_version: 1
feature: Lập trình viên của khách API đọc ở /docs các trang Lớp dữ liệu và hạn mức, Mã lỗi, Nhật ký thay đổi và phiên bản, Điều khoản và chính sách dữ liệu, Trạng thái, và tra được mọi mã lỗi data-api trả (PB30)
slug: tai-lieu-data-api-tham-chieu-chinh-sach
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api, ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-13
design_doc: docs/superpowers/specs/2026-12-12-tai-lieu-data-api-tham-chieu-chinh-sach-design.md
---

# Acceptance Contract: tai-lieu-data-api-tham-chieu-chinh-sach

## Context

Hàng PB30 (đợt `cong-nha-phat-trien-1212`, ROADMAP §3 mục 76, luật 9 «Mặt thứ ba»). PB29 đã dựng khung `/docs` và bốn trang vào
việc; hàng này thêm năm trang tham chiếu và chính sách cùng khung, công khai, không đăng nhập, không gọi DB lúc phục vụ. Cách đăng
ký đường: Hỏi-1 (hợp đồng viết theo lối 1, khuyến nghị). Vùng mã: `data-api/src/docs`, `data-api/test`, `scripts/` (phép đo tên
nguồn cấp kho). Hàng lộ trình ghi `data-api/public/docs`; vị trí thật là `data-api/src/docs` từ PB29.

Thứ tự (GS phán 12/12): vòng đi tới Cổng Phạm vi trước khi PB28 (`/v1/me`, #764) gộp. Phần trang Lớp dữ liệu trỏ `/v1/me` và ca
test của nó chỉ viết SAU khi PB28 vào main — lấy main một lần lúc đó; trước đó không trang nào nhắc `/v1/me`. Lượt chấm S4 chạy
sau lần lấy main ấy.

## Criteria

- AC-1: Given app data-api ở chế độ `DATA_API_AUTH=db`, `DATABASE_URL` trỏ một cổng không có DB, When gọi `/docs/layers-and-quotas`,
  `/docs/errors`, `/docs/changelog`, `/docs/terms`, `/docs/status` không kèm khoá, Then mỗi đường trả 200 `text/html` với thanh
  điều hướng chung liên kết đủ chín trang và đánh dấu đúng trang đang xem; năm trang được phục vụ từ MỘT danh sách cho phép cố
  định qua đường `GET /docs/*` sẵn có — đường lạ dưới `/docs/` vẫn trả 404 `NOT_FOUND`, và một mục danh sách không có trang dựng
  được thì test đỏ gọi tên mục ấy; mọi đường dưới `/docs` trả 200 đều có trong `TRANG_DOCS` (thanh điều hướng) và ngược lại.
- AC-2: Given cùng app, When gọi năm đường với khoá sai và với tham số truy vấn lạ (`?x=1`), Then vẫn 200, không mang đầu
  `X-RateLimit-Limit`/`Remaining`, HTML trùng từng byte với lời gọi không tham số, và 0 truy vấn tới DB — bộ đếm truy vấn có đối
  chứng dương cùng lượt (một đường dữ liệu chạm DB làm bộ đếm tăng).
- AC-3: Given tập mã lỗi rút từ mã nguồn `data-api/src/**` (trừ `src/docs/`, trừ danh sách đóng `BEGIN`, `COMMIT`, `ROLLBACK`,
  `MERGED`), When đọc trang Mã lỗi, Then tập mã trên trang BẰNG tập ấy, mỗi mã đúng một dòng, mã HTTP của dòng bằng mã HTTP ở chỗ
  phát mã trong code; chiều đỏ: cài một mã mới vào bản sao danh sách nguồn → test đỏ gọi tên mã; trang Xác thực dẫn sang trang Mã
  lỗi. Danh sách gồm `AUTH_UNAVAILABLE`, `USAGE_UNAVAILABLE`, `ROUTE_LAYER_NOT_DECLARED`.
- AC-4: Given trang Lớp dữ liệu và hạn mức, When đọc, Then trang liệt đúng bốn lớp với mô tả lấy nguyên từ `DATA_LAYERS` và đường
  của mỗi lớp lấy từ `ROUTE_LAYERS`; nêu hai trần theo tổ chức, đếm lại 0 giờ giờ Việt Nam, với đúng tên đầu `X-RateLimit-Limit`,
  `X-RateLimit-Remaining`, `Retry-After`, `X-Contact-Limit`, `X-Contact-Remaining` mà mã data-api phát; không in con số trần nào.
- AC-5: Given `/openapi.json` của cùng app đã có `/v1/me` (PB28 trong main — lượt chấm không chạy khi thiếu), When đọc trang Lớp dữ
  liệu và hạn mức, Then trang nhắc `GET /v1/me` và dẫn khách dùng đường ấy để xem lớp, trần, lượt đã dùng; và luôn giữ quan hệ
  hai chiều: trang nhắc `/v1/me` khi và chỉ khi `paths` của `/openapi.json` có `/v1/me`.
- AC-6: Given trang Nhật ký thay đổi, When đọc, Then mục đầu mang đúng `API_VERSION` của app, các mục xếp mới nhất trước, mỗi mục
  có ngày và trỏ một commit có thật trong lịch sử kho cùng ngày ấy (giờ Việt Nam), phiên bản không trùng; chiều đỏ: đổi `API_VERSION` trong bản thử mà không thêm mục → test đỏ gọi tên phiên bản.
- AC-7: Given trang Điều khoản và chính sách dữ liệu, When đọc, Then trang chứa nguyên văn các câu Mạnh duyệt ở Cổng Phạm vi (Hỏi-3)
  — đủ năm đoạn: phạm vi dùng, liên hệ người bán L3 (chỉ để liên hệ về đúng tin, cấm gom số, cấm gọi hay nhắn quảng cáo hàng loạt,
  cấm bán hay chia sẻ số), hạn mức, khoá, nguồn dữ liệu; phép đo đọc câu duyệt từ khối trích ở design doc §Điều khoản (khối
  ấy được sửa theo lời duyệt trước khi duyệt có hiệu lực), không từ bản chép trong mã — và không câu nào hứa mức sẵn sàng hay bồi thường.
- AC-8: Given bản chạy cục bộ của data-api (cross-layer), When mở `/docs/status` trên trình duyệt, Then trang gọi `/health` cùng gốc
  một lần khi mở và hiện `status` cùng `version` bằng đúng thân `/health` của bản ấy; HTML của trang không chứa địa chỉ tuyệt đối
  nào cho lời gọi, và có trạng thái lỗi kèm nút «Thử lại» khi lời gọi hỏng.
- AC-9: Given chữ chín trang và thân `/openapi.json`, When quét, Then 0 tên nguồn thật (so với `source_registry` và seed, chỉ in số
  đếm), 0 từ cấm ra API, 0 chuỗi đúng khuôn khoá `ohk_`; bộ quét tên nguồn đọc danh sách trang từ `TRANG_DOCS`, không ghi cứng.
- AC-10: Given bộ test data-api đầy đủ, When chạy sau thay đổi, Then xanh; `/openapi.json` không thêm đường `/docs`; so với gốc
  nhánh, `src/app.ts`, `src/contract/route-layers.ts`, `src/contract/openapi.ts`, `test/bang-duong-lop.test.ts`,
  `test/khoa-khach.test.ts` không đổi.
- AC-11 (judgment): Given chữ năm trang (`data-api/src/docs/tham-chieu.ts`) cạnh `route-layers.ts`, `quota.ts`, `lien-he.ts`,
  `auth.ts`, When người chấm đọc, Then mỗi trang nói đúng điều mã đang làm, viết tiếng Việt như bốn trang PB29, không hứa điều
  mã chưa làm (bảng điều khiển khách, khoá tự cấp, khoá thử, lịch sử trạng thái, thử gọi trên trang), và việc nên làm của mỗi mã
  lỗi đúng với nghĩa của mã.

## Coverage

Trục: trang (năm trang mới) × lời gọi (không khoá · khoá sai · tham số lạ · đường lạ dưới `/docs/`) × nguồn sự thật mà trang phải
khớp (mã lỗi trong code · `DATA_LAYERS`/`ROUTE_LAYERS` · tên đầu hạn mức · `API_VERSION` · `/openapi.json` · `/health` · chữ duyệt) ×
lớp quan sát (HTML máy đọc · màn trình duyệt). Lời gọi × trang: AC-1, AC-2. Mỗi nguồn sự thật một AC: AC-3, AC-4, AC-5, AC-6, AC-7,
AC-8. Chữ cấm và tên nguồn trên cả chín trang: AC-9. Không vỡ phần đã có: AC-10. Màn trình duyệt: AC-8 (trang có script) và ảnh
năm trang. Khoá đúng không đo riêng: trang không đọc khoá (AC-2 đo khoá sai, ca khó hơn). Quét không gian AC bằng tay theo bảng phủ
ca của design doc — sổ quyết định ghi dòng bỏ quét hình thái.

## Đường đo

- Ngưỡng «mỗi mã lỗi có đúng một mục, test đỏ khi thiếu» ← AC-3 (test quét mã nguồn).
- Ngưỡng «bốn lớp của DATA_LAYERS, trỏ /v1/me» ← AC-4, AC-5.
- Ngưỡng «Nhật ký có phiên bản bằng API_VERSION» ← AC-6.
- Ngưỡng «Điều khoản nêu khối L3 và điều cấm, không tên nguồn thật» ← AC-7, AC-9.
- Ngưỡng «Trạng thái đọc /health của bản chạy» ← AC-8.

## Out of scope

- Triển khai lên Vercel, `PUBLIC_URL`, DNS `vnre.io`, `/sync-public`, khoá thật — lời riêng của Mạnh (mục 76).
- Trang Trạng thái có lịch sử, tỉ lệ sống, cảnh báo; `/health` kiểm DB (sửa `app.ts`, tệp của PB28 lúc này).
- Thử gọi trên trang, SDK (PB34); bảng điều khiển có đăng nhập cho khách (PB33); khoá thử trên dữ liệu mẫu (PB31).
- Bản tiếng Anh của năm trang.

## Notes

- Đường nền: lấy từ CI của main tại gốc nhánh 312947c1d7fe21739b5205a20d1e7a60bb0c42e5 (như PB29; không chạy lượt riêng trên Mac
  mini).
- Lớp bộ đếm truy vấn không có đối chứng dương (PB29 Ngoài-4) được vá ở AC-2 của hàng này cho năm trang mới; ca đã ký của PB29
  giữ nguyên.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-13:
  - Ngoài-1: Trang Trạng thái vẫn hiện đúng trạng thái, phiên bản và nút Thử lại khi lỗi theo ảnh chụp. Chỉ có bản ghi lưu vết mạng đi kèm quá sơ sài để người sau tự kiểm lại.
  - Ngoài-2: Báo cáo ghi mạng sạch nhưng tệp lưu vết không cho thấy trang Trạng thái có gọi kiểm tra sức khoẻ hay không. Trang hiện ra đúng như ảnh chụp, nên người dùng không thấy lỗi.
  - Ngoài-3: Bản ghi mạng báo không có lỗi nhưng không chứng tỏ công cụ đã bắt đúng lúc đang mở trang Trạng thái. Người dùng vẫn thấy trang chạy đúng như ảnh chụp.
  - Ngoài-4: Khi bản data-api được đẩy sang kho công khai, hai bài kiểm tra tài liệu sẽ báo đỏ vì thiếu tệp và lịch sử chỉ có ở kho chính. Người dùng cuối không bị ảnh hưởng, chỉ người chạy kiểm tra ở kho công khai thấy lỗi.
  - Ngoài-7: Một phép kiểm tra tên các đầu hạn mức đang so một danh sách nội bộ chứ không phải chữ trên trang. Trang vẫn được kiểm riêng nên khách đọc tài liệu không bị sai thông tin.
  - Ngoài-8: Bộ kiểm tra chữ cấm chỉ được thử bắt lỗi với một từ trong bảy phép, nên nếu một phép kia hỏng thì có thể không ai biết. Hiện trang không chứa chữ cấm nào.
  - Ngoài-9: Bộ kiểm tra lời hứa quá mức trên trang điều khoản có một mẫu bắt số 99 chưa được thử riêng. Trang hiện không hứa điều gì như vậy nên khách không bị ảnh hưởng.
