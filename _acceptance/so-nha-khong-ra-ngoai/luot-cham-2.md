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

## Vì sao lần quét trước không bắt được

Hàm và bộ dò cùng nhận ra số nhà bằng danh sách chữ đứng trước nó, và hai danh sách gần trùng nhau. Chữ không có trong danh sách («Biệt thự 45 Lê Lợi»)
thì hàm để lọt và bộ dò im. Quét thêm dạng chỉ làm danh sách dài ra, không đổi được điều ấy.

## Cách sửa

1. **Che tên trước.** Tên đường mang số («Đường số 7», «3 Tháng 2», «30/4», «Huyện Trân Công Chúa») được thay bằng từ giả trước mọi phép cắt, rồi trả về ở cuối.
2. **Đảo mặc định.** Sau mọi luật, chữ số còn lại phải thuộc tên đường, đơn vị hành chính, số đo, hay số cuối tên; không thuộc loại nào thì bỏ. Chữ lạ đứng
   trước số không còn làm lọt số nhà.
3. **Phép đo không dựa vào danh sách tên.** E7 thêm bất biến: đầu ra là đầu vào bỏ bớt, không thêm chữ, không đảo chỗ, không mất chữ, đúng loại ngõ hay hẻm.
   Trên 218.463 tin chỉ 2 tin trái. Bộ dò «còn lộ» bắt mọi số từ hai chữ số kẹp giữa hai tên, trừ các chữ chỉ đường và đơn vị đã nêu tên.
4. **Bộ sinh ô có đáp án biết trước** (`data-api/test/sinh-o-dia-chi.ts`): 45 tên đường × 28 cách ghi số × 31 chỗ đứng × 3 kiểu gõ, 111.468 ô, dùng chung cho test
   thuần và E7. Bản của lượt 2 sai 16.692 ô; bản này sai 0. Bỏ 1.904 ô mỗi kiểu gõ: 1.792 ô số trần ở cuối tên (giữ theo phạm vi) và 112 ô ngày đứng sau lời
   tả («Bán nhà 45 30/4», AC-1 chỉ coi ngày là tên khi là trọn phần tên của đoạn).

## Bảy lượt soát độc lập ngoài vòng chấm

| Lượt | Bản | Kết quả |
|---|---|---|
| Soát hàm | `a24d0ff3c` | 5 nhóm mức cao («chung cư số N», «Ng. 45», gõ không dấu, «35CL», số nhà trước khu phố hay ấp rồi mới tới tên đường), khoảng 40 dạng gõ khác. Đã sửa, 160 ô khoá vào test |
| Soát phép đo | `a24d0ff3c` | 2 lỗ mức cao: E7 không thấy mất tên khi trước tên có số nhà; bộ dò mù cùng chỗ với hàm. Đã sửa |
| Soát lại cả hai | `3969be2fb` | Không còn lỗi mức cao theo tin thật. 10 bản hàm hỏng vẫn qua được phép đo; sau khi thêm bất biến thì cả 13 bản hỏng của người soát đều đỏ |
| Soát phần sửa sau `3969be2fb` | `25a48731a` | Không có lỗi mức cao. Danh sách tên quận mới thêm làm lộ số nhà ở phố trùng tên quận («30/4 Cầu Giấy», «A45 Cầu Giấy»), 0 tin thật. Đã bỏ danh sách ấy, chỉ giữ cho «đường <ngày> <thành phố>»; đầu ra trên 25.357 ô thật không đổi ô nào |
| Soát phần sửa sau `25a48731a` | `6f1f4fdc1` | Không có lỗi mức cao. Một nhóm mức vừa, 0 tin thật: ô mở đầu bằng phường, tổ mà số đứng sau tên thì ra trống («Phường 5 Lê Lợi số 45») |

**Sau lượt thứ năm, quét theo thứ tự ghép thay vì theo chỗ đứng tự nghĩ.** `probes/hoan-vi.mts` ghép số nhà, tên đường và tối đa hai phần trong tổ, phường, khu phố, quận,
thành phố, tỉnh, «mặt tiền» theo mọi thứ tự, ba kiểu ngăn cách. `6f1f4fdc1` sai 13.355 trên 59.724 ô, ba phần tư là ra trống. Gốc: luật cũ trả trống mỗi khi không chắc phần
còn lại là tên đường. Nay chỉ trả trống khi phần còn lại toàn là đơn vị hành chính hay tên tỉnh, thành. Bộ sinh của test thêm năm chỗ đứng (111.468 ô, 0 sai).
Còn 1.264 ô sai trong phép quét thứ tự (đo sau lượt soát thứ sáu); đếm trên 25.357 ô thật ngày 24/12 không ô nào thuộc các dạng ấy: số trần sau tên thành phố hay sau phường («Lê Lợi Tổ 5 Vũng Tàu 871»), mã đường kẹp giữa hai dấu
gạch cạnh số nhà («số 871 - D2»), và «đường 30/4 Mặt tiền 871». Đầu ra trên tin thật đổi 11 tin: tám tin từ trống thành có tên khu, hai tin bỏ mã căn, một tin đổi chỗ chữ hẻm.

