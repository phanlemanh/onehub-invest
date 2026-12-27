# HT98 dò xã cũ nhanh hơn — thiết kế

## 1. Vì sao chậm

`matchXaCuCoTienTo(text, biDanh)` ở `pipeline/lib/dvhc.mjs` đi qua từng tên trong danh sách, dựng một biểu thức «tiền tố + tên» rồi thử trên cả bài. Danh sách có tới 490 tên mỗi thị trường;
bài không có chữ «phường» hay «xã» nào vẫn trả đủ giá ấy. Hàm chạy ở mọi bài không nêu phường hiện hành.

## 2. Cách mới

1. Chuẩn hoá chữ như cũ (NFC, chữ thường).
2. Tìm mọi chỗ gọi đích danh: «phường, xã, thị trấn, p., x.» không đứng sau chữ hay số khác. Không có chỗ nào thì trả null ngay.
3. Đi từ độ dài lớn nhất tới nhỏ nhất. Với mỗi độ dài, thử ở MỌI chỗ gọi: lấy đúng chừng ấy ký tự rồi tra thẳng trong danh sách; sau tên không được là chữ hay số (xét cả ký tự, không xét nửa ký tự).
4. Xong mọi chỗ ở độ dài ấy mới quyết: một xã thì trả xã đó, hai xã khác nhau thì null; chưa có thì sang độ dài kế. Nhờ vậy luật dài nhất và luật nhường áp trên cả bài như cũ, không phải «chỗ đầu tiên thắng».

Tên hàm, tham số, giá trị trả về không đổi; không lớp nhớ, không bảng, không gói mới. Bản nháp ở `_acceptance/do-xa-cu-nhanh/discovery/moi.mjs`.

## 3. Vì sao bằng nhau

Hàm cũ khớp tên T khi có một chỗ «tiền tố + khoảng trắng + T» mà trước tiền tố và sau T không phải chữ hay số. Hai chỗ gọi không chồng lên nhau và mỗi chỗ chỉ một tiền tố khớp, nên bước 2 thấy đủ mọi chỗ.
Tên trong danh sách đã cắt khoảng trắng hai đầu, nên tên luôn bắt đầu ngay sau khoảng trắng. Luật dài nhất và luật nhường giữ nguyên. Lập luận này không thay phép đo: AC-1, AC-2, AC-4 so trên dữ liệu thật.

## 4. Số đo ngày 25/12 trên M5

| | Hàm cũ | Hàm mới |
|---|---:|---:|
| Cả lượt dựng tin, hai lượt | 223,7 và 231,7 giây | 145,5 và 143,5 giây |
| Riêng hàm này | 80,7 và 84,5 giây | 0,3 và 0,3 giây |

Tải máy 3,2–5,6 trên 18 nhân. Nguồn: `discovery/do-2512.txt`. Riêng hàm chiếm khoảng 36% cả lượt. Số 104 giây ở hồ sơ PL22 đo bằng bộ ghi hồ sơ CPU khi máy bận hơn; số không có bộ ghi là khoảng 83.

| Phép so | Số cặp | Ra xã | Lệch |
|---|---:|---:|---:|
| Mọi lần gọi thật trong một lượt | 351.044 | 0 | 0 |
| Mọi chữ bài khác nhau × 34 thị trường | 7.648.028 | 170 | 0 |
| 8.572 tên xã cũ × 25 khuôn câu, gồm bài có hai và ba chỗ gọi | 214.300 | 134.128 | 0 |
| Tin S03 sau cả lượt, cũ so mới, hai lần | 19.665 | | 0 |
| Bài có phát biểu trường, hai lần | 259.941 | | 0 |

**Điều cần nói thẳng:** hôm nay không bài S03 nào được gắn khu vực qua tên xã cũ. Trong 351.044 lần gọi chỉ 152 lần chữ bài có tiền tố «phường, xã, thị trấn, p., x.», và không lần nào đứng trước một tên xã cũ dùng được (`discovery/vi-sao-2512.txt`). Vì vậy dữ liệu thật gần như chỉ chứng nửa «không ra xã»; nửa «ra đúng xã»
dựa vào phép thứ ba, nơi sáu bản cố ý làm hỏng đều bị bắt (số ở `discovery/moi-ten-2512.txt`). Luật giữ nguyên vì Mạnh đã duyệt ở PX1 (Hỏi-3) và danh bạ, nhóm mới có thể làm nó có ích.

## 5. Lối khác đã bỏ

- Nhớ sẵn biểu thức đã dựng: bớt phần dựng, nhưng mỗi bài vẫn thử vài trăm biểu thức.
- Bỏ hẳn bước dò tên xã cũ vì hôm nay nó không ra xã nào: đổi luật Mạnh đã duyệt, và mất tác dụng khi nhóm tỉnh khác vào.
- Gộp mọi tên thành một biểu thức: biểu thức chỉ trả một nhánh, phải viết lại luật dài nhất và luật nhường, khó chứng bằng nhau hơn.

## 6. Áp và lùi

Gộp là áp: lượt nạp 15 phút kế tiếp chạy mã mới. Không ghi DB, không migration, không cloud. Lùi bằng một commit hoàn lại. Vào main sau buổi áp GT17 tối 25/12.
