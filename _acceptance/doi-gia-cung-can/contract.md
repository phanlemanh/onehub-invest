---
schema_version: 1
feature: "Một căn S03 cùng người rao đổi giá vẫn là một tin: giá mới thành giá hiện hành, giá cũ vào lịch sử giá của tin, và tin mang tín hiệu tăng hay giảm giá"
slug: doi-gia-cung-can
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-18
design_doc: docs/superpowers/specs/2026-12-18-doi-gia-cung-can-design.md
---

# Acceptance Contract: doi-gia-cung-can

## Context

Hàng GT6 của mốc MS4 «Một căn là một dòng». Cổng Đáng: Mạnh «Làm cả năm» (18/11 23:13Z, gom GT8, GT5, GT6, DA45, DA46). Quyết định nền
ROADMAP §3 mục 41 Q2: cùng người đổi giá cùng căn là một tin, giá cũ vào lịch sử giá, giữ tín hiệu tăng giảm. Đứng trên GT5 khoá gom hai
tầng: S3 bắt đầu sau khi GT5 gộp. Hạng T3: có migration (`db/migrations/**`), thành phần tin và `offer_id` đổi. Số đếm: bảng phủ ca
`discovery/bang-phu-ca.md`, DB lượt dựng từ bản chép DB máy thu 13/12 ở M5: 602 cặp (người, loại, mã căn đầy đủ) có từ hai tin, 165 cặp
chỉ khác giá (123 giảm, 34 tăng, 8 lên xuống). Audit 09–10/11 đếm 47 trên một mẫu; thước đổi thành «số nền đo bằng cùng lệnh về 0».

## Acceptance Criteria

- **AC-1** (công tắc) Given bản chép DB máy thu với `gom-tin:hai-tang` bật, When chạy lượt nạp S03 với dòng `ops_audit` `gom-tin:doi-gia`
  vắng, tắt, hay bật mà `gom-tin:hai-tang` tắt, Then băm tập bài mỗi `offer_id`, giá và bảng `history_transactional` bằng đường chuẩn GT5
  trên mọi tin; dòng mới nhất bật (cả hai công tắc bật) thì khoá GT6 có tác dụng (số tin khác, đối chứng dương). Chiều đỏ: bản đột biến
  đọc dòng công tắc cũ nhất làm ca đỏ, thông điệp ghim mã dòng công tắc.
- **AC-2** (khoá bỏ giá khi có mã căn đầy đủ) Given ma trận bản chữ cùng người dựng theo dạng bài thật (kho công khai không chứa chữ bài thật; Mạnh duyệt 21/12): khác đúng giá với mã lớp `toa-can` (S1.0612) ·
  `toa-so-dai` (S1206) · lớp đã chốt ở Hỏi-1 · `toa` · không mã; khác đúng giá với mã dạng tên toà `toa-hoac-can` (S1.06, R1.01, S106) mà tầng
  ghi ở mọi bài và bằng nhau · khác nhau · thiếu một bên · thiếu hai bên; khác giá cộng khác đúng một trường (có ở cả hai bên) trong loại · số phòng · diện
  tích · phân khu · tập mã · người; và khác giá, mã căn đầy đủ, thiếu một trường ở một bên (phân khu · số phòng · diện tích), When gom, Then
  ô khác đúng giá có mã căn đầy đủ ra MỘT tin; mã dạng tên toà chỉ ra MỘT tin khi mọi bài ghi cùng một tầng, ba ô tầng còn lại ra hai tin (Mạnh «Duyệt cả hai theo khuyến nghị», 2026-12-21 12:26Z); ô thiếu trường ra theo luật chốt ở Hỏi-5; ô mã `toa`, không mã, và mọi ô khác thêm một
  trường ra hai tin; một assert mỗi ô. Chiều đỏ: bản đột biến bỏ giá cho cả mã `toa` thì ô ấy đỏ; bản đột biến coi tên toà là mã căn đầy đủ thì ô khác tầng đỏ; thông điệp ghim tên ô.
- **AC-3** (trục cộng diện tích) Given bản chữ cùng người, cùng mã lớp `toa-truc`, cùng diện tích, khác giá: cùng tầng · khác tầng · thiếu
  tầng, When gom, Then theo luật chốt ở Hỏi-2 (khuyến nghị: chỉ cùng tầng ra một tin, khác tầng và thiếu tầng ra hai tin); một assert mỗi ô.
  Chiều đỏ: bản đột biến bỏ điều kiện tầng thì ô khác tầng đỏ, thông điệp ghim tên ô.
