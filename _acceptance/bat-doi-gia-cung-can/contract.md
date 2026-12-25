---
schema_version: 1
feature: Gom hai tầng và gộp tin đổi giá của S03 bật được trên máy thu bằng một lệnh có kiểm điều kiện, sau khi ba lỗi của GT6 đã sửa và giá trên mét vuông người rao viết được giữ
slug: bat-doi-gia-cung-can
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-23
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

Đo thêm: bật gom hai tầng bằng mã đang ở `main` thì tin S03 sống tăng 16.451 → 30.091, và phần lớn mức tăng không phải căn mới. 13.678 tin tăng xếp được gồm 3.526 tin có chữ và 10.152 tin chỉ có ảnh;
9.659 tin ảnh là bài đăng lại đúng bộ ảnh cũ. Lúc tắt, 11.220 bài chỉ có ảnh gom thành 1.068 tin; bật thì thành 11.220 tin, dù chỉ có 1.560 bộ ảnh khác nhau. Mẫu 60 tin ảnh: 56 cùng bộ ảnh, mọi trường giống hệt.
Nguồn: bản sửa vòng 3 của GT5 cho mỗi bài chữ rỗng thành một tin riêng (`_acceptance/khoa-gom-hai-tang/decisions.jsonl`, dòng `d-20261218T004124Z-44`, đã ghi trước giá phải trả này). AC-10 chữa.

**Điều kiện từ 23/12 (giám sát):** không bật `gom-tin:hai-tang` khi mã PR 842 đã ở `main` mà GT17 chưa gộp. GT5 không có tờ áp riêng, nên điều kiện
ghi ở đây và ở sổ số migration.

Source input: phán của giám sát (U1-18); `_acceptance/doi-gia-cung-can/review-findings.md`; `_acceptance/doi-gia-cung-can/ho-so-ap.md` mục 6.

## Criteria

- **AC-1** (giữ giá trên mét vuông người rao viết) (cross-layer) Given bản chép DB máy thu với `gom-tin:hai-tang` bật và `gom-tin:doi-gia` tắt, When chạy lượt nạp
  S03 bằng mã GT17 và bằng mã trước GT6 (`1c389fe40`), Then `price_perm2` chỉ khác ở các tin có thêm diện tích (228 tin về 0, 4 tin có thêm diện tích
  giữ nguyên trên bản chép 20/12), và giá, tập bài, độ tin cậy, lịch sử giá bằng nhau trên mọi tin có chữ (tin chỉ có ảnh gom lại theo AC-10). Giá và diện tích của tin cùng lấy từ một bài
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
  in số tin đứng riêng kiểu này; số trên bản chép ghi ở Hỏi-3. Một assert mỗi ô. Chiều đỏ: bản đột biến bỏ bước loại thì ô lệch đỏ, thông điệp ghim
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
- **AC-10** (bài đăng lại đúng bộ ảnh) (cross-layer) Given các bài S03 chỉ có ảnh, When `gom-tin:hai-tang` bật, Then các bài có trọn tập băm tệp bằng nhau và cùng nhãn đọc là một tin, kể cả khi người khác đăng lại:
  tin đứng tên người đăng sớm nhất, như AC-4 của GT9 đã ký. Đứng thành tin riêng: hai bộ ảnh khác nhau dù mọi trường giống nhau · bộ ảnh trùng một phần hay lồng nhau · cùng bộ ảnh mà hai nhãn đọc khác nội dung ·
  bài không có băm tệp. Bài ảnh không nhập vào tin có chữ. Trên bản chép, đếm theo tập băm tệp (không theo khoá gom): 0 bộ ảnh cùng nhãn nằm ở hai tin, 0 tin mang hai bộ ảnh; lệnh in số bộ còn hai tin vì nhãn khác nội dung,
  số tin gộp nhiều người đăng và số bài của người đăng sau; mọi người đăng của các bài ấy tra được từ tin qua danh sách bài, 0 người mất. Chiều đỏ: mã PR 842 cho hơn 9.000 tin dư; bản đột biến dồn mọi bài ảnh của một người thành một tin (lỗi vòng 3 của GT5) làm đỏ ô hai bộ ảnh; thông điệp ghim số tin mong và thấy.
  Phép đo đột biến của GT5 (`ham-gom.sh`) vẫn xanh, không sửa thước.

