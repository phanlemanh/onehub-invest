# GT19 căn giá tốt không lặp căn — thiết kế

Ngày 26/12/2026. Hồ sơ `_acceptance/gia-tot-khong-lap-can/`. Số trong tài liệu đo lúc 23:00 ngày 26/12 trên DB máy thu, giao dịch chỉ đọc, sau khi GT17 đã bật.

## 1. Vấn đề

Tin và căn là hai thứ khác nhau (ROADMAP §3 mục 41 Q1): hai môi giới rao cùng một căn là hai tin. Màn Căn giá tốt hứa «mỗi căn một dòng», và làm đúng với tin S06 vì tin ấy đã nối nhà
ở `property_offers`. Tin S03 chưa nối nhà nào, nên mỗi tin thành một dòng.

| | 23/12, trước GT17 | 26/12, sau GT17 |
|---|---|---|
| Tin bán S03 trên Căn giá tốt | 622 | 718 |
| Dòng thừa theo luật đo 23/12 | 213 (34,2%) | 248 (34,5%) |
| Dòng thừa theo luật của hàng này | chưa đo | 175 (24,4%) |

Luật 23/12 rộng hơn (chữ giống từ 0,3 hoặc 0,5). Hàng này gom chặt hơn, đổi lại bớt được ít dòng hơn.

## 2. Luật gom

Xét từng cặp tin bán S03 mang nhãn giá tốt, cùng dự án (cả hai chưa có dự án thì cùng phường), cùng loại nhà, số phòng ngủ không khác, giá lệch ≤5%, diện tích lệch ≤3%.

1. **Loại** nếu trái nhau ở mã căn, toà, trục, tầng, phân khu, hướng nhà ghi trong chữ, hoặc mã hàng. Thiếu ở một bên không phải là trái.
2. **Nhận** nếu chung mã căn đầy đủ (bốn lớp `MA_DAY_DU` của GT6), chung mã hàng, hoặc chữ bài giống ≥0,8 (`doGiong`).
3. **Gom** cặp mạnh trước (mã, rồi chữ giống giảm dần). Hai nhóm chỉ nhập khi **mọi** cặp giữa chúng đều hợp ở bước 1 và ở loại nhà, phòng ngủ, giá, diện tích. Trên số đo 26/12: 0 cặp trái trong 94 nhóm.

**Mã hàng** là dạng một chữ và 5–6 số mà sàn môi giới gắn vào bài. 148/718 tin có, 48 mã, không tin nào mang hai mã, không mã nào giống ngày tháng, một mã nhiều nhất 9 tin. Mã này độc lập với chữ còn lại nên dùng để thử lại mức chữ giống:

| Chữ giống | Cặp không trái ở trường cũ | Khác mã hàng / so được | Trái hướng / so được |
|---|---|---|---|
| ≥0,8 | 234 | 0/146 | 0/225 |
| 0,7–0,8 | 55 | 0/19 | 0/48 |
| 0,5–0,7 | 105 | 1/20 | 6/95 |
| 0,3–0,5 | 115 | 7/28 | 0/106 |
| <0,3 | 5.823 | 337/340 | 1.938/3.838 |

## 3. Bảng phủ ca

Đơn vị là cặp trong 14.583 cặp cùng dự án (hoặc phường), loại nhà, phòng ngủ, giá ±5%, diện tích ±3%.

| Dấu | Cùng người, cùng giá | Cùng người, giá lệch ≤5% | Khác người, cùng giá | Khác người, giá lệch ≤5% | Xử lý | Ai đọc phía sau |
|---|---|---|---|---|---|---|
| Chung mã căn | 4 | 1 | 17 | 0 | một nhóm | danh sách, số đếm, sheet |
| Chung mã hàng | 42 | 46 | 81 | 36 | một nhóm | như trên |
| Chữ ≥0,8 | 9 | 15 | 56 | 5 | một nhóm | như trên |
| Chữ 0,5–0,8 | 10 | 21 | 56 | 23 | hai dòng | ngoài phạm vi: có cặp sai (Hỏi-1) |
| Chữ <0,5 | 89 | 290 | 735 | 2.646 | hai dòng | ngoài phạm vi: không đủ dấu |
| Trái một dấu loại | 10.401 cặp | | | | hai dòng, không ngoại lệ | như trên |

