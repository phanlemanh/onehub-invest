---
schema_version: 1
feature: "Gom hai tầng và gộp tin đổi giá của S03 bật được trên máy thu bằng một lệnh có kiểm điều kiện, sau khi ba lỗi của GT6 đã sửa và giá trên mét vuông người rao viết được giữ"
slug: bat-doi-gia-cung-can
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-23-bat-doi-gia-cung-can-design.md
---

# Acceptance Contract: bat-doi-gia-cung-can

## Context

Hàng GT17 «bật đổi giá cùng căn», mở theo phán của giám sát ngày 23/12 sau lượt chấm 5 của GT6 (`doi-gia-cung-can`, PR 842). GT6 gộp với công tắc
tắt và migration 176 chưa áp. Ba tiêu chí của GT6 chưa đạt trọn khi công tắc bật: AC-9 (bài nạp muộn để lại dòng lịch sử giá sai), AC-1
(tắt sau khi bật để lại dấu cũ), AC-4 (bài chỉ ghi giá trên mét vuông làm mất giá mới).

Đo ngày 23/12 trên bản chép DB máy thu ở M5 (bài mới nhất 20/12) thêm một lỗi chạy ngay khi gom hai tầng (GT5) bật, kể cả lúc GT6 tắt: 232 trong
30.091 tin S03 đổi giá trên mét vuông so với mã trước GT6. 4 tin đổi đúng, vì có thêm diện tích (Mạnh duyệt sửa 18/12). 228 tin kia bị tính đè lên
số người rao viết: lệch trung vị 0,5%, 6 tin lệch trên 20%, 2 tin thành khoảng 2,8 tỷ/m² vì diện tích đọc nhầm thành 1 m².

**Điều kiện từ 23/12 (giám sát):** không bật `gom-tin:hai-tang` khi mã PR 842 đã ở `main` mà GT17 chưa gộp. GT5 không có tờ áp riêng, nên điều kiện
ghi ở đây và ở sổ số migration.

Source input: phán của giám sát (U1-18); `_acceptance/doi-gia-cung-can/review-findings.md`; `_acceptance/doi-gia-cung-can/ho-so-ap.md` mục 6.

## Criteria

- **AC-1** (giữ giá trên mét vuông người rao viết) (cross-layer) Given bản chép DB máy thu với `gom-tin:hai-tang` bật và `gom-tin:doi-gia` tắt, When chạy lượt nạp
  S03 bằng mã GT17 và bằng mã trước GT6 (`1c389fe40`), Then `price_perm2` chỉ khác ở các tin có thêm diện tích (228 tin về 0, 4 tin có thêm diện tích
  giữ nguyên trên bản chép 20/12), và giá, tập bài, độ tin cậy, lịch sử giá bằng nhau trên mọi tin. Giá và diện tích của tin cùng lấy từ một bài
  thì dùng số bài ấy ghi; diện tích lấy từ bài khác thì tính lại. Chiều đỏ: mã PR 842 (`49cb0508f`) cho 228 tin lệch, lệnh thoát 1, thông điệp
  ghim số tin.
- **AC-2** (giá trên mét vuông vô lý) Given tin có `price_perm2` sau AC-1 quá 1 tỷ/m², When dựng tin, Then `price_perm2` trống, giá và diện tích giữ nguyên; đúng 1 tỷ/m² thì
  giữ. Trần áp lên số cuối cùng: tin 1 m² mà bài có ghi giá trên mét vuông hợp lý thì giữ số bài ghi. Hai ca trống dựng từ giá và diện tích của hai tin thật (2,799 tỷ và
  2,75 tỷ trên 1 m²), bài không ghi giá trên mét vuông. Trên bản chép: 0 tin quá trần; lệnh in số tin bị để trống. Chiều đỏ: bản đột biến bỏ trần thì hai ca ấy đỏ, thông điệp
  ghim giá trị mong và giá trị thấy.
- **AC-3** (bài nạp muộn; AC-9 của GT6) (cross-layer) Given tin có chuỗi giá đã ghi lịch sử, When một bài đăng giữa chuỗi tới ở lượt nạp sau, Then các dòng
  `price_change` có khoá bài của tin bằng đúng chuỗi dựng lại từ mọi bài: dòng sai được sửa, dòng dư được rút, dòng thiếu được thêm. Hai ô: bài
  muộn mang giá mới · bài muộn làm một lần đổi giá biến mất. Chiều đỏ: bộ ghi của PR 842 làm cả hai ô đỏ, thông điệp ghim dòng lệch.