## Coverage

- **Trục công tắc**: tắt cả hai, ngay sau khi gộp (AC-9) · hai tầng bật mà đổi giá tắt (AC-1) · bật lần đầu (AC-8) · bật hai lượt liền (AC-8) · bật rồi tắt · tắt rồi bật lại (AC-4).
- **Trục nguồn của giá trên mét vuông**: bài ghi cả giá lẫn giá trên mét vuông · chỉ ghi giá · chỉ ghi giá trên mét vuông; diện tích cùng bài · bài khác ·
  không có (AC-1, AC-2, AC-5).
- **Trục thứ tự bài tới kho**: đúng thứ tự đăng · muộn chen giữa · muộn làm mất một lần đổi (AC-3).
- **Trục lược đồ**: chưa có 176 (AC-7, AC-9) · có 176 (AC-8) · lùi rồi áp lại (AC-6).
- **Trục điều kiện bật**: ba hồ sơ, lượt nạp đang chạy, `hai-tang`, 176, `doi-gia`; thiếu từng cái và thiếu cùng lúc (AC-7).
- **Trục chữ của bài**: có chữ (AC-1, AC-8) · chỉ có ảnh (AC-10).
- **Trục bộ ảnh**: cùng tập băm · trùng một phần · lồng nhau · khác hẳn · không có băm; cùng nhãn · nhãn khác nội dung; cùng người · khác người (AC-10).
- **Trục chặng áp**: tắt cả hai → chặng một (AC-9) → chặng hai (AC-8).
- **Bên đọc phía sau**: `offer_price_rank` và cổng Invest đọc `price_perm2` (AC-1, AC-2); `property_price_history` và bậc B5 đọc lịch sử giá (AC-3,
  AC-4, AC-6, AC-8).

## Số đổi trên màn

Hàng này không thuộc diện miễn của hàng nền: xong khi số trên dữ liệu thật đổi. **Một chữ ký phủ cả hai công tắc**, áp hai chặng trong một buổi. Số nền đo lại ngay trước khi áp.

| Chặng | Số đổi | Trước → sau trên bản chép 20/12 |
|---|---|---|
| Một: gom hai tầng | tin S03 sống | 16.451 → 20.432 |
| | trong đó có chữ | 15.383 → 18.871 |
| | trong đó chỉ có ảnh (ở lại máy thu, không lên cloud) | 1.068 → 1.561 |
| Một: gom hai tầng | tin S03 từ hai bài trở lên | 12.105 → 14.592 |
| Một: gom hai tầng | tin bán S03 trên Căn giá tốt | 622 → 655 |
| Một: gom hai tầng | tin S03 người mua thấy được trên cổng Invest | 3.611 → 3.785 |
| Hai: đổi giá | cặp tin cùng người, cùng căn chỉ khác giá | 329 → 0 |
| Hai: đổi giá | tin S03 sống | 20.432 → 20.216 |
| Hai: đổi giá | tin S03 người mua thấy được trên cổng Invest | 3.785 → 3.731 |
| Hai: đổi giá | tin bán S03 trên Căn giá tốt | 655 → 647 |
| Hai: đổi giá | tin có ít nhất một lần đổi giá trong lịch sử theo bài | 0 → 140 |

Đo 23/12 bằng mã có AC-10. **Vì sao tin tăng 3.981:** gom hiện nay dồn nhiều căn khác nhau của một người vào một tin (2.327 tin cũ bị tách). Hai người đọc 60 tin tăng lấy ngẫu nhiên, so với tin cùng gốc: phiên thợ, và một tác tử Haiku không thấy nhãn của người đầu
(phân loại từng tin ở `doc-tay-60-tin-tang.tsv`, không kèm chữ bài):

| Phân loại | Người 1 | Người 2 | Cả hai cùng chọn |
|---|---|---|---|
| rõ khác căn (khác toà, khác khu, khác nội thất) | 19 | 17 | 17 |
| nhiều khả năng cùng căn | 20 | 29 | 19 |
| không rõ | 13 | 6 | 3 |
| chỉ có ảnh, khác bộ ảnh | 7 | 7 | 7 |
| không phải tin rao căn | 1 | 1 | 1 |

