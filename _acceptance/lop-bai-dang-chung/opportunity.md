---
schema_version: 1
slug: lop-bai-dang-chung
feature: "Một lớp duy nhất quyết định sự kiện S03 nào thuộc một lần đăng: dùng mã album nếu nguồn có, không có thì ghép theo luật hiện có và ghi rõ là suy ra; transform-media, đọc ảnh bằng model và màn gắn nhãn cùng đọc từ đó"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-05T10:59:50Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: GT2
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng GT2 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/gom-tach-gop-tin-s03.md#e155973f65b396dce340affaafc41eb2962b0c02` · `onehub-invest-tri-thuc:wiki/chu-de/mo-hinh-pipeline-mot-can-nha.md#ab7adc9c9461ebc62192c4f0fb261985a20f0907` — chưa có trang: trang đợt gom-tach-gop-0511
Mốc: Một căn là một dòng: bài đăng lại và đổi giá của cùng người bán không thành dòng mới trên Căn giá tốt — 10/12/2026.

Một lớp duy nhất quyết định sự kiện S03 nào thuộc một lần đăng: dùng mã album nếu nguồn có, không có thì ghép theo luật hiện có và ghi rõ là suy ra; transform-media, đọc ảnh bằng model và màn gắn nhãn cùng đọc từ đó

Vì sao: Mỗi nơi đang ghép một kiểu. Đọc tay 30 cụm ghép theo thời gian 05/11: 16 đúng, 2 sai, 2 không phán được, 10 không có ảnh; mẫu nhỏ, chỉ định hướng.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Ba nơi đọc ra cùng một kết quả ghép trên cùng dữ liệu; tỉ lệ nhãn người «Ghép sai» và số bài ảnh không có bài đăng báo được trước và sau» chưa?
- Kết quả nào là SỐNG: [đề xuất] Ba nơi đọc ra cùng một kết quả ghép trên cùng dữ liệu; tỉ lệ nhãn người «Ghép sai» và số bài ảnh không có bài đăng báo được trước và sau
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Ba nơi đọc ra cùng một kết quả ghép trên cùng dữ liệu; tỉ lệ nhãn người «Ghép sai» và số bài ảnh không có bài đăng báo được trước và sau» khi hết timebox
- Timebox: [đề xuất] 2026-12-10 (mốc Một căn là một dòng: bài đăng lại và đổi giá của cùng người bán không thành dòng mới trên Căn giá tốt)

## Cổng Đáng

Mạnh gõ ở phiên U1, nguyên văn «Làm GT2» (giờ lấy từ dấu thời gian tin trong transcript phiên U1: 2026-12-05T10:59:50Z), trả lời câu «Làm GT2 / Chưa làm GT2» giám sát đưa lên bảng ở yêu cầu U1-160. Giám sát đồng ý mở ô ở yêu cầu U1-162 (trả lời 2026-12-05T11:07:48Z). Ngưỡng ở trên giữ nguyên bản đề xuất. Mã S3 chạm phần mã album viết sau khi GT0 (ma-album-s03) gộp.
