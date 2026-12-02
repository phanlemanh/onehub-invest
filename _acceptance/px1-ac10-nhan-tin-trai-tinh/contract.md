---
schema_version: 1
feature: ca PX1-AC-10 gỡ khỏi tập so tin mà khu lưu không do bộ gán trước 084 tái tạo được (G trỏ xã danh bạ, nhãn trái tỉnh của DV5), đếm từng lớp, có trần — main thôi đỏ trên DB máy thu
slug: px1-ac10-nhan-tin-trai-tinh
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-01T02:50:00Z
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-01-px1-ac10-nhan-tin-trai-tinh-design.md
---

# Acceptance Contract: px1-ac10-nhan-tin-trai-tinh

## Context

Căn cứ: GS giao gấp 01/12 (đơn N1-137, «duyet» 02:16Z), chặn HT45 và mọi lượt `cd pipeline && npm test` cả bộ trên máy thu.
Sau lượt áp DV5 (143 + 145, 30/11 22:21Z) ca `PX1-AC-10 gán S06, S03 bằng code mới = giá trị nguồn ghi` của
`pipeline/scripts/nap-dvhc-cu.test.mjs` đỏ «lệch 2»: hai tin S03 «lưu vn-hcmc-can-gio · mới null». Soát chỉ đọc của N1: hai tin
mang nhãn `du-an-trai-tinh` của DV5, G (goc) = phường chữ bài ở tỉnh khác tỉnh dự án, nhóm không khai thị trường — bộ gán trước
084 không tái tạo được G. Tập so hiện chỉ gỡ tin có CỘT trỏ xã danh bạ (`troXa`); không gỡ tin có G trỏ xã danh bạ mà cột đã
bị lớp sau dời đi, cũng không gỡ tin mang nhãn trái tỉnh.

## Criteria

- AC-1: Given DB của riêng lượt chép từ DB máy thu (đã áp 143 + 145), When chạy đích danh các ca PX1-AC-10 của tệp test,
  Then ca chính xanh, in dòng «gỡ khỏi tập so: cột trỏ xã danh bạ N · G trỏ xã danh bạ M · nhãn du-an-trai-tinh K · trần gỡ
  thêm T» với K ≥ 1, và dòng «đem so» với S03 ≥ sàn 1.500, so với G ≥ sàn 1.300.
- AC-2: Given cùng DB, When ca chiều đỏ cấy trong giao dịch một tin có G trỏ xã danh bạ (trước khi xoá xã) và một tin mang nhãn
  trái tỉnh với G ở tỉnh khác, Then bỏ lớp gỡ tương ứng thì lệch nêu đúng tin cấy («S03 <tin>: lưu <G>»), đủ lớp gỡ thì tin cấy
  rời tập so và được đếm, và coi mọi tin S03 là trái tỉnh thì ném «PX1-AC-10 gỡ thêm … vượt trần …».
- AC-3: Given cùng DB, When chạy các ca chiều đỏ PX1-AC-10 có sẵn (phá ánh xạ tên, tập rỗng, dưới sàn, nhãn đè thiếu goc,
  reassign, bỏ kiểm cột), Then tất cả xanh như trước — thay đổi không làm hỏng chiều đỏ cũ.
- AC-4: Given nhánh so với merge-base của origin/main, When liệt kê tệp đổi, Then chỉ có tệp test này, hồ sơ này, design doc, plan và
  tệp máy sinh; assert lệch của ca chính và hai sàn giữ nguyên chữ.

## Coverage

- Bỏ coverage-scan (dòng sổ descope) — câu giao nêu đích danh một ca và hai lớp tin; trục: lớp gỡ (cột xã · G xã · nhãn trái
  tỉnh) × có/không gỡ (AC-1, AC-2), trần và sàn (AC-1, AC-2), chiều đỏ cũ (AC-3), phạm vi (AC-4).

## Out of scope

- Sửa bộ gán trước 084 (`ganS03`) hay transform để tái tạo được G của tin trái tỉnh — ca này đo code mới so với giá trị nguồn
  ghi, không đổi luật gán.
- Đổi dữ liệu trên DB máy thu (hai tin «can-gio») — DV5 đã giữ đúng goc; lỗi nằm ở kỳ vọng của ca.
- Vá chiều tiến của 143 khi goc bị dọn khỏi areas — hàng DV8.

## Notes

- Hạng T2: chỉ tệp test, không chạm `t3_paths`.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-01:
  - Ngoài-1: Hồ sơ mới thêm mà bản đồ sản phẩm và trang lộ trình chưa vẽ lại; commit chữ ký vẽ lại cùng lượt.
  - Ngoài-2: Bước soát phạm vi có thể báo xanh giả khi máy chấm thiếu nhánh gốc.
  - Ngoài-3: Lớp tin có khu vực gốc trỏ vào xã danh bạ chỉ được thử bằng dữ liệu dựng tay.
  - Ngoài-4: Điều kiện có ít nhất một tin trái tỉnh được gỡ chỉ được in ra, chưa có chốt tự động chặn.
- Ngoài-2 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Bước soát phạm vi có thể báo xanh giả nếu máy chấm thiếu nhánh gốc, nên một thay đổi lan ra ngoài vùng cho phép có thể lọt qua mà không ai thấy. — `_acceptance/px1-ac10-nhan-tin-trai-tinh/probes/pham-vi.sh`
- Ngoài-3 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Lớp tin có khu vực gốc trỏ vào xã danh bạ mới chỉ được thử bằng dữ liệu dựng tay, vì trên máy thu hiện chưa có tin nào thuộc loại này. Nếu sau này xuất hiện, hành vi thực có thể khác kịch bản thử. — `pipeline/scripts/nap-dvhc-cu.test.mjs`
- Ngoài-4 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Việc có ít nhất một tin trái tỉnh được gỡ khỏi tập so chỉ thể hiện trong dòng in ra, chưa có chốt tự động chặn. Nếu lớp này về sau rỗng, bộ kiểm vẫn xanh mà không ai biết. — `_acceptance/px1-ac10-nhan-tin-trai-tinh/evals.yaml`