Khớp 47/60 (kappa 0,70). Không cặp nào một người nói cùng căn mà người kia nói khác căn; 13 chỗ lệch đều dính ô «không rõ», 10 chỗ người 2 nghiêng về cùng căn.
Vậy bật lên thì tách đúng nhiều căn đang bị dồn, và cũng **tách nhầm từ 32% (người 1: 33%) đến 48% (người 2) mức tăng**; tính cả sai số lấy mẫu (Wilson 95%) là khoảng 900 đến 2.400 tin.
Luật gom của GT5 chọn tách khi thiếu chứng cứ; hàng này không nới luật ấy (câu đầu ở thẻ).

**Người mua thấy bao nhiêu:** trong 3.488 tin có chữ tăng ở chặng một, chỉ 174 tin đủ điều kiện hiện trên cổng Invest (3.611 → 3.785); sau chặng hai còn hơn lúc chưa bật 120 tin (3,3%), gồm 85 tin bán và 35 tin thuê. Đếm bằng đúng
điều kiện hiện của app (`VISIBLE` ở `app/src/lib/offers-public.ts`), mốc 30 ngày tính từ bài mới nhất của bản chép; tin chỉ có ảnh: 0.

Đối chứng: DB thử riêng nạp ba lượt khi tắt thì 0 tin đổi, Căn giá tốt 622 cả ba lượt. Đường nối: 0 `offer_id` mất nối ở cả hai chặng. Bài ảnh: 11.220 bài là 1.560 bộ ảnh, thành 1.561 tin; một bộ ảnh ở hai tin vì hai nhãn
đọc khác nội dung; 0 tin mang hai bộ ảnh (trước khi bật có 286 tin như vậy). 35 tin gộp nhiều người đăng, 182 bài của người đăng sau; 177 người đăng đều tra được từ tin.

Thứ tự áp: sao lưu → 176 → `cong-tac-gom-tin.mjs hai-tang bat` → một lượt nạp S03 → kiểm chặng một. Đúng mới sang `doi-gia bat` → một lượt nạp → kiểm chặng hai. Hai loại số khi kiểm:

- **Bất biến, lệch một cũng dừng và lùi chặng ấy bằng lệnh `tat`:** 0 `offer_id` mất đường nối, 0 tin quá 1 tỷ/m², 0 cặp chỉ khác giá còn sót (chặng hai), lịch sử giá khớp phép đếm độc lập (chặng hai).
- **Số trôi theo ngày:** so với lượt chạy thử trên bản chép lấy trong 24 giờ trước buổi áp, lệch quá 2% thì dừng và báo. Bảng trên là số của bản chép 20/12, để người ký thấy cỡ thay đổi.

**Lượt đẩy cloud phải tạm dừng trong buổi áp.** Lượt ấy chạy mỗi 15 phút và chưa có chốt tạm dừng; khoảng trống giữa hai lượt không đủ để nạp, kiểm và lùi, nên số chưa kiểm có thể lên cổng
Invest. ZV (qua điều phối liên làn) tạm dừng lịch `com.oneinvest.cloud-sync` trước khi nạp chặng một và bật lại sau khi kiểm xong chặng cuối hoặc sau khi lùi xong. Việc này chỉ làm khi **Mạnh cho phép đích danh**;
chữ ký Cổng Bằng chứng không tự phủ nó. Không có lời ấy thì không áp. Hàng này không dựng chốt mới.
Thẻ Cổng Bằng chứng có một mục riêng, lời thường: dừng trong bao lâu, ai dừng, ai bật lại, kiểm đã bật lại bằng gì (lịch có mặt trong launchd và một lượt đẩy kết thúc mã 0 sau giờ bật lại).

`ho-so-ap.md`, viết trước Cổng Bằng chứng, có đủ năm thứ cho từng chặng: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau. Bản sao lưu phải có bảng phát biểu
(dự án, số phòng ngủ), vì tắt công tắc không rút phát biểu sinh lúc bật; muốn lùi trọn thì trả bảng ấy rồi nạp lại. Thẻ Cổng Bằng chứng nói rõ chữ ký phủ cả hai công tắc.