Dấu loại (một cặp có thể trái nhiều dấu): mã căn 7.984 · hướng 6.241 · toà 4.472 · mã hàng 1.530 · phân khu 265 · tầng 136 · trục 44.
Tin thiếu trường: trục 670 · tầng 664 · phân khu 612 · mã hàng 570 · toà 367 · hướng 200 · mã 108 · phòng ngủ 19 · dự án 6. Vì phần lớn tin không có trục và tầng, dấu loại không bắt hết hai căn
giống nhau trong một toà; đó là lý do mức chữ phải chặt và phải đọc tay (AC-4).

Kết quả: 94 nhóm, 269 tin. Cỡ nhóm 2: 47 · 3: 32 · 4: 8 · 5: 1 · 6: 4 · 9: 2. Một người rao: 12 nhóm; hai: 43; ba: 32; bốn: 7. 23 nhóm có chênh giá trong ngưỡng.

## 4. Các cách gom đã xét

| Cách | Dòng còn lại | Rủi ro gộp nhầm hai căn khác nhau | Chọn |
|---|---|---|---|
| Khoá «+N tin tương tự» của cổng Invest (người × dự án × PN × m²) | 377 | Rất cao: 1.166/1.672 cặp trái nhau ở ít nhất một trường | Không. Khoá ấy hứa «tương tự», không hứa cùng căn |
| Cùng giá, diện tích, phòng ngủ | 336 | Cao: chỉ ba con số tròn, nhóm lớn nhất 11 tin | Không |
| Chỉ mã căn đầy đủ | 706 | Thấp nhất, nhưng bỏ sót gần hết | Không |
| Mã căn hoặc mã hàng | 613 | Rất thấp | Là đường lùi nếu AC-4 không đạt |
| **Mã, hoặc chữ ≥0,8** | **543** | Thấp: đọc tay 40/40 đúng, 0/13 cặp trái trục; cận trên của mức sai khoảng 9–12% | **Đề xuất** |
| Mã, hoặc chữ ≥0,7 | 524 | 1/17 cặp trái trục | Không |
| Mã, hoặc chữ ≥0,5 | 488 | 8/35 cặp trái trục, tất cả nằm ở dải 0,5–0,8 (8/22); đọc tay dải này 1/30 sai, 2/30 chưa chắc | Lối khác của Hỏi-1 |
| Mã, hoặc chữ ≥0,3 | 463 | 12/42 cặp trái trục | Không |

«Trái trục» tính trên cặp mà cả hai tin có trục và mọi trường khác hợp: khi không có trục thì luật sẽ gộp nhầm những cặp như vậy. Mẫu đọc tay do phiên thợ đọc một mình, trước khi thêm dấu mã hàng: 40 cặp ngẫu nhiên từ 250 cặp chung mã căn hoặc chữ ≥0,8,
30 cặp từ 155 cặp dải 0,5–0,8. Mã hàng nối thêm 62 cặp mà chữ dưới 0,8 (nên bảng §3 có 312 cặp gom và 110 cặp dải giữa); 62 cặp ấy thuộc 8 mã, đọc mỗi mã một cặp, 8/8 cùng căn.
Nhiều cặp thuộc cùng một nhóm nên chưa phải 40 căn độc lập. Vì vậy AC-4 đọc lại mọi tin của mọi nhóm, hai người đọc độc lập. 48 trong 94 nhóm chỉ dựa vào chữ giống, nên in tỉ lệ riêng.

Sau khi gom vẫn còn lặp: theo luật rộng (chữ ≥0,5 hoặc ≥0,3), 100 dòng S03 đầu bảng hôm nay có 66–68 căn, sau gom có 91–94.

## 5. Đặt ở đâu

**Một cột chữ trên `offer_price_rank`, ghi trong bước `xep-hang-gia`.** Giá trị là mã tin nhỏ nhất của nhóm, tin một mình thì trống. Tên cột đề xuất `same_home_group`; RESO không có trường cho nhóm tin nhiều khả năng cùng căn
(tra lại ở bước kế hoạch theo ADR-0011).

