# Bảng phủ ca — GT6 đổi giá cùng căn

Đếm bằng `probes/bang-phu-ca.mjs` (chỉ đọc, `BEGIN READ ONLY` rồi `ROLLBACK`, đầu ra chỉ có con số), chạy trên M5 ngày 18/12, lúc
05:05:40Z–05:06:00Z, mã thoát 0.

- DB lượt `oneinvest_suite_gt6dem_35658`, dựng bằng `db/db-thu.sh` từ `oneinvest_may_thu`: bản chép DB máy thu lúc 2026-12-13T07:27:50Z.
  DB lượt đã tự xoá sau khi chạy.
- Cây GT6 `76d1f94d1b413f6e9b0ced382215ed2155d31808`; cây GT5 (bộ tìm mã `maMoi`, `tapPhanKhu`, `gatSo`) `f254efa776c265fbc147b2cfe4b4e516f8f8a05c`.
- Trên bản chép, công tắc của GT5 chưa bật: các tin S03 đang mang khoá gom cũ. Số mục A là trạng thái trước GT5. Lượt đo AC-8 đo lại số nền
  với GT5 bật, GT6 tắt, bằng cùng lệnh.
- Bản JSON gốc nằm ở M5: `~/.local/share/onehub/cham/nhe/gt6-phu-ca.json`.

## 1. Tin S03 đang sống theo lớp mã

Một tin mang được nhiều mã, nên các lớp cộng lại lớn hơn tổng.

| Ô | Số tin | Ai đọc đầu ra này phía sau |
|---|---:|---|
| Tin S03 đang sống | 13.825 | mọi bên đọc `sale_offers` |
| Không có người | 6 | — (không vào khoá cùng người) |
| Không mã | 5.106 | ngoài phạm vi (khoá GT5 giữ giá) |
| Mã lớp `toa` (chỉ toà) | 6.000 | ngoài phạm vi (không phải mã căn) |
| Mã lớp `toa-truc` (toà + trục) | 731 | luật trục cộng diện tích (Hỏi-2) |
| Mã lớp `toa-can` (toà + căn có dấu tách) | 2.050 | khoá bỏ giá |
| Mã lớp `toa-so-dai` (toà và căn viết liền) | 639 | khoá bỏ giá |
| Mã lớp `toa-hoac-ma-tin` (2–3 chữ, 4–6 số) | 670 | khoá bỏ giá nếu Hỏi-1 nhận |
| Mã lớp `ma-tin` (mã tin môi giới) | 20 | khoá bỏ giá nếu Hỏi-1 nhận |
| Đủ bốn trường (số phòng, diện tích, phân khu, mã) | 761 | tầng hai GT5, nơi GT6 bỏ giá |

## 2. Mục A — cùng người, cùng loại, cùng mã căn đầy đủ, từ hai tin trở lên

602 cặp (người, loại, mã), với mã thuộc bốn lớp `toa-can`, `toa-so-dai`, `toa-hoac-ma-tin`, `ma-tin`.

| Lớp mã | Số cặp |
|---|---:|
| `toa-can` | 397 |
| `toa-so-dai` | 151 |
| `toa-hoac-ma-tin` | 52 |
| `ma-tin` | 2 |

| Số tin của cặp | Số cặp |
|---|---:|
| 2 | 391 |
| 3 | 100 |
| 4 trở lên | 111 |

Các tin khác nhau ở đâu. Hai tin cùng thiếu một trường được tính là bằng nhau ở trường ấy.

| Khác nhau ở | Số cặp | Ai đọc đầu ra này phía sau |
|---|---:|---|
| Chỉ giá | 165 | đích GT6: gộp thành một tin, giá cũ vào lịch sử (AC-8 đo) |
| Giá + số phòng | 77 | giữ hai tin, lệnh AC-8 in lý do |
| Giá + tập mã | 54 | giữ hai tin, in lý do |
| Giá + số phòng + tập mã | 82 | giữ hai tin, in lý do |
| Giá + diện tích + số phòng | 49 | giữ hai tin, in lý do |
| Giá + diện tích | 27 | giữ hai tin, in lý do |
| Giá + số phòng + phân khu + tập mã | 23 | giữ hai tin, in lý do |
| Giá + diện tích + số phòng + tập mã | 19 | giữ hai tin, in lý do |
| Giá + diện tích + tập mã | 13 | giữ hai tin, in lý do |
| Các tổ hợp có giá còn lại, đều có phân khu (mỗi tổ hợp 3–7 cặp) | 36 | giữ hai tin, in lý do |
| Không khác giá, khác trường khác | 52 | GT5 xử, không thuộc GT6 |
| Không khác gì | 5 | GT5 tầng hai gộp khi đủ bốn trường |

Trong 165 cặp chỉ khác giá: 123 giảm giá, 34 tăng giá, 8 lên rồi xuống.

Khoảng cách giữa hai tin liền nhau của một cặp, tính theo ngày thấy đầu: trung vị 6 ngày, phân vị 90 là 25,1 ngày, trên 1.061 khoảng.

Audit 09–10/11 đếm 47 ca trên một mẫu. Bản chép 13/12 đếm toàn bộ được 165 cặp chỉ khác giá. Thước của ô cơ hội đổi từ «47 về 0»
thành «số nền đo bằng cùng lệnh về 0». Lệnh AC-8 đo số nền với GT6 tắt, rồi đo lại với GT6 bật.

Lần đếm thứ hai (DB lượt `oneinvest_suite_gt6dem_48314`, cùng bản chép, cây GT6 `4540b1d67077fdcea6c439d8587cdc82e18f26a0`, 05:12:53Z,
mọi khoá cũ trùng số lần một) tách 165 cặp chỉ khác giá theo trường có ở mọi tin của cặp:

| Độ đủ trường | Số cặp | Ai đọc đầu ra này phía sau |
|---|---:|---|
| Đủ số phòng, diện tích, phân khu | 15 | gộp theo mọi lối của Hỏi-5 |
| Có số phòng và diện tích, thiếu phân khu | 60 | gộp nếu Hỏi-5 chọn khuyến nghị hay lối «đòi số phòng, diện tích» |
| Thiếu số phòng hay diện tích | 90 | gộp nếu Hỏi-5 chọn khuyến nghị |
| Thiếu cả hai | 0 | — |

## 3. Mục B — cùng mã căn đầy đủ, khác người

412 cặp (loại, mã) có từ hai người rao. Hai môi giới cùng căn vẫn là hai tin (mục 41 Q1). GT6 không đổi chúng, khoá luôn có người.

## 4. Mục C — ngoài phạm vi gộp, đếm để biết cỡ

| Ô | Số cặp | Ai đọc đầu ra này phía sau |
|---|---:|---|
| Cùng người, cùng trục, cùng diện tích, khác giá | 110 | luật trục cộng diện tích (Hỏi-2): chỉ gộp khi cùng tầng |
| Cùng người, cùng loại, số phòng, diện tích, phân khu, không mã căn đầy đủ, khác giá | 483 | ngoài phạm vi theo câu giao, khoá GT5 giữ giá |

## 5. Hàm phân lớp mã

`lopMa` trong probe:

- đuôi `XX` và số → `toa-truc`
- đuôi dấu tách và số → `toa-can`
- từ 2 chữ và từ 4 số: có tối đa 3 chữ → `toa-hoac-ma-tin`, còn lại → `ma-tin`
- từ 3 số → `toa-so-dai`
- còn lại → `toa`

Bộ tìm mã là `maMoi` của GT5.
