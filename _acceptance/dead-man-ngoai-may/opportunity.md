---
schema_version: 1
slug: dead-man-ngoai-may
feature: Khi máy thu tắt, mất mạng hay launchd chết, một job lịch ngoài máy (GitHub Actions 30′) đọc mốc facts và trạng thái S03 qua một route ops chỉ-đọc bằng token chỉ-đọc và mở issue trên cùng kênh của bộ đẩy khi facts cũ quá 60′ hoặc S03 không nối quá 60′
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh gõ ở phiên P3 «P3: VH4: build; VHZ4: build; GCH1: dừng; GT10: dừng; DA3: vòng 5; CG19: ego lite; HT50+HT57: duyệt Cổng Phạm vi», vế «VH4: build»
decided_at: 2026-12-05T11:13:32Z     # ISO UTC — giờ máy lúc P3 nhận lời
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: VH4
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng VH4 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/van-hanh-on-dinh-1411.md#eb303dba3f2a1fe94c9b060c3c89011e9284103f` — chưa có trang: mã D2
Mốc: S03 đứt thì có người được báo trong 35 phút — 08/12/2026.

Khi máy thu tắt, mất mạng hay launchd chết, một job lịch ngoài máy (GitHub Actions 30′) đọc mốc facts và trạng thái S03 qua một route ops chỉ-đọc bằng token chỉ-đọc và mở issue trên cùng kênh của bộ đẩy khi facts cũ quá 60′ hoặc S03 không nối quá 60′

Vì sao: Bộ đẩy VH1 chạy trên máy thu nên chết cùng máy. Mạnh 14/11 (D2 «Theo khuyến nghị») đồng ý chủ trương token chỉ-đọc cho dead-man.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên preview hay fixture: dừng đẩy facts → issue mở ≤ 120′ trên đồng hồ giả, đúng 1 issue, tự đóng khi facts tươi lại; S03 connected=false 61′ → issue; khoẻ 7 ngày phát lại → 0 issue; route trả 401 khi thiếu hay sai token, token chỉ đọc được mốc và trạng thái tổng hợp (không tên nguồn thật, không nội dung); tier-a-guard xanh trên payload route» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên preview hay fixture: dừng đẩy facts → issue mở ≤ 120′ trên đồng hồ giả, đúng 1 issue, tự đóng khi facts tươi lại; S03 connected=false 61′ → issue; khoẻ 7 ngày phát lại → 0 issue; route trả 401 khi thiếu hay sai token, token chỉ đọc được mốc và trạng thái tổng hợp (không tên nguồn thật, không nội dung); tier-a-guard xanh trên payload route
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên preview hay fixture: dừng đẩy facts → issue mở ≤ 120′ trên đồng hồ giả, đúng 1 issue, tự đóng khi facts tươi lại; S03 connected=false 61′ → issue; khoẻ 7 ngày phát lại → 0 issue; route trả 401 khi thiếu hay sai token, token chỉ đọc được mốc và trạng thái tổng hợp (không tên nguồn thật, không nội dung); tier-a-guard xanh trên payload route» khi hết timebox
- Timebox: [đề xuất] 2026-12-08 (mốc S03 đứt thì có người được báo trong 35 phút)