- **AC-4** (bật rồi tắt; AC-1 của GT6) (cross-layer) Given lượt nạp đã chạy với hai công tắc bật, When tắt `gom-tin:doi-gia` và nạp lại, Then tập bài, giá, giá trên
  mét vuông, ba cột tín hiệu và số dòng lịch sử giá S03 bằng lúc chưa từng bật trên mọi tin của bản chép; bật lại thì tập bài, giá, tín hiệu và
  lịch sử bằng lần bật đầu. Dòng của trigger 059 (giờ ghi là giờ nạp, không phải giờ đăng bài) còn
  nguyên id và mọi cột, kể cả khi cùng giá cũ, giá mới với một lần đổi trong chuỗi. So tin theo tập bài, vì tin tách ra có thể nhận
  `offer_id` khác lúc trước (trong cùng căn, có đường nối, như AC-7 của GT5); so lịch sử bằng tập dòng, không bằng số dòng. Chiều đỏ: mã PR 842 để lại tín hiệu cũ, lệnh thoát 1, thông điệp ghim
  số tin lệch.
- **AC-5** (bài chỉ ghi giá trên mét vuông; AC-4 của GT6) (cross-layer) Given cụm tin cùng căn có một tin chỉ ghi giá trên mét vuông, When gom, Then quy ra giá đồng
  lệch quá 2% so với giá đang rao lúc ấy, hoặc không có diện tích để so, thì tin đó đứng riêng với giá trên mét vuông của mình; lệch trong 2% thì gộp;
  cụm không bài nào ghi giá đồng thì không loại tin nào. Bài ấy đứng đầu chuỗi thì so với bài giá đồng đầu tiên. Lượt nạp
  in số tin đứng riêng kiểu này; số trên bản chép ghi ở Hỏi-2. Một assert mỗi ô. Chiều đỏ: bản đột biến bỏ bước loại thì ô lệch đỏ, thông điệp ghim
  tên ô.
- **AC-6** (lùi 176 rồi áp lại) (cross-layer) Given DB đã nạp với hai công tắc bật, When áp tệp lùi 176, áp lại 176 rồi nạp, Then số dòng `price_change` S03 không đổi,
  mỗi dòng của chuỗi có lại khoá bài, tập bài, giá, tín hiệu bằng trước khi lùi. Chiều đỏ: bộ ghi của PR 842 nhân đôi dòng có khoá bài, lệnh thoát 1,
  thông điệp ghim số dòng.
- **AC-7** (lệnh bật có kiểm) (cross-layer) Given `pipeline/cong-tac-gom-tin.mjs`, When bật một công tắc mà thiếu điều kiện, Then thoát 3, in mọi điều kiện thiếu và
  không ghi dòng `ops_audit` nào. Cả hai công tắc đòi: hồ sơ GT17, PL20 (`ghep-tin-vao-danh-muc`), GT8 (`ro-quang-cao-ngoai-so-tin`) đã ký Cổng Bằng chứng (`status: signed-off`) ở cây đang chạy; không có
  lượt nạp S03 đang chạy; và ở DB thật `oneinvest` thì lệnh chạy từ checkout chính, mã đã nằm trong `origin/main`, `pipeline/` không sửa dở (lượt nạp theo lịch chạy mã của cây ấy). `doi-gia` đòi thêm `gom-tin:hai-tang` đang bật và 176 đã áp; `hai-tang` đòi `gom-tin:doi-gia` đang tắt. Đủ điều kiện thì ghi đúng một dòng kèm
  trạng thái lúc bật; `--thu` không ghi; tắt không cần điều kiện, kể cả tắt `hai-tang` khi `doi-gia` còn bật (AC-9); sai cờ thoát 2 trước khi mở DB. Lượt nạp in cảnh báo khi công tắc đang bật bằng dòng gõ tay, và vẫn chạy
  theo công tắc. Chiều đỏ: bản đột biến bỏ từng điều kiện làm đỏ đúng ca của điều kiện ấy; giữ một lượt nạp mở thì lệnh bật thoát 3.
- **AC-8** (GT6 không lùi) (cross-layer) Given bản chép DB máy thu với hai công tắc bật bằng lệnh của AC-7, When nạp hai lần, Then cặp tin chỉ khác giá phần gộp được bằng 0
  (nền 329 trên bản chép 20/12); số dòng `price_change` có khoá bài mỗi tin bằng số lần giá đổi trong chuỗi bài, đếm bằng SQL độc lập; 0 `offer_id`
  cũ mất đường nối; lượt hai không đổi gì. Chiều đỏ: chèn một dòng trùng (tin, bài) vào bản sao thì lệnh thoát 1.
