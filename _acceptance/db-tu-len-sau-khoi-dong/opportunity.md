---
schema_version: 1
slug: db-tu-len-sau-khoi-dong
feature: DB máy thu tự lên sau khi Mac mini khởi động lại đột ngột và có người đăng nhập, không cần ai bật tay
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: HT73
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng HT73 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` — chưa có trang: mã HT73
Mốc: Vòng thu: mỗi nguồn có lịch và chuẩn đầu ra, lệch thì có người biết; khối thu đứng riêng trong bản chép chỉ có thư mục của nó — chưa có ngày.

DB máy thu tự lên sau khi Mac mini khởi động lại đột ngột và có người đăng nhập, không cần ai bật tay

Vì sao: 17/12 máy sập và khởi động lại, colima thoát lỗi, DB chết tới khi có người bật tay. Mọi bộ thu nạp vào DB đều đứng. GS mở hàng 21/12, ưu tiên trên HT7.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên Mac mini, đặt lại đúng dấu vết của lần máy sập 17/12 (ba tệp số tiến trình của Lima trỏ một tiến trình lạ còn sống) rồi để launchd nạp lại tác vụ colima: DB trả lời trong 3 phút, không ai gõ thêm lệnh, tiến trình lạ còn nguyên» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên Mac mini, đặt lại đúng dấu vết của lần máy sập 17/12 (ba tệp số tiến trình của Lima trỏ một tiến trình lạ còn sống) rồi để launchd nạp lại tác vụ colima: DB trả lời trong 3 phút, không ai gõ thêm lệnh, tiến trình lạ còn nguyên
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên Mac mini, đặt lại đúng dấu vết của lần máy sập 17/12 (ba tệp số tiến trình của Lima trỏ một tiến trình lạ còn sống) rồi để launchd nạp lại tác vụ colima: DB trả lời trong 3 phút, không ai gõ thêm lệnh, tiến trình lạ còn nguyên» khi hết timebox
- Timebox: …
