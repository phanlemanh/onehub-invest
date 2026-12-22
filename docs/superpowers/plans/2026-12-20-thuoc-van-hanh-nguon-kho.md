# Kế hoạch NK2 thước vận hành nguồn kho (thuoc-van-hanh-nguon-kho)

Thiết kế: `docs/superpowers/specs/2026-12-20-thuoc-van-hanh-nguon-kho-design.md` · Hợp đồng: `_acceptance/thuoc-van-hanh-nguon-kho/contract.md`.
Các task làm tuần tự trong một phiên (task sau đọc kết quả task trước) — không task nào đánh dấu independent.

## Task 1 — Câu đếm 605 + lõi tính thẻ

- Tệp: `pipeline/sql/605_kho_luot_thu.sql`, `pipeline/lib/nguon-kho.mjs`, `pipeline/scripts/nguon-kho.test.mjs`.
- Làm: 605 đếm (bảng nạp × snapshot) vào bảng tạm của phiên, bảng khai thiếu (hay thiếu cột snapshot_id) vào bảng tạm riêng;
  lib gom lần thu theo `airbnb_snapshots.collected_at`, tính thẻ (bốn cảnh báo, bốn trạng thái), xếp, soát tầng A, ghi
  theo ngày VN; bốn đột biến chiều đỏ.
- Kiểm: `cd pipeline && node --test scripts/nguon-kho.test.mjs`.
- Phục vụ: E3, E5, E1 (mép ngày, phần thuần).

## Task 2 — Móc vào job đo giờ

- Tệp: `pipeline/do-lam-giau.mjs` (chỉ đổi tên `main` → `mainDo3` và thêm lời gọi cuối trong `finally`).
- Làm: bước nguồn kho chạy sau DO3 kể cả khi DO3 dừng ở `CHUA-AP-086`; lỗi thành đúng một dòng `JOB WARN [nguon-kho]`.
- Kiểm: `node --check pipeline/do-lam-giau.mjs`; ca job thật ở Task 3.
- Phục vụ: E1, E9.

## Task 3 — Ca trên DB của riêng lượt

- Tệp: `pipeline/tests/nguon-kho.itest.mjs`, `_acceptance/thuoc-van-hanh-nguon-kho/probes/{db,unit}.sh`.
- Làm: NK2-AC-1…6 — job thật `node pipeline/do-lam-giau.mjs` (child process), câu đếm độc lập, ca cấy co rút, ca tầng A, ca lỗi.
- Kiểm: `bash db/db-thu.sh oneinvest_suite_nk2_db --chay-trong node --test --test-concurrency=1 pipeline/tests/nguon-kho.itest.mjs`.
- Phục vụ: E1, E2, E4, E6, E7, E9.

## Task 4 — Bộ đọc app + khối «Nguồn kho»

- Tệp: `app/src/lib/nguon-kho.ts`, `app/src/components/ops/collections/nguon-kho.tsx`, `collections-view.tsx`,
  `collections-content.tsx`, `app/src/lib/collections-api.ts`.
- Làm: một câu đọc cho máy thu, máy chủ và API; khối dựng ở cả `CollectionsView` và `CloudCollections` (ngoài vùng chỉ-máy-thu);
  trống kèm lệnh, Skeleton, lỗi Alert + Thử lại; khoá `nguonKho` trong `docThuThap`.
- Kiểm: `cd app && npx tsc --noEmit && npm run lint`.
- Phục vụ: E10, E11, E13.

## Task 5 — Ca app + probe máy thu

- Tệp: `app/tests/nguon-kho.test.tsx`, `_acceptance/thuoc-van-hanh-nguon-kho/probes/{app.sh,may-thu.sh,may-thu.mjs}`.
- Làm: NK2-AC-7 (dữ liệu sinh bằng bước thật), NK2-AC-8 (trang qua `docTrangThuThap` ở chế độ máy chủ + `traThuThap`); probe
  E12 đếm độc lập trên bản chép DB máy thu, kỳ vọng S07/S10 ghi trước khi chạy bước, cờ «co-rut thường trực».
- Kiểm: `bash _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh NK2-AC-7` (và `-8`); E12 chạy ở S4 dưới khoá s4.
- Phục vụ: E10, E11, E12.

## Task 6 — Tài liệu

- Tệp: `pipeline/CLAUDE.md`, `CONTEXT.md` (thuật ngữ «Nguồn kho», «Co rút»), `docs/ROADMAP.md` (Track 5 V29).
- Kiểm: đọc lại; `_acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh` sạch.
