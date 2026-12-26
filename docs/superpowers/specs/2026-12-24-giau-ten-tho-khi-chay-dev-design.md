# HT94 giấu tên thô khi chạy dev: thiết kế

## Lỗi

App chạy `next dev` thì React gửi thêm dữ liệu gỡ lỗi xuống trình duyệt qua WebSocket `/_next/hmr`. Dữ liệu ấy gồm giá trị của mọi
promise được chờ trong lượt dựng trang, và props của mọi component máy chủ. Trang nào chờ câu đọc bảng tên nguồn thì tên thật đi theo,
dù trên màn chỉ hiện mã. Bản sản xuất không có kênh này.

Đo ngày 24/12 của BT6b: 2 trong 7 trang Ops có tên thô trong khung WebSocket.

## Hai đường rò

Thử trên app Next 16.4.6 nhỏ, tên giả, không DB. Có lọt tên thô qua WebSocket hay không:

| Cách viết | Không chặn | Tắt cờ `reactDebugChannel` của Next | Chặn ở `instrumentation.ts` |
|---|---|---|---|
| Chờ câu đọc bảng tên | có | sang HTML | không |
| Chờ câu đọc chữ thô (dòng log, tin rao) rồi mới che | có | sang HTML | không |
| Bọc kết quả trong đối tượng kín, câu đọc vẫn trả promise | có | sang HTML | không |
| Đọc bằng callback, trả đối tượng kín (khuôn BT6b) | không | không | không |
| Đưa tên hay chữ thô qua props của component máy chủ | có | sang HTML | có |
| Đưa qua props danh sách tên có thuộc tính tên không liệt kê được | không | chưa thử | không |

## Cách chọn

1. **Đường promise: chặn một chỗ.** Tệp mới `app/src/instrumentation.ts`, chỉ chạy ở bản phát triển. React theo dõi promise bằng một
   lời gọi `async_hooks.createHook`; tệp này đổi riêng lời gọi ấy thành lời gọi rỗng trước khi React được nạp. Đã thử trên app thật của
   kho: `src/instrumentation.ts` chạy đủ sớm và bắt đúng một lời gọi. Next báo tệp này dùng API của Node khi dịch cho Edge, nên phần
   chạy trên Node để ở tệp riêng, nạp có điều kiện.
2. **Danh sách tên qua props: giấu tên ngay trong danh sách.** Các trang Người đưa cả danh sách tên qua props của sáu component máy chủ, nên bước 1
   không đủ. `entriesFromRows` đặt `realName` thành thuộc tính không liệt kê được: bộ che đọc như cũ, React và `JSON.stringify` chỉ thấy mã.
3. **Chữ thô qua props: sửa đúng chỗ phép đo chỉ ra.** Lượt nào còn tên giả sau hai bước trên thì che chữ trước khi đưa vào props.

## Cách không chọn

- **Chỉ sửa `docSourceNameEntriesVoi` theo khuôn BT6b.** Bảng tên hết lọt, nhưng chữ thô của các câu đọc khác trên cùng trang vẫn lọt.
- **Sửa mọi câu đọc theo khuôn BT6b.** 58 tệp nạp `lib/db`; câu đọc viết sau này lại lọt.
- **Tắt cờ `reactDebugChannel`.** Dữ liệu gỡ lỗi chuyển sang nằm thẳng trong HTML, tệ hơn.
- **Chỉ dặn máy thu mở Ops bằng bản sản xuất.** Là cách tạm hiện nay; dựa vào người nhớ.

## Cái giá

- Ở bản phát triển, React DevTools mất phần «trang này đang chờ gì». Lỗi, nạp nóng và nội dung trang không đổi.
- Chỗ chặn dựa vào cách viết bên trong React của bản Next đang dùng. Nâng Next có thể làm nó trượt, nên có một ca trong bộ test app
  đọc chính tệp React đi kèm Next và đỏ khi không còn nhận ra.

## Phép đo

Cụm PostGIS dùng một lần, dữ liệu dựng với tên giả ở bảng tên, dòng log, chi tiết kiểm dữ liệu, tin rao và người bán. Mở 15 trang bằng 19 lượt trên
trình duyệt, gom HTML, lời đáp, gói mã, khung WebSocket và console, đếm số lượt có tên giả. Chỉ in tên lượt, cờ và số đếm.

Sau khi chặn, kênh không còn chở kết quả câu đọc, nên không thể đòi nó mang dữ liệu trang để chứng số 0 có nghĩa. Đối chứng vì thế nằm ở
bản mã trước vòng (`dd32358ba`), chạy trên cùng dữ liệu: ở bản ấy từng lượt phải lọt tên giả. Lượt nào không lọt mà không khai lý do
từ trước thì phép đo của lượt đó rỗng và cả lệnh trượt.
