---
schema_version: 1
slug: bieu-do-vong-phut
feature: Người vận hành mở Ops và thấy mỗi ngày tin S03 mất bao nhiêu phút để chữ hiện và để đủ ảnh, so với đích 10 và 30 phút, để tự biết số đang tốt lên hay xấu đi
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: BT37
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng BT37 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` — chưa có trang: mã BT37
Mốc: Vòng phút: một bài S03 hiện trên cổng Invest và API trong 10 phút; thời gian làm giàu báo riêng — chưa có ngày.

Người vận hành mở Ops và thấy mỗi ngày tin S03 mất bao nhiêu phút để chữ hiện và để đủ ảnh, so với đích 10 và 30 phút, để tự biết số đang tốt lên hay xấu đi

Vì sao: Mạnh 30/12/2026: «Tính giờ tới lúc tin đủ ảnh» (06:59), «Xếp việc biểu đồ vòng phút theo ngày trên Ops» (07:05), «Duyệt ba luật tính giờ đủ ảnh» (07:16). Số vòng phút hiện chỉ in ra ở một lệnh, của một thời điểm, nên không thấy diễn biến trước và sau khi bật đường nhanh.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên Ops máy thu: số ngày có điểm chữ hiện từ 0 lên ít nhất 14; mỗi điểm trùng dòng đã lưu của ngày ấy; hôm sau tự có thêm một điểm; ngày không có số để trống, không vẽ thành 0; Mạnh nhìn bản mẫu ở Cổng Phạm vi» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên Ops máy thu: số ngày có điểm chữ hiện từ 0 lên ít nhất 14; mỗi điểm trùng dòng đã lưu của ngày ấy; hôm sau tự có thêm một điểm; ngày không có số để trống, không vẽ thành 0; Mạnh nhìn bản mẫu ở Cổng Phạm vi
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên Ops máy thu: số ngày có điểm chữ hiện từ 0 lên ít nhất 14; mỗi điểm trùng dòng đã lưu của ngày ấy; hôm sau tự có thêm một điểm; ngày không có số để trống, không vẽ thành 0; Mạnh nhìn bản mẫu ở Cổng Phạm vi» khi hết timebox
- Timebox: [đề xuất] 15/01/2027
