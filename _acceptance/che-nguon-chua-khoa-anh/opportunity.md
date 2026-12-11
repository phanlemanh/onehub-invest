---
schema_version: 1
slug: che-nguon-chua-khoa-anh
feature: "Bước che tên nguồn của sync-cloud chừa khoá và tên tệp ngẫu nhiên của media_public: khoá tình cờ chứa biến thể tên nguồn không làm lượt đồng bộ lùi, không làm ảnh hỏng"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build
decided_by: "Mạnh «mở hợp đồng mới» cho Ngoài-1 ở Cổng Bằng chứng AC1 08/12 (sổ anh-tin-cong-khai d-20261208T031847Z-81); GS cấp mã AC2 10/12; Mạnh gõ ở phiên GS «AC2 bước che chừa khoá ảnh: mở vòng làm ngay» (GS chuyển 11/12)"
decided_at: 2026-12-08T03:18:47Z
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: AC2
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng AC2 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/ac1-ngoai-0812.md#b1bd275b03c71f523fd1603afcfaa68f35ebe95e` — chưa có trang: mã AC2
Mốc: Phần sau của MS5c — giá tốt theo vị trí và thông số: các hàng cắt khỏi mốc lõi ngày 02/12, chưa có hạn — chưa có ngày.

Bước che tên nguồn của sync-cloud chừa khoá và tên tệp ngẫu nhiên của media_public: khoá tình cờ chứa biến thể tên nguồn không làm lượt đồng bộ lùi, không làm ảnh hỏng

Vì sao: Ngoài-1 của AC1 (soát vòng 3, P1, pipeline/lib/anh-cong-khai.mjs:26-28): HT26 che mọi ô giá trị của bảng FILL, khoá 22 ký tự ngẫu nhiên có chữ nên có lúc trúng biến thể tên nguồn; khoá sai độ dài làm CHECK cloud đỏ và cả lượt đồng bộ lùi, tên tệp sai làm ảnh hỏng im lặng. Mạnh chọn «mở hợp đồng mới» ở Cổng Bằng chứng 08/12 (sổ d-20261208T031847Z-81).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Lệnh dựng không bao giờ ghi media_key hay object_key mà bộ dò tên nguồn khớp (sinh lại tới khi rỗng); ca đồng bộ cấy một khoá chứa biến thể và assert giá trị gửi lên cloud không đổi; bỏ bước sinh lại → ca đỏ gọi tên» chưa?
- Kết quả nào là SỐNG: [đề xuất] Lệnh dựng không bao giờ ghi media_key hay object_key mà bộ dò tên nguồn khớp (sinh lại tới khi rỗng); ca đồng bộ cấy một khoá chứa biến thể và assert giá trị gửi lên cloud không đổi; bỏ bước sinh lại → ca đỏ gọi tên
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Lệnh dựng không bao giờ ghi media_key hay object_key mà bộ dò tên nguồn khớp (sinh lại tới khi rỗng); ca đồng bộ cấy một khoá chứa biến thể và assert giá trị gửi lên cloud không đổi; bỏ bước sinh lại → ca đỏ gọi tên» khi hết timebox
- Timebox: 3 lượt chấm S4 trên M5 (trần lượt của kit); mốc MS5c-sau chưa có ngày. Đường đo từng vế của ngưỡng SỐNG: «sinh lại tới khi rỗng» — E1, E2, E3, E8; «ca đồng bộ cấy khoá, giá trị gửi lên không đổi» — E4, E5, E3 (đi trọn vòng); «bỏ bước sinh lại → ca đỏ gọi tên» — chiều đỏ của E1 và E3.
