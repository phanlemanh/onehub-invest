---
schema_version: 1
feature: Khoá có lớp L3 nhận khối listAgent (tên, SĐT E.164, phoneBasis) trong tin của /v1/listings và /v1/listings/:listingKey, trong hạn mức tin có liên hệ mỗi ngày theo khách; khoá thiếu L3 không nhận; vượt hạn mức thì tin vẫn trả không khối; cột cấm cấy vào nguồn không bao giờ ra (PB18)
slug: data-api-lien-he-nguoi-ban-trong-tin
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-02T09:54:18Z
design_doc: docs/superpowers/specs/2026-12-02-data-api-lien-he-nguoi-ban-trong-tin-design.md
---

# Acceptance Contract: data-api-lien-he-nguoi-ban-trong-tin

## Context

Hàng PB18 của lộ trình (đợt quản lý khách API, ROADMAP §3 mục 65 câu 6–9; mốc MSA hạn 09/12). Mục 65 sửa luật 02/11 cho riêng
data-api: tin mang khối `listAgent` khi khoá có L3, trong hạn mức tin có liên hệ mỗi ngày. Nhánh đứng trên PB14, PB15 (chưa gộp).
Không migration mới. Không áp cloud. Phương án: design §2.

## Criteria

- AC-1: Given DB thử dựng từ migration (có 141), tin bán S06, S03, S05 có tên và số E.164 (số đăng và số ghép), tin thuê ngắn hạn
  S01, và một khoá có thoả thuận `{L0, L2, L3}` hạn mức tin có liên hệ 1.000, When gọi `/v1/listings` (lọc đúng khu của dữ liệu thử)
  và `/v1/listings/:listingKey` từng tin, Then mỗi tin `sale_offers` có tên hay số mang `listAgent` = `{memberFullName,
  memberPreferredPhone, phoneBasis}` đúng bằng dòng DB (đọc độc lập bằng câu của test), tin S01 không có khoá `listAgent`; khối
  không có khoá nào ngoài ba khoá ấy; thông điệp ghim «PB18 listAgent sai: <tin> <khoá>».
- AC-2: Given cùng dữ liệu, When gọi hai đường bằng khoá `{L0, L1, L2}` (thiếu L3) và ở chế độ mở không khoá, Then không phần tử
  nào có khoá `listAgent`, thân trả về không chứa tên hay số người bán của dữ liệu thử, `api_usage_daily.contact_listings` không đổi;
  đối chứng dương: cùng lời gọi bằng khoá L3 có khối; thông điệp ghim «PB18 lộ liên hệ khi thiếu L3: <đường> <lối>».
- AC-3: Given khoá L3 trần tin có liên hệ 3 và một trang 5 tin có liên hệ, When gọi trang ấy hai lần; khoá trần 2 gọi
  `/v1/listings/:listingKey` ba tin khác nhau; khoá thoả thuận L3 trần 0, và khoá trần 5 đã dùng 3 rồi bị hạ trần xuống 2 (xoá đệm
  khoá); khách khác (trần 4) gọi hai lời đồng thời mỗi lời 3 tin; khách thứ ba có hai khoá (trần 4) gọi đồng thời mỗi khoá 3 tin —
  hai ca đồng thời có `pg_sleep` trong vùng giành của bản thử để hai giao dịch chắc chắn chồng nhau, Then lần một: đúng 3 tin đầu
  theo thứ tự trang có khối, 2 tin sau không, cả 5 tin 200; lần hai: 0 khối, 5 tin vẫn trả; `contact_listings` = 3; chi tiết: lần 1,
  2 có khối, lần 3 không khối vẫn 200, `contact_listings` = 2, `X-Contact-Remaining` 0; trần 0 và trần hạ: 0 khối,
  `contact_listings` không đổi (3), `X-Contact-Remaining` 0; hai lời đồng thời một khách: tổng khối 4; hai khoá một khách theo Hỏi-1
  (khuyến nghị theo khách: tổng khối 4; theo khoá: mỗi khoá 3); header `X-Contact-Limit`, `X-Contact-Remaining` đúng; thông điệp
  ghim «PB18 hạn mức liên hệ sai: <ca> <số khối> <contact_listings>».
- AC-4: Given tin có `seller_phone_inferred` false, true, số không khớp E.164, chỉ có tên, không tên không số, When khoá L3 đọc,
  Then `phoneBasis` lần lượt `posted`, `linked`; số lệch khuôn → `memberPreferredPhone` null, tên giữ; chỉ tên → khối có tên, số
  null; không gì → không khối và không tính hạn mức; thông điệp ghim «PB18 phoneBasis sai: <ca>».
- AC-5: Given cột `seller_birth_date`, `seller_gender`, `zalo_uid` thêm vào `sale_offers` của DB thử với chuỗi canh ngẫu nhiên ở
  mọi dòng, và tin nguồn S02, S08 có tên, số canh, When khoá L3 gọi hai đường (gồm `listingKey` của tin S02, S08 đoán từ mã), Then
  không thân trả về nào chứa chuỗi canh hay số canh của S02/S08; đối chứng dương: chuỗi canh có trong DB (đọc lại) và tên tin S06 có
  trong thân; thông điệp ghim «PB18 lộ trường cấm: <cột>».