- **AC-4** (giá hiện hành) Given tin hợp nhất có bài giá A rồi giá B, bài đăng lại giá A sau cùng, và hai bài cùng giờ đăng khác giá, When
  dựng tin, Then `price_vnd` = giá của bài mới nhất (hoà giờ thì post_id lớn hơn), `price_perm2` tính lại từ giá ấy và diện tích. Diện tích
  của tin gộp (khi gom hai tầng bật, kể cả GT6 tắt) = diện tích của bài mới nhất có ghi diện tích; độ tin cậy tính lại từ các trường của
  tin sau khi gộp, không lấy của bài đầu (ô: bài đầu thiếu diện tích, bài sau có — lỗi GT5 vòng 5, Mạnh chọn sửa ở GT6 ngày 18/12). Chiều
  đỏ: bản đột biến lấy giá bài đầu thì ca A → B đỏ; bản đột biến lấy diện tích bài đầu thì ô bài đầu thiếu diện tích đỏ; thông điệp ghim
  giá trị mong và giá trị thấy.
- **AC-5** (lịch sử giá, cross-layer) Given tin hợp nhất trên DB thử: nạp chuỗi giá A · A · B, rồi bài giá A tới
  ở lượt sau, When chạy lượt nạp, rồi nạp lại, Then `history_transactional` có đúng hai dòng `price_change` cho tin (A→B, B→A), mỗi dòng
  mang post_id và posted_at của bài mang giá mới; bài đăng lại cùng giá không sinh dòng; nạp lại không thêm dòng; trigger 059 không sinh
  dòng thứ ba trong lượt bật, và vẫn ghi đúng một dòng khi giá một tin S06 đổi mà không có biến phiên. Chiều đỏ: bản đột biến
  bỏ `SET LOCAL` thì số dòng thành ba, lệnh thoát 1, thông điệp ghim số dòng.
- **AC-6** (tín hiệu) Given tin chưa đổi giá · giảm một lần · tăng một lần · đổi hai lần, When dựng tin, Then `original_list_price` = giá bài
  đầu, `previous_list_price` = giá ngay trước lần đổi gần nhất (vắng khi chưa đổi), `price_change_timestamp` = posted_at lần đổi gần nhất;
  một assert mỗi ô. Chiều đỏ: bản đột biến lấy giá bài đầu làm `previous_list_price` thì ô đổi hai lần đỏ.
- **AC-7** (`offer_id` có đường nối, cross-layer) Given bản chép DB máy thu, When bật cả hai công tắc và chạy lượt nạp, Then tin hợp nhất thừa
  kế `offer_id` của tin cũ có chung nhiều bài nhất; mọi tin cũ khác nghỉ với `superseded_by` trỏ tin đang sống; 0 `offer_id` cũ không có
  đường nối. Tắt `gom-tin:doi-gia` lại thì tin quay về khoá GT5, cũng không mất đường nối. Chiều đỏ: xoá `superseded_by` của một tin nghỉ ở
  bản sao thì lệnh thoát 1, thông điệp ghim `offer_id`.
- **AC-8** (con số trên dữ liệu thật, cross-layer) Given bản chép DB máy thu, When bật cả hai công tắc và chạy lượt nạp, Then số cặp tin S03 đang sống cùng (người,
  loại, mã nhận ra căn theo AC-2, AC-3), xét từng cặp tin, chỉ khác giá và thuộc phần Hỏi-5 cho gộp giảm từ số nền đo bằng cùng lệnh với
  GT6 tắt về 0 (bản chép 13/12 trước GT5: 165 cặp chỉ khác giá, 15 đủ trường, 60 thiếu phân khu, 90 thiếu số phòng hay diện tích; số nền
  phải lớn hơn 0 và in kèm ngày của bản chép — đo được 242 trên bản chép 13/12 và 303 trên bản chép 20/12 với GT5 bật khi đếm theo nhóm và tên toà còn tính là mã căn; theo luật AC-2 mới và đếm theo cặp tin, GT5 bật: 329 cặp ở 135 nhóm trên bản chép 20/12); số tin giảm khớp
  đúng số tin đã gộp: mỗi tin cũ nằm trọn trong đúng một tin mới, lệch thì lệnh thoát 1 (Mạnh duyệt 21/12, thay khoảng 180–300);
  mỗi cặp còn hai tin trở lên được lệnh in kèm lý do (khác diện tích · số phòng · phân khu · tập mã · bản chữ thiếu trường). Chiều đỏ: chạy lệnh với
  GT6 tắt thì số cặp chỉ khác giá > 0, lệnh thoát 1, thông điệp ghim số cặp; chuyển một bài sang tin khác trong ảnh chụp thì phép gộp khớp
  thoát 1, thông điệp ghim `offer_id`. Cùng lượt in số tin gộp từ hai bài trở lên mà diện tích
  trống dù có bài ghi diện tích: phải 0 (bản chép 13/12 với GT5 bật, trước GT6: 4 trên 11.529).
