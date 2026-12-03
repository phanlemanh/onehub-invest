---
schema_version: 1
feature: Bốn bộ thu nguồn kho S07, S09, S10, S16 chạy được qua collector theo lịch, bản thu nạp được và mã thoát báo đúng tình trạng cho lịch
slug: lich-nguon-kho
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-01T14:21:26Z
approved_by:
approved_at:
---

# Acceptance Contract: lich-nguon-kho

## Context

Mạnh 01/12 07:10 VN: «Lập lịch cho các nguồn chưa có lịch». LL giao zk (claudedp-0112-2): GĐ1 chạy tay theo khung, GĐ2 đưa
bốn bộ thu S07, S09, S10, S16 từ thư mục nghiên cứu vào khuôn `Collector` của `collector/` trên một nhánh, để ZV cài plist sau.
Nhánh `zcode/zk-lich-nguon-kho` qua ba vòng soát: vòng 1 lộ tên nguồn thật (viết lại lịch sử), vòng 2 bản thu S09/S16 không
nạp được (sai nguồn, sai `schemaVersion`) và S07 sinh bản thu rỗng, vòng 3 sửa mã thoát và khoá. Vòng 4–7 sửa script con S16 (biến ngoài và hàm
ngoài dùng trong callback `page.evaluate`, cookie cắt sai). Hồ sơ dựng trên đỉnh vòng 7 `cf6b12d4a`.

Source input: GIAO claudedp-0112-2, hai MỞ LẠI 01/12, XONG vòng 3 của zk.

## Criteria

- AC-1: Given bộ thu S09 chạy qua scheduler thật với nguồn giả, When bộ nạp `import-s09-danh-ba` đọc bản thu, Then nhận manifest
  (nguồn `s09-danh-ba`, `schemaVersion` 16) và đọc đủ item; bản thu sửa về `schemaVersion` 4 thì bị từ chối.
- AC-2: Given bộ thu S16 chạy qua scheduler thật với bộ chạy giả, When bộ nạp `import-s16-chi-tiet` đọc bản thu, Then qua kiểm
  nguồn `s16-*`, `schemaVersion` 14, sha256 từng tệp; bản thu sửa về `schemaVersion` 4 thì bị từ chối.
- AC-3: Given bộ chạy S07 tự ghi raw, When scheduler chạy S07 với mã 0, 3 hay 5, Then không để thư mục bản thu nào (kể cả
  `.partial`); mã 0 và 3 thoát 0, mã 5 thoát 45.
- AC-4: Given CLI thật (`dist/cli.js collect`), When bộ chạy giả của S07 hay S16 thoát 0, 3, 4, 5, Then mã thoát CLI lần lượt
  đúng bảng: S07 0→0, 3→0, 5→45; S16 5→45, 4→40.
- AC-5: Given bộ thu S10, When chạy test, Then khoá một-bộ-một-lúc chặn khi tươi, trả khi xong; thiếu `S10_BANG_HANG_BASE` thì ném rõ.
- AC-6: Given bộ thu S09, When lượt gặp 403, Then ném tiền tố `CHAN-403` và khoá đã trả; lượt trơn quét trang từ 0 tới đủ total.
- AC-7: Given phần nhánh thêm so với `origin/main` (dòng thêm của mọi tệp đổi, tên tệp, lời commit), When chạy lưới soát tên
  nguồn, Then 0 trúng. (Mạnh «Đồng ý» 03/12; trước đó «mọi tệp nhánh đổi», tức cả tệp.)
- AC-8: Given `collector/`, When typecheck và toàn bộ test, Then xanh.
- AC-9: Given script con S16 do `sinhScriptTrong()` sinh ra, When mỗi callback `page.evaluate` chạy trong ngữ cảnh cách ly như
  trình duyệt (chỉ `document`, `fetch`, `AbortSignal`, `setTimeout`), Then script thoát 0, ghi đúng 1 item và server nhận
  `X-XSRF-TOKEN` giải mã nguyên chuỗi (`a%2Bb` → `a+b`, cookie đứng sau cookie khác) ở cả ba đường users/me, aggregate-fields,
  property-prepare.

## Coverage

- Bỏ coverage-scan: việc hẹp, trục rủi ro liệt kê thẳng — ghép bộ nạp (AC-1, AC-2), bản thu rỗng (AC-3), tín hiệu cho lịch
  (AC-3, AC-4), callback trình duyệt cách ly (AC-9), một-bộ-một-lúc (AC-5, AC-6), tầng A (AC-7), hồi quy collector (AC-8).

## Out of scope

- Cài bốn plist launchd: GIAO riêng cho ZV sau khi gộp; plist mới cần lời riêng của Mạnh.
- Gọi nguồn thật; lượt thu thật trên máy thu.
- Nạp vào DB: probe chỉ đi tới bước kiểm manifest, không ghi DB nào.

## Notes

- Known limits:
  - Ngoài-1: S07 mã 1 (bộ chạy lỗi) và 4 (lượt khác đang chạy) qua scheduler thoát 0, không thoát khác 0; lịch không thấy lỗi bộ
    chạy S07 qua mã thoát, chỉ qua log và thước độ tươi.
  - Ngoài-2: scheduler mặc định chỉ chạy trong khung `CONDUCT_WINDOW` 19–23 giờ; plist chạy ngoài khung (08:50, 09:10) phải đặt
    `CONDUCT_WINDOW=off`, không thì lượt bỏ qua im lặng — ghi vào lời GIAO cài plist.
  - Ngoài-3: lỗi S09 không phải 403/429 (5xx, mạng) ghi vào `meta.loi` của item rồi đi tiếp, không làm lượt hỏng.