**Lượt soát thứ sáu (`0f9029c88`): không có lỗi mức cao theo tin thật, nhưng có một lỗi treo.** Biểu thức mới bỏ số nhà sau ngày chạy theo hàm mũ với chuỗi gõ lặp «số nhà số nhà …»: ô
171 ký tự mất 33 giây. Ô đường là chữ người đăng tự gõ, nên một tin cố ý là đủ làm nghẽn. Đã sửa. Test thêm phép đo tốc độ với chuỗi lặp ghép từ hai tiếng, mỗi chuỗi phải dưới 1 giây. Cùng lượt sửa «Lê Lợi 45 - 47/2» (lộ 45), «Đường số 10 - 12» (mất vế
sau), «- 12m», phố một tiếng sau phường («Phường 5 Láng số 45»). Đầu ra trên 25.357 ô thật không đổi ô nào.

**Lượt soát thứ bảy (`d6fd6766e`): còn một lỗi treo cùng gốc ở biểu thức xử lý ngoặc** («Lê Lợi (số nhà số nhà …», 149 ký tự mất 4,6 giây), có từ `3969be2fb`; phép đo tốc độ của tôi không có chuỗi mở ngoặc
nên không thấy. Đã bỏ «số nhà», «nhà số» khỏi danh sách lặp và thêm phần đầu «Lê Lợi (» vào test (2.304 chuỗi). Người soát dò trên bản đã sửa khoảng 1,9 triệu chuỗi dưới 400 ký tự, cả ở hàm lẫn ở từng biểu thức có tên:
chậm nhất 17 ms. Đầu ra trên 25.357 ô thật không đổi.

Ca hiếm khai để lại, đều 0 tin thật: số trần hai chữ số sau tên có số và dấu gạch giữ nguyên («Đường số 9 - 45»); «CMT8 - 45/6» ra trống; «Phường 5 - 45 - 47 - Lê Lợi» mất số phường;
mã đường đứng sau khu phố bị coi là mã nhà («KP3 TA28 Thới An»); «Đường 30/4 45 Lê Lợi» ra «Đường 45 Lê Lợi».

Bộ dò cũng chặt hơn từ `6f1f4fdc1` (thấy thêm mã nhà đứng đầu), nên đếm 13 tin API và 5 tin trang tin thay vì 12 và 4, trên cùng đầu ra. Tin thêm vào có dạng «G•• ( đường Số •B)».

**Để lại, đã biết:** «Đường 84 Cao Lỗ» và 61 tin cùng dạng giữ số vì không phân
được với «Đường 28 Bình Phú»; phép «khoá khác không đổi» của E4 so bản mới với chính bản mới, phần ấy dựa vào bộ test sẵn có ở E10.

## Tin còn sót, và vì sao chấp nhận

Ở `25a48731a` bộ dò đếm 12 tin ở API và 4 tin ở trang tin (bản kéo về 24/12; trần 30 mỗi mặt). Số thay đổi theo ngày, lượt chấm đo lại.

| Dạng còn lại | API | Trang tin | Vì sao |
|---|---|---|---|
| Bộ dò báo nhầm: tên đường gõ lỗi («đg sô 12 bình phú»), ngày («đường 3/2 - cư xá Lữ Gia»), bề rộng, khoảng cách, số lầu, «1 xẹt» | 11 | 3 | không phải số nhà; để bộ dò chặt hơn là nới nó |
| Số dính liền chữ, gõ lỗi («Ngõ 4Tỷ Hữu Hoà») | 1 | 1 | luật tách chung sẽ cắt nhầm «12Bis», «10m5» |

Người soát cuối đếm tay ở `3969be2fb`: 19 tin API và 8 tin trang tin còn lộ (12 tin «Đường NN <tên người>», 6 tin mã lô, 1 tin dính chữ), và 25 tin API mất
số của tên. Sau đó đã sửa thêm 5 tin.

Ngoài bộ dò, lần đọc ngược thấy khoảng 17 tin API có thể còn số nhà, kiểu «Đường 84 Cao Lỗ», «Đường 35A Trịnh Quang Nghị». Giữ, vì cùng dạng
với «Đường 22 Linh Đông», «Đường 46 Tân Thới Hiệp 29» là tên thật; bỏ thì hỏng nhiều tên hơn số nhà bỏ được. Ngược lại, «Đường <ba chữ số
trở lên> <tên>» được coi là số nhà, nên vài tên thật như «Đường 769 Lộc An», «Đường 265 Hiệp Phú» mất số (2 tin).

«Kênh 19/5B» ra «Kênh» và «Gần Đường 29/3» ra «Gần Đường»: 19/5B và 29/3 không có trong danh sách ngày đã duyệt ở AC-2 (4 tin).