- **AC-9** (không phá bậc dữ liệu và lượt nạp) Given bản chép DB máy thu, When áp migration rồi chạy lượt nạp bật hai lần, Then lượt hai không
  đổi tập bài mỗi tin, giá, hay số dòng lịch sử; mỗi tin S03 có số dòng `price_change` bằng đúng số lần giá đổi trong chuỗi bài (đếm bằng
  SQL độc lập); `price_vnd` bằng giá bài mới nhất; căn lên bậc B5 chỉ vì có từ hai mốc giá
  đều có hai mốc giá khác nhau thật; tệp lùi đưa schema về như trước (so `pg_dump --schema-only`). Chiều đỏ: chèn một dòng trùng (tin, bài)
  vào bản sao thì lệnh thoát 1.
- **AC-10** (RESO) Given `pipeline/mappings.yaml` và migration, When chạy bộ kiểm từ vựng của kho, Then bốn trường mới khai đúng tên chuẩn
  DD 2.1 (`OriginalListPrice`, `PreviousListPrice`, `PriceChangeTimestamp` của `Property`; `OriginatingSystemHistoryKey` của
  `HistoryTransactional`), không khai là trường VN riêng. Chiều đỏ: đổi tên chuẩn của một trường thì bộ kiểm đỏ, thông điệp ghim tên.

## Coverage

Trục và ô lấy từ bảng phủ ca `discovery/bang-phu-ca.md`, số đếm thật trên DB lượt từ bản chép 13/12 ở M5.

- **Trục lớp mã** (số tin S03 đang sống, đếm 13/12 khi `toa-hoac-can` còn nằm trong `toa-can` và `toa-so-dai`; bản chép 20/12: 2.463 tin chỉ có mã dạng tên toà): `toa-can` 2.050 · `toa-so-dai` 639 · `toa-hoac-ma-tin` 670 · `ma-tin` 20 · `toa-truc` 731 ·
  `toa` 6.000 · không mã 5.106 — AC-2, AC-3, AC-8.
- **Trục khác gì ngoài giá** (số cặp mục A): chỉ giá 165 (đủ trường 15, thiếu phân khu 60, thiếu số phòng hay diện tích 90) · giá cộng trường khác 380 · không khác giá 57 — AC-2, AC-8.
- **Trục tầng (trục cộng diện tích)**: cùng · khác · thiếu; 110 cặp cùng người, trục, diện tích khác giá — AC-3.
- **Trục chuỗi giá**: không đổi · giảm 123 · tăng 34 · lên xuống 8 · đăng lại cùng giá · hoà giờ đăng — AC-4, AC-5, AC-6.
- **Trục `offer_id`**: giữ · nghỉ có nối · bật rồi tắt — AC-7.
- **Trục công tắc**: vắng · tắt · bật mà hai tầng tắt · bật · bật hai lần — AC-1, AC-9.
- **Trục bên đọc**: lịch sử giá → B5 · trigger 059 · migration áp và lùi · từ vựng RESO — AC-5, AC-9, AC-10.
- **Ô bỏ**: tin không có mã căn đầy đủ khác giá, 483 cặp (ngoài câu giao, bảng phủ ca mục C); bản chữ thiếu trường đổi giá (lệnh AC-8
  tách số); hai môi giới cùng căn, 412 mã (mục 41 Q1).

## Đường đo

