# HG1 · Câu hạng giá trên Trang tin (hang-gia-tren-trang-tin)

Hàng HG1 (`docs/plan/lo-trinh.json`), mốc MS5a, lượt cắt `audit-truong-tin-3011` (L2 của
`docs/research/audit-truong-tin-invest-3011.md`). Dựng trên CG7 (`can-gia-tot-tren-invest`, gộp `d8cd6079d`).

## Bài toán

Bảng hạng `offer_price_rank` (pipeline/sql/422) có dòng cho gần mọi tin hiện được, ở hai cấp: dự án (`cap = 'du_an'`) và
phường (`cap = 'phuong'`), mỗi dòng có `n` (số căn trong nhóm so), `trung_vi`, `duoi_trung_vi_pct` (dương = thấp hơn trung
vị). CG7 chỉ hiện câu «So với N căn ở <dự án> · thấp hơn trung vị X%» cho tin nhãn «Giá tốt». Các tin khác không có câu nào,
dù số đã có.

Bản chép DB máy thu ở M5 (01/12, 97.778 tin hiện được), mỗi tin một dòng hạng:

| Cấp | thấp hơn | bằng | cao hơn | trong đó lệch quá 50% |
|---|---|---|---|---|
| Dự án | 4.983 | 364 | 4.817 | 87 thấp · 276 cao |
| Phường | 37.432 | 1.959 | 31.214 | 3.711 thấp · 8.972 cao |

Áp chính sách khuyến nghị (bỏ tin giá tốt 2.073 giữ khối CG7, ẩn 12.963 tin quá 50%, không lùi): 78.776 tin có dòng; 3.279 tin không có hạng (nhóm dưới ngưỡng) và 679 dòng phường không có phần trăm.

## Phương án

- Trang tin thêm một dòng «So với {n} căn ở {tên nhóm} · {thấp hơn|cao hơn} trung vị {X}%» (bằng trung vị: «ngang trung
  vị»), {tên nhóm} là tên dự án khi dòng hạng cấp dự án (nút có tên), tên phường khi dòng cấp phường. Câu đặt ngay dưới giá, cùng chỗ khối
  CG7; tin giá tốt giữ nguyên khối CG7 (không thêm câu thứ hai).
- Chữ trung tính (`text-muted-foreground`, không Badge, không màu cảnh báo) cho mọi chiều.
- Tin lệch quá 50% (hai chiều): không hiện câu (cùng trần của CG7 — lệch lớn thường là giá hay diện tích nhập sai).
- Thẻ danh sách không đổi (câu giao chỉ nói Trang tin).
- Đọc cùng phép nối hạng của CG7 (`offers-public.ts`), mở rộng sang cấp phường; không DDL, không ghi dữ liệu.

Bốn câu chỉ Mạnh chốt: Hỏi-1 hiện cho mọi tin hay chỉ tin giá tốt; Hỏi-2 có hiện «cao hơn X%» (hai câu từ ô Cổng Đáng);
Hỏi-3 trần 50%; Hỏi-4 duyệt không bản mẫu. Phép so làm trên X đã làm tròn một chữ số. Bảng hạng giữ đúng một dòng mỗi tin
(luật «chọn cấp» của pipeline/sql/422), nên HG1 không chọn nhóm so.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: thẻ tin → Trang tin → đọc giá, ngay dưới là câu so với nhóm (điểm ra: liên hệ người bán hay quay lại danh sách)
- Biên: tin giá tốt → khối CG7 như cũ; tin không có hạng hay lệch quá 50% → không có câu
- Lỗi & quay lại: không có luồng mới

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Trang tin | đọc đủ thông tin một tin, biết giá đắt hay rẻ so với nhóm | thẻ / liên hệ, danh sách |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-tin-du-an-thap | Trang tin | «So với 513 căn ở Vinhomes Ocean Park 1 · thấp hơn trung vị 8,2%» | đọc tiếp |
| ST-tin-du-an-cao | Trang tin | «So với 513 căn ở Vinhomes Ocean Park 1 · cao hơn trung vị 12,4%» | đọc tiếp |
| ST-tin-phuong | Trang tin | «So với 86 căn ở Cầu Giấy · cao hơn trung vị 3,1%» | đọc tiếp |
| ST-tin-ngang | Trang tin | «So với 40 căn ở Tây Mỗ · ngang trung vị» | đọc tiếp |
| ST-tin-gia-tot | Trang tin | khối CG7 (Giá tốt, Chưa xác minh, lý do) | đọc tiếp |
| ST-tin-khong-cau | Trang tin | không có câu | đọc tiếp |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- 390 px: câu xuống dòng tự nhiên, không cắt số

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| `offer-deal.tsx` (`dealReason`) | mở rộng | cùng khuôn câu, thêm chiều «cao hơn», cấp phường |
| `offer-body.tsx` | dùng | đặt câu trong panel giá sẵn có |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: luồng hiển nhiên, giữ khuôn TR1/CG7; hàng chỉ thêm một dòng chữ ở Trang tin.
### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | Nhà đầu tư |
| Việc chính | biết giá tin này đắt hay rẻ so với các căn cùng dự án hay phường |
| Tần suất | mỗi ngày |
| Số bản ghi | một |
| Thiết bị | cả hai |
<!-- UX-SPEC-TEMPLATE>>> -->
