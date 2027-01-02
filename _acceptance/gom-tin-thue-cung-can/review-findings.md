# Review findings: gom-tin-thue-cung-can (vòng 3)

## Trong hợp đồng

- **Hai căn thuê khác số, viết kiểu «S5.03-1208», vẫn bị gom thành một dòng khi chung ảnh: bộ đọc cắt mất số căn** — `pipeline/lib/doc-tin-cung-can.mjs:20` · medium · AC: AC-2
  `maTrongBai` lấy mã căn từ `maMoi(chu)` và `docBaiS03(text).pr.unit`. Với mã «toà có dấu chấm, gạch ngang, bốn số» (S9.01-0812), regex của `maMoi` chỉ nhận một đuôi nên trả `S9.01`, còn `pr.unit` là null. Số căn và tầng mất hẳn, không cảnh báo: `maCan={S9.01}`, `tang` rỗng.  Đã chạy `maTrongBai` và `gomCungCan` của nhánh trên hai tin thuê cùng dự án, loại nhà, số phòng, giá, cùng thiếu m², chung một ảnh: - «S9.01-0812» với «S9.01-0815» (khác căn): GOM. - «S9.01-0812» với «S9.01-1912» (khác tầng): GOM. - «R1.01-0812» với «R1.01-0815»: GOM. - Cùng cặp căn ấy viết «S9.01.0812», «S901-0812», «S901.0812» hay «S9.01-08-12» thì tách đúng.  Hậu quả: trái AC-2 («dấu loại thắng dấu nhận», khác căn thì không bao giờ chung nhóm). Một căn thuê thật bị ẩn sau dòng của căn khác ở `/ops/deals`. Trước GT21 tin thuê không được gom, nên lỗi này do thay đổi trong nhánh làm lộ ra.  Đây là dạng mã kho này tự dùng làm mẫu: «S5.03-1208» ở `docs/research/danh-ba-du-an-0811.md:48`, «S1.01-1210» ở `pipeline/label-nhap-ghep.mjs:66`. Mục «Kiểu viết mà luật còn có thể gom nhầm» của `contract.md` không nêu dạng này; mục ấy chỉ có «S503.06.37», «S1203-12.37», «S503-0637» và vài dạng khác.  Phép đếm E3 (`kiem-lap.mjs`, qua `docTruong` của `kiem-nhom.mjs`) cũng không báo, vì lấy mã từ đúng `maMoi` và `docBaiS03`. Các ca tự thử của E3 đưa thẳng mã đã tách vào, không đi qua bộ đọc chữ.  Toà tên chữ T bị cùng kiểu: «T9.0812» với «T9.0815» cũng GOM, vì `NHIEU` trong `gom-tin-ma.mjs` bỏ mọi mã `T<số>.<số>`, kể cả khi phần sau không thể là năm.  Giới hạn: tôi chưa đo trên DB có bao nhiêu tin thuê thật viết kiểu này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 4 (assertion không ghim thông điệp): chiều đỏ «mã trục nhận cả tin thuê» đỏ vì bản phá văng TypeError, không phải vì gom sai**
  Người dùng thấy gì: Người dùng chưa thấy gì sai trên màn. Rủi ro là về sau, nếu luật không dùng mã trục cho tin thuê bị hỏng, phép tự kiểm có thể không báo đúng chỗ và hai căn thuê khác nhau có thể bị gom.
  Căn cứ: Chỉ là điểm yếu của phép tự kiểm, không làm mất hay lộ dữ liệu và không đổi màn hiện tại, nên ghi hạn chế đã biết là đủ.
  file: `pipeline/scripts/nhom-cung-can-thue.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc, không round-trip): bảng DANG_MA đưa thẳng mã vào `maCan`, che chỗ bộ đọc làm rơi hoặc đọc thêm mã**
  Người dùng thấy gì: Phép tự kiểm có thể báo đạt trong khi với bài đăng thật, vài kiểu viết mã vẫn khiến hai căn thuê khác nhau chung ảnh bị gộp thành một dòng, làm người vận hành bỏ sót một căn.
  Căn cứ: Đây là lỗ hổng của phép tự kiểm; tin bị gộp vẫn mở xem được trong mục tin cùng căn, không mất hay lộ dữ liệu, và có thể bổ sung sau.
  file: `pipeline/scripts/nhom-cung-can-thue.test.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
