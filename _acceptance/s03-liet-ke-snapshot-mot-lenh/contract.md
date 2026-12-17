---
schema_version: 1
feature: Nhịp nạp S03 15 phút hết TIMEOUT vì vòng liệt kê snapshot (một lệnh awk), và tin đuôi thu S06 lên canonical trong cùng nhịp
slug: s03-liet-ke-snapshot-mot-lenh
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-04-s03-liet-ke-snapshot-mot-lenh-design.md
approved_by: Mạnh
approved_at: 2026-12-05
---

# Acceptance Contract: s03-liet-ke-snapshot-mot-lenh

## Context

Hai commit làn ZV trên nhánh `zcode/zv-sua-liet-ke-snapshot` (gốc main 73d009f85), giao qua vòng claudedp-0412-6 và
claudedp-0412-5; hồ sơ này bọc cả hai (GS phán 04/12, không sửa mã làn ZV).

- **0412-6 (7d5da5af6).** Nhịp nạp S03 15 phút (`scripts/zalo-import-daily.sh --luot-nhanh`) TIMEOUT ba lượt ngày 04/12. Gốc:
  vòng liệt kê snapshot sinh khoảng bốn tiến trình con cho mỗi thư mục (basename, sed, echo, grep); với 41.951 thư mục, riêng
  vòng này ăn khoảng 5 phút của trần nạp 1800 s. Commit thay khối liệt kê của `zalo-import-daily.sh` và bản giống hệt trong
  `apify-facebook-daily.sh` bằng một lệnh awk lọc, sort, awk cắt mốc. ZV đo trên máy thu: 5 phút 12 giây xuống 0,295 giây, đầu
  ra trùng 41.951 dòng.
- **0412-5 (de61127f7).** Bước (c) của tờ áp PL38 (`_acceptance/s06-duoi-toi-invest-trong-nhip/ap.md` mục «Lệnh áp» bước 3):
  `scripts/thu-duoi-s06.sh` gọi `pipeline/transform-chotot.mjs --phan-moi` ngay trước `exit "$RC"`; bước hỏng thì RC 0 thành
  1, RC khác 0 giữ nguyên.

## Criteria

- AC-1: Given cây thư mục mẫu có mốc giây, mili-giây, hậu tố -n, hậu tố Z, một mốc lạ, một dir ẩn `.<id>.partial`, hai vùng và
  một dir nguồn khác, When chạy khối liệt kê CŨ (bản `scripts/zalo-import-daily.sh` ở 73d009f85) và khối MỚI của cả hai script
  ở HEAD, ở locale của phiên chấm và ở `LC_ALL=C`, Then danh sách (6 dòng) và cảnh báo mốc lạ (1 dòng) trùng từng dòng giữa ba
  bản ở cả hai locale, TS_RE không đổi, khối mới của hai script giống hệt nhau; trên cây rỗng ba bản cũng trùng nhau (cùng
  một dòng cảnh báo rỗng); và ba tệp test `nap-ts-order`, `nap-argmax`, `thu-duoi-s06` chạy xanh, không ca nào đỏ.
- AC-2: Given cây snapshot thật của máy thu (chỉ đọc hệ tệp) và `LC_ALL=C` như launchd, When chạy khối CŨ và MỚI như AC-1, Then
  danh sách và cảnh báo trùng từng dòng, danh sách khác rỗng; và When chạy trọn phần trước nạp của bản MỚI (khối liệt kê cộng
  vòng lọc mốc ở đầu vòng nạp, với mốc đã nạp bằng mốc mới nhất nên không nạp gì), Then mỗi script xong trong 10 giây.