- AC-6: Given khoá L3 đã đệm và một trigger trên `api_usage_daily` làm hỏng mọi câu đổi `contact_listings` (câu đếm lượt gọi của
  PB15 vẫn chạy), When gọi `/v1/listings` và `/v1/listings/:listingKey`, Then hai đường trả 200 đủ tin, không phần tử nào có
  `listAgent`, `calls` vẫn tăng, thân không chữ lỗi pg, không header `X-Contact-Remaining`; gỡ trigger thì lời gọi kế có khối (đối chứng dương); thông điệp ghim
  «PB18 lỗi đếm mà lộ liên hệ: <đường>».
- AC-7: Given cây sau hàng, When soát `src/contract/listing.ts`, `/openapi.json`, `pipeline/mappings.yaml`, README, Then
  `LISTING_KEYS` (khoá bắt buộc) không đổi, `LISTING_OPTIONAL_KEYS` có `listAgent` (Property, ddField ListAgent, object),
  `LIST_AGENT_KEYS` đúng ba khoá; schema `Listing` của `/openapi.json` có `listAgent` ba thuộc tính và `listAgent` không nằm trong
  `required`; `api_extensions.listing` có `phoneBasis` đủ sáu điều kiện;
  README mục Listing nêu `listAgent` chỉ cho khoá L3 trong hạn mức; thông điệp ghim «PB18 hợp đồng thiếu: <nơi>».
- AC-8: Given cây sau hàng, When chạy mọi test data-api trên DB lượt dùng một lần (bản chép có dữ liệu) có 141, typecheck, probe PB8 (lược đồ mẫu có cột
  người bán), Then tất cả xanh, PB8 0 đường 500; `data-api/db/schema.sql` có `seller_name`, `seller_phone`,
  `seller_phone_inferred` ở `sale_offers` như cloud.
- AC-9: Given bản chép tạm, When chạy phép đo qua tám ô phá — (goc) · (bo-l3) khối cho mọi khoá · (bo-tran) không giới hạn số khối ·
  (doc-sao) đọc người bán bằng `to_jsonb(o)` trả mọi cột · (s02-lot) điều kiện nguồn hiển thị của route và câu liên hệ luôn đúng · (sai-can-cu)
  `phoneBasis` luôn `posted` · (khong-khoa-khach) bỏ khoá tư vấn của câu giành · (bo-tran-chi-tiet) đường chi tiết không so trần — Then goc xanh; bo-l3: AC-2 đỏ «PB18 lộ liên hệ khi
  thiếu L3»; bo-tran: AC-3 đỏ «PB18 hạn mức liên hệ sai»; doc-sao: AC-5 đỏ «PB18 lộ trường cấm»; s02-lot: AC-5 đỏ «PB18 lộ trường
  cấm»; sai-can-cu: AC-4 đỏ «PB18 phoneBasis sai: linked»; khong-khoa-khach: AC-3 đỏ «PB18 hạn mức liên hệ sai: dong-thoi»; bo-tran-chi-tiet: AC-3 đỏ «PB18 hạn mức liên hệ sai: chi-tiet».

## Coverage

- Bỏ quét hình thái: không gian liệt trọn ở design §3 — lớp, nguồn, dạng liên hệ, hạn mức, đường, cột cấm, kho đếm (sổ: `bỏ
  coverage-scan`).
- Trục A — khoá L3 nhận đúng khối, hai đường [AC-1]
- Trục B — thiếu L3, chế độ mở [AC-2]
- Trục C — hạn mức: vắt trần, chạm trần, đồng thời, hai khoá [AC-3]
- Trục D — dạng liên hệ, phoneBasis [AC-4]
- Trục E — cột cấm, nguồn S02/S08 [AC-5]
- Trục F — đếm lỗi [AC-6]
- Trục G — hợp đồng RESO, openapi, extension [AC-7]
- Trục H — không lan, lược đồ mẫu [AC-8]
- Trục I — chiều đỏ [AC-9]

## Đường đo

- «Khoá có L3 nhận listAgent, khoá thiếu L3 không nhận»: AC-1, AC-2.
- «Vượt hạn mức tin có liên hệ thì tin vẫn trả nhưng không có listAgent»: AC-3.
- «Cấy ngày sinh, giới tính vào dòng nguồn thì ca chiều đỏ đỏ»: AC-5 (ô doc-sao của AC-9 là chiều đỏ).

## Out of scope

- Trường Zalo trong `listAgent` (PB19). Cổng Invest giữ nút «Xem số». Đổi role đăng nhập (AH2). Áp cloud, khoá thật (lời riêng).
- Cập nhật `docs/ROADMAP.md` §2, §4 — GS làm lúc gộp.

## Notes

- Nhánh `feat/data-api-lien-he-nguoi-ban-trong-tin` cắt từ `feat/data-api-han-muc-ngay` (PB15, chưa gộp). API1 (`data-api-truong-vi-tri`)
  cũng sửa `src/routes/listings.ts`, `src/contract/listing.ts`: gộp API1 trước rồi merge vào nhánh này.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-2: Khi câu đọc tên, số người bán lỗi, khách L3 nhận lỗi 500 cho cả trang tin, trong khi khách L2 vẫn nhận tin bình thường.
  - Ngoài-3: Lời gọi HEAD bằng khoá L3 vẫn trừ suất tin có liên hệ trong ngày dù không nhận khối nào.
  - Ngoài-4: README nói header hạn mức liên hệ «luôn có» nhưng vài nhánh trả không có, và `/openapi.json` chưa khai hai header ấy.
  - Ngoài-5: Khách gọi API từ trình duyệt không đọc được `X-Contact-Limit`, `X-Contact-Remaining` vì CORS chưa mở hai header này.
