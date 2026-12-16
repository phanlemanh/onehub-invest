---
schema_version: 1
slug: thuoc-vong-phut
feature: Lệnh đo chỉ đọc in độ trễ từ lúc bài S03 vào máy tới lúc tin đã làm giàu có trên API, chia bốn chặng (thu và nạp, thành tin, model đọc, lên cloud), p50 và p90 theo ngày
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Manh Phan
decided_at: 2026-12-16T03:07:47Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: BT22
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng BT22 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` — chưa có trang: mã BT22
Mốc: Vòng phút: một bài S03 thành tin đã làm giàu có trên API trong 10 phút — chưa có ngày.

Lệnh đo chỉ đọc in độ trễ từ lúc bài S03 vào máy tới lúc tin đã làm giàu có trên API, chia bốn chặng (thu và nạp, thành tin, model đọc, lên cloud), p50 và p90 theo ngày

Vì sao: Mạnh nêu 15/12: bài thu được thì «sau 5-10 phút đã có một tin hoàn chỉnh được phân loại làm giàu cung cấp đến người dùng». Thước TT1 đo tới Invest và không tính bước model đọc (lời Mạnh 05/12), nên chưa có số cho đích mới.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên máy thu: lệnh in đủ bốn chặng cho 7 ngày; tổng bốn chặng khớp độ trễ đầu cuối của cùng tập tin; tin chưa qua bước model đọc được đếm riêng, không rơi khỏi mẫu; đầu ra chỉ mang mã S0x» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên máy thu: lệnh in đủ bốn chặng cho 7 ngày; tổng bốn chặng khớp độ trễ đầu cuối của cùng tập tin; tin chưa qua bước model đọc được đếm riêng, không rơi khỏi mẫu; đầu ra chỉ mang mã S0x
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên máy thu: lệnh in đủ bốn chặng cho 7 ngày; tổng bốn chặng khớp độ trễ đầu cuối của cùng tập tin; tin chưa qua bước model đọc được đếm riêng, không rơi khỏi mẫu; đầu ra chỉ mang mã S0x» khi hết timebox
- Timebox: …

## Ghi chú cổng

Cổng Đáng gom cùng Cổng Phạm vi vào một lần trình (sổ quyết định dòng 2): máy mở vòng tới Cổng Phạm vi, `decision` để trống tới khi Mạnh trả lời. Khuyến nghị đã trình: build.

Mạnh gõ ở phiên điều phối 2026-12-16, nguyên văn: «Duyệt cả ba theo khuyến nghị». Phiên điều phối chuyển lời này tới phiên giữ việc lúc 03:07Z và ghi rõ nó phủ ô Cổng Đáng còn trống của hồ sơ này; Cổng Phạm vi đã ký trước đó bằng `/acceptance-gate:approve thuoc-vong-phut duyệt`.
