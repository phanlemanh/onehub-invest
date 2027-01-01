# ZC24 thu đuôi S06 lấy địa chỉ nguồn từ cấu hình — thiết kế

Ngày 01/01/2027. Hồ sơ: `_acceptance/thu-duoi-s06-dia-chi-nguon-tu-cau-hinh/`.

## 1. Hiện trạng, đếm trên `main` 1150e1a86

Bộ thu đuôi S06 chạy 5 phút một nhịp trên máy thu. Mã của nó còn **một** chỗ ghi tên miền nguồn: địa chỉ mặc định trong `pipeline/collect-s06-duoi.mjs`.
Lịch chạy `scripts/thu-duoi-s06.sh`, tệp lịch trong `pipeline/cron/` và các tệp test của thu đuôi: 0 chỗ.

Cùng tên miền ấy còn ở chỗ khác trong kho, ngoài hàng này: `pipeline/collect-chotot.mjs` 2 chỗ (bộ quét hằng ngày), một tài liệu khảo sát 2 chỗ. Một máy chủ ảnh
của cùng nguồn còn ở hai tệp test của `app/` (mỗi tệp 1 chỗ) và bốn tệp bằng chứng cũ (6 chỗ). Lịch sử git cũng giữ các bản trước.

## 2. Đổi gì

1. Bộ thu đuôi đọc địa chỉ từ tệp `~/.config/onehub/s06-thu-duoi.env` trên máy thu: quyền 600, đúng một dòng `S06_DUOI_API=` địa chỉ https. Cùng khuôn với tệp của bộ
   thu số S06 đang chạy (`s06-thu-so.env`).
2. Mã không còn địa chỉ mặc định. Thứ tự kiểm: đối số, quyền thu, tệp cấu hình, rồi mới mở DB và gọi nguồn. Thiếu tệp hay tệp sai khuôn (kể cả địa chỉ https không
   phân tích được) thì bộ thu thoát 1; lời báo nêu đường dẫn tệp và lý do, không nêu giá trị.
3. Biến môi trường `S06_DUOI_API` vẫn thắng tệp như hôm nay, để ca thử trỏ vào máy chủ giả trên 127.0.0.1.
4. Việc đọc nằm trong `pipeline/collect-s06-duoi.mjs`, chỉ ở lối chạy thu. Lệnh `--bao-cao` và việc nạp mô-đun từ test không cần tệp này.

5. Lời lỗi của lần gọi mạng được thay địa chỉ và tên máy chủ bằng «S06» trước khi ghi nhật ký hay in ra. Hôm nay lời lỗi được chép nguyên.

Giữ nguyên: nhịp 5 phút, vùng, mục, tham số, thứ tự trang, trần lời gọi, luật dừng khi bị chặn, mã thoát cũ.

## 3. Lối khác đã bỏ

- Cho lịch chạy `scripts/thu-duoi-s06.sh` đọc tệp rồi truyền xuống, như bộ thu số: các bộ ca đã ký chạy lịch ấy trong thư mục nhà tạm không có tệp cấu hình, nên đều
  phải sửa; BT12 cũng đang sửa chính tệp ấy.
- Lấy địa chỉ từ sổ nguồn trong DB: BT12 đang bỏ việc khối thu hỏi thẳng bảng của đường ống.
- Thêm vào `.env` của kho: tệp ấy còn nhiều khoá khác và được chép sang mọi cây làm việc.

## 4. Tệp trùng và thứ tự gộp

| Việc | Tệp mã trùng với ZC24 |
|---|---|
| ZC43 S06 trang hỏng không mất cả mục | `pipeline/test-nua.json` (danh sách tệp test) |
| ZC40 S06 thu số hỏng phải báo | `pipeline/test-nua.json` |
| BT12 quyền thu qua hợp đồng đọc | `pipeline/collect-s06-duoi.mjs`, `pipeline/test-nua.json` |

Thứ tự: ZC43, ZC40, BT12, rồi ZC24. BT12 đổi khoảng trăm dòng trong bộ thu đuôi, kể cả chỗ lấy vùng; ca thử của ZC24 phải viết trên nền ấy nên
không viết mã trước khi BT12 gộp.

BT12 còn thêm một ca chạy bộ thu thật khi DB chết, không khai địa chỉ nguồn. Mã của ZC24 sẽ dừng ở bước cấu hình trước bước DB nên ca ấy đỏ. Cách rẻ nhất: BT12 thêm một
dòng `S06_DUOI_API` trỏ 127.0.0.1 vào môi trường của ca ấy trước khi chấm. Không kịp thì ZC24 phải sửa ca ấy và xin Mạnh, vì lúc đó nó đã là phép đo đã ký.

 BT12 chưa
gộp vào ngày 08/01 thì hỏi lại giám sát, vì hạn mốc là 14/01.

## 5. Đưa lên máy thu

Tệp cấu hình phải có **trước khi** mã mới về máy thu; thiếu nó thì mọi nhịp thu đuôi thoát 1.

1. Trước khi gộp: tạo tệp, lấy giá trị từ mã đang chạy bằng một lệnh không in giá trị ra màn; quyền 600.
2. Kiểm: đúng một dòng, đúng quyền, băm của giá trị bằng băm của địa chỉ trong mã đang chạy.
3. Gộp, kéo `main`.
4. Kiểm sau, người gộp tự đọc `pipeline/logs/thu-duoi-s06.log` ngay nhịp đầu: dòng «ket thuc» có `ma 0` và `loi 0`, không có «loi nguon»; rồi theo tới nhịp đầu có «tin moi»
   lớn hơn 0. Mã thoát 0 một mình không đủ: lỗi mạng và 404 cũng thoát 0. Cảnh báo chỉ kêu sau 6 nhịp hỏng liền, khoảng 30 phút.
5. Lùi: đặt lại tệp cấu hình cho đúng là cách nhanh nhất; không được thì hoàn lại commit gộp, mã cũ không đọc tệp ấy.

Không chạm DB, launchd, gateway.
