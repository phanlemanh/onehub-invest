---
schema_version: 1
feature: Hai phép đếm của ca E4b đọc cùng một ảnh chụp DB — lượt nạp ghi chen giữa không làm đỏ giả, lệch thật một dòng vẫn đỏ (HT52)
slug: tin-rao-doi-chieu-mot-anh-chup
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [test]
status: signed-off
design_doc: docs/superpowers/specs/2026-11-30-tin-rao-doi-chieu-mot-anh-chup-design.md
veto_state: mo
veto_opened_at: 2026-11-30T02:25:00Z
approved_by:
approved_at:
---

# Acceptance Contract: tin-rao-doi-chieu-mot-anh-chup

## Context

Hàng nền HT52, GS giao 30/11 (dãy P4). Ca `E4b đối chiếu DB máy thu` đếm độc lập trên client `c` rồi gọi `getPublicOffers`
trên `pool` — hai kết nối, ngoài giao dịch. Lượt nạp ghi chen giữa làm lệch một dòng (S4 HT48 vòng 2: 56861 so với 56862),
đe doạ mọi lượt S4 có suite `app_ui` trên Mac mini. Không nới phép so.

## Acceptance Criteria

- **AC-1** Given cụm PostGIS dùng một lần có một thị trường thử, When một kết nối khác commit một tin hiện được của thị trường
  ấy giữa câu đếm độc lập và `getPublicOffers`, Then `doiChieuDem` không lệch (`total`, `withPhone` bằng nhau trên ảnh chụp
  trước lúc ghi; tin thử có số điện thoại), cách đọc cũ (đếm ngoài giao dịch, `getPublicOffers` trên pool thật) với cùng ghi
  chen lệch đúng 1 ở cả `total` lẫn `withPhone`, và cùng ghi chen trong giao dịch READ COMMITTED thì `doiChieuDem` ném
  «<thị trường> sale: total lệch đếm độc lập» (chiều đỏ tự động); ra khỏi giao dịch, đếm thấy thêm đúng tin đã commit.
- **AC-2** Given cùng cụm, When câu đếm độc lập bỏ đúng một tin đang hiện, Then `doiChieuDem` ném lỗi khớp
  «<thị trường> sale: total lệch đếm độc lập» với `actual − expected = 1`; câu đếm có số bỏ đúng một tin có số thì ném
  «<thị trường> sale: withPhone lệch đếm độc lập» với `actual − expected = 1`; câu đếm chuẩn trên cùng dữ liệu thì không ném.
- **AC-3** Given client `c`, When chạy `cungAnhChup`, Then trong ảnh chụp mức cô lập là `repeatable read`, `lock_timeout` là
  30s, `statement_timeout` là 1min và `pool.query` trỏ vào `c`; một lệnh ghi bị từ chối mã 25006; sau khi xong và sau khi ném, `pool.query` về đúng hàm gốc và `c` ở `read
  committed` (đã ra khỏi giao dịch).
- **AC-4** Given mã nguồn tệp test, When cắt thân ca E4b, Then cặp đếm đi qua `await doiChieuDem(c, tt, kind)` và không còn
  lời gọi `getPublicOffers(tt, filters(\`kind=${kind}\`))` rời; bản phá (đưa lời gọi rời về) đỏ «E4B KHONG QUA ANH CHUP».
- **AC-5** Given DB máy thu đang sống, When chạy executor `tir_doi_chieu` (tệp E4b) và `tir_mot_anh_may_thu` (tệp ca TRMA), Then ca E4b, E4B-AC-3, E4B-AC-4, E4B-AC-7 đều ok:
  phép so `total`/`withPhone` vẫn bằng tuyệt đối, mỗi cặp đếm in «ảnh chụp <ms> ms» và dưới 60.000 ms (vượt thì đỏ «ANH CHUP
  QUA LAU»), khối đo thời gian của E4b giống hệt bản trước vòng (E4B-AC-7); ở tệp ca TRMA, TRMA-AC-1..3 bỏ qua «cần DATABASE_URL trỏ DB
  thử» nên không ghi gì lên DB máy thu.
- **AC-6** Given bảng năm URL viết trước (DB chung `oneinvest` hai dạng host, DB lượt, cụm dùng một lần cổng ngẫu nhiên, DB
  lượt của bộ app), When xét rào DB thử của các ca ghi, Then chỉ tên `oneinvest_<…>` được ghi, bảng chạy trên chính hàm rào mà `DB_THU`
  của tệp E4b và các ca TRMA dùng, và lý do bỏ qua là «cần DATABASE_URL trỏ DB thử» ngoài DB thử, «chạy riêng qua executor tir_mot_anh» trong bộ app chung.

## Coverage

bỏ coverage-scan — xem dòng `descope` trong sổ (bài toán một chiều: một cặp đếm, bảng phủ ca ở design doc §Bảng phủ ca).

## Out of scope

- Ca `E4B-AC-4` tự đọc lại một lần khi lệch («DB máy thu đang sống») — giữ nguyên, không đổi sang ảnh chụp trong vòng này.
- Các ca đối chiếu khác trên DB máy thu (CGT-DC, SLT-DC) — cùng lớp rủi ro, chưa có vết đỏ; hàng riêng nếu đỏ.
- Đổi `offers-public.ts` hay câu đếm của sản phẩm.

## Notes

- Ca TRMA ở tệp riêng `app/tests/tin-rao-doi-chieu-mot-anh.test.tsx`, ảnh chụp và rào ở `app/tests/helpers/doi-chieu-dem.ts`:
  trần đã ký của tệp E4b (SCB-AC-2, hồ sơ app-test-chap-chon-e4b-sap) giữ nguyên. Ca TRMA-AC-1..3 ghi tin thử đã commit: chỉ chạy qua executor `tir_mot_anh` (cụm dùng một lần). Hai lý do bỏ qua (AC-6):
  ngoài DB thử — DB chung `oneinvest`, DB máy thu — «cần DATABASE_URL trỏ DB thử»; trong bộ app chung (DB lượt) «chạy riêng
  qua executor tir_mot_anh».
- Known limits — chọn ở Cổng Bằng chứng 2026-11-30:
  - Ngoài-1: rào của ca TRMA không bắt cụm DB dùng một lần, nên ai chạy tay tệp ca này trên một DB lượt dùng chung sẽ để lại tin thử đã commit.
  - Ngoài-3: phép kiểm trần chờ khoá 30 giây trong ảnh chụp vẫn xanh khi hàm không tự đặt trần, nên không phân biệt được hai trường hợp.
