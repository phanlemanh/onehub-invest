# ZC42 S01 quét thêm giữa tuần — thiết kế

Hồ sơ: `_acceptance/s01-quet-them-giua-tuan/`. Hàng ZC42 trong `docs/plan/lo-trinh.json`.

## Đổi gì

`scripts/smoke-daily.sh` (phiên `s02`) và cách nhận lượt trong `scripts/chuan-dau-ra/ban-thu.mjs` (LL). launchd vẫn gọi tệp bọc 20:00 mỗi ngày.

1. Cổng nguồn chạy trước như cũ.
2. Hằng `GIUA_TUAN_TU` ghi ngày bắt đầu (`YYYY-MM-DD`; trống là tắt). `date +%u` bằng 3 và hôm nay từ ngày ấy trở đi thì là lượt giữa tuần.
3. Lượt giữa tuần: `sleep $((RANDOM % 1800))` đứng ngoài `job_step`, rồi gọi bộ thu danh sách với trần 15 trang. Bỏ hẳn `CONDUCT_WINDOW` và
   `CONDUCT_JITTER` khỏi môi trường (`env -u`) để dùng mặc định của bộ thu: 19–23 giờ, nghỉ 2–15 giây.
4. Số thẻ đọc từ đúng dòng `page 1: N cards`, lấy N. N bằng 0 thì bước thu trả mã khác 0, ở mọi ngày.
5. Lượt giữa tuần in số trang và số căn không trùng (N của dòng `done: N items`); dưới 15 trang thì cảnh báo; không có dòng trang 1 thì in dòng `skip:`
   của bộ thu và trả mã khác 0.
6. Mọi phép xét ở mục 4, 5 nằm TRONG hàm bước, để dòng `JOB STEP` mang mã hỏng; sổ lượt chạy chỉ đọc dòng ấy. Cả tệp có đúng một lời gọi
   `job_step smoke thu-br`, tham số của lượt đi bằng biến.
7. Biến đứng cạnh chữ tiếng Việt viết `${N}`: bash 3.2 với locale UTF-8 đọc `$N»` thành tên biến khác.
8. Sửa chú thích đầu tệp cho đúng hành vi mới.

`scripts/in-gio-tung-buoc.test.mjs` và `pipeline/scripts/cong-tac-that-v2.test.mjs` thêm đồng hồ giả, vì nay kết quả phụ thuộc ngày trong tuần; không có
nó thì ca thứ hai đỏ mọi thứ Tư. Đồng hồ giả chỉ trả lời `+%u` và `+%F`, còn lại chuyển cho `date` thật vì `job_step` cũng dùng. Ca mới ở
`scripts/s01-giua-tuan.test.mjs`. Probe `truoc-sau.mjs` của ZC36 đổi hai cảnh: «0 thẻ» và số thẻ in ra ở cảnh «lành».

Lượt dài nhất ước: 30 phút nghỉ cộng khoảng 4 phút quét, xong trước 20:40, còn trong cửa sổ giờ.

## Vì sao lối này

| Lối | Căn mới mỗi tuần (ước) | Trang thêm mỗi tuần | Kết luận |
|---|---|---|---|
| Nạp bản thử mỗi đêm | 0 về lâu dài | 0 | bỏ: chỉ làm số cập nhật sớm hơn |
| **Thứ Tư quét 15 trang** | 60–110 | 14 trang tìm kiếm | chọn |
| Thu chi tiết theo danh sách ID | 400–500 trong 2–3 tuần đầu | khoảng 4 lần số trang căn | để sau ba tuần đo |

Lịch riêng cho thứ Tư (plist mới) bị loại: thêm một tác vụ phải cài và canh, mà tệp bọc sẵn có đã chạy đúng giờ ấy.

## Số ước

Đếm từ bản thu trên đĩa ngày 29/12. Căn mới của năm lượt tuần gần nhất: 144, 87, 96, 69, 116. Không thu thêm thì tối 03/01 còn 849 căn.

| Bắt đầu | Sáng 04/01 | Sau ba, bốn tuần |
|---|---|---|
| Không đổi | 915–960 | khoảng 870–1.030 |
| 30/12 | 975–1.070 | từ khoảng 1.100 |
| 06/01 | 915–960 | từ khoảng 1.050; sáng 11/01 quanh 1.000 |

Cột cuối tính bằng cách coi mỗi lượt là một mẫu ngẫu nhiên từ kho căn của nguồn, lấy cỡ kho thấp nhất quan sát được (khoảng 1.330 căn) làm cận dưới. Bốn
lượt gần nhất ra ít căn mới hơn mô hình với cỡ kho giữa, nên chỉ tin cận dưới.

## Lệnh kiểm chuẩn đầu ra

Hôm nay lệnh kiểm coi mọi bản S01 nhiều hơn một trang là lượt tuần. Thử hàm thật với lịch có lượt thứ Tư, nó sai hai chỗ: thứ Tư lành xoá dấu hỏng của Chủ
nhật; và khi Chủ nhật trước không để lại bản nào thì Chủ nhật này hỏng cũng không có dấu.

Sửa: bản nhiều hơn một trang bắt đầu 20:00–20:59 thứ Tư giờ Việt Nam là loại riêng «giữa tuần», xét dấu hỏng theo dòng của nó, không tính vào lượt tuần. Đã
thử trên bản chép: cả hai chỗ đúng lại, dấu của Chủ nhật giống hệt lịch không có lượt thứ Tư. Thứ Tư hỏng dạng bản dở thì dấu mất sau lượt thử hôm sau; dạng 0
mục nhiều trang thì dấu còn tới thứ Tư lành kế.
