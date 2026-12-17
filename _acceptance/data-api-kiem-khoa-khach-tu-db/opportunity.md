---
schema_version: 1
slug: data-api-kiem-khoa-khach-tu-db
feature: "data-api nhận khoá của khách từ DB: khoá đã thu hồi hết tác dụng trong 60 giây, khoá thiếu lớp bị chặn ở đúng lớp đó"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build
decided_by: Mạnh
decided_at: 2026-12-02T03:50:00Z
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: PB14
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PB14 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/quan-ly-khach-api-2811.md#046a939ceef5df17ecc061296ac91a23b46446f3` — chưa có trang: mã PB14
Mốc: Đối tác gọi data-api bằng khoá của mình, được đúng lớp, đúng hạn mức; owner cấp, thu hồi, xoay khoá trên /ops/api-clients — chưa có ngày.

data-api nhận khoá của khách từ DB: khoá đã thu hồi hết tác dụng trong 60 giây, khoá thiếu lớp bị chặn ở đúng lớp đó

Vì sao: Thay so chuỗi DATA_API_KEYS bằng khoá băm + thoả thuận (mục 65). Đứng sau PB12, PB13, PB10 và PB7; PB7 chưa có hàng trong lộ trình nên ghi ở đây. Tới khi hàng này gộp không đưa khoá cho bên ngoài.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: data-api có nhận đúng khoá khách từ bốn bảng của PB13 (băm, hạn, thu hồi, khách tắt, lớp của thoả thuận đang hiệu lực) mà không mở lại đường so chuỗi DATA_API_KEYS?
- Kết quả nào là SỐNG: trên DB thử có PB13: khoá hợp lệ L0–L2 gọi được đúng đường của lớp mình (200); khoá đã thu hồi, quá hạn hay của khách disabled → 401 trong ≤ 60 s sau khi ghi DB; khoá chỉ L0 gọi /v1/listings → 403 LAYER_NOT_GRANTED; mất hay không đọc được bảng khoá → 503 AUTH_NOT_CONFIGURED (fail-closed PB3 giữ nguyên); mỗi nhánh có ca chiều đỏ ghim thông điệp; 0 đường 500 trên lược đồ mẫu (PB8)
- Kết quả nào là CHẾT: một nhánh nào ở trên không đỏ khi phá, hoặc khoá thu hồi còn qua quá 60 s, hoặc lỗi DB mở cửa (200 thay vì 503) khi hết timebox
- Timebox: 09/12 (hạn mốc MSA); S1–S3 1 ngày, chấm trên M5

## Khuyến nghị

build — hàng trên đường găng tới khách nội bộ đầu tiên của mốc MSA (ROADMAP §3 mục 65); lời đã chốt ở mục 65, không câu nào phải hỏi lại.

## Quyết định Cổng Đáng

- Mạnh gõ ở phiên GS (dot0-cam-mau) khoảng 03:50Z 02/12, GS chuyển nguyên văn: «Cổng Đáng PB14 PB15 PB16 PB18 HT44: build, ngưỡng theo đề xuất». Ngưỡng đề xuất ở trên thành ngưỡng chốt.
