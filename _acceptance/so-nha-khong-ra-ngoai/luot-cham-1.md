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

## Quét cả lớp trước lượt 2

Ba cách, vì cách đầu chỉ thấy dạng mình nghĩ ra.

1. **Ma trận dạng × chỗ đứng.** 30 dạng × 20 chỗ = 600 ô ở test (`ten-duong.test.ts`); 29 × 20 = 580 ô cộng 11 ca riêng cấy vào bộ dò
   (`probes/so-that.mts`). Lần đếm đầu (520 ô): hàm còn lộ 125, bộ dò mù 120. Sau khi sửa, cả hai chỉ còn 12 ô, đúng dạng đã khai giữ ở phạm
   vi (số trần cuối tên, «Lê Lợi 45», cùng dạng với «An Thượng 2»). Bộ dò mù ô nào ngoài 12 ô ấy thì E7 đỏ.
2. **Người soát độc lập**, chạy hàm ở `fcee62dc3` trên 25.357 ô khác nhau của dữ liệu thật rồi đọc đầu ra, đối chiếu cả hàm lẫn bộ dò. Tìm ra khoảng 73 tin API và 37 tin
   trang tin còn lộ mà bộ dò không thấy (kiệt viết tắt «K664 …», «Lô đất …», số sau chữ mô tả như «Mặt tiền 262 …», chữ hẻm gõ sai), và
   khoảng 38 tin bị cắt nhầm tên («Cây Số 9», «Đường 100 Bình Thới»). Đã sửa ở hàm, khoá ở test, dạy cho bộ dò.
3. **Đọc ngược:** in mọi chữ số còn lại ở đầu ra mà không thuộc họ tên đường nào đã biết: 572 dạng, 1.287 tin API. Đọc hết; gần như toàn bộ
   là tên đường thật («Đường Liên khu 4-5», «Đường 46 Tân Thới Hiệp 29»).

| Dạng số | Đầu | Đoạn riêng | Cuối | Trong ngoặc | Sau phường, tổ, ấp, khu phố, thôn | Cạnh tên có số | Trước «mặt tiền» |
|---|---|---|---|---|---|---|---|
| Số trần: 45, 45A, 45bis, 45-47 | bỏ | bỏ | **giữ** (phạm vi) | bỏ | bỏ | trước thì bỏ, sau thì **giữ** | bỏ |
| Gạch chéo: 45/6, 45/6/7B, K45/6, B12/3 | bỏ | bỏ | bỏ | bỏ | bỏ | bỏ | bỏ |
| Có chữ báo: số, số nhà, nhà số, SN, nhà | bỏ | bỏ | bỏ | bỏ | bỏ | bỏ | bỏ |
| Lô, lô đất, căn, căn hộ, block | bỏ | bỏ | bỏ | bỏ | bỏ | bỏ | bỏ |
| Ngõ, ngách, hẻm, kiệt, kể cả mã có chữ | bỏ số, giữ chữ | như trái | như trái | như trái | như trái | như trái | như trái |

## Tin còn sót, và vì sao chấp nhận

Bộ dò đếm 13 tin ở API và 2 tin ở trang tin (bản kéo về 24/12; trần 30 mỗi mặt). Số thay đổi theo ngày, lượt chấm đo lại.

| Dạng còn lại | API | Trang tin | Vì sao |
|---|---|---|---|
| Bộ dò báo nhầm: ngày là tên đường («đường 3/2 - cư xá Lữ Gia»), bề rộng, số lầu, «1 xẹt» | 6 | 1 | không phải số nhà; để bộ dò chặt hơn là nới nó |
| Số dính liền chữ, gõ lỗi («ngõ 199hô», «Ngõ 4Tỷ Hữu Hoà», «99/2long …», «?48 Lqd») | 4 | 1 | mỗi ô một kiểu gõ; luật tách chung sẽ cắt nhầm «12Bis», «10m5» |
| Mã trong câu tả («814b-», «C5-2/25», «( 1/ Liên Ấp 2-6)») | 3 | 0 | không phân biệt được với mã khu |

Ngoài bộ dò, lần đọc ngược thấy khoảng 17 tin API có thể còn số nhà, kiểu «Đường 84 Cao Lỗ», «Đường 35A Trịnh Quang Nghị». Giữ, vì cùng dạng
với «Đường 22 Linh Đông», «Đường 46 Tân Thới Hiệp 29» là tên thật; bỏ thì hỏng nhiều tên hơn số nhà bỏ được. Ngược lại, «Đường <ba chữ số
trở lên> <tên>» được coi là số nhà, nên vài tên thật như «Đường 769 Lộc An», «Đường 265 Hiệp Phú» mất số (2 tin).

«Kênh 19/5B» ra «Kênh» và «Gần Đường 29/3» ra «Gần Đường»: 19/5B và 29/3 không có trong danh sách ngày đã duyệt ở AC-2 (4 tin).

## Việc tồn, không thuộc hàng này

`DO3-AC-7 khối Làm giàu: mỗi đường một hàng, …` (`app/tests/do-lam-giau.test.tsx:163`) đỏ một lần trong lượt chạy trọn `app_ui` trên M5, lượt khởi 23:55
ngày 23/12 và xong 00:18 ngày 24/12: «tiền đề: dựng thử có một lần người ghi đè». Chạy riêng lúc 00:18 thì xanh. Ca ghi thử theo ngày hiện tại nên
nghi do ngày đổi giữa lượt, chưa chứng minh. Không sửa ở đây.