**Hồ sơ đã ký bị cũ vì hàng này:** chỉ GT6 (`doi-gia-cung-can`), đo 23/12 trên `main` 6b98a3884. GT5 (`khoa-gom-hai-tang`) và GT9 (`bai-anh-thanh-tin-s03`) đã cũ sẵn trên `main` vì tệp khác, và
hàng này chạm thêm tệp của hai hồ sơ ấy. Ba hồ sơ ghim lại cùng làn trước Cổng Bằng chứng.

## Out of scope

- Duyệt thẻ này chỉ cho viết mã và chấm: không áp migration 176, không bật công tắc nào, không tạm dừng lượt đẩy cloud. Hai công tắc bật bằng một chữ ký ở Cổng Bằng chứng; tạm dừng lượt đẩy cloud trong buổi áp hỏi riêng ở đó, không có lời ấy thì không áp.
- Ba hồ sơ đã ký GT5 (`khoa-gom-hai-tang`), GT6 (`doi-gia-cung-can`), GT9 (`bai-anh-thanh-tin-s03`) phải đo lại vì hàng này sửa tệp của chúng: máy đo lại cả ba trước Cổng Bằng chứng, lúc này không cần duyệt gì thêm. Chỗ đổi hành vi GT5 đã ký là Hỏi-5.
- Sửa bộ đọc đọc nhầm diện tích thành 1 m²: hàng GT18 «rào diện tích đọc nhầm», chưa mở. Bản chép 20/12 có 5 tin S03 diện tích từ 1 đến 5 m², 2 tin đủ điều kiện hiện trên cổng.
  AC-2 chỉ chặn hậu quả ở giá trên mét vuông.
- Từ chối dòng `ops_audit` gõ tay ở lượt nạp: phép đo đã ký của GT5 và GT6 ghi công tắc bằng dòng như thế. Lượt nạp chỉ cảnh báo (AC-7).
- Lùi công tắc không trả lại từng byte ở phần suy ra. Đo trên bản chép 20/12: nạp ba lượt liền khi hai công tắc tắt thì 0 tin đổi, nên phần lệch dưới đây là dấu vết của việc bật, không phải số tự trôi.
  Tắt thẳng `hai-tang`: 4 tin khác phường và dự án, 3 tin khác số phòng ngủ, Căn giá tốt 622 → 615. Nguyên nhân đã chứng bằng thử nghiệm trả từng loại phát biểu về lúc chưa bật rồi nạp lại:
  - phát biểu dự án: lượt nạp khi bật ghi phát biểu dự án mới lên bài của tin đã tách, tắt không rút (34 dòng mới, 18 dòng cũ đã rút). Trả lại thì 4 tin về đúng phường, dự án cũ;
  - phát biểu số phòng ngủ: cùng cách, 5 dòng. Trả lại thì 1 tin về đúng, và Căn giá tốt về 622;
  - 2 tin còn khác số phòng ngủ là tin mang `offer_id` khác lúc trước: phát biểu đời cũ (`legacy`) gắn với một `offer_id` cụ thể (đọc từ `resolve_offer_fields`, chưa đo riêng từng tin).
  Bảy tin rời Căn giá tốt (`offer_40f3b3533db2ad5a`, `offer_4a8b2efe40b59867`, `offer_6171f2fde8e37822`, `offer_6e4afbd3911b3aaf`, `offer_85bd945cff6fc6ef`, `offer_af20ec536e0f2421`, `offer_e24434758c1102c8`) có chung một lý do: cùng giá 52,5 triệu/m²,
  đứng đúng ngưỡng 20% rẻ nhất của nhóm dự án 1, hai phòng ngủ. Một tin khác có thêm số phòng ngủ nên nhóm từ 1.141 lên 1.142 tin, hạng của cả bảy từ 20,0% thành 20,1%. Giá của bảy tin không đổi.
  Rút phát biểu cũ khi tắt là việc của lớp phát biểu, cần hàng riêng nếu muốn sửa. Bật `hai-tang` còn sinh 2 dòng lịch sử giá của trigger 059, tắt không rút.
