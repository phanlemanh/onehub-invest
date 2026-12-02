---
schema_version: 1
feature: Bộ test app không còn đỏ chập chờn vì bản đột biến của can-gia-tot-invest.test.tsx ghi vào app/src trong lúc test khác quét cây
slug: cg7-dot-bien-ngoai-src
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: machine-cleared
veto_state: mo
veto_opened_at: 2026-12-01T10:46:37Z
approved_by:
---

# Acceptance Contract: cg7-dot-bien-ngoai-src

## Context

Hàng nhỏ CG7b do giám sát giao 01/12 (không có hàng lộ trình). `app/tests/can-gia-tot-invest.test.tsx` (CG7, gộp #639) ghi bản
đột biến `cg7-mut-*` thẳng vào `app/src/lib` và `app/src/components/listing` rồi xoá; `compare-saved.test.tsx` CS-AC-2 quét
`app/src` chạy song song gặp ENOENT (CI app của PR #640, run 46614704651). Sửa chỉ ở tệp test: bản sao ra `app/tests/_cg7-mut/`
(gitignore), import tương đối viết lại thành đường tuyệt đối về tệp gốc. Tiêu chí của CG7 không đổi.

## Criteria

- AC-1: Given tệp test CG7 chạy trọn (gồm mọi ca đột biến), When quét `app/src` và `app/tests` (trừ đúng `app/tests/_cg7-mut`)
  mỗi 20 ms suốt lượt và so với ảnh chụp trước lượt, Then không đường dẫn lạ KHÔNG ẨN nào (bất kể tên) từng xuất hiện — đường ẩn
  (một đoạn bắt đầu bằng «.») là tệp tạm của test khác chạy song song, các bộ quét của kho đã chịu được; cùng phép quét
  chạy trên bản test của `d8cd6079d` (trước sửa) bắt được ít nhất một đường lạ tên `cg7-mut-*`.
- AC-2: Given tệp test CG7 sau sửa, When chạy, Then 22/22 ca xanh, gồm mọi ca đột biến (mỗi ca vẫn khẳng định bản sao đã đổi và
  bản sao làm ca đỏ) — sức đột biến không giảm.
- AC-3: Given bộ test app chạy song song (`npm test`, độ song song 8), When chạy trên DB thử, Then xanh, gồm compare-saved và
  can-gia-tot-invest. Đây là hồi quy: lỗi gốc chập chờn nên một lượt xanh không phân biệt trước và sau sửa — chiều đỏ của hàng
  nằm ở AC-1.

## Coverage

- Bỏ quét hình thái: xem dòng `descope` «bỏ coverage-scan» trong sổ. Trục: vùng có test khác quét (app/src · app/tests ·
  app/tests/_cg7-mut) × chiều (sau sửa · đối chứng trước sửa) → AC-1; sức đột biến → AC-2; chạy song song → AC-3. Soát 01/12:
  không test nào quét đệ quy app/tests; data-flow-bai-chi-anh đọc phẳng app/tests và lọc theo tên `.df6-*`.

## Out of scope

- Sửa compare-saved.test.tsx hay các test khác cùng nếp ghi vào app/src (nếu có) — hàng riêng khi đo được.
- Đổi tiêu chí hay ca của CG7.

## Notes

- `surfaces: [api]` vì hàng không chạm giao diện; chỉ tệp test và `.gitignore`.
