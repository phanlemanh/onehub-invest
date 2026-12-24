---
schema_version: 1
slug: hang-viec-chay-bong-s06
feature: "Hàng việc chạy bóng cho S06: luật xác định đọc sổ lượt chạy, thấy snapshot mới thì ghi «sẽ chạy bước chế biến nào» mà không chạy"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 24/12 trong phiên: «Duyệt BT7», trả lời dòng đã điền «BT7: làm; Hỏi-1: đếm riêng; Hỏi-2: giữ 7 ngày; duyệt»"
decided_at: 2026-12-24T10:47:01Z    # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: BT7
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng BT7 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` · `onehub-invest-tri-thuc:wiki/dot/msd-nam-vong.md#3ab548d119488879ed5a6f80d9306218c8f84b3e`
Mốc: Vòng phút: một bài S03 thành tin đã làm giàu có trên API trong 10 phút — chưa có ngày.

Hàng việc chạy bóng cho S06: luật xác định đọc sổ lượt chạy, thấy snapshot mới thì ghi «sẽ chạy bước chế biến nào» mà không chạy

Vì sao: Trước khi để hàng việc khởi bước chế biến thật (BT8) cần bằng chứng nó quyết đúng như lệnh đang chạy.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên máy thu, 7 ngày chạy bóng: quyết định của hàng việc khớp 100% thứ tự mà lệnh cũ đã chạy; ca lệch được ghi lý do» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên máy thu, 7 ngày chạy bóng: quyết định của hàng việc khớp 100% thứ tự mà lệnh cũ đã chạy; ca lệch được ghi lý do
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên máy thu, 7 ngày chạy bóng: quyết định của hàng việc khớp 100% thứ tự mà lệnh cũ đã chạy; ca lệch được ghi lý do» khi hết timebox
- Timebox: [đề xuất] 10 ngày kể từ nhịp bóng đầu tiên trên máy thu (7 ngày đo, 3 ngày dự phòng nếu có lượt hỏng phải đo lại)
