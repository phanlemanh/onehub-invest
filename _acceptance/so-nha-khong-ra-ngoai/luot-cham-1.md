# Lượt chấm 1 — dừng giữa chừng, tính là một vòng S4 (giám sát phán 24/12)

Khởi 00:23, dừng khoảng 00:28 ngày 24/12 (giờ VN), trên commit `e45b06787cff62b2b59a104020e17415c65c83e0`. Còn hai vòng.

**Vì sao dừng.** Hai lượt soát độc lập của chính lượt chấm cùng nêu hai lỗi mức cao; thử lại trên hàm thì đúng:

1. Đoạn mở đầu bằng phường, xã, tổ, ấp, khu phố được trả nguyên, nên số nhà, số ngõ phía sau vẫn ra ngoài («Ấp 2 số 45 Lê Lợi»). Trái AC-1, AC-3.
2. Bộ dò của E7 bỏ qua đúng những đoạn ấy, nên con số «còn lộ» không đếm chúng. Trái AC-7.

**Đã có lúc dừng.** E1, E2, E3, E6, E8, E11 đạt; E9 đạt cả bốn khung; bước đối chứng chạy xong, lệnh của E10 vượt trần 180 giây. Chưa có:
E4, E5, E7, E10, bảy trong chín bộ test. Không kết quả nào được mang sang lượt 2.

**Mức vừa và thấp, đã sửa cùng lượt:** tên đường mất khi đứng sau phường, tổ («Phường 5, 45 Lê Lợi»); ngày đi cùng số nhà («Đường 30/4 45/6»);
số trước «mặt tiền», «cũ», «mới»; mã hẻm có chữ («Hẻm C7D …»); số trong ngoặc; bốn phép kiểm chưa có đối chứng biết đỏ; bảy trong mười ngày của AC-2
chưa có ô thử. **Để lại cho Cổng Bằng chứng:** nhật ký thay đổi công khai của API chưa ghi (`ap.md`).

## Quét trước lượt 2

Ma trận 30 dạng số × 20 chỗ đứng, một người soát độc lập trên 25.357 ô thật, và một lần đọc ngược mọi chữ số còn lại ở đầu ra. Người soát tìm ra
khoảng 73 tin API và 37 tin trang tin còn lộ mà bộ dò không thấy (kiệt viết tắt «K664 …», «Lô đất …», số sau chữ mô tả, chữ hẻm gõ sai), và khoảng
38 tin bị cắt nhầm tên («Cây Số 9», «Đường 100 Bình Thới»). Đã sửa cả hai phía. Lần quét này chưa đủ: xem `luot-cham-2.md`.

## Việc tồn, không thuộc hàng này

`DO3-AC-7 khối Làm giàu: mỗi đường một hàng, …` (`app/tests/do-lam-giau.test.tsx:163`) đỏ một lần trong lượt chạy trọn `app_ui` trên M5, lượt khởi 23:55
ngày 23/12 và xong 00:18 ngày 24/12: «tiền đề: dựng thử có một lần người ghi đè». Chạy riêng lúc 00:18 thì xanh. Ca ghi thử theo ngày hiện tại nên
nghi do ngày đổi giữa lượt, chưa chứng minh. Không sửa ở đây.
