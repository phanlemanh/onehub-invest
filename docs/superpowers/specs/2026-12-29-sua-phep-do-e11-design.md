# BT36 sửa phép đo E11 — thiết kế

Hồ sơ: `_acceptance/sua-phep-do-e11/`. Hồ sơ bị sửa phép đo: `_acceptance/chuan-dau-ra-moi-dem/` (C2, Mạnh ký 27/12). Chỉ sửa tệp đo và tệp test, không
sửa mã sản phẩm.

## 1. Chuyện gì đang sai

E11 chứng rằng thêm bước C2 vào chuỗi 15 phút không đổi gì hai bước có sẵn (DO3 đo làm giàu, NK2 lượt thu nguồn kho). Nó chạy trên bản chép DB máy thu.

1. **E11 đỏ nhầm.** Nó đòi bản chép chưa có dòng `scorecard:chuan-dau-ra` nào. C2 ghi bảy dòng đầu lúc 11:09 ngày 29/12, nên mọi bản chép từ nay đều có.
2. **E11 bỏ lọt.** Nó so các dòng của hai bước cũ trước và sau khi chạy bản mới. Dòng đã có sẵn từ lượt bản cũ, nên bản mới thôi gọi hẳn một bước thì dòng
   vẫn y nguyên và E11 vẫn đạt. Đây là Ngoài-5 của C2.
3. **Ba ca test của C2 dựa vào hai dòng tạm.** Một ca đòi danh sách «đã biết» thật trong `muc-tieu.json` có đúng S02 và S09; hai ca nữa lấy chính hai dòng ấy
   làm dữ liệu thử. Hai dòng hết hạn 05/01/2027; gỡ chúng là ba ca đỏ, kéo theo E5.

## 2. Sửa gì

**`_acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs`** (chỉ chạy trên DB chép của riêng lượt; `chotDbThu` chặn mọi DB khác):

- **Chốt kỳ một lần.** Ngày (giờ VN) và tuần ISO chốt ở đầu lượt. Còn dưới 60 phút tới nửa đêm giờ VN thì không bắt đầu; ngày đổi giữa chừng thì dừng. Cả hai
  in «KHÔNG ĐO ĐƯỢC: lượt vắt qua nửa đêm, chạy lại» và thoát 2, không in HỎNG.
- **Dòng của C2.** Trước lượt chạy đầu, chỉ xoá dòng `scorecard:chuan-dau-ra` của ngày đang đo và in số dòng đã xoá. Dòng của ngày khác giữ nguyên, nên E11 đo đúng
  trạng thái thật từ 29/12: DB có dòng của nhiều ngày. Mọi mục đếm dòng của C2 chỉ xét ngày đang đo; cuối lượt, dòng của ngày khác phải trùng lúc đầu.
- **Dòng của hai bước cũ.** «Dòng của kỳ này» là `do3-thay-doi` của ngày đang đo, `do3-kiem-nguoc` của tuần đang đo, `kho-luot-thu` của ngày đang đo. Xoá chúng trước
  lượt bản cũ đầu tiên, để điểm nghỉ do chính bản cũ tính trên bản chép này: dòng theo tuần có sẵn do máy thu tính từ đầu tuần, tính lại hôm nay có thể ra số khác.
- **Phép «ghi lại»**, ngay sau điểm nghỉ. Mỗi lần: xoá dòng của kỳ này, chạy một bản, rồi so với điểm nghỉ. Dòng của kỳ trước không xoá, vì hai bước cũ đọc
  chúng để so với hôm qua và tuần trước.

| Bản chạy | Phải ra |
|---|---|
| bản hiện tại | mọi dòng trùng điểm nghỉ; mỗi tên kiểm trong ba tên có ít nhất một dòng |
| bản bỏ lời gọi NK2 | thiếu đúng `kho-luot-thu`, dòng `do3-*` vẫn trùng |
| bản bỏ lời gọi DO3 | thiếu đúng `do3-*`, dòng `kho-luot-thu` vẫn trùng |
| bản cũ (`1f98ef2bb`) | trùng điểm nghỉ, để các phép sau chạy từ đúng chỗ cũ |

Hai bản bỏ bước là cây chép ở thư mục tạm, thay đúng một lời gọi; không thay được đúng một chỗ thì phép đo dừng và đỏ.

Lối khác đã xét: đếm lời gọi từng bước thì nhẹ hơn (không thêm lượt chạy), nhưng bước vẫn được gọi mà thôi ghi thì lọt. Giá của phép «ghi lại» là thêm bốn lượt chạy
chuỗi ở mỗi lần đo E11.

**`scripts/chuan-dau-ra-moi-dem.test.mjs`**: ba ca AC-5 dùng danh sách mẫu khai trong test, hạn tính theo ngày giả lập. Thêm vế: với danh sách thật, dù còn hay hết
hai dòng, nguồn mất số vẫn đỏ. Số ca và tên ca không đổi.

**`_acceptance/so-gioi-han.tsv`**: các hàng của C2 nói về hai điều trên (`may-1`, `may-3`, `may-5`, `may-8`) thành `chet`, ghi người đóng là hồ sơ này.

## 3. Không đổi

Câu chữ mười tiêu chí và mười bốn phép đo của C2 (lệnh, kỳ vọng, vùng) giữ nguyên từng byte. Không sửa `muc-tieu.json`: gỡ hay gia hạn hai dòng là việc riêng.

## 4. Bảng phủ ca

| Chiều | Giá trị | Phép đo |
|---|---|---|
| Dòng C2 trên bản chép | không có · của ngày đang đo và ba ngày trước | E1 |
| Bản chạy trong chuỗi | hiện tại · bỏ NK2 · bỏ DO3 · bản cũ | E2 |
| Hai dòng «đã biết» trong tệp thật | còn cả hai · chỉ S02 · chỉ S09 · hết cả hai · còn mà quá hạn | E3 |
| Tệp nhánh đổi | trong danh sách cho phép · ngoài danh sách · nhánh của việc khác, sau khi gộp | E4 |

## 5. Máy và giờ

Chấm BT36 trên M5 bằng bản chép DB lấy sau 11:09 ngày 29/12. Ghim lại hồ sơ C2 chạy lại E1–E12, trong đó E12 đọc máy thu thật, nên cần khoá máy thu; ước 90 phút (năm
bộ kiểm 48 phút theo lượt 28/12, E11 khoảng 29 phút trên M5, còn lại vài phút). Tránh 11:00–11:15, lúc C2 ghi. Gộp xong không có gì phải áp lên máy thu.
