# DA81 ghi thuộc tính S16 còn thiếu — thiết kế

Hồ sơ: `_acceptance/ghi-thuoc-tinh-s16-con-thieu/`. Số đo: `bang-phu-ca.md` cùng thư mục. Dựng tiếp trên DA40 (`_acceptance/thuoc-tinh-can-s16/design.md`).

## 1. Vấn đề

Lần thu S16 ngày 27/11 có thuộc tính của 3.046 căn mà danh bạ chưa có gì. Chưa ai chạy lệnh ghi từ đó. Chạy thẳng lệnh hôm nay thì sinh hai chuyện:

1. **3.573 căn rời danh bạ trên cloud.** Bản chiếu lên cloud loại mọi «toà» có căn loại `house` (`v_toa_l4`, luật L4). Bốn khu thấp tầng ở Ocean Park 2 và 3 đang
   là bốn «toà» lớn; chúng còn trên cloud chỉ vì chưa căn nào có loại nhà.
2. **519 căn shophouse thấp tầng bị ghi là mặt bằng**, trái ROADMAP §3 mục 81 (23/12): shophouse có đất riêng là nhà phố, đổi mã sau DA12.

## 2. Cách làm

Lệnh ghi mọi ô, trừ ô loại nhà ở hai trường hợp sau, xét theo thứ tự: shophouse trước, khu thấp tầng sau, mỗi ô đúng một lý do. Các ô khác của chính căn ấy (sàn, đất, phòng ngủ, hướng) vẫn ghi.

- **Khu thấp tầng.** Giữ ô loại nhà nào mà ghi vào thì một «toà» đang ở bản chiếu sẽ rời bản chiếu. Lệnh đo bằng chính bản chiếu, không chép lại luật L4: trong cùng
  giao dịch, ghi thử trọn bộ, xem toà nào vừa rời `registry_buildings`, quay về điểm lưu, rồi ghi lại mà không có ô quy ra `house` của các toà ấy (ô quy ra mặt bằng hay căn hộ trong
  cùng toà vẫn ghi). `registry_buildings` là view đọc trực tiếp, không phải bảng làm tươi, nên mốc trước khi ghi luôn đúng hiện trạng. Khi DA12 đã tách khu và
  `v_toa_l4` đã được soát lại, không toà nào rời nữa thì lệnh tự ghi nốt, không phải sửa mã.
- **Shophouse thấp tầng.** Mã `SHOP_HOUSE`, `ROW_SHOP_HOUSE`, `SEMI_DETACHED_SHOP`, `DETACHED_SHOP`, `SHOP_VILLA` ở nhà `LOW_RISE`: giữ ô loại nhà, ở toà nào cũng vậy. Hàng đổi bảng
  quy đổi loại nhà (sau DA12) sẽ bỏ luật này. Shophouse ở khối cao tầng ghi mặt bằng như cũ.

430 căn nguồn khai `COMMERCIAL_SERVICE` ở nhà thấp tầng vẫn ghi mặt bằng: nguồn khai thẳng là dịch vụ thương mại, không khai shophouse, và mục 81 chỉ nói về shophouse.

**Ô đã có giá trị từ lượt trước thì không đụng.** 3.845 căn shophouse thấp tầng đã ghi mặt bằng từ tháng 11 giữ nguyên (mục 81). Lệnh hiện có rút mọi phát biểu cũ của
căn có trong lần thu mới rồi chèn lại; nếu chỉ bỏ ô loại nhà ở bước chèn thì lần thu sau sẽ xoá mất loại nhà của các căn ấy. Vì vậy ô bị giữ được loại khỏi cả bước rút.

**Chốt an toàn.** Sau khi ghi, còn toà nào rời bản chiếu thì huỷ trọn giao dịch và thoát khác 0.

## 3. Người vận hành thấy gì

- Lệnh in số ô giữ lại theo khu và theo dự án, lý do, và cách ghi nốt: «ghi nốt sau DA12 và DA80». `--json` kèm khoá căn. Không in mã căn, tên nguồn, tên lần thu.
- Trang dự án của Danh bạ (`/ops/registry/[nodeId]`, máy thu), cột «Loại hình»: căn mà S16 có khai loại nhà nhưng danh bạ chưa ghi thì hiện «Chưa chốt loại hình». Căn S16
  không khai vẫn hiện «—». Lớp đọc suy ra trạng thái này từ bảng nạp S16, không thêm cột hay bảng. Một nhãn cho cả hai trường hợp, vì cả hai cùng chờ một việc.

## 4. Đường đi của số

`stg_s16_can_chi_tiet` → lệnh → `field_assertions` → `v_unit_thuoc_tinh` → trang Danh bạ; và → `v_chieu_units` → `registry_units` → lượt đồng bộ kế → cloud → API.
Không sửa `sync-cloud.mjs`, không migration. Lượt đồng bộ sau khi ghi đưa 2.766 căn có thêm số lên cloud, nên việc ghi cần lời riêng của Mạnh.

API trả `propertySubType` là `null` cho nhà thấp tầng dù danh bạ có ghi (`data-api/src/contract/property.ts`), nên ô để trống không làm đổi đầu ra API.

## 5. Quan hệ với hàng khác

- **DA77** (PR 850) chỉ bù ô S16 không khai, ghi ở lớp thấp hơn S16, nên không chồng lên hàng này. Áp DA77 trước, DA81 sau; E1 chạy đúng thứ tự ấy. DA77 thêm migration 181 vào `v_toa_l4`; hàng này
  đọc view đang có nên chạy đúng trước và sau 181.
- **DA80** sửa cùng tệp lệnh (đọc theo từng mã căn). Làm sau DA81 trên cùng dãy, không song song. Phải xong trước lượt ghi nốt: hôm nay lệnh chỉ đọc lần thu mới nhất, nên
  nếu S16 được thu thêm mà không có các căn đang chờ thì chạy lại sẽ không thấy chúng.
- **DA12** tách khu thành từng nhà, rồi soát `v_toa_l4`, rồi đổi bảng quy đổi, rồi chạy lại lệnh này. DA12 chưa có ngày.

## 6. Lối đã loại

- **Ghi cả loại nhà, để bốn khu rời cloud.** Đúng luật L4 ngay, nhưng 3.573 căn mất khỏi API khi chưa có dữ liệu từng nhà để thay. Để Mạnh chọn ở Hỏi-1.
- **Bỏ hẳn bốn khu, chỉ ghi 1.198 căn.** Ocean Park 3 dừng ở 3.004 trên 4.599 căn có thuộc tính. Giám sát bỏ 23/12.
- **Chép điều kiện của L4 vào lệnh.** Khi view đổi (181, DA12) thì bản chép sai lặng lẽ.
- **Thêm cột trạng thái chờ vào DB.** Cần migration, trong khi bảng nạp đã đủ để suy ra.

## 7. Giới hạn

- Số đo trên bản chép DB máy thu ngày 20–21/12. Trước khi áp phải chạy lại lượt không ghi trên máy thu; có lần thu S16 mới hơn thì số đổi, dừng và báo.
- Lượt chạy thử ghi rồi huỷ trong một giao dịch, nên trên máy thu cũng phải giữ khoá `s4` như lượt ghi. E1 in thời gian của cả hai.
- Câu lùi rút đúng dòng của lượt chạy; nó không dựng lại dòng cũ mà lượt ấy đã rút. Hôm nay số dòng bị rút là 0; khác 0 thì không ghi, báo giám sát.
- Giữ bốn khu trên cloud là cố ý để một chỗ chưa đúng luật L4 cho tới khi DA12 xong.
