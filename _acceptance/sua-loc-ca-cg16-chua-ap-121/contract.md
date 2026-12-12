---
schema_version: 1
feature: Ca test CG16 «chưa áp 121» thôi đỏ ngẫu nhiên khi mã lượt chấm hạng giá chứa ba chữ số 121 (sửa lọc nhật ký)
slug: sua-loc-ca-cg16-chua-ap-121
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [test]
status: machine-cleared
veto_state: mo
veto_opened_at: 2026-12-12T08:10:00Z
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-12-sua-loc-ca-cg16-chua-ap-121-design.md
---

# Acceptance Contract: sua-loc-ca-cg16-chua-ap-121

## Context

Việc chưa có mã, Mạnh mở ở phiên giám sát 2026-12-12T07:47:42Z, nguyên văn «Cho sửa». Ca «CG16-AC-1 chưa áp 121» của
`pipeline/scripts/khoang-gia-suy-ra.test.mjs` (hồ sơ đã ký `khoang-gia-m2-suy-ra`) lọc nhật ký bằng `/121/`; mã lượt chấm
`xhg-<UUID>` ngẫu nhiên chứa «121» thì dòng tổng kết lọt lọc và ca đỏ (CI #759, #760 ngày 12/12). Sửa phép lọc, không gì khác.

## Criteria

- AC-1: Given mã đã sửa, When chạy ca «CG16-AC-1 chưa áp 121» trên DB thử của riêng lượt, Then ca xanh: `khoangSuyRa` null,
  nhật ký lọc ra đúng một dòng `xep-hang-gia: chưa áp 121 — bỏ khoảng giá suy ra`, md5 `offer_price_rank` không đổi.
- AC-2: Given biểu thức lọc đọc từ chính tệp test, When áp lên dòng «chưa áp 121» và dòng tổng kết có mã lượt chứa «121»
  (`xhg-9f12177d-…` của CI và một mã dựng sẵn), Then lọc ra đúng một dòng kỳ vọng; bỏ dòng «chưa áp 121» thì kết quả khác kỳ vọng
  (ca vẫn đỏ khi mã quên in dòng ấy); đối chứng bản lọc cũ `/121/` lọt dòng tổng kết; probe chạy trên dòng lọc cũ thì thoát 1.
- AC-3: Given nhánh so gốc, When liệt tệp đổi, Then chỉ có tệp test (đúng một dòng: dòng lọc, chuỗi kỳ vọng nguyên), hồ sơ này,
  tệp sinh, tài liệu thiết kế và dòng executor của việc này trong `_acceptance/config.yaml`; không mã sản phẩm, không tệp của hồ sơ
  `khoang-gia-m2-suy-ra`; lưới trước-merge không báo hồ sơ ấy cũ.

## Coverage

Bỏ quét không gian tiêu chí — việc một chiều (một dòng lọc), xem sổ quyết định dòng «bỏ coverage-scan».

## Out of scope

- Tiêm `runId` cố định vào ca để ca tất định — đổi thêm dòng của test đã ký, ngoài phạm vi giao.
- Các ca đỏ chập chờn khác trên CI (vd đua tệp tạm `.au12-mut` của app) — việc riêng.
- Sửa `pipeline/xep-hang-gia.mjs` hay cách in nhật ký.

## Notes

- Đường nền: lấy từ CI của `main` tại gốc nhánh 2178931d (không chạy suite DB trên Mac mini — luật GS 29/11).
- Ngoài-1 (máy định tuyến 2026-12-12, đề xuất S4 known-limits): Nếu bước kiểm tra trước khi gộp tự hỏng, phép kiểm phạm vi vẫn có thể báo đạt. Khi đó người duyệt có thể tin nhầm là phạm vi đã sạch. — `_acceptance/sua-loc-ca-cg16-chua-ap-121/probes/pham-vi.sh`
- Ngoài-2 (máy định tuyến 2026-12-12, đề xuất S4 known-limits): Khi cổng kiểm hỏng giữa chừng, phép kiểm phạm vi vẫn in đạt, nên có thể cho cảm giác an toàn sai. — `_acceptance/sua-loc-ca-cg16-chua-ap-121/probes/pham-vi.sh`
- Ngoài-4 (máy định tuyến 2026-12-12, đề xuất S4 known-limits): Phép kiểm dùng dòng nhật ký gõ tay nên sẽ không phát hiện nếu sau này chữ nhật ký thật đổi. Khi đó ca kiểm thử có thể đỏ lại mà phép kiểm vẫn xanh. — `_acceptance/sua-loc-ca-cg16-chua-ap-121/probes/loc.mjs`
