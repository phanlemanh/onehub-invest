# HT108 đếm tin theo toà chạy nhanh lại — thiết kế

Hồ sơ: `_acceptance/dem-tin-theo-toa-nhanh-lai/`. Hạng T3 vì có migration.

## Chuyện gì đang hỏng

Máy thu đếm số tin đang rao của từng toà bằng câu `v_chieu_listing_counts` (migration 173, đổi tên ở 175). Câu này nằm trong lượt làm tươi bốn bảng
chiếu, và được bộ kiểm data-api đọc lại mỗi khi dựng dữ liệu thử.

| Số đo | Giá trị | Nguồn |
|---|---|---|
| Một lần đọc câu này, bản chép ở M5 | quá 150 giây; sau `ANALYZE` vẫn quá 300 giây | chạy thử HT106, 27/12 |
| Cùng câu ấy, trong một ca kiểm data-api | hơn 977 giây chưa xong, không bị khoá chặn | chạy thử HT106, 27/12 |
| Một lượt làm tươi bốn bảng ở máy thu | 877–1.078 giây, tám lượt gần nhất | nhật ký cloud-sync |
| Phần của riêng câu này trong lượt ấy | chưa đo | khe đo 28/12 |
| Số giây của câu mới | chưa đo | khe đo 28/12 |

Lược đồ mẫu công khai của data-api thiếu cột `field_assertions.value_low` mà migration 154 thêm ngày 02/12, nên phép so đã ký
(`data-api-schema-mau-du-bang-property`, E3) đỏ một lệch.

## Vì sao chậm

Hai dấu vết cùng chỉ một chỗ:

- Phép đo của hồ sơ `ghi-thuoc-tinh-s16-con-thieu` (`probes/may-thu.mjs`) đã ghi: câu này chạy khoảng 15 phút vì tính lại `registry_buildings` cho từng
  tin. Phép đo ấy phải tách hai phần ra bảng tạm rồi mới nối.
- Kế hoạch truy vấn 27/12: bộ tối ưu ước danh sách tin đã gắn toà chỉ có 1 dòng, nên chọn nối kiểu lặp với `registry_buildings`. Bên trong đó là phép
  tính vùng của mọi toà (`v_toa_nut_vung`), ước khoảng 40 nghìn đơn vị chi phí mỗi lần.

Chưa đo trong hàng này: mỗi phần tốn bao nhiêu giây. Lượt đo 28/12 đo riêng từng phần trước khi chốt cách sửa.

## Cách sửa

Migration 190 thay thân `v_chieu_listing_counts`: tính danh sách toà của bản chiếu một lần, đếm tin một lần, rồi mới nối hai kết quả.

```sql
WITH toa AS MATERIALIZED (SELECT building_key FROM registry_buildings),
     dem AS MATERIALIZED (đếm như câu cũ: mức toà, trạng thái gắn, tin đang rao, mỗi tin một lần)
SELECT building_key, active_listing_count FROM dem WHERE building_key IN (SELECT building_key FROM toa)
```

- Luật đếm giữ nguyên chữ. Luật «toà nào nằm trong bản chiếu» vẫn chỉ ở `registry_buildings`, không chép sang chỗ thứ hai.
- Tên view, tên cột, kiểu cột không đổi, nên hàm làm tươi, lượt đồng bộ và bộ kiểm không phải sửa.
- Phương án dự phòng: nối thẳng `buildings` còn hiệu lực và loại toà thấp tầng, bỏ phép tính vùng. Nhanh hơn nhưng chép luật bản chiếu ra chỗ thứ hai.
  Chỉ dùng khi lượt đo cho thấy cách chính vẫn chậm, và khi đó ghi lại vào sổ quyết định rồi trình lại.
- Lược đồ mẫu: thêm đúng một cột `value_low text`. Không chép trigger 154, vì lược đồ mẫu đã bỏ các trigger chỉ của máy thu.

## Lượt đo trước khi chốt ngưỡng (khe M5 40 phút, trưa 28/12)

`rang/do-view.mjs` chạy trên một DB riêng của lượt, chép từ bản DB máy thu, chỉ đọc:

1. In kế hoạch ước của câu cũ và câu mới. Đo riêng hai phần: gắn tin vào toà, và danh sách toà của bản chiếu. Phần gắn tin tự nó chậm thì cả câu mới lẫn
   câu dự phòng đều không đủ, phải nghĩ lại.
2. Khi máy chưa chạy gì khác của lượt: câu mới và câu dự phòng, mỗi câu ba lần; rồi đọc lọc theo ba toà, cách bộ kiểm data-api đang đọc.
3. Sau đó mới chạy câu cũ một lần, cùng lúc với ba câu chiếu còn lại (tên toà, căn, mã băm). Lưu kết quả để so từng toà.

Kịch bản chạy tự dừng trước khi hết khe. Câu nào quá trần thì in «quá trần», không coi là khớp.

Ngưỡng của AC-3 và AC-4 điền từ số này trước khi trình thẻ Cổng Phạm vi. Trước lúc ấy hồ sơ ghi «chưa đo».

## Áp và lùi

- Chỉ áp ở máy thu, sau khi gộp, từ `main`. Không câu nào chạm cloud: cloud giữ bảng cùng tên, không có view này.
- Thay câu phải chờ lượt làm tươi đang đọc nó, tới 18 phút, và trong lúc chờ thì chặn người đọc sau. Lệnh áp đặt `lock_timeout` 5 giây: gặp lượt đang
  chạy thì dừng, áp lại sau.
- Kiểm ngay sau khi áp: so câu mới với bảng chiếu đang có và in số giây. Lượt làm tươi kế có thể tới 20 giờ sau.
- Lùi: `lui-190.sql` trả lại nguyên văn thân cũ và câu chú thích cũ. Không bảng, không dòng dữ liệu nào bị đụng.
- Lượt làm tươi kế ghi số giây mới; đặt cạnh số cũ 877–1.078.
- HT106 chấm E11 sau khi 190 đã áp ở máy thu và bản chép ở M5 đã làm mới.
