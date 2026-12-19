---
schema_version: 1
slug: data-api-han-muc-ngay
feature: Mỗi khoá khách có hạn mức lượt gọi theo ngày; vượt trần thì nhận 429 và biết khi nào gọi lại
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build
decided_by: Mạnh
decided_at: 2026-12-02T03:50:00Z
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: PB15
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PB15 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/quan-ly-khach-api-2811.md#046a939ceef5df17ecc061296ac91a23b46446f3` — chưa có trang: mã PB15
Mốc: Đối tác gọi data-api bằng khoá của mình, được đúng lớp, đúng hạn mức; owner cấp, thu hồi, xoay khoá trên /ops/api-clients — chưa có ngày.

Mỗi khoá khách có hạn mức lượt gọi theo ngày; vượt trần thì nhận 429 và biết khi nào gọi lại

Vì sao: Mục 65 câu 5: nội bộ 50.000, đối tác thử 5.000 lượt/ngày, chỉnh sau một tuần đo. Đếm trong Postgres vì Vercel chạy nhiều bản song song.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: Mỗi khoá khách có bị chặn đúng lúc ở trần lượt gọi mỗi ngày (giờ VN), với số đếm đúng khi data-api chạy nhiều bản song song?
- Kết quả nào là SỐNG: trần 5 trên DB thử: lượt 1–5 → 200, lượt 6 → 429 kèm Retry-After tới 00:00 giờ VN; mọi phản hồi có khoá mang X-RateLimit-Limit/Remaining đúng; api_usage_daily.calls khớp số lời gọi kể cả khi 20 lời gọi đồng thời; lỗi ghi bảng đếm → không mở cửa vô hạn
- Kết quả nào là CHẾT: lượt vượt trần vẫn 200, số đếm lệch dưới tải đồng thời, hay Retry-After sai múi giờ khi hết timebox
- Timebox: 09/12 (hạn mốc MSA); sau PB14

## Khuyến nghị

build — hàng trên đường găng tới khách nội bộ đầu tiên của mốc MSA (ROADMAP §3 mục 65); lời đã chốt ở mục 65, không câu nào phải hỏi lại.

## Quyết định Cổng Đáng

- Mạnh gõ ở phiên GS (dot0-cam-mau) khoảng 03:50Z 02/12, GS chuyển nguyên văn: «Cổng Đáng PB14 PB15 PB16 PB18 HT44: build, ngưỡng theo đề xuất». Ngưỡng đề xuất ở trên thành ngưỡng chốt.
