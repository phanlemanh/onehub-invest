---
schema_version: 1
slug: quy-uoc-nhom-do-theo-nhom
feature: Mỗi nhóm S03 có một quy ước chuẩn hoá theo khuôn (dự án mặc định, bí danh phân khu và toà, cách viết giá, che tầng, ngoại lệ), có phiên bản, được chạy thử không ghi trên nhãn người và chỉ bật khi đạt ngưỡng của nhóm đó
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-01T19:30:00Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: GCQ1
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng GCQ1 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/mo-hinh-pipeline-mot-can-nha.md#ab7adc9c9461ebc62192c4f0fb261985a20f0907` — chưa có trang: trang đợt gan-can-s03-0411
Mốc: Tin căn hộ S03 gắn toà của danh bạ và có hạng cấp toà, lọc được theo tầng — chưa có ngày.

Mỗi nhóm S03 có một quy ước chuẩn hoá theo khuôn (dự án mặc định, bí danh phân khu và toà, cách viết giá, che tầng, ngoại lệ), có phiên bản, được chạy thử không ghi trên nhãn người và chỉ bật khi đạt ngưỡng của nhóm đó

Vì sao: Đo 02/11: thẻ nháp nâng toà 68→85%, mã căn 55→76%, loại 88→96% nhưng thêm ca gán sai dự án; với bài chữ im thì chưa có đáp án độc lập. Đề xuất của Mạnh, nay đo bằng nhãn người.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] trên bản chép dữ liệu thật, quy ước viết của nhóm có làm đúng thêm toà hay giá ở đủ nhóm để GCQ2 có đầu vào không, mà không làm hỏng bài bộ đọc đã đọc đúng?
- Kết quả nào là SỐNG: [đề xuất] chạy thử không đổi năm bảng dữ liệu; ít nhất 2 (nhóm × trường) đạt ngưỡng chốt ở Cổng Phạm vi trong 4 nhóm có ≥ 30 nhãn toà (TN-010, TN-011, TN-012, TN-026) hoặc 4 nhóm có ≥ 30 nhãn giá; 0 ô bật mà làm sai bài chữ nêu.
- Kết quả nào là CHẾT: [đề xuất] sau khi gắn thêm mẫu cho các nhóm lớn mà vẫn 0 (nhóm × trường) đạt ngưỡng — quy ước viết không đáng làm GCQ2; hoặc chạy thử đổi dữ liệu.
- Timebox: [đề xuất] một vòng S1–S4 sau khi PL18 gộp; gắn thêm mẫu ngoài timebox, là việc của người gắn nhãn.
