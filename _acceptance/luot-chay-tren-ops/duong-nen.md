---
slug: luot-chay-tren-ops
at: 2026-12-23T23:57:44.265Z
sha: 808df684f59f636a44ca2db8bfdb6164e6799fdb
nen: do
cong_cu: xanh
suite: do
luoi: xanh
engine: do
doc_lai: khong
---

## Dòng đỏ

- nen suite: DO SAN executors.suite.app_ui ma 1
- nen engine: LECH scripts/pre-merge-check.sh (vendored ≠ dang-chay)
- nen engine: LECH scripts/so-khoa.cjs (vendored ≠ dang-chay)
- nen engine: LECH lib/do-san-tren-nen.cjs (vendored ≠ dang-chay)

## Dòng vàng

- không có

## Ghi chú

Phần trên máy ghi, giữ nguyên. Lượt này chạy trên 808df684f, là mã gốc 93fd5193b cộng hồ sơ, tài liệu và một thuật ngữ trong CONTEXT.md.
Dòng đỏ app_ui do chính vòng gây ra, không phải lỗi của mã gốc: thuật ngữ «Lượt chạy» khai từ cấm «run», ca ON12-AC-1 (tests/ops-nhan-theo-context.test.tsx)
bắt trúng chữ «npm run smoke» trên màn khác. Đã bỏ từ ấy; chạy lại riêng nhóm ca ON12-AC-1 thì xanh, chưa chạy lại trọn bộ app_ui.
Ba dòng đỏ engine là lệch bản chép kit 3.11.0 trong kho với 3.10.0 đang chạy, đã biết từ đường nền của BT7.
