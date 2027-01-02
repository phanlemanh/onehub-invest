---
schema_version: 1
feature: Màn Căn giá tốt của Ops hiện mỗi căn S03 đang bán một dòng dù nhiều người cùng rao, kèm số tin, số người rao và danh sách từng tin
slug: gia-tot-khong-lap-can
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, ui]
status: implemented
approved_by: Mạnh
approved_at: 2026-12-27
design_doc: docs/superpowers/specs/2026-12-26-gia-tot-khong-lap-can-design.md
---

# Acceptance Contract: gia-tot-khong-lap-can

## Context

Hàng GT19 «căn giá tốt không lặp căn», giám sát giao tối 26/12 ngay sau khi GT17 «bật đổi giá cùng căn» áp xong trên máy thu.

Một môi giới đăng căn vào nhóm, người khác chép lại bài rồi đăng dưới tên mình. Mỗi người là một tin (ROADMAP §3 mục 41 Q1), nên cùng một căn chiếm
nhiều dòng trên Căn giá tốt. Đo chỉ đọc trên DB máy thu lúc 23:00 ngày 26/12: 718 tin bán S03 mang nhãn giá tốt chiếm 718 dòng; trong 100 dòng S03
đầu bảng chỉ có 69 căn. Bảng Ops đã có sẵn cách hiện «một căn một dòng», nhưng chỉ chạy cho tin S06 đã nối nhà; tin S03 chưa tin nào nối (0/718).

Phát hiện khi đo: nhiều bài mang **mã hàng** của sàn, một chữ và 5–6 số (148 trong 718 tin, 48 mã). Người chép bài giữ nguyên mã. Bộ tìm mã hiện nay bỏ qua dạng này.
Trong 226 cặp tin chung mã hàng, không cặp nào khác dự án, khác toà, khác mã căn hay trái hướng; 18 cặp lệch ở trường khác (13 giá, 4 loại nhà, 1 số phòng ngủ).

Source input: lời giao của giám sát 26/12; số nền 23/12 trong `_acceptance/bat-doi-gia-cung-can/contract.md` mục «Out of scope».

## Criteria

- **AC-1** (dấu nhận ra cùng căn) Given hai tin bán S03 mang nhãn giá tốt, cùng dự án (cả hai chưa có dự án thì cùng phường), cùng loại nhà, số phòng ngủ không khác,
  giá lệch không quá 5%, diện tích lệch không quá 3%, When xét, Then là cùng căn khi có ít nhất một dấu: chung mã căn đầy đủ · chung mã hàng · chữ bài giống từ 0,8.
  Không dấu nào thì là hai căn. Mã hàng chỉ nhận đúng dạng một chữ và 5–6 số; ngày tháng, mã căn viết liền, số điện thoại, giá tiền
  không bao giờ thành mã hàng. Mỗi dấu, mỗi biên (5%, 3%, 0,8), mỗi dạng dễ nhầm một ca. Chiều đỏ: bản sao bỏ một dấu, hay dời một biên, thì đỏ đúng ca, thông điệp ghim tên ca.
- **AC-2** (dấu loại thắng dấu nhận) Given hai tin có đủ dấu nhận, When hai tin trái nhau ở một trong: mã căn · toà · trục · tầng · phân khu · hướng nhà ghi trong chữ · mã hàng,
  Then không bao giờ chung nhóm, kể cả qua một tin thứ ba: tin chỉ vào nhóm khi hợp với **mọi** tin đang ở trong nhóm,
  kể cả về loại nhà, số phòng ngủ, giá và diện tích. Thiếu trường ở một bên thì không phải là trái nhau.
  Chiều đỏ: bỏ từng dấu loại, và thay «hợp với mọi tin» bằng «hợp với một tin», thì đỏ đúng ca.
- **AC-3** (số trên màn, dữ liệu thật) (cross-layer) Given bản chép DB máy thu mới, When chạy bước xếp hạng rồi đếm bằng câu của màn, Then số dòng bán S03 giảm còn
  75,6% số tin, lệch không quá 3 điểm (đo 26/12: 718 → 543); 0 cặp trong mọi nhóm trái nhau ở bảy dấu loại, loại nhà, phòng ngủ, giá quá 5% hay diện tích quá 3%, đếm bằng phép đếm viết riêng, không dùng lại hàm gom.
  Lệnh in tin, dòng, nhóm, cỡ nhóm, số người mỗi nhóm, số tin có mã hàng, số mã hàng, nhóm lớn nhất theo mã, và số dòng còn lặp ước tính trong 100 dòng đầu.
  Chiều đỏ: cấy hai tin trái mã căn vào một nhóm thì lệnh thoát 1, ghim mã tin.
