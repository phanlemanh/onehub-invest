---
schema_version: 1
slug: can-cung-tieu-chi-gom-tin-suy-ra
feature: Người vận hành mở sheet một căn «Giá tốt · suy ra» trên Ops và thấy tab «Căn cùng tiêu chí» liệt kê đúng số căn mà tab ghi, gồm cả tin suy ra
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # Mạnh «Theo khuyến nghị» ở Cổng Đáng đợt no-cong-3011 (30/11 16:43Z): đáng, làm sớm (MS5a) — ghi chú hàng CG22 trong docs/plan/lo-trinh.json
decided_by: giám sát đợt dot0-cam-mau giao U2 (01/12) theo lời Mạnh «Theo khuyến nghị» ở Cổng Đáng no-cong-3011
decided_at: 2026-11-30T16:43:00Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: CG22
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng CG22 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/no-cong-3011.md#db61d77a49d6262ff3d232bfbf05dcb7cbbad6d8` — chưa có trang: mã CG22
Mốc: Nhà đầu tư mở Invest thấy căn giá tốt cấp dự án của S03 và S06, kèm «so với N căn, thấp hơn trung vị X%» và dấu «chưa xác minh» — chưa có ngày.

Người vận hành mở sheet một căn «Giá tốt · suy ra» trên Ops và thấy tab «Căn cùng tiêu chí» liệt kê đúng số căn mà tab ghi, gồm cả tin suy ra

Vì sao: CG16 Ngoài-3 (Cổng Bằng chứng 30/11 14:32Z, Mạnh «mở hợp đồng mới»): tab đếm cả tin suy ra nhưng getCanCungTieuChi không truyền suyRa nên danh sách bỏ sót chúng (app/src/lib/deals.ts:589).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên DB thử chép dữ liệu máy: với mọi căn có nhãn suy ra trong mẫu, số trên tab = số dòng danh sách tải về; mở chính một căn suy ra không ra danh sách rỗng khi tab báo có căn; căn không suy ra giữ nguyên số trước hàng» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên DB thử chép dữ liệu máy: với mọi căn có nhãn suy ra trong mẫu, số trên tab = số dòng danh sách tải về; mở chính một căn suy ra không ra danh sách rỗng khi tab báo có căn; căn không suy ra giữ nguyên số trước hàng
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên DB thử chép dữ liệu máy: với mọi căn có nhãn suy ra trong mẫu, số trên tab = số dòng danh sách tải về; mở chính một căn suy ra không ra danh sách rỗng khi tab báo có căn; căn không suy ra giữ nguyên số trước hàng» khi hết timebox
- Timebox: …