- Số cặp cùng người, cùng mã căn đầy đủ chỉ khác giá về 0, mỗi cặp còn lại có lý do (ngưỡng theo Hỏi-4) · lệnh kiểm trên bản chép, GT6 tắt rồi bật (E8) · AC-8
- Mỗi lần đổi giá một dòng lịch sử (giá, ngày, bài) · DB thử hai pha (E5) và bản chép, đếm cận trên lẫn cận dưới (E9) · AC-5, AC-9
- Tin cũ nối sang tin hợp nhất, không mất mã tin · lệnh kiểm đường nối trên bản chép (E7) · AC-7

## Out of scope

- Hiện tín hiệu tăng giảm trên Căn giá tốt hay cổng Invest, và đưa bốn cột mới lên cloud: hàng sau, cần lời riêng của Mạnh cho DDL cloud.
- Bản chữ thiếu trường đổi giá, tin không có mã căn đầy đủ: không đủ chứng cứ cùng căn theo câu giao.
- Hai môi giới rao cùng căn: hai tin, nối ở bậc Gắn căn (mục 41 Q1).
- Lịch sử giá của S05, S06: trigger 059 giữ nguyên cho họ.
- Bật công tắc trên máy thu: hồ sơ áp riêng, sau khi GT5 bật.

## Notes

- Lệnh đo nằm ở `_acceptance/doi-gia-cung-can/probes/`: `_acceptance/config.yaml` là tệp bảo vệ.
- GT5 và GT6 cùng sửa `pipeline/lib/gom-tin-hai-tang.mjs` và `pipeline/transform-zalo.mjs`: GT6 viết mã sau khi GT5 gộp.
- Test chạm DB và các lệnh trên bản chép chỉ chạy trên M5 hoặc dưới khoá s4.
- Migration số 176 (giám sát cấp 18/12; giữ số này kể cả khi 175 của DN8 vào main trước).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-23:
  - Trong hợp đồng, AC-9: khi bật công tắc, bài nạp muộn chen vào giữa chuỗi giá để lại dòng lịch sử giá sai hoặc dư.
  - Trong hợp đồng, AC-1: tắt công tắc sau khi đã bật còn để lại ba cột tín hiệu cũ và có thể sinh một dòng đổi giá không có thật.
  - Trong hợp đồng, AC-4: khi bật công tắc, bài mới nhất chỉ ghi giá trên mét vuông thì giá mới bị mất, tin giữ giá cũ.
  - Ngoài-1: Một bộ kiểm tự động cho việc gộp tin đổi giá đã cũ và không được chạy, nên nó không canh được lỗi nào về sau. Người dùng chưa thấy gì khác.
  - Ngoài-2: Nếu gỡ tính năng rồi cài lại và bật lên, mỗi lần đổi giá trong lịch sử của tin có thể hiện hai lần.
  - Ngoài-3: Một bộ kiểm tự động dùng ví dụ đã lỗi thời và không được chạy, nên không canh được việc gộp tin đổi giá. Người dùng chưa thấy gì khác.
  - Ngoài-4: Với tin mới gom từ nhiều bài khác giá, lịch sử ghi giá ban đầu bằng giá mới nhất, nên người xem lịch sử thấy giá rao đầu không đúng.
  - Ngoài-5: Một số tin ghi cả giá tổng lẫn giá mỗi mét vuông sẽ hiện giá mỗi mét vuông do máy tính lại, khác con số người rao viết, kể cả khi tính năng đổi giá đang tắt.
  - Ngoài-6: Phép kiểm việc tin gộp giữ đúng mã tin cũ có thể báo đạt dù không xét trường hợp nào. Nếu có sai, đường dẫn cũ tới tin có thể trỏ nhầm mà không ai biết.
  - Ngoài-7: Phép kiểm tin gộp không bị mất diện tích có thể luôn báo không lỗi ngay cả khi phép đếm hỏng.
  - Ngoài-8: Phép kiểm trên dữ liệu thật không phát hiện được trường hợp hai căn khác nhau bị gộp thành một tin.
  - Ngoài-9: Một bộ kiểm tự động dùng ví dụ đã lỗi thời và không được chạy, nên lớp bảo vệ này coi như không có. Người dùng chưa thấy gì khác.
  - Ngoài-11: Phép kiểm rằng không có dòng lịch sử thừa do cơ chế cũ sinh ra chưa được chứng minh là bắt được lỗi.