- **AC-4** (đọc tay trước khi áp) Given mọi nhóm trên bản chép ấy (khoảng 94), When hai trợ lý trong phiên đọc độc lập, không thấy kết quả của nhau, mỗi người so **từng** tin của nhóm với tin đại diện,
  Then cận trên Wilson 95% của tỉ lệ nhóm có tin lạ không quá 10%, theo người đọc chặt hơn; «chưa chắc» tính là sai (94 nhóm thì nhiều nhất 3 nhóm sai). Tỉ lệ của nhóm chỉ dựa vào chữ giống in riêng.
  Quá ngưỡng thì dừng, không trình ký; hỏi Mạnh có lùi về chỉ gom theo mã không (613 dòng trên số đo 26/12, khi ấy ngưỡng AC-3 đổi theo). Bảng đọc ghi ai đọc, chỉ có mã tin và phân loại, không có chữ bài.
- **AC-5** (ghi ở bước xếp hạng) (cross-layer) Given bước `xep-hang-gia`, When chạy, Then mỗi tin trong nhóm mang cùng một mã nhóm ở bảng `offer_price_rank`, tin đứng một mình để trống; chạy hai lần liền thì 0 mã đổi.
  Phần gom hỏng thì bước vẫn ghi hạng như cũ, để trống mã nhóm, in một dòng cảnh báo, thoát 0. Phần gom thêm không quá 10 giây trên bản chép. Chiều đỏ: cho phần gom ném lỗi ở bản sao không có bọc thì bảng hạng mất dòng, ca đỏ.
- **AC-6** (một căn một dòng) (cross-layer) Given nhóm ba tin của hai người, When mở `/ops/deals`, Then danh sách có một dòng ghi «3 tin · 2 người rao», là tin thấy sau cùng; tổng số, số trên từng tab, số cạnh từng lựa chọn lọc,
  cây vị trí, «Căn cùng tiêu chí» và danh sách theo toà cùng đếm nhóm ấy là một căn. Căn S06 nhiều tin giữ như cũ. Chiều đỏ: đổi một câu đếm về mã tin thì đỏ, ghim tên câu.
- **AC-7** (không giấu tin nào) (cross-layer) Given dòng có từ hai tin, của S03 hay của S06, When mở sheet, Then mục «Tin cùng căn» liệt kê từng tin: người rao, giá, ngày thấy, nút mở trang tin; tin đang xem được đánh dấu.
  Vai không được xem liên hệ thì không thấy tên. Câu «Máy gom theo mã hoặc chữ bài giống nhau» chỉ hiện ở nhóm S03, không hiện ở căn S06 đã nối nhà. Căn một tin thì không có mục này. Tải lỗi thì hiện lỗi kèm «Thử lại». Chiều đỏ: cắt một tin khỏi câu đọc thì đỏ, ghim số tin.
- **AC-8** (không đụng thứ khác) (cross-layer) Given bản chép trước và sau bước xếp hạng mới, When so, Then mọi cột có sẵn của `offer_price_rank` bằng nhau (hạng, trung vị, số căn của nhóm, nhãn); `property_offers`, `sale_offers`,
  bậc dữ liệu, số thẻ Căn giá tốt trên cổng Invest và hai công tắc gom tin không đổi. Chiều đỏ: đổi một hạng ở bản sao thì lệnh thoát 1.
- **AC-9** (DB chưa có cột) (cross-layer) Given DB chưa có cột mã nhóm, kể cả cloud trước khi thêm cột, When mở màn và chạy bước xếp hạng, Then chạy như hôm nay, không lỗi. Cloud có cột thì lượt đẩy tự mang cột sang, không sửa `sync-cloud.mjs`;
  giá trị chỉ là mã tin, không tên nguồn, không chữ bài. Chiều đỏ: câu đọc cột không kiểm trước thì đỏ trên DB thiếu cột.
- **AC-10** (lùi) (cross-layer) Given màn đang gom, When áp tệp lùi (bỏ cột), Then số dòng về đúng số tin (718 trên bản đo 26/12), không cần triển khai lại app, và **vẫn** như thế sau khi bước xếp hạng chạy thêm một lượt.
  Áp lại migration rồi xếp hạng thì về đúng số nhóm. Xoá trắng cột chỉ là cách lùi tạm: lượt xếp hạng kế sẽ điền lại; hồ sơ áp ghi rõ điều này.

## Coverage

Bảng phủ ca đầy đủ kèm số đếm từ DB máy thu: thiết kế §3.

