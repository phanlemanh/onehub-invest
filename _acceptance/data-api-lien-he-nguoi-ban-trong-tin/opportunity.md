---
schema_version: 1
slug: data-api-lien-he-nguoi-ban-trong-tin
feature: Khoá có lớp L3 nhận khối liên hệ người bán (tên, SĐT E.164, căn cứ của số) ngay trong tin của /v1/listings, trong hạn mức tin có liên hệ mỗi ngày
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build
decided_by: Mạnh
decided_at: 2026-12-02T03:50:00Z
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: PB18
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PB18 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/quan-ly-khach-api-2811.md#046a939ceef5df17ecc061296ac91a23b46446f3` — chưa có trang: mã PB18
Mốc: Đối tác gọi data-api bằng khoá của mình, được đúng lớp, đúng hạn mức; owner cấp, thu hồi, xoay khoá trên /ops/api-clients — chưa có ngày.

Khoá có lớp L3 nhận khối liên hệ người bán (tên, SĐT E.164, căn cứ của số) ngay trong tin của /v1/listings, trong hạn mức tin có liên hệ mỗi ngày

Vì sao: ROADMAP §3 mục 65 câu (6), (7)(c), (8): Mạnh 06:51Z, 06:53Z sửa luật 02/11 «số không nằm trong danh sách API» cho riêng data-api; hạn mức nội bộ 20.000, đối tác 2.000 tin/ngày là lớp chặn lấy số hàng loạt.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: Khoá có L3 có nhận khối listAgent (tên, SĐT E.164, phoneBasis) trong tin của /v1/listings, trong hạn mức tin có liên hệ mỗi ngày, và không bao giờ lộ trường cấm?
- Kết quả nào là SỐNG: trên DB thử: khoá có L3 nhận listAgent ở tin có người bán; khoá thiếu L3 không có khoá listAgent; vượt hạn mức tin có liên hệ → tin vẫn trả nhưng không listAgent, api_usage_daily.contact_listings khớp; cấy ngày sinh, giới tính, uid, tin S02/S08 vào dòng nguồn → ca chiều đỏ đỏ đúng tên trường
- Kết quả nào là CHẾT: khoá thiếu L3 thấy SĐT, vượt hạn mức vẫn nhận số, hay một trường cấm lọt ra khi hết timebox
- Timebox: 09/12 (hạn mốc MSA); sau PB14, PB15

## Khuyến nghị

build — hàng trên đường găng tới khách nội bộ đầu tiên của mốc MSA (ROADMAP §3 mục 65); lời đã chốt ở mục 65, không câu nào phải hỏi lại.

## Quyết định Cổng Đáng

- Mạnh gõ ở phiên GS (dot0-cam-mau) khoảng 03:50Z 02/12, GS chuyển nguyên văn: «Cổng Đáng PB14 PB15 PB16 PB18 HT44: build, ngưỡng theo đề xuất». Ngưỡng đề xuất ở trên thành ngưỡng chốt.
