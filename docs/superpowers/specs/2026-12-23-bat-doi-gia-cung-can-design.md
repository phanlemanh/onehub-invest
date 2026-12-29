# GT17 — bật đổi giá cùng căn: thiết kế

Slug `bat-doi-gia-cung-can` · T3 · đứng trên GT6 (`doi-gia-cung-can`, PR 842). Hợp đồng: `_acceptance/bat-doi-gia-cung-can/contract.md`.

## 1. Vì sao có hàng này

GT6 gộp với công tắc tắt và migration 176 chưa áp, vì ba lỗi chỉ xảy ra khi bật. Đo 23/12 trên bản chép cho thấy thêm một lỗi chạy ngay khi gom hai tầng (GT5) bật: giá trên mét
vuông người rao viết bị thay bằng giá chia diện tích. Lỗi thứ hai của GT5: mỗi bài chỉ có ảnh thành một tin riêng, nên bài đăng lại cùng bộ ảnh đẻ tin lặp.
Hàng này sửa các lỗi ấy, làm đường bật có kiểm, rồi bật thật theo hai chặng.

## 2. Bảng phủ ca

Số đếm trên bản chép DB máy thu ở M5, bài mới nhất 20/12, 20.432 tin S03 sống khi bật gom hai tầng bằng mã có AC-10 (mã đang ở `main`: 30.091).

| Chiều | Ca | Số tin | Xử lý | Ai đọc phía sau |
|---|---|---|---|---|
| Giá trên mét vuông khi GT5 bật | giá và diện tích cùng một bài, bài có ghi giá/m² | 228 đổi sai | giữ số bài ghi | hạng giá, cổng Invest |
| | tin có thêm diện tích từ bài khác | 4 | tính lại | hạng giá, cổng Invest |
| | quá 1 tỷ/m² (diện tích đọc nhầm 1 m²) | 0 sau khi giữ số bài ghi; 2 ở mã GT6 | để trống | hạng giá, cổng Invest |
| Đổi giá cùng căn | cặp cùng người, cùng căn chỉ khác giá, gộp được | 329 | gộp, giá mới nhất là giá hiện hành | Căn giá tốt, `property_price_history` |
| | bài chỉ ghi giá/m² lệch giá đồng đang rao quá 2% | chưa đếm riêng | đứng thành tin riêng | Căn giá tốt |
| Bài chỉ có ảnh khi GT5 bật | đăng lại cùng bộ ảnh (cùng băm tệp hoặc cùng nhãn đọc) | 9.659 tin lặp | một tin mỗi nhãn đọc | số tin sống, trang tin |
| | ảnh khác, không trường nào lệch | 442 | giữ hai tin: trường do model đọc không đủ chứng cứ cùng căn | số tin sống |
| | ảnh khác, có trường lệch | 51 | hai tin | số tin sống |
| Hai người cùng rao một căn | dòng thừa trên Căn giá tốt | 213 trên 622 trước khi bật, 227 trên 655 sau chặng một | ngoài phạm vi, vì là việc của bậc Gắn căn | Căn giá tốt |
| Lịch sử giá | bài nạp muộn chen giữa chuỗi | 0 trên bản chép, vì nạp lại một lượt | đối soát dòng có khoá bài | bậc B5 |
| Tin thuê quá 5 triệu/m² | | 2 | ngoài phạm vi, vì chưa đủ căn cứ đặt trần riêng | hạng giá |

## 3. Cách làm

- **Giá trên mét vuông** (`dungGiaTin`): bài cho giá cũng là bài cho diện tích thì lấy số bài ghi; khác bài thì giá chia diện tích; quá trần thì trống.
- **Lịch sử giá** (`doiSoatLichSu`): dòng `price_change` có khoá bài là dữ liệu dẫn xuất. Mỗi lượt so với chuỗi dựng lại từ mọi bài của tin rồi thêm, sửa, rút. Dòng của trigger 059 không có
  khoá bài thì không đụng. Dòng mất khoá khi lùi 176 nhận ra được vì giờ ghi bằng đúng giờ đăng bài, còn trigger ghi giờ nạp; dòng ấy được trả khoá.
- **Tắt** (`donVetDoiGia`): lượt nạp thấy công tắc tắt thì xoá ba cột tín hiệu và dòng có khoá bài của S03. Lượt ấy chặn trigger 059, vì giá đổi do tin tách ra.
- **Bài chỉ ghi giá/m²** (`tinGiaM2Lech`): so giá quy đổi với giá đồng của bài liền trước; lệch quá 2% thì đứng riêng.
- **Bài chỉ có ảnh** (`xetBaiAnh`, `gomHaiTang`): bài mang `boAnh`, gồm trọn tập băm tệp xếp thứ tự cộng mã nhãn đã chọn. Khoá tầng một dùng nó thay cho mã bài. Chỉ so mã nhãn là không đủ: bộ đọc GT9 quy nhãn khi hai bài
  chung một tệp, nên hai căn chung một ảnh logo sẽ dồn làm một. Bài không có băm tệp, bài chữ rỗng khác vẫn đứng riêng và đứng ngoài mọi luật gom theo trường hay theo chữ, như GT5.
- **Lệnh bật** (`cong-tac-gom-tin.mjs`): đọc chữ ký của ba hồ sơ, trạng thái hai công tắc, 176, checkout chính (chỉ ở DB `oneinvest`), và khoá của lượt nạp trong cùng giao dịch với dòng ghi. Lượt nạp giữ khoá chung suốt giao
  dịch, lệnh bật xin khoá riêng.

## 4. Áp hai chặng

176 → bật gom hai tầng → một lượt nạp → kiểm → bật đổi giá → một lượt nạp → kiểm. Mỗi chặng có cách lùi riêng (`tat` rồi nạp lại), nên lệch ở chặng hai không phải lùi chặng một.

## 5. Lối đã loại

- Từ chối dòng công tắc gõ tay: phép đo đã ký của GT5 và GT6 dựng công tắc bằng dòng ấy. Lượt nạp chỉ cảnh báo.
- Suy giá đồng từ giá trên mét vuông: giá hiện sẽ là số người rao không viết (Hỏi-3).
- Gom bài ảnh theo trường model đọc: hai căn khác nhau cùng giá, cùng số phòng ngủ sẽ thành một tin, trái AC-8 của GT5.
- Giữ vết khi tắt: tắt không còn là đường lùi sạch (Hỏi-2).