- **Trục người rao**: cùng người · khác người (AC-1, AC-6). [CE: 718 tin thật, mỗi tin có tài khoản đăng]
- **Trục dấu nhận**: mã căn · mã hàng · chữ ≥0,8 · chữ 0,5–0,8 · chữ dưới 0,5 (AC-1; hai mức cuối không gom). [CE: phân hoạch của độ giống 0..1 và hai loại mã]
- **Trục dấu loại**: không trái · trái ở một trong bảy trường · một bên thiếu trường (AC-2). [CE: mọi trường định danh dưới dự án mà tin S03 đang có]
- **Trục giá**: bằng · lệch tới 5% · quá 5% (AC-1). [CE: phân hoạch số]
- **Trục cỡ nhóm**: 1 · 2 · từ 3, nhóm bắc cầu qua tin thứ ba (AC-2, AC-6). [CE: phân hoạch số]
- **Trục nơi chạy**: máy thu có cột · chưa có cột · cloud chưa có cột · cloud có cột (AC-9, AC-10). [CE: hai DB, hai trạng thái]
- **Ai đọc phía sau**: năm câu đếm của `deals.ts`, `deals-toa.ts`, sheet (AC-6, AC-7); lượt đẩy cloud (AC-9); thước giá và cổng Invest không đọc cột mới (AC-8).

## Số đổi trên màn

Hàng này xong khi số trên dữ liệu thật đổi, không xong ở lúc gộp. Số đo 26/12 23:00, DB máy thu, chỉ đọc.

| Trên `/ops/deals`, mục Bán | Hôm nay | Sau |
|---|---|---|
| Dòng của tin S03 | 718 | **543** (bớt 175) |
| Số căn khác nhau trong 100 dòng S03 đầu bảng (ước tính theo luật rộng hơn, chữ giống từ 0,3 đến 0,5) | 66–68 | 91–94 |
| Dòng của mọi nguồn, Ops bản cloud | 7.411 | 7.236 |
| Dòng của mọi nguồn, Ops máy thu (thêm 142 dòng S03 «Giá tốt · suy ra», không gom) | 7.553 | 7.378 |
| Dòng ghi nhiều người cùng rao (S03) | 0 | 82 |

Lệnh đo sau áp: câu của màn (`dealsNheSql`) chạy qua `probes/dem-man.mjs`, viết ở bước dựng, chỉ đọc. Số trôi theo ngày nên ngưỡng tính theo tỉ lệ (AC-3).

## Out of scope

- Duyệt thẻ này chỉ cho viết mã và chấm. Migration trên máy thu áp theo chữ ký Cổng Bằng chứng; thêm cột trên Supabase cần lời riêng của Mạnh lúc áp.
- Cổng Invest: 709 tin S03 hiện 369 thẻ vì cổng gom theo người bán («+N tin tương tự»). Gom thêm theo căn thì còn khoảng 305 thẻ. Hàng riêng, vì cách gom ấy cố ý trộn nhiều căn của một người: 1.166 trong 1.672 cặp nó gom trái nhau về mã căn, toà, giá hay trường khác.
- Phần lặp còn lại sau hàng này: hạ mức chữ xuống 0,5 thì còn 488 dòng, tức ít nhất vài chục dòng nữa vẫn lặp. Không gom vì ở mức ấy bắt đầu có cặp sai (Hỏi-1).
- Tin cho thuê (1.761 tin S03): chưa đọc tay cặp nào, để sau khi tin bán chạy ổn.
- Tin S03 trùng căn với tin S06, và tin «Giá tốt · suy ra» thiếu diện tích: không gom.
- 13 cặp chung mã hàng mà giá lệch quá 5%: giữ hai dòng, vì chưa biết giá nào còn hiệu lực.
- Thước giá: hai tin cùng căn vẫn góp hai phiếu vào trung vị. Sửa chỗ này làm đổi hạng của mọi tin, cần hàng riêng có số đo riêng.
- Bậc Gắn căn: nhóm này không phải gắn căn và không nâng bậc dữ liệu, vì CONTEXT.md đòi định danh duy nhất.
- Nút «không cùng căn» cho người vận hành tách tay: chưa làm, nhóm sai thì mọi tin vẫn mở được trong sheet.
- Hai công tắc gom tin, `pipeline/transform-zalo.mjs`, `pipeline/lib/dvhc.mjs`, `pipeline/sync-cloud.mjs`: không sửa (PL22, HT98 đang giữ).

## Notes