- Mọi câu của màn đã nối bảng này, nên khoá căn chỉ đổi ở một chỗ: `property_id`, rồi mã nhóm, rồi mã tin. Tổng, tab, ô lọc, cây vị trí đi theo.
- Bảng được xoá rồi ghi lại trong một giao dịch, nên mã nhóm luôn cùng tuổi với hạng. Lùi là bỏ cột: thiếu cột thì bước xếp hạng và màn chạy như hôm nay. Xoá trắng chỉ giữ được tới lượt xếp hạng kế.
- Bảng đã lên cloud. Lượt đẩy tự bỏ cột cloud chưa có và tự mang khi cloud có, nên không sửa `sync-cloud.mjs` mà PL22 «đường nhanh theo từng tin» đang giữ.
- Phần gom chạy khoảng 2 giây trên máy thu cho 718 tin.

Đã loại: ghi vào `property_offers`, vì bảng ấy là bậc Gắn căn, đòi định danh duy nhất, và làm đổi thước giá của mọi tin. Tính trong app lúc mở trang, vì trái luật «tính sẵn ở pipeline» và cloud không có chữ bài.

Luật nằm ở `pipeline/lib/nhom-cung-can.mjs`, hàm thuần, không gọi model.

## Đặc tả UX

### 1. Luồng

- Suôn sẻ: `/ops/deals` → dòng ghi «3 tin · 2 người rao» → bấm → sheet, mục «Tin cùng căn» → mở tin của người khác, so giá, gọi.
- Biên: căn một tin thì không có chữ và không có mục; lọc làm rơi một tin của nhóm thì dòng vẫn còn nếu còn một tin.
- Lỗi & quay lại: đọc danh sách tin hỏng thì mục hiện lỗi kèm «Thử lại», phần còn lại của sheet dùng bình thường.

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| `/ops/deals` | Chọn căn đáng gọi | thanh bên Ops / sheet |
| Sheet của căn | Quyết định gọi ai trong những người rao căn ấy | dòng danh sách / trang một tin |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-deals-nhieu-tin | `/ops/deals` | Dòng phụ: «S2.08 · Phường Gia Lâm · 3 tin · 2 người rao» | bấm mở sheet |
| ST-deals-mot-tin | `/ops/deals` | Dòng phụ như hôm nay | bấm mở sheet |
| ST-sheet-dang-tai | Sheet | `Skeleton` ba dòng trong mục «Tin cùng căn» | chờ |
| ST-sheet-co-tin | Sheet | Mỗi tin: người rao, giá, ngày thấy; tin đang xem có nhãn «Đang xem» | bấm mở tin khác |
| ST-sheet-loi | Sheet | «Chưa tải được các tin cùng căn» | «Thử lại» |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Mục nằm trong tab «Chi tiết», sau phần giá. Sắp theo giá tăng dần, cùng giá thì tin mới thấy trước. Phím Tab đi qua từng tin, Enter mở.
- Căn S06 nhiều tin cũng có mục này. Riêng nhóm S03 có chữ giải thích một câu: «Máy gom theo mã hoặc chữ bài giống nhau, chưa ai gọi xác minh».

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| Dòng phụ của `deals-grid` | dùng | đã có chữ «N tin», thêm «M người rao» |
| Mục «Tin cùng căn» | ghép | danh sách ngắn từ phần đã cài, cùng khuôn với «Căn cùng tiêu chí» |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: màn hiện có đã theo khuôn này, hàng chỉ thêm một mục.

## 6. Thứ tự làm

Kế hoạch viết sau Cổng Phạm vi, qua Cổng 1.5 vì hạng T3: hàm gom và test → migration (số xin giám sát) → bước xếp hạng → câu của màn → sheet → đo bản chép ở M5 → đọc tay → hồ sơ áp.
Thêm vào CONTEXT.md nhãn «Tin cùng căn» cùng commit với nhãn trên màn; `_Avoid_`: tin trùng, tin lặp, gắn căn.
