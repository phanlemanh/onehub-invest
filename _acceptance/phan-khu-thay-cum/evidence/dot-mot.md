# DA83 trả ra phân khu thay cụm: lượt kiểm đợt một

Chạy trên M5-1, sáng 24/12 (06:59 tới 07:22 giờ VN), nền commit `1be31273b`. Lệnh: `rang/dot-mot.sh`. Đây là lượt kiểm khi viết mã, chưa phải lượt chấm của hồ sơ.

| Phần | Kết quả | Thời gian |
|---|---|---|
| Bốn ca trang dự án và trang tin | 4 đạt, 0 đỏ | 43 giây |
| Cùng bốn ca, hai tệp mã cũ của `main` | 4 đỏ, in «Phân khu: S1, chờ Phân khu: The Sapphire» | 30 giây |
| Bản build app (`next build`) | đạt | 45 giây |
| Test pipeline nửa a | 1.076 đạt, 0 đỏ, 21 bỏ qua | 858 giây |
| Test pipeline nửa b | 1.178 đạt, 0 đỏ, 2 bỏ qua | 250 giây |

Ba lượt mới ra bảng trên:

1. Lượt một: hai nửa pipeline xanh. Ca chiều đỏ của trang dự án sai kỳ vọng (24, thật là 23). Build không chạy được vì `node_modules` là symlink.
2. Lượt hai: bốn ca trang xanh sau khi sửa kỳ vọng (sửa test, không sửa mã sản phẩm). Build đỏ vì bản trích thiếu thư mục ngoài `app/`.
3. Lượt ba, chỉ build, trên bản trích trọn kho với `node_modules` thật: đạt. Tải máy lúc khởi 9,34, trên ngưỡng 9 của lệ khởi động.

Vì sao 23 chứ không phải 24: danh bạ có 24 nút phân khu ở Vinhomes Grand Park, nhưng cụm «S10» trùng dạng mã nguồn `S0x` nên bộ lọc chữ sẵn có của trang dự án đã giấu nó. Đích 11 tên không đổi. Hợp đồng và phép đo E4 còn ghi 24 cho chiều đỏ của trang.

Chưa chạy: nửa `pipeline_that` (dữ liệu thật), phần sổ dự án và API (chờ PB42).