- Hỏi-1: mức chữ giống để coi là chép bài của nhau. Khuyến nghị: 0,8, còn 543 dòng. Phiên thợ đọc 40 cặp ở mức này (chữ ≥0,8 hoặc chung mã căn), cả 40 cùng căn; đọc thêm 8 mã hàng mà chữ dưới 0,8, cả 8 cùng căn. So chéo: 0/146 cặp khác mã hàng, 0/13 cặp trái trục.
  Giới hạn: một người đọc, nhiều cặp chung nhóm, nên mức sai thật có thể tới khoảng 9–12%; AC-4 đo lại chặt hơn trước khi trình ký. Lối khác: 0,5, còn 488 dòng, nhưng ở dải 0,5–0,8 đọc 30 cặp có 1 sai, 2 chưa chắc, và 8 trong 22 cặp so được trục bị trái nhau.
- Hỏi-2: chỉ đổi màn Ops ở vòng này, cổng Invest là hàng sau. Khuyến nghị: Ops trước, để đội nhìn nhóm thật vài ngày trước khi người mua thấy. Lối khác: làm cả hai, thì vòng dài thêm và cách gom «+N tin tương tự» đã ký ở CG7 phải sửa.
- Hỏi-3: chuẩn bị cả cột trên Supabase để màn Ops bản cloud cũng gom. Khuyến nghị: có, một cột để trống được, xoá là về như cũ; lời áp vẫn hỏi riêng ở Cổng Bằng chứng. Lối khác: chỉ máy thu, thì mở Ops từ xa vẫn thấy 718 dòng.
- Đứng trên GT17 (đã áp 26/12). Số migration xin giám sát ở bước kế hoạch.
- Chưa có số liệu nền: đường nền chạm DB nên xin lượt trên M5 trước khi viết mã, không chạy trong đêm 26/12.
- Kho công khai: hồ sơ, test, probe không chứa chữ bài, tên, SĐT, mã hàng thật.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-27:
  - Trong hợp đồng, AC-2: hướng viết có gạch nối hay gạch chéo («Đông - Nam», «Tây/Bắc») không được đọc, nên hai căn khác hướng viết kiểu ấy có thể chung một dòng; đo 27/12 chưa tin nào viết như vậy.
  - Ngoài-1: Trên màn Căn giá tốt, cùng một người có lúc được gọi là «người rao», lúc là «người đăng», còn chỗ khác trong sản phẩm gọi là «người bán». Người dùng có thể phải dừng lại để hiểu đó là một.
  - Ngoài-2: Khi bài đăng ghi liền cả hướng nhà và hướng ban công, máy có thể đọc sót một hướng và để cùng một căn hiện thành hai dòng.
  - Ngoài-3: Con số «không có cặp tin nào trái nhau trong một nhóm» mới được chứng minh chắc chắn cho mã căn. Với toà, tầng, hướng, giá và các dấu khác, một nhóm gộp nhầm có thể không bị phép đo phát hiện.
  - Ngoài-4: Số đếm cạnh các lựa chọn lọc mới được thử ở ô Hướng. Nếu ô tầm nhìn, nội thất hay giấy tờ đếm một căn thành nhiều, sẽ không có phép thử nào báo.
  - Ngoài-5: Không có phép thử nào thật sự chặn việc tin từ nguồn khác bị gom chung vào nhóm. Nếu sau này ai đó nới phần gom, lỗi có thể lọt mà không ai được báo.
  - Ngoài-6: Phép kiểm trên dữ liệu thật không chạy phần dành cho các tin «Giá tốt · suy ra» và phần đọc khi mở một tin. Nếu chỗ đó hỏng, người dùng có thể gặp lỗi khi mở màn mà phép kiểm vẫn báo đạt.
  - Ngoài-7: Phép kiểm việc đưa nhóm cùng căn lên bản cloud không xác nhận giá trị gửi đi có đúng không. Nếu gửi rỗng hoặc sai, màn Ops bản cloud có thể không gom hoặc gom nhầm mà không được báo trước.
<!-- <<<GIOI-HAN-0201 -->
  - AC-4, Mạnh «Đồng ý» 2027-01-02T02:14:40Z, chỉ cho đúng bảng đọc tay vòng 2 (khoá theo mã băm): hai người đọc mới ngờ 5 và 6 nhóm bán trên 115, cận trên 95% là 10,9%, quá trần 10%. Không nhóm nào bị kết luận là khác căn; cả 7 nhóm bị ngờ chỉ dựa vào chữ giống nhau và đã được gom từ 27/12. Trần 10% giữ nguyên cho mọi bảng khác. Sửa ở GT25 «siết dấu chữ tin bán».
<!-- GIOI-HAN-0201>>> -->