- Lần đổi giá thật rơi đúng vào lượt nạp dọn vết sau khi tắt `doi-gia`: lượt ấy chặn trigger 059, nên không có dòng lịch sử cho lần đó. Chỉ một lượt, và chỉ khi có vết để dọn.
- Một căn hiện hai dòng trên Căn giá tốt vì hai người cùng rao: có từ trước, hàng này không chữa. Trên bản chép 20/12, 213 trong 622 dòng (34%) nhiều khả năng lặp một căn đã có dòng khác; sau hai chặng là
  218 trong 647 dòng. Hàng riêng: GT19 «Căn giá tốt không lặp căn», chưa mở. Đọc tay 25 cặp: 23 cặp rõ là cùng căn (cận Wilson 95%: 75,0–97,8%). Nối hai người rao là việc của bậc Gắn căn (mục 41 Q1).
- Tin có chữ của cùng một căn mà chữ bài khác nhau hay thiếu trường vẫn đứng riêng (20 và 29 trong 60 tin, theo hai người đọc): luật «thiếu chứng cứ thì tách» của GT5.
- Hai bộ ảnh khác nhau của cùng một căn (442 tin trên bản chép, không trường nào lệch): giữ là hai tin, vì trường do model đọc không đủ chứng cứ cùng căn.
- Trần giá trên mét vuông cho tin thuê: bản chép có 2 tin thuê trên 5 triệu/m², chưa đủ căn cứ đặt trần riêng.
- Ba cột tín hiệu lên cloud hay hiện trên Căn giá tốt, cổng Invest: cần lời riêng cho DDL cloud.

## Notes

- Hỏi-1: bật với luật gom hiện nay (thiếu chứng cứ thì tách), chấp nhận khoảng 900 đến 2.400 tin lặp căn trong 20.216 tin S03? Khuyến nghị: bật. Hiện nay 2.327 tin dồn nhiều căn vào một; giá hiện ra là giá của một căn
  và che các căn kia. Tách dư thì chỉ lặp dòng, và phần lặp trên Căn giá tốt gần như đứng yên: 213/622 dòng trước khi bật, 218/647 sau khi bật. Trên cổng Invest người mua thấy thêm 120 tin S03 (3.611 → 3.731), vì phần lớn tin tăng không đủ điều kiện hiện của cổng (giá, diện tích, khu, loại nhà, còn mới). Lối khác: chưa bật, mở hàng giảm tách nhầm trước; khi ấy không có tin lặp thêm,
  nhưng căn bị dồn vẫn bị che và lịch sử đổi giá (140 tin) chưa hiện, tới khi hàng mới xong.
- Hỏi-2: tắt công tắc thì xoá dòng lịch sử giá có khoá bài và ba cột tín hiệu của S03. Khuyến nghị: xoá, vì cả hai dựng lại được từ bài (dòng của trigger 059 không bị xoá) và để lại thì tắt
  không phải đường lùi sạch. Lối khác: giữ lại, thì sau khi tắt lịch sử giá có dòng của tin đã tách.
- Hỏi-3: bài chỉ ghi giá trên mét vuông lệch quá 2% thì đứng thành tin riêng (bản chép 20/12: chưa có tin nào rơi vào ca này). Trên cổng Invest người mua
  không thấy tin ấy (tin không có giá đồng thì không hiện), nên căn vẫn một dòng với giá đồng gần nhất; ở màn nội bộ có thêm một dòng trống ô giá. Khuyến nghị: đứng riêng, không suy ra giá đồng người rao không viết. Lối khác: nhân với diện tích thành giá hiện hành, thì căn còn
  một dòng nhưng giá hiện là số máy tính ra.
- Hỏi-4: trần 1 tỷ/m². Khuyến nghị: 1 tỷ; tin S03 cao nhất trên bản chép là 661 triệu/m². Lối khác: 700 triệu, thì chặn chặt hơn nhưng gần số thật hơn.
- Hỏi-5: bài đăng lại đúng bộ ảnh cũ gom thành một tin (AC-10). Cách tách mỗi bài ảnh thành một tin là bản máy sửa ở vòng 3 của GT5, sổ `d-20261218T004124Z-44`, không phải lựa chọn của Mạnh; dòng sổ ấy đã báo trước
  số tin có thể tăng. GT5 AC-8 («model không vào khoá») giữ nguyên cho mọi trường model đọc; khoá mới là băm tệp ảnh. Khuyến nghị: gom trước khi bật, vì để nguyên thì bật lên đẻ khoảng 9.660 tin lặp (30.091 tin thay cho 20.432). Lối khác: bật như mã hiện nay
  và sửa sau, thì số tin S03 phình lên trong lúc chờ; chưa dòng lặp nào trong số ấy lên Căn giá tốt.
