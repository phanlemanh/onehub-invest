# GT6 đổi giá cùng căn — thiết kế (doi-gia-cung-can)

Hàng GT6 của mốc MS4 «Một căn là một dòng». Câu giao: một căn S03 cùng người rao đổi giá vẫn là một tin; giá mới thành giá hiện hành,
giá cũ vào lịch sử giá của tin, và tin mang tín hiệu tăng hay giảm giá. Quyết định nền: ROADMAP §3 mục 41 Q2 (Mạnh 10/11). Cổng Đáng:
Mạnh «Làm cả năm» (18/11, gom GT8, GT5, GT6, DA45, DA46). Đứng trên GT5 khoá gom hai tầng (`pipeline/lib/gom-tin-hai-tang.mjs`, chưa vào
main lúc viết bản này): S3 chỉ bắt đầu sau khi GT5 gộp, nhánh GT6 lấy main khi đó.

## 1. Vì sao

Audit 09–10/11: cùng người, cùng mã căn mà thành nhiều tin 10% [8–13%], 37/47 ca do đổi giá. Giá nằm trong khoá gom (khoá cũ `repostKey`
và cả khoá tầng hai của GT5), nên một căn giảm giá thành tin mới; tin giá cũ sống tới khi luật ngừng rao cho nghỉ. Hai hậu quả: Căn giá tốt
hiện hai dòng cho một căn (một dòng giá cũ trông «rẻ» hơn giá thật), và mất tín hiệu giảm giá — tín hiệu người mua cần nhất.

Hạ tầng lịch sử giá đã có từ migration 059 (bảng `history_transactional` theo RESO `HistoryTransactional`, trigger `history_doi_gia` ghi
khi `price_vnd` của một tin đổi, view `property_price_history`, bậc B5 của `property_data_level` đếm ≥ 2 mốc giá). Thiếu: S03 không bao giờ
đổi giá trên một tin (vì giá trong khoá), và dòng lịch sử không mang bài hay ngày đăng, chỉ giờ lượt nạp.

## 2. Thiết kế

### 2.1 Khoá tầng hai bỏ giá khi có mã căn đầy đủ

Trong `gomHaiTang` (GT5), bản chữ có ít nhất một mã «căn đầy đủ» thì giá ra khỏi khoá. Hai bản chữ như vậy gộp khi cùng người, cùng loại,
cùng tập mã, và mỗi trường số phòng, diện tích, phân khu hoặc bằng nhau, hoặc thiếu ở một bên; có ở cả hai mà khác thì vẫn là hai tin
(Hỏi-5). Bản chữ không có mã căn đầy đủ giữ khoá GT5 nguyên văn (có giá), kể cả hai luật gom bản chữ thiếu trường.

Lần đếm thứ hai trên bản chép (bảng phủ ca mục 2) tách 165 cặp chỉ khác giá: 15 cặp đủ ba trường số phòng, diện tích, phân khu; 60 cặp có
số phòng và diện tích nhưng thiếu phân khu; 90 cặp thiếu số phòng hay diện tích. Bản nháp đầu đòi đủ bốn trường như tầng hai GT5 thì GT6 chỉ
gộp được 15 cặp. Câu giao chỉ đòi mã căn đầy đủ («Chỉ áp khi có mã căn đầy đủ, hoặc trục cộng diện tích; thiếu thì giữ như GT5»), và mã
toà + căn đã chỉ đúng một căn trong cùng người. Khuyến nghị (Hỏi-5) là luật «bằng nhau hoặc thiếu một bên», phủ tới 165 cặp. Lối khác:
đòi số phòng và diện tích (75 cặp), hoặc đủ bốn trường (15 cặp).

«Mã căn đầy đủ» là lớp của mã do bộ tìm mã GT5 (`maMoi`) trả, phân theo dạng chữ (hàm `lopMa`, bảng phủ ca §3):

| Lớp | Ví dụ dạng | Nghĩa | Đề xuất |
|---|---|---|---|
| `toa-can` | `S2.0312`, `A1-1203` | toà + căn có dấu tách | đầy đủ |
| `toa-hoac-can` | `S1.06`, `R1.01`, `S106` | dạng tên toà, cũng có thể là toà + căn | chỉ gộp khi mọi bài ghi cùng tầng |
| `toa-so-dai` | `A1205` | toà và số căn viết liền, 4 số | đầy đủ |
| `toa-hoac-ma-tin` | `AB1234` | 2–3 chữ + 4–6 số: toà dài hay mã tin của môi giới | đầy đủ (Hỏi-1) |
| `ma-tin` | `ABCD12345` | mã tin của môi giới | đầy đủ (Hỏi-1) |
| `toa-truc` | `S2XX13` | toà + trục, chưa có tầng | theo §2.2; từ vòng 5, chỉ gộp khi mọi bài ghi cùng tầng |
| `toa` | `S2`, `B12` | chỉ toà | KHÔNG |