- AC-3: Given `scripts/thu-duoi-s06.sh` ở HEAD, When chạy `scripts/thu-duoi-s06.test.mjs` trên bản chép, Then mọi ca xanh; Given
  cùng bản chép mà khối gọi `transform-chotot.mjs --phan-moi` bị xoá, Then đúng ba ca 0412-5 đỏ (lượt lành gọi đúng một lần ở
  cuối, transform lỗi thoát 1, RC=1 có sẵn vẫn thoát 1); và Given khối đó bị dời lên trước vòng thu theo vùng, Then ca «lượt
  lành … ở cuối» đỏ — test bắt được cả thiếu bước (c) lẫn bước (c) đặt sai chỗ.

## Coverage

- Trục khối liệt kê: bản (cũ · mới-zalo · mới-apify) × dạng tên thư mục (giây · mili-giây · -n · Z · mốc lạ · ẩn .partial ·
  nguồn khác) × vùng (một · hai) × cây (mẫu · thật).
- Mẫu: AC-1. Thật: AC-2. Dạng tên đủ bảy ô ở cây mẫu; cây thật mang phân bố thật, không ghim từng dạng.
- Trục bước (c): RC trước bước (0 · khác 0) × kết quả bước (lành · lỗi). Bốn ô: lành/0 và lỗi/0 ở hai ca đầu, lỗi/khác 0 ở ca
  thứ ba; lành/khác 0 không có ca riêng (RC giữ nguyên, dòng `[ "$RC" = "0" ]` không chạm) — ngoài phạm vi, vì không có nhánh
  mã nào cho ô đó.
- Thời gian: AC-2 ghim trần 10 giây cho trọn phần trước nạp của bản mới (liệt kê + vòng lọc mốc). Vòng lọc mốc chạy cho MỌI thư
  mục kể cả đã nạp; LL đo 04/12 dòng cắt mốc bằng basename và sed tốn khoảng 125 giây cho 42.008 thư mục (phản biện P0), nên AC
  đo cả phần này. Thời gian bản cũ (khoảng 5 phút, ZV đo 5m12s) in để đối chiếu, không ghim.
- Locale: launchd không đặt LANG nên sort chạy ở C; AC-2 so ở C. AC-1 so ở cả hai locale; ở cây thật, bản mới ở locale phiên
  chấm chỉ in để đối chiếu (bản cũ chạy khoảng 5 phút mỗi lần).
- Tên thư mục có khoảng trắng: ngoài phạm vi — bộ thu đặt tên `<vùng>__<nguồn>__<mốc>` không khoảng trắng; vòng cũ cũng tách theo
  khoảng trắng.

## Out of scope

- Trần nạp 1800 s, trần lượt 2400 s, nhịp launchd, plist: không đổi.
- Vòng nạp, vòng hồ sơ người bán (`HS_DIRS`) và mọi bước sau vòng liệt kê: không đổi.
- Chạy thật bước (c) trên máy thu: việc triển khai sau gộp (kéo main vào checkout chính), ngưỡng dừng theo `ap.md`.
- Sửa mã làn ZV: hồ sơ chỉ đo; lỗi logic thu trả ZV bằng `tin MỞ LẠI`.

## Notes

- Mọi phép đo không DB (xoá DATABASE_URL), không mạng, không ghi vào cây kho; AC-2 đọc cây snapshot thật, đầu ra chỉ in số
  dòng và băm, không in đường thư mục.
- PL38 bước (b) đã áp lên DB máy thu lúc 2026-12-04T15:56:43Z từ main 73d009f85: 663 tin, 5 giây, lệch 0 (GS báo 04/12). Bước
  (c) ở hồ sơ này là mốc kế của cùng tờ áp; khi triển khai, ngưỡng dừng: lượt quá 60 giây hoặc số ghi lệch số chờ quá 5 %.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-2: Bộ test dir ẩn chưa bắt được khi ai đó xoá dòng lọc dir ẩn ở hai script nạp; hành vi hôm nay vẫn đúng.
  - Ngoài-3: Chú thích đầu `scripts/thu-duoi-s06.sh` còn ghi transform không chạy ở đây, dù script nay gọi transform ở cuối.