- Điều kiện bật của hợp đồng GT5 («PL20 chấm AC-8 và GT8 đã gộp») đã đạt trên `main`: PL20 AC-8 đạt ở báo cáo Mạnh ký 24/11, GT8 Mạnh ký 02/12.
- Đứng trên GT6: chỉ mở PR sau khi PR 842 vào `main`. Cùng sửa `pipeline/transform-zalo.mjs`.
- Test chạm DB và lệnh trên bản chép chỉ chạy trên M5 hoặc dưới khoá s4. Kho công khai: ca thử không chứa chữ bài, tên, SĐT thật.
- Bộ test pipeline chạy trọn trên M5 ngày 23/12 tại c92058bcf (mã có AC-10), DB riêng của lượt: nửa a 1.017 đạt, 21 bỏ qua, 0 đỏ; nửa b 1.239 đạt, 2 bỏ qua, 0 đỏ.
  Ngoài `npm test`, ba ca đỏ sẵn trên `main` và không đụng tới tệp của hàng này: hai ca AC-3 ở `lib/thi-truong.test.mjs`, một ca RTLD-AC-7 ở `lib/thu-lai-deadlock.test.mjs`.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-24:
  - Báo cáo chấm: bốn dòng nguồn của E2, E5, E7, E12 được sửa tay sau lượt chấm theo lời Mạnh, vì lưới của kit từ chối «không có nguồn»; bốn lệnh đã chạy lại và đạt đủ số ca.
  - Trong hợp đồng, AC-3: phép đo ca bài tới muộn chỉ đếm hai ca đỏ, chưa tự kiểm chúng đỏ đúng ở lịch sử giá; lần chấm này nhật ký cho thấy đỏ đúng chỗ.
  - Ngoài-1: Phép đo E4, E6 đã ký của GT6 từng không chạy được vì GT17 viết lại chỗ tính giá; đã sửa chuỗi neo trong cùng PR và ghim lại GT6.
  - Ngoài-2: Khi có một bài chỉ ghi giá trên mét vuông lệch giá chen vào, hai bài khác của cùng căn có thể không được gộp: người xem thấy hai dòng và không thấy lần đổi giá. Trên dữ liệu đo ngày 23/12 chưa gặp trường hợp nào.
  - Ngoài-3: Trong buổi diễn tập, một bước đối chứng có thể báo đạt ngay cả khi lệnh kiểm không chạy được. Người đọc kết quả có thể tin là đã kiểm trong khi chưa.
  - Ngoài-4: Nếu sau này ai đó đổi mức lệch 2% thành con số khác, các phép kiểm vẫn báo đạt. Khi ấy tin có thể được gộp hay tách sai mà không ai biết.
  - Ngoài-5: Phép so trên dữ liệu thật đếm được những tin đổi giá trên mét vuông do có thêm diện tích, nhưng không kiểm con số mới có đúng không. Nếu tính sai ở dữ liệu thật, người xem có thể thấy giá trên mét vuông sai mà phép so vẫn báo đạt.
  - Ngoài-6: Phép đếm tin có giá trên mét vuông vô lý chưa được chứng là phát hiện được khi có lỗi. Nó có thể báo không có tin nào dù thực tế còn, và người xem thấy giá vô lý.
  - Ngoài-7: Cảnh báo khi công tắc được bật bằng tay chưa được thử trong một lượt nạp thật. Nếu nó không hiện, người vận hành có thể không biết công tắc đã bị bật ngoài lệnh có kiểm.
  - Ngoài-8: Một bước đối chứng trong buổi diễn tập có thể báo đạt dù không đo được gì. Người đọc kết quả có thể yên tâm nhầm.
