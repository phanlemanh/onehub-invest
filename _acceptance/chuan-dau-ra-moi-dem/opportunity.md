---
schema_version: 1
slug: chuan-dau-ra-moi-dem
feature: "Mỗi đêm lệnh chuẩn đầu ra tự chạy một lần và ghi chỉ số thu thập của từng nguồn S0x vào dq_check_results: bốn ô đúng khuôn, tươi, đủ, nhịp và trần; chạy lại cùng ngày không nhân dòng, nguồn tạm dừng thì bỏ qua; một lệnh in số ngày liền mỗi nguồn đạt cả bốn ô"
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: C2
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng C2 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/observability-2510.md#68d42d8a9fb76a54d31e632d2d5baa93e7367e25` — chưa có trang: mã C2
Mốc: Vòng thu: mỗi nguồn có lịch và chuẩn đầu ra, lệch thì có người biết; khối thu đứng riêng trong bản chép chỉ có thư mục của nó — chưa có ngày.

Mỗi đêm lệnh chuẩn đầu ra tự chạy một lần và ghi chỉ số thu thập của từng nguồn S0x vào dq_check_results: bốn ô đúng khuôn, tươi, đủ, nhịp và trần; chạy lại cùng ngày không nhân dòng, nguồn tạm dừng thì bỏ qua; một lệnh in số ngày liền mỗi nguồn đạt cả bốn ô

Vì sao: Thước MSD1 là số nguồn đạt đủ bốn chuẩn 7 ngày liền. BT21 in được bốn ô nhưng để ngoài phạm vi việc lưu theo ngày, nên hôm nay chưa đếm được ngày liền. Mạnh 26/12 07:53: «Mở C2 và soạn phạm vi NB2».

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên DB máy thu: ba đêm liền, mỗi nguồn đang thu có đúng một dòng mỗi đêm, bốn ô trùng kết quả lệnh BT21 chạy cùng giờ mốc; chạy lại trong ngày không nhân dòng; cấy một nguồn lệch thì dòng ghi lệch mà chuỗi đo vẫn thoát 0; cấy sổ nguồn không đọc được thì đêm ấy không có dòng và nhật ký có đúng một dòng JOB WARN; bỏ dòng của một đêm thì lệnh đếm báo đứt chuỗi ở đêm ấy; số đêm có dòng từ 0 lên mỗi đêm» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên DB máy thu: ba đêm liền, mỗi nguồn đang thu có đúng một dòng mỗi đêm, bốn ô trùng kết quả lệnh BT21 chạy cùng giờ mốc; chạy lại trong ngày không nhân dòng; cấy một nguồn lệch thì dòng ghi lệch mà chuỗi đo vẫn thoát 0; cấy sổ nguồn không đọc được thì đêm ấy không có dòng và nhật ký có đúng một dòng JOB WARN; bỏ dòng của một đêm thì lệnh đếm báo đứt chuỗi ở đêm ấy; số đêm có dòng từ 0 lên mỗi đêm
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên DB máy thu: ba đêm liền, mỗi nguồn đang thu có đúng một dòng mỗi đêm, bốn ô trùng kết quả lệnh BT21 chạy cùng giờ mốc; chạy lại trong ngày không nhân dòng; cấy một nguồn lệch thì dòng ghi lệch mà chuỗi đo vẫn thoát 0; cấy sổ nguồn không đọc được thì đêm ấy không có dòng và nhật ký có đúng một dòng JOB WARN; bỏ dòng của một đêm thì lệnh đếm báo đứt chuỗi ở đêm ấy; số đêm có dòng từ 0 lên mỗi đêm» khi hết timebox
- Timebox: …
