---
schema_version: 1
slug: ops-khach-api
feature: Owner mở trang Khách API trên Ops, cấp một khoá cho khách nội bộ và thấy khoá hiện đúng một lần cùng lượt dùng hôm nay
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build
decided_by: Mạnh
decided_at: 2026-12-02T03:50:00Z
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: PB16
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PB16 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/quan-ly-khach-api-2811.md#046a939ceef5df17ecc061296ac91a23b46446f3` — chưa có trang: mã PB16
Mốc: Đối tác gọi data-api bằng khoá của mình, được đúng lớp, đúng hạn mức; owner cấp, thu hồi, xoay khoá trên /ops/api-clients — chưa có ngày.

Owner mở trang Khách API trên Ops, cấp một khoá cho khách nội bộ và thấy khoá hiện đúng một lần cùng lượt dùng hôm nay

Vì sao: Mục 65 câu 3, 4: cấp, thu hồi, xoay khoá phải bấm được, không sửa biến môi trường rồi triển khai lại. Cổng Phạm vi duyệt trên bản bấm được; thêm thuật ngữ «Khách API», «Khoá khách» vào CONTEXT.md cùng commit.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: Owner có cấp, thu hồi, xoay khoá và sửa thoả thuận cho một khách API ngay trên Ops, không sửa biến môi trường rồi triển khai lại?
- Kết quả nào là SỐNG: trên /ops/api-clients ở dev với DB máy thu: ô «Khách API đang hoạt động» 0 → 1 sau khi owner tạo khách nội bộ đầu tiên; khoá hiện đúng một lần (tải lại trang không thấy lại); thu hồi, xoay, sửa thoả thuận mỗi việc ghi một dòng ops_audit; admin xem và thu hồi được, chỉ owner cấp và mở lớp; trang có rỗng/đang tải/lỗi
- Kết quả nào là CHẾT: khoá thô còn đọc lại được sau lần hiện đầu, admin cấp được khoá, hay việc nào không ghi ops_audit khi hết timebox
- Timebox: 09/12 (hạn mốc MSA); Cổng Phạm vi duyệt trên bản bấm được

## Khuyến nghị

build — hàng trên đường găng tới khách nội bộ đầu tiên của mốc MSA (ROADMAP §3 mục 65); lời đã chốt ở mục 65, không câu nào phải hỏi lại.

## Quyết định Cổng Đáng

- Mạnh gõ ở phiên GS (dot0-cam-mau) khoảng 03:50Z 02/12, GS chuyển nguyên văn: «Cổng Đáng PB14 PB15 PB16 PB18 HT44: build, ngưỡng theo đề xuất». Ngưỡng đề xuất ở trên thành ngưỡng chốt.