- **AC-9** (chặng một và đường lùi) (cross-layer) Given bản chép DB máy thu chạy đúng chuỗi sau nạp của lượt theo lịch (phường theo dự án, bait gap, hạng giá), When đi qua các trạng thái dưới, Then:
  - vừa gộp, chưa có 176, hai công tắc tắt: lượt nạp bằng mã GT17 thoát 0 và không đổi gì so với mã trước GT6 (tập bài, giá, giá trên mét vuông, khu, độ tin cậy, tập dòng lịch sử giá);
  - bật `gom-tin:hai-tang`: lệnh in trước và sau số tin S03 sống, số tin từ hai bài trở lên, số tin nghỉ, số tin và số dòng bán S03 trên Căn giá tốt (cùng điều kiện với `dealsSql`); 0 `offer_id`
    cũ mất đường nối;
  - tắt `hai-tang` từ chặng một, tắt `doi-gia` từ chặng hai, và tắt thẳng `hai-tang` khi `doi-gia` còn bật: so theo tập bài (`offer_id` có thể đổi, có đường nối, như AC-7 của GT5), 0 tin khác lúc
    trước khi bật ở loại, giá, giá trên mét vuông, diện tích, độ tin cậy; tin khác ở phường, dự án hay số phòng ngủ thì lệnh in từng trường và tối đa 10 tin mỗi trường; số tin bán S03 trên Căn giá
    tốt lệch không quá 2%. Ba trường ấy do bước phân xử phát biểu và thẻ nhóm quyết, phụ thuộc trạng thái trước lượt nạp (xem «Out of scope»).
  Chiều đỏ: xoá đường nối của một tin nghỉ, và đổi giá một tin, ở bản sao thì lệnh thoát 1, thông điệp ghim tin.

## Coverage

- **Trục công tắc**: tắt cả hai, ngay sau khi gộp (AC-9) · hai tầng bật mà đổi giá tắt (AC-1) · bật lần đầu (AC-8) · bật hai lượt liền (AC-8) · bật rồi tắt · tắt rồi bật lại (AC-4).
- **Trục nguồn của giá trên mét vuông**: bài ghi cả giá lẫn giá trên mét vuông · chỉ ghi giá · chỉ ghi giá trên mét vuông; diện tích cùng bài · bài khác ·
  không có (AC-1, AC-2, AC-5).
- **Trục thứ tự bài tới kho**: đúng thứ tự đăng · muộn chen giữa · muộn làm mất một lần đổi (AC-3).
- **Trục lược đồ**: chưa có 176 (AC-7, AC-9) · có 176 (AC-8) · lùi rồi áp lại (AC-6).
- **Trục điều kiện bật**: ba hồ sơ, lượt nạp đang chạy, `hai-tang`, 176, `doi-gia`; thiếu từng cái và thiếu cùng lúc (AC-7).
- **Trục chặng áp**: tắt cả hai → chặng một (AC-9) → chặng hai (AC-8).
- **Bên đọc phía sau**: `offer_price_rank` và cổng Invest đọc `price_perm2` (AC-1, AC-2); `property_price_history` và bậc B5 đọc lịch sử giá (AC-3,
  AC-4, AC-6, AC-8).

## Số đổi trên màn

Hàng này không thuộc diện miễn của hàng nền: xong khi số trên dữ liệu thật đổi. **Một chữ ký phủ cả hai công tắc**, áp hai chặng trong một buổi. Số nền đo lại ngay trước khi áp.

| Chặng | Số đổi | Trước → sau trên bản chép 20/12 |
|---|---|---|
| Một: gom hai tầng | tin S03 sống | 16.451 → 30.091 |
| Một: gom hai tầng | tin S03 từ hai bài trở lên | 12.105 → 13.499 |
| Một: gom hai tầng | tin bán S03 trên Căn giá tốt | 622 → 655 |
| Hai: đổi giá | cặp tin cùng người, cùng căn chỉ khác giá | 329 → 0 |
| Hai: đổi giá | tin S03 sống | 30.091 → 29.875 |
| Hai: đổi giá | tin bán S03 trên Căn giá tốt | 655 → 647 |
| Hai: đổi giá | tin có ít nhất một lần đổi giá trong lịch sử theo bài | 0 → 140 |

Thứ tự áp: sao lưu → 176 → `cong-tac-gom-tin.mjs hai-tang bat` → một lượt nạp S03 → kiểm chặng một. Đúng mới sang `doi-gia bat` → một lượt nạp → kiểm chặng hai. Hai loại số khi kiểm:

