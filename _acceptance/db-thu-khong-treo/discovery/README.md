# Dựng lại lỗi treo khi tạo DB thử (04/12, Mac mini, máy chủ Postgres giả, không chạm :5433)

`may-chu.mjs` là máy chủ giả ở tiến trình riêng, trả lời lệch 0–6 ms. Bước dựng lược đồ thay bằng lệnh ngủ 0,6 giây. Mã `taoDbThu` là bản trên main.

| Ca (sáu DB) | Kết quả |
|---|---|
| goc: mở cùng lúc, execFileSync | 8/8 (node --test) và 3/3 (chạy thẳng) treo tới khi bị ngắt; lỗi ETIMEDOUT 127.0.0.1 + ECONNREFUSED ::1 |
| goc, máy chủ ghi 127.0.0.1 thay localhost | 3/3 xanh |
| settled: mở cùng lúc, chờ hết rồi mới ném | 2/3 vẫn lỗi ETIMEDOUT, nhưng 3/3 tự thoát |
| tuantu: mở lần lượt | 3/3 xanh |
| tuantuloi: lần lượt, cấy lỗi giữa chừng | 3/3 đỏ và tự thoát |
| goc với bước dựng lược đồ không chặn (execFile) | 6/6 xanh |

Ba DB cùng lúc, máy chủ trả lời đều: 3/3 xanh — lỗi phụ thuộc nhịp. Chưa chạy trên Postgres thật, chưa chạy năm tệp thật.
