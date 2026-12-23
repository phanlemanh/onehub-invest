---
schema_version: 1
slug: mot-can-nha-bao-so-lech
feature: Người vận hành mở khối «Một Căn Nhà» trên /ops/quality và thấy cảnh báo «Lệch tự soát» kèm tên phép soát ở đúng chỉ số có số tự kiểm lệch nhau; chỉ số khớp thì không có cảnh báo
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 21/12 trong câu ký Cổng Bằng chứng của do-mot-can-nha: «Ngoài-3: mở hợp đồng mới» · «Ngoài-7: mở hợp đồng mới» (hai mục cùng một lỗi); máy chép"
decided_at: 2026-12-21T13:59:17Z    # ISO UTC — giờ máy ghi câu ký vào sổ DO2
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: DO4
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng DO4 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` — chưa có trang: trang đợt mo-hinh-pipeline-0711, mã DO4
Mốc: Vòng đêm: mỗi sáng kho đã gộp, nhóm, rút; lượt đêm tra được bước nào chạy, bao lâu, hỏng ở đâu — chưa có ngày.

Người vận hành mở khối «Một Căn Nhà» trên /ops/quality và thấy cảnh báo «Lệch tự soát» kèm tên phép soát ở đúng chỉ số có số tự kiểm lệch nhau; chỉ số khớp thì không có cảnh báo

Vì sao: Mạnh ký DO2 đo Một Căn Nhà 21/12 và chọn «mở hợp đồng mới» cho Ngoài-3 và Ngoài-7 (cùng một lỗi): dòng do2-* tự soát lệch không hiện ở đâu trên /ops/quality.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Một dòng do2-* có status fail và ten_soat → khối hiện nhãn «Lệch tự soát» và tên phép soát ở đúng chỉ số ấy; mọi dòng pass hoặc skip → không có nhãn; số vẫn hiện như cũ» chưa?
- Kết quả nào là SỐNG: [đề xuất] Một dòng do2-* có status fail và ten_soat → khối hiện nhãn «Lệch tự soát» và tên phép soát ở đúng chỉ số ấy; mọi dòng pass hoặc skip → không có nhãn; số vẫn hiện như cũ
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Một dòng do2-* có status fail và ten_soat → khối hiện nhãn «Lệch tự soát» và tên phép soát ở đúng chỉ số ấy; mọi dòng pass hoặc skip → không có nhãn; số vẫn hiện như cũ» khi hết timebox
- Timebox: [đề xuất] một vòng, tối đa ba lượt chấm