Mã tin môi giới ổn định qua các lần đổi giá của cùng một căn (môi giới giữ mã khi sửa giá) nên là chứng cứ cùng căn mạnh; nó chỉ có nghĩa
trong cùng người, mà khoá đã có người.

### 2.2 Trục cộng diện tích

Câu giao cho phép «trục cộng diện tích». Trục cộng diện tích giống nhau ở mọi tầng của toà, nên một môi giới rao hai căn cùng trục khác tầng
với hai giá sẽ bị gộp nhầm nếu chỉ dựa trục và diện tích. Đề xuất (Hỏi-2): mã lớp `toa-truc` chỉ được bỏ giá khi bản chữ có tầng
(`floor_raw` của DV4) và tầng bằng nhau; thiếu tầng thì giữ giá trong khoá.

### 2.3 Giá hiện hành, lịch sử giá, tín hiệu

- **Giá hiện hành** của tin = giá của bài mới nhất (posted_at lớn nhất, hoà thì post_id lớn nhất) — thay cho giá của bài đầu tiên gặp như
  hiện nay. `price_perm2` tính lại từ giá ấy và diện tích.
- **Lịch sử giá**: đi các bài của tin theo thứ tự đăng, mỗi lần giá khác giá bài trước là MỘT dòng `history_transactional`: `field_name`
  `ListPrice`, `change_type` `price_change`, `previous_value`, `new_value`, `modification_timestamp` = posted_at của bài mang giá mới,
  cột mới `originating_system_history_key` = post_id của bài đó (RESO `HistoryTransactional.OriginatingSystemHistoryKey`). Bài đăng lại
  cùng giá không sinh dòng; A → B → A sinh hai dòng. Chỉ số duy nhất một phần trên (`resource_record_key`, `field_name`,
  `originating_system_history_key`) khi khoá có mặt: chạy lại lượt nạp không nhân dòng. Không xoá dòng nào đã có.
- **Trigger 059 không ghi trùng**: lượt nạp bật GT6 đặt `SET LOCAL onehub.gia_tu_bai = 'bat'`; `history_doi_gia` bỏ qua khi biến ấy là
  `bat`. Lượt tắt GT6 không đặt biến, trigger chạy như cũ. Lối «để cả hai» chết: B5 đếm ≥ 2 dòng giá, dòng trùng đưa căn lên B5 sai. Lối
  «trigger bỏ qua mọi S03» chết: tắt công tắc phải giữ nguyên hành vi cũ.
- **Tín hiệu** trên tin (ba cột mới của `sale_offer_records`, RESO `Property`, ADR-0013 §7): `original_list_price` (giá bài đầu của tin),
  `previous_list_price` (giá ngay trước lần đổi gần nhất, vắng khi chưa đổi), `price_change_timestamp` (posted_at của lần đổi gần nhất).
  Tăng hay giảm = so `price_vnd` với `previous_list_price`; không thêm cột hướng. View `sale_offers` dựng lại để có ba cột.
- Ba cột và cột khoá bài ở lại máy thu: `CLOUD_ALLOW` của `sync-cloud.mjs` không thêm gì. Lên cloud và hiện trên Căn giá tốt là hàng sau,
  cần lời riêng của Mạnh cho DDL cloud (Hỏi-3).

**Diện tích và độ tin cậy của tin gộp** (thêm 18/12, Mạnh chọn sửa ở GT6 lỗi ngoài hợp đồng mức cao của GT5 vòng 5): khi gom hai tầng
bật, tin lấy diện tích, giá/m², độ tin cậy từ bài đầu theo thứ tự đọc, nên tin mất diện tích khi bài đầu không ghi mà bài sau có. Trên
bản chép 13/12 có 4 trong 11.529 tin gộp từ hai bài trở lên bị vậy, cả 4 mất luôn giá/m²; không tin nào có các bài ghi diện tích khác nhau
(khoá tầng hai đã đòi diện tích bằng nhau). Luật: diện tích = của bài mới nhất có ghi; giá/m² tính lại từ giá hiện hành và diện tích ấy;
độ tin cậy tính lại bằng `mucTinCay` trên trường của tin. Luật này chạy theo công tắc gom hai tầng của GT5, không theo công tắc GT6, để GT5
bật được ngay khi GT6 gộp. GT5 ghi giới hạn: không bật công tắc gom hai tầng trên máy thu trước khi bản sửa này gộp.

