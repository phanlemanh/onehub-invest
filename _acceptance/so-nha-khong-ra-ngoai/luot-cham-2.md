# Lượt chấm 2 — dừng giữa chừng, tính là một vòng S4

Khởi 00:48, dừng 00:53 ngày 24/12 (giờ VN), trên commit `5ef0322ddc2db77238cc4be40fc8e5bd5c59698b`. Còn một vòng.

**Vì sao dừng.** Lượt soát của chính lượt chấm nêu hai lỗi mức cao; thử lại trên hàm thì đúng, nên phán quyết đã rõ là trả lại:

1. «Số N» đứng giữa đoạn vẫn ra ngoài: «Lê Lợi số 45 Phường 5», «Mặt tiền số 45 Lê Lợi». Trái AC-1.
2. Tên đường là ngày mà sau nó có số nhà trần thì mất tên, giữ số: «Đường 30/4 45» ra «Đường 45». Trái AC-1, AC-2.

**Đã có lúc dừng.** E1, E2, E3, E6, E8, E11 đạt; E9 đạt cả bốn khung; đối chứng chạy xong, lệnh của E10 vượt trần 180 giây. Chưa có: E4, E5, E7, E10,
bảy trong chín bộ test. Không mang gì sang lượt 3.

**Mức vừa và thấp, đã sửa cùng lượt:** phố «Huyện Trân Công Chúa» bị coi là tên huyện; số nhà mở đầu bằng chữ («Số nhà A45»); «Hẻm 3 Tháng 2» mất số 3;
«45 Thang Long» gõ không dấu; bộ dò không thấy «mặt tiền số N»; phép «mất phần tên mang số» bỏ sót họ địa danh và năm ngày; ma trận không xét chữ hẻm còn
đứng trước tên. **Để lại cho Cổng Bằng chứng:** nhật ký thay đổi của API (`ap.md`); dòng ROADMAP §3 mục 81 còn ghi chưa hỏi mức bỏ số nhà (ngoài danh sách
tệp của AC-10).

## Gốc của hai lần trả lại, và cách sửa

Hàm cũ bỏ số trước rồi mới đoán chỗ nào là tên đường, nên mỗi chỗ đứng cần một luật riêng và luôn có chỗ bị quên. Nay hàm che tên đường mang số trước
(«Đường số 7», «3 Tháng 2», «30/4», «Huyện Trân Công Chúa»), rồi bỏ số nhà bằng cùng một bộ luật ở mọi chỗ, cuối cùng trả tên về. Trên 25.357 ô thật,
đổi thứ tự như vậy chỉ làm 5 tin ra khác.

**Bộ sinh ô có đáp án biết trước** (`data-api/test/sinh-o-dia-chi.ts`): 45 tên đường (đủ mười hai họ của AC-2) × 28 cách ghi số × 26 chỗ đứng × 3 kiểu gõ,
94.728 ô (bỏ các tổ hợp ngoài phạm vi). Bản của lượt 2 sai 16.692 ô; bản này sai 0. Cùng bộ sinh ấy cấy vào bộ dò của E7: bộ dò thấy 31.590 trên 31.590 ô, và thấy mất số ở 36
trên 36 mẫu tên. Bộ dò mù một ô, hay hàm sai một ô, thì E1 hoặc E7 đỏ.

| Cách ghi số | Mọi chỗ đứng: đầu, giữa, cuối, đoạn riêng, trong ngoặc, sau phường, tổ, ấp, thôn, mặt tiền, đối diện |
|---|---|
| Số trần: 45, 45A, 45bis, 45-47 | bỏ; riêng ở **cuối tên** thì giữ theo phạm vi («Lê Lợi 45» cùng dạng «An Thượng 2») |
| Có gạch chéo: 45/6, K45/6, B12/3 | bỏ |
| Có chữ báo: số, số nhà, nhà số, SN, kể cả «số A45» | bỏ |
| Lô, lô đất, căn, căn hộ, block | bỏ |
| Ngõ, ngách, hẻm, kiệt, kể cả mã có chữ | bỏ số, chữ đứng ngay trước tên |

## Tin còn sót, và vì sao chấp nhận

Bộ dò đếm 12 tin ở API và 2 tin ở trang tin (bản kéo về 24/12; trần 30 mỗi mặt). Số thay đổi theo ngày, lượt chấm đo lại.

| Dạng còn lại | API | Trang tin | Vì sao |
|---|---|---|---|
| Bộ dò báo nhầm: ngày là tên đường («đường 3/2 - cư xá Lữ Gia»), bề rộng, số lầu, «1 xẹt» | 6 | 1 | không phải số nhà; để bộ dò chặt hơn là nới nó |
| Số dính liền chữ, gõ lỗi («ngõ 199hô», «Ngõ 4Tỷ Hữu Hoà», «99/2long …», «?48 Lqd») | 4 | 1 | mỗi ô một kiểu gõ; luật tách chung sẽ cắt nhầm «12Bis», «10m5» |
| Mã trong câu tả («814b-», «( 1/ Liên Ấp 2-6)») | 2 | 0 | không phân biệt được với mã khu |

Ngoài bộ dò, lần đọc ngược thấy khoảng 17 tin API có thể còn số nhà, kiểu «Đường 84 Cao Lỗ», «Đường 35A Trịnh Quang Nghị». Giữ, vì cùng dạng
với «Đường 22 Linh Đông», «Đường 46 Tân Thới Hiệp 29» là tên thật; bỏ thì hỏng nhiều tên hơn số nhà bỏ được. Ngược lại, «Đường <ba chữ số
trở lên> <tên>» được coi là số nhà, nên vài tên thật như «Đường 769 Lộc An», «Đường 265 Hiệp Phú» mất số (2 tin).

«Kênh 19/5B» ra «Kênh» và «Gần Đường 29/3» ra «Gần Đường»: 19/5B và 29/3 không có trong danh sách ngày đã duyệt ở AC-2 (4 tin).