- **Bất biến, lệch một cũng dừng và lùi chặng ấy bằng lệnh `tat`:** 0 `offer_id` mất đường nối, 0 tin quá 1 tỷ/m², 0 cặp chỉ khác giá còn sót (chặng hai), lịch sử giá khớp phép đếm độc lập (chặng hai).
- **Số trôi theo ngày:** so với lượt chạy thử trên bản chép lấy trong 24 giờ trước buổi áp, lệch quá 2% thì dừng và báo. Bảng trên là số của bản chép 20/12, để người ký thấy cỡ thay đổi.

Lượt đẩy cloud chạy mỗi 15 phút, nên hồ sơ áp phải có bước giữ nó từ lúc nạp tới khi kiểm xong từng chặng; không giữ được thì không áp. `ho-so-ap.md`, viết trước Cổng Bằng chứng, có đủ năm thứ
cho từng chặng: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau.
Thẻ Cổng Bằng chứng nói rõ chữ ký phủ cả hai công tắc.

## Out of scope

- Sửa bộ đọc đọc nhầm diện tích thành 1 m²: hàng GT18 «rào diện tích đọc nhầm», chưa mở. Bản chép 20/12 có 5 tin S03 diện tích từ 1 đến 5 m², 2 tin đủ điều kiện hiện trên cổng.
  AC-2 chỉ chặn hậu quả ở giá trên mét vuông.
- Từ chối dòng `ops_audit` gõ tay ở lượt nạp: phép đo đã ký của GT5 và GT6 ghi công tắc bằng dòng như thế. Lượt nạp chỉ cảnh báo (AC-7).
- Lùi công tắc không trả lại từng byte ở phần suy ra. Đo trên bản chép 20/12: tắt thẳng `hai-tang` thì 4 tin khác phường và dự án, 2 tin khác số phòng ngủ, Căn giá tốt 622 → 615; chỉ tắt
  `doi-gia` thì 3 tin khác số phòng ngủ, Căn giá tốt không đổi. Bốn tin khác phường có cả khi `doi-gia` chưa từng bật, nên không do hàng này. Bật `hai-tang` còn sinh 2 dòng lịch sử giá của trigger
  059, tắt không rút. Cách phân xử phụ thuộc trạng thái là việc của lớp phát biểu, cần hàng riêng nếu muốn sửa.
- Lần đổi giá thật rơi đúng vào lượt nạp dọn vết sau khi tắt `doi-gia`: lượt ấy chặn trigger 059, nên không có dòng lịch sử cho lần đó. Chỉ một lượt, và chỉ khi có vết để dọn.
- Trần giá trên mét vuông cho tin thuê: bản chép có 2 tin thuê trên 5 triệu/m², chưa đủ căn cứ đặt trần riêng.
- Ba cột tín hiệu lên cloud hay hiện trên Căn giá tốt, cổng Invest: cần lời riêng cho DDL cloud.

## Notes

- Hỏi-1: tắt công tắc thì xoá dòng lịch sử giá có khoá bài và ba cột tín hiệu của S03. Khuyến nghị: xoá, vì cả hai dựng lại được từ bài (dòng của trigger 059 không bị xoá) và để lại thì tắt
  không phải đường lùi sạch. Lối khác: giữ lại, thì sau khi tắt lịch sử giá có dòng của tin đã tách.
- Hỏi-2: bài chỉ ghi giá trên mét vuông lệch quá 2% thì đứng thành tin riêng (bản chép 20/12: chưa có tin nào rơi vào ca này). Khuyến nghị: đứng riêng, không suy ra giá đồng người rao không viết. Lối khác: nhân với
  diện tích thành giá hiện hành, thì căn còn một dòng nhưng giá hiện là số máy tính ra.
- Hỏi-3: trần 1 tỷ/m². Khuyến nghị: 1 tỷ; tin S03 cao nhất trên bản chép là 661 triệu/m². Lối khác: 700 triệu, thì chặn chặt hơn nhưng gần số thật hơn.
- Điều kiện bật của hợp đồng GT5 («PL20 chấm AC-8 và GT8 đã gộp») đã đạt trên `main`: PL20 AC-8 đạt ở báo cáo Mạnh ký 24/11, GT8 Mạnh ký 02/12.
- Đứng trên GT6: chỉ mở PR sau khi PR 842 vào `main`. Cùng sửa `pipeline/transform-zalo.mjs`.
- Test chạm DB và lệnh trên bản chép chỉ chạy trên M5 hoặc dưới khoá s4. Kho công khai: ca thử không chứa chữ bài, tên, SĐT thật.
