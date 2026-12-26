# DA84 bỏ phòng ngủ giữ chỗ của S16 — thiết kế

Hồ sơ: `_acceptance/bo-phong-ngu-giu-cho/`. Số đo: `bang-phu-ca.md` cùng thư mục. Dựng trên DA80 (`_acceptance/thuoc-tinh-can-theo-tung-ma/`).

## 1. Vấn đề

S16 ghi «1 phòng ngủ» cho mọi nhà thấp tầng mà nó có điền số, kể cả nhà 864 m² sàn. DA40 (18/11) coi giá trị có mặt là số của chủ đầu tư và ghi vào danh bạ ở lớp `fact`, nên số
ấy đã lên cloud và API trả `bedroomsTotal: 1`. Lượt áp DA81 sáng 26/12 ghi thêm 2.776 căn cùng lỗi; tổng nhà thấp tầng đang sống là 17.920 căn. Gian hàng tầng trệt của khối cao tầng cùng cảnh, đếm riêng.

## 2. Vì sao chắc đây là số giữ chỗ

Đo thẳng trên bản thu thô (`discovery/tho-s16.mjs`), 95.798 căn của lần thu 18/11:

- **Nhà thấp tầng, 24.992 căn: chỉ có 1 (18.485) hoặc trống (6.507), không căn nào từ 2 trở lên.** Căn nhỏ nhất trong nhóm ghi 1 đã có 169 m² sàn, trung vị 274 m². Theo dự án thì gần như cả dự án cùng một
  giá trị: năm dự án ghi 1, hai dự án để trống. Loại nhà nào cũng vậy, từ liền kề tới biệt thự.
- **Căn hộ thì ngược lại.** Mã kiểu nhà của S16 tự nêu số phòng (studio, một, hai, ba phòng…), và số phòng ngủ khớp mã ấy ở mọi kiểu. Vậy trường phòng ngủ đáng tin đúng ở nơi mã kiểu nhà nêu số phòng.
- **Gian hàng tầng trệt, 1.724 căn cao tầng có mã kiểu nhà không nêu số phòng: 1.529 căn ghi 1, phần còn lại trống**, từ 22 tới 139 m². Mọi căn ở nhóm này
  nằm tầng 1 hoặc 2 (1.698 và 26 căn), mã kiểu nhà là gian hàng, shophouse, không khai hoặc trống; không căn hộ nào lẫn vào. Nguồn khai cao hay thấp tầng ở mọi căn, nên không có nhóm «không rõ».
- Các trường cùng nhóm: phòng tắm trống ở mọi nhà thấp tầng và gian hàng nên chưa từng được ghi; hướng có đủ tám hướng và không khu nào từ 20 căn trở lên chỉ có một hướng; số tầng của
  nguồn trống hoàn toàn. Không thấy số giữ chỗ nào khác.

## 3. Cách làm

**Luật ghi.** Số phòng ngủ S16 chỉ được ghi khi mã kiểu nhà nêu số phòng (`BEDROOM`, `STUDIO`) và nhà là cao tầng. Căn còn lại thuộc diện giữ chỗ: ô phòng ngủ để trống với
lý do `giu-cho`, dù S16 khai 1, khai số khác hay bỏ trống. Mã kiểu nhà lạ rơi về diện này, có đếm.
Luật nằm ở lõi `phatBieuTuDong`, nên lệnh S16 và lệnh bù S08, S10 cùng theo.

**Rút dòng đã ghi.** Lệnh S16 chỉ rút dòng cũ hơn lần thu mới nhất của căn, nên thêm luật thôi thì 17.920 dòng vẫn sống. Thêm một bước trong cùng giao dịch: mọi phát biểu phòng ngủ S16 đang sống
của căn mà dòng thu hiện hành thuộc diện `giu-cho` thì rút với lý do `so-giu-cho:<run_id>`. Các ô khác của căn không bị chạm.

**Nguồn khác không điền thay.** Lệnh bù của DA77 thấy ô trống thì có thể điền bằng S08. Ở căn thuộc diện giữ chỗ, lệnh bù giữ trống như nó đang giữ ô loại nhà của shophouse, và rút số bù đã ghi ở các
ô ấy nếu có. Số người ghi tay thì không ai đụng. Mở lại khi có nhóm so chứng minh được nguồn ấy đúng ở nhà thấp tầng.

**Mức mỗi lượt.** Dùng chốt sẵn của DA80: không khai `--du-kien-mat`, hay số thật lệch số khai quá 1% (tối thiểu 5 ô), thì
lệnh không ghi dòng nào.

**Lùi.** Bảng phát biểu chỉ cho thêm, không cho bỏ dấu rút. Cách lùi là chèn lại bản chép của đúng các dòng mang lý do `so-giu-cho:<run_id>`.

## 4. Đường đi của số

`field_assertions` → `v_unit_thuoc_tinh` → trang Danh bạ ở máy thu; và → `v_chieu_units` → `registry_units` → lượt đồng bộ kế → cloud → API `bedroomsTotal`.

| Bên đọc | Sau khi làm |
|---|---|
| API căn (`data-api/src/routes/properties.ts`) | `bedroomsTotal` từ 1 thành `null`; hợp đồng API đã cho phép `null` |
| Trang Danh bạ, máy thu | cột «PN · WC» từ «1 · —» thành «— · —» |
| Soát diện tích danh mục (`dien-tich-suy-ra.mjs`) | nhóm 1 phòng ngủ không còn lẫn nhà 274 m² |
| Lệnh bù S08, S10 | nhóm so phòng ngủ nhà thấp tầng không còn; ô giữ trống |
| Cổng Invest, yield, khớp tin vào căn | không đọc trường này của căn; phòng ngủ ở đó là của tin rao |

Lượt đồng bộ ghi đè trọn dòng căn kể cả ô trống, nên số 1 trên cloud được thay bằng ô trống; E11 đo việc này bằng chính lệnh đồng bộ sang một DB đích tạm.

Không migration, không DDL cloud, không sửa `sync-cloud.mjs`, không đổi đầu ra API.

## 5. Ca ngược

Nhà thấp tầng thật sự có một phòng ngủ thì mất một số đúng. S16 không cho cách nào phân biệt căn ấy với căn giữ chỗ, và căn nhỏ nhất trong nhóm rộng 169 m² sàn, nên khả năng rất thấp.
Người sửa tay (`hitl`) hay tin rao nói rõ số phòng vẫn ghi được như cũ.

## 6. Ngoài phạm vi

- Studio đang ghi 1 phòng ngủ: đó là quy ước chung của kho, không phải số giữ chỗ.
- Mặt bằng «2+1» đang ghi 3 phòng ngủ (253 căn): câu hỏi quy ước, không đổi ở đây.
- Lấy số phòng ngủ thật của nhà thấp tầng từ nguồn khác.