### 2.4 Nối tin cũ

Tin hợp nhất thừa kế `offer_id` của tin cũ có chung nhiều bài nhất (`assignOfferIds`, PL14). Tin cũ còn lại nghỉ với `superseded_by` trỏ
tin hợp nhất — đường GT5 AC-7 đã dựng. GT6 không thêm cơ chế nối, chỉ đo: 0 `offer_id` cũ mất đường nối.

### 2.5 Công tắc

Dòng `ops_audit` `gom-tin:doi-gia`, mặc định tắt, chỉ có tác dụng khi `gom-tin:hai-tang` bật. Tắt: đầu ra từng byte như GT5. Riêng công tắc
để lùi GT6 mà không lùi khoá hai tầng khi lịch sử giá sai.

### 2.6 Migration 176 (giám sát cấp 18/12; 175 đã cấp cho DN8)

`sale_offer_records` + 3 cột; `history_transactional` + `originating_system_history_key` + chỉ số duy nhất một phần; thân
`history_doi_gia` mới (đọc biến phiên); dựng lại view `sale_offers`. `pipeline/mappings.yaml` khai bốn trường RESO chuẩn (không phải
trường VN riêng). Có tệp lùi. Áp lên máy thu chỉ theo chữ ký Cổng Bằng chứng kèm năm thứ của hồ sơ áp.

## 3. Bảng phủ ca

Xem `_acceptance/doi-gia-cung-can/discovery/bang-phu-ca.md` — số đếm trên DB lượt dựng từ bản chép DB máy thu 13/12 ở M5, probe
`probes/bang-phu-ca.mjs` (chỉ đọc, chỉ con số).

Số chính: 13.825 tin S03 đang sống; 602 cặp (người, loại, mã căn đầy đủ) có từ hai tin, trong đó 165 cặp chỉ khác giá (123 giảm, 34
tăng, 8 lên xuống), 380 cặp khác giá cộng trường khác (giữ hai tin, in lý do). Hai lớp chờ Hỏi-1 góp 54 trong 602 cặp (`toa-hoac-ma-tin`
52, `ma-tin` 2). Trục cộng diện tích khác giá: 110 cặp (Hỏi-2). Ngoài phạm vi: 483 cặp không mã căn đầy đủ khác giá; 412 mã có từ hai người.
Khoảng giữa hai tin liền nhau của một cặp: trung vị 6 ngày, phân vị 90 là 25 ngày.

Tên RESO đã soát trên DD 2.1 ngày 18/12: `HistoryTransactional.OriginatingSystemHistoryKey` (String, gợi ý 255) có ở
https://dd.reso.org/DD2.1/HistoryTransactional/OriginatingSystemHistoryKey/ ; `Property.OriginalListPrice`, `Property.PreviousListPrice`
(Number) và `Property.PriceChangeTimestamp` (Timestamp) có ở các trang trường cùng tên dưới https://dd.reso.org/DD2.1/Property/ .

## 4. Ai đọc đầu ra phía sau

| Đầu ra | Bên đọc |
|---|---|
| Số tin S03 đang sống, giá hiện hành | Căn giá tốt (`/ops/deals`, cloud qua sync), xếp hạng giá tốt, `resolve-properties` |
| `history_transactional` ListPrice | view `property_price_history` → `property_data_level` (B5), 087 thang bậc |
| `superseded_by` | đối soát nạp lại (044), bảng đổi theo bài của GT5 |
| ba cột tín hiệu | chưa ai đọc trên màn (hàng sau); test và probe của hồ sơ |

## 5. Ngoài phạm vi

- Hiện tín hiệu tăng giảm trên Căn giá tốt hay cổng Invest; đưa cột lên cloud.
- Bản chữ thiếu trường đổi giá (không đủ chứng cứ cùng căn); tin không có mã căn đầy đủ.
- Hai môi giới cùng căn (Q1: hai tin, nối ở bậc Gắn căn).
- Lịch sử giá của S06, S05 (trigger cũ giữ nguyên cho họ).
- Bật công tắc trên máy thu: hồ sơ áp riêng sau khi GT5 bật.
