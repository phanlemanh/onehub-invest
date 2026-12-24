# HT98 dò xã cũ nhanh hơn — thiết kế

## 1. Vì sao chậm

`matchXaCuCoTienTo(text, biDanh)` ở `pipeline/lib/dvhc.mjs` đi qua từng tên trong danh sách, dựng một biểu thức «tiền tố + tên» rồi thử trên cả bài. Danh sách có tới 490 tên mỗi thị trường;
bài không có chữ «phường» hay «xã» nào vẫn trả đủ giá ấy. Hàm chạy ở mọi bài không nêu phường hiện hành.

## 2. Cách mới

1. Chuẩn hoá chữ như cũ (NFC, chữ thường).
2. Tìm mọi chỗ gọi đích danh: «phường, xã, thị trấn, p., x.» không đứng sau chữ hay số khác. Không có chỗ nào thì trả null ngay.
3. Ở mỗi chỗ, thử các độ dài có trong danh sách từ dài tới ngắn: lấy đúng chừng ấy ký tự rồi tra thẳng trong danh sách; sau tên không được là chữ hay số.
4. Độ dài đầu tiên có tên khớp là kết quả; hai xã khác nhau ở cùng độ dài thì trả null, như cũ.

Tên hàm, tham số, giá trị trả về không đổi; không lớp nhớ, không bảng, không gói mới. Bản nháp ở `_acceptance/do-xa-cu-nhanh/discovery/moi.mjs`.

## 3. Vì sao bằng nhau

Hàm cũ khớp tên T khi có một chỗ «tiền tố + khoảng trắng + T» mà trước tiền tố và sau T không phải chữ hay số. Hai chỗ gọi không chồng lên nhau và mỗi chỗ chỉ một tiền tố khớp, nên bước 2 thấy đủ mọi chỗ.
Tên trong danh sách đã cắt khoảng trắng hai đầu, nên tên luôn bắt đầu ngay sau khoảng trắng. Luật dài nhất và luật nhường giữ nguyên. Lập luận này không thay phép đo: AC-1, AC-2, AC-4 so trên dữ liệu thật.

## 4. Số đo ngày 25/12 trên M5

@@SO@@

## 5. Lối khác đã bỏ

- Nhớ sẵn biểu thức đã dựng: bớt phần dựng, nhưng mỗi bài vẫn thử vài trăm biểu thức.
- Gộp mọi tên thành một biểu thức: biểu thức chỉ trả một nhánh, phải viết lại luật dài nhất và luật nhường, khó chứng bằng nhau hơn.

## 6. Áp và lùi

Gộp là áp: lượt nạp 15 phút kế tiếp chạy mã mới. Không ghi DB, không migration, không cloud. Lùi bằng một commit hoàn lại. Vào main sau buổi áp GT17 tối 25/12.
