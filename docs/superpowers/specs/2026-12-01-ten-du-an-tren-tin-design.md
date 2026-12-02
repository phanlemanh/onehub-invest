# VT0 · Tên dự án, toà theo tin đăng và thị trường trên tin (ten-du-an-tren-tin)

Hàng VT0 (`docs/plan/lo-trinh.json`), mốc MS5a, lượt cắt `audit-truong-tin-3011` (L1, L3 của
`docs/research/audit-truong-tin-invest-3011.md`).

## Bài toán sau CG7

Câu giao có ba phần. Phần một — tên dự án của tin trên thẻ và Trang tin — đã vào `main` cùng CG7 (AC-11 của
`can-gia-tot-tren-invest`, gộp `d8cd6079d`): thẻ hiện «{dự án} · {phường}», Trang tin có dòng «Dự án», tên lấy từ dòng
hạng cấp dự án. VT0 không làm lại phần đó; nó chỉ đo lại phần đó trên cloud sau triển khai (đường đo) vì `bat_khi` của
hàng đo nó.

Còn hai phần:

1. **Nhãn «Block» → «Toà · theo tin đăng».** Trang tin in chữ toà của tin (`block_raw`, RESO `Property.BuildingName`)
   dưới nhãn tiếng Anh «Block». Chữ này là chữ người đăng viết, chưa đối chiếu Danh bạ. Nhãn mới nói đúng hai điều đó,
   và để chỗ cho nhãn «theo danh bạ» khi VT1/PL37 đưa toà đã đối chiếu lên (PL37 đã khai nhãn «theo tin đăng, chưa đối
   chiếu» cho đúng khái niệm này). Máy thu (bản chép M5, 01/12): 4.656 / 97.778 tin hiện được có chữ toà; cloud 30/11:
   4.734.
2. **Thị trường (tỉnh/thành) trên thẻ.** Thẻ chỉ có phường; tỉnh/thành chỉ ở breadcrumb của Trang tin. Thẻ luôn nằm
   trong trang của một thị trường (danh sách Bán/Cho thuê, «Tin cùng tiêu chí»), nhưng người đọc chụp, chia sẻ, hay đọc
   thẻ ở khổ hẹp không còn thấy tiêu đề trang. Thị trường là `areas.region_type = market` (CONTEXT.md «Thị trường»), đã có
   trong truy vấn Trang tin (`market_name`), danh sách chưa lấy.

Không DDL, không ghi dữ liệu, không đổi `sync-cloud`: chỉ đọc cột và bảng đã có trên cloud (luật 10).

## Phương án

- Nhãn Thông số «Block» đổi thành «Toà · theo tin đăng», giá trị giữ nguyên văn `block_raw`. Thuật ngữ vào CONTEXT.md
  (nhãn · code `block_raw` · định nghĩa · _Avoid_ «Block»). Ops giữ nguyên (ngoài phạm vi).
- Thẻ: dòng vị trí thêm tên thị trường dạng ngắn (bỏ tiền tố «Thành phố», «Tỉnh») ngay sau phường, nối bằng dấu phẩy:
  «{dự án} · {phường}, {thị trường} · {đường}». Tin gắn ở cấp thị trường (33 tin) đã hiện tên thị trường ở vị trí phường
  — không lặp. Dạng ngắn sinh từ một hàm dùng chung, không viết tay từng thị trường.
- Trang tin: Thông số thêm dòng «Thị trường» cạnh «Phường» (tin cấp thị trường đã có dòng «Thị trường» — không lặp).
- Danh sách lấy `market_name` bằng cùng phép nối khu cha như Trang tin (`areas.parent_id`, `region_type = market`).

Lối đã loại: chỉ đặt thị trường ở Trang tin (rẻ hơn nhưng trái câu giao «trên thẻ»); đặt thị trường ở cuối dòng (dòng
`truncate` cắt mất đúng phần đó ở 390 px khi có tên đường).

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: trang Bán/Cho thuê của một thị trường → đọc dòng vị trí của thẻ (dự án · phường, thị trường · đường) → mở
  Trang tin → Thông số có «Toà · theo tin đăng» (khi tin có chữ toà), «Dự án», «Phường», «Thị trường» (điểm ra: Trang tin)
- Biên: tin không có chữ toà → không có dòng toà; tin gắn ở cấp thị trường → một dòng «Thị trường», không lặp; tin không
  có dự án → dòng vị trí bắt đầu bằng phường
- Lỗi & quay lại: không có luồng mới — lỗi tải giữ đúng trạng thái lỗi sẵn có của danh sách và Trang tin

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Danh sách Bán/Cho thuê | chọn tin để mở | header / Trang tin |
| Trang tin | đọc đủ thông số một tin | thẻ / «Tin cùng tiêu chí» |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-the-co-du-an | Danh sách | «Vinhomes Ocean Park 1 · Gia Lâm, Hà Nội · …» | mở tin |
| ST-the-khong-du-an | Danh sách | «Cầu Giấy, Hà Nội · Trần Duy Hưng» | mở tin |
| ST-the-cap-thi-truong | Danh sách | «Thành phố Hà Nội» (không lặp) | mở tin |
| ST-tin-co-toa | Trang tin | dòng «Toà · theo tin đăng: S2.05» | đọc tiếp |
| ST-tin-khong-toa | Trang tin | không có dòng toà | đọc tiếp |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- 390 px: dòng vị trí vẫn `truncate` một dòng, thị trường đứng trước tên đường để không bị cắt trước; không cuộn ngang

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| `OfferCard` (`components/listing/offer-card.tsx`) | dùng | chỉ đổi chữ trong ô `place` sẵn có |
| Lưới Thông số (`offer-body.tsx`) | dùng | thêm một dòng `dt/dd` cùng khuôn |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: luồng hiển nhiên, giữ nguyên khuôn của TR1 và CG7; hàng chỉ đổi chữ trong hai màn đã có.
### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | Nhà đầu tư |
| Việc chính | biết tin nằm ở dự án, toà, phường, thị trường nào trước khi mở hay liên hệ |
| Tần suất | mỗi ngày |
| Số bản ghi | hàng trăm trở lên |
| Thiết bị | cả hai |
<!-- UX-SPEC-TEMPLATE>>> -->

## Đo

- Trên bản chép DB máy thu ở M5 (READ ONLY): số tin hiện được có chữ toà = số Trang tin có «Toà · theo tin đăng»
  (4.656 ngày 01/12); số thẻ có tên thị trường = số tin hiện được không ở cấp thị trường.
- Trên cloud sau triển khai: số tin có tên dự án trên trang (CG7 AC-11, đếm 30/11: 10.645) và số có chữ toà (4.734) bằng
  câu đếm chỉ đọc — chạy sau gộp như E16 của CG7.
