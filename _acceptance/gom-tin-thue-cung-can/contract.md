---
schema_version: 1
feature: Màn Căn giá tốt của Ops gom các tin cho thuê S03 cùng một căn thành một dòng, chỉ khi có bằng chứng gọi tên được; tin bán gom thêm nhờ ảnh chung và mã trục
slug: gom-tin-thue-cung-can
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, ui]
status: signed-off
approved_by: Mạnh
approved_at: 2027-01-01
design_doc: docs/superpowers/specs/2026-12-30-gom-tin-thue-cung-can-design.md
---

# Acceptance Contract: gom-tin-thue-cung-can

## Context

Hàng GT21 «gom tin thuê cùng căn», giám sát giao sáng 30/12, nối GT19 «căn giá tốt không lặp căn» (chỉ gom tin bán), để đóng mốc MS4 «một căn một dòng».

Đo chỉ đọc trên DB máy thu sáng 30/12: 1.788 tin thuê S03 trên Căn giá tốt chiếm đúng 1.788 dòng, 384 dòng nhìn giống hệt một dòng khác. Đọc bài gốc 40 cụm mẫu thì khoảng 17 cụm là căn khác nhau, không phải một căn đăng lại:
màn không có m², tầng, số phòng tắm để phân biệt, nên nhà trống và nhà đủ đồ hiện ra như nhau. Gom hết những dòng ấy sẽ giấu căn thật khỏi người vận hành.

Bằng chứng mới tìm được khi đo: hai tin dùng chung một tệp ảnh. Trong 137 cặp tin thuê chung ảnh, 4 cặp trái nhau ở toà, khu hay số phòng và 10 cặp lệch giá quá 5%; dấu loại chặn cả 14.

Source input: lời giao của giám sát 30/12, số đo của phiên audit cùng buổi.

## Criteria

- **AC-1** (dấu nhận của tin thuê) Given hai tin thuê S03 mang nhãn giá tốt, chung dự án (cả hai chưa có thì chung phường), cùng loại nhà, số phòng ngủ không khác, giá lệch không quá 5%,
  When xét, Then là cùng căn khi có ít nhất một dấu: chung mã căn đầy đủ hay mã tin môi giới · chung ảnh.
  Cả hai có m² thì m² lệch không quá 3%. Một bên thiếu m² thì chỉ chung ảnh mới nhận. Chữ bài giống nhau, hay chỉ giống hệt trên màn, không làm bằng chứng ở tin thuê dù cùng người rao: một bài thuê hay gom nhiều căn.
  Tin bán giữ mọi dấu của GT19, thêm một dấu: cùng người, mọi trường giống hệt và chung mã trục có tên toà; cả hai cùng thiếu m² thì chữ giống từ 0,8 chỉ đủ khi cùng người, mọi trường màn hiện ra giống hệt và không phải hai bộ ảnh rời nhau. Chung ảnh không làm bằng chứng ở tin bán. Độ giống chữ so mọi bản chữ của mỗi tin.
  Chiều đỏ: bản sao bỏ từng dấu, hay dời từng biên, thì đỏ đúng ca, ghim tên ca.
- **AC-2** (dấu loại thắng dấu nhận) Given hai tin có đủ dấu nhận kể cả chung ảnh, When trái nhau ở một trong bảy dấu loại của GT19, số phòng ngủ, loại nhà hay giá, Then không bao giờ chung nhóm, kể cả qua tin thứ ba.
  Ảnh nằm ở hơn sáu tin, hoặc ở hai tin khác số phòng, không làm bằng chứng; đếm trên mọi tin S03, có nhãn hay không, và số phòng trống không tính là khác.
  Ở tin thuê, mã toà viết liền là cùng toà với dạng có chấm (S503 là S5.03, S1003 là S10.03) và không phải mã căn; chung mã môi giới mà khác toà hay khác căn thì vẫn là trái nhau. Tin bán và tin thuê không chung nhóm.
  Chiều đỏ: bản sao bỏ từng luật thì đỏ đúng ca.
- **AC-3** (số trên màn, dữ liệu thật) (cross-layer) Given bản chép DB máy thu mới, When chạy bước xếp hạng rồi đếm bằng câu của màn, Then dòng thuê còn 93,9% số tin thuê, lệch không quá 3 điểm (đo 30/12: 1.788 → 1.679);
  dòng bán còn 73,2% số tin bán, lệch không quá 3 điểm (544 → 527); **dòng lặp có bằng chứng về 0** ở cả thuê (109) và bán (17), tức không còn hai dòng nào có một dấu nhận của AC-1 mà không có lý do để tách (sau lần sửa 02/01, chữ giống ở tin thuê và ảnh chung ở tin bán không còn là dấu nhận nên không tính là lặp); và 0 cặp trong nhóm trái nhau. Đếm bằng phép đếm viết riêng, không dùng lại hàm gom.
  Lý do để tách chỉ gồm bốn: lệch giá quá 5% hay m² quá 3% · trái một dấu loại hay khác số phòng · ảnh dùng tràn · trái với một tin khác đang trong nhóm. Cặp như vậy in riêng theo lý do, không quá 2% số tin thuê và 6% số tin bán
  (đo 30/12: 15 cặp trên 1.788 tin, 23 cặp trên 720 tin; riêng lý do thứ tư là 1 và 5 cặp).
  Lệnh in thêm số dòng còn nhìn giống hệt (thuê 384 → khoảng 323, bán 12 → khoảng 5) và số nhóm theo từng loại bằng chứng. Chiều đỏ: bỏ dấu ảnh khỏi hàm gom thì phép đếm phải ra hàng chục dòng lặp thuê; cấy hai tin trái mã vào một nhóm thì thoát 1, ghim mã tin.
- **AC-4** (đọc tay trước khi trình ký) Given mọi nhóm thuê (khoảng 84) và mọi nhóm bán có tin mới vào so với luật GT19, When hai trợ lý đọc độc lập, mỗi người so từng tin với tin đại diện và **mở ảnh** của tin có ảnh, xếp ảnh chung là ảnh trong căn, ảnh toà hay tiện ích, hay ảnh mẫu (chỉ ảnh trong căn tính là cùng căn),
  Then cận trên Wilson 95% của tỉ lệ nhóm thuê có tin lạ không quá 10% theo người đọc chặt hơn, «chưa chắc» tính là sai (84 nhóm thì nhiều nhất 3); nhóm bán mới: 0 nhóm sai. Tỉ lệ in riêng cho từng loại bằng chứng; nhóm chỉ dựa vào ảnh có quá 2 nhóm sai cũng là quá ngưỡng.
  Quá ngưỡng thì bỏ loại bằng chứng gây sai rồi đo lại, không trình ký. Bảng đọc chỉ có mã tin và phân loại, không có chữ bài.
- **AC-5** (không làm hỏng bước xếp hạng) (cross-layer) Given bước `xep-hang-gia`, When chạy hai lần liền, Then 0 mã nhóm đổi, phần gom thêm không quá 15 giây trên bản chép, mọi cột khác của `offer_price_rank` bằng bản trước khi đổi mã;
  nhật ký ghi riêng số tin và số nhóm của bán và của thuê. Gom thuê hỏng thì nhóm bán vẫn ghi đủ; thiếu cột ảnh thì chỉ mất dấu ảnh; cả hai ca có một dòng cảnh báo, thoát 0. Chiều đỏ: bản sao gom chung một điểm lưu thì nhóm bán trống, ca đỏ.
- **AC-6** (một căn một dòng ở mục Thuê) (cross-layer) Given nhóm ba tin thuê của hai người, When mở `/ops/deals` mục Thuê, Then một dòng ghi «3 tin · 2 người rao»; số trên tab, số cạnh ô lọc, cây vị trí và danh sách theo toà cùng đếm một căn;
  sheet có mục «Tin cùng căn» đủ ba tin, câu giải thích là «Máy gom theo mã, ảnh hoặc chữ bài giống nhau, chưa ai gọi xác minh.» Chiều đỏ: câu đếm đổi khoá về mã tin thì đỏ, ghim tên câu.

- **AC-7** (GT19 còn nguyên, lùi được) (cross-layer) Given nhánh này, When chạy lại phép đo của GT19 trên bản chép và ca test của nó, Then đạt đúng ngưỡng đã ký, trừ phép đọc tay AC-4 của GT19 mang giới hạn đã biết cho đúng một bảng; chỉ thu phép đếm về tin bán, đổi một câu chữ, và đổi một câu kiểm trong test luật của GT19: độ giống chữ so mọi bản chữ của mỗi tin thay vì bốn bản đầu;
  When hoàn lại mã về gốc nhánh rồi xếp hạng một lượt trên bản chép, Then nhóm bán bằng lượt trước khi đổi mã và không tin thuê nào còn mã nhóm. Chiều đỏ: để sót một mã nhóm ở tin thuê thì lệnh thoát 1.

## Coverage

Bảng phủ ca kèm số đếm từ DB máy thu: thiết kế §6.

- **Trục loại tin**: bán · thuê (AC-1, AC-2, AC-3). [CE: hai loại tin của màn]
- **Trục m²**: cả hai có · một bên thiếu · cả hai thiếu (AC-1). [CE: phân hoạch; 187 có, 1.601 thiếu]
- **Trục bằng chứng**: mã · ảnh (thuê) · chữ (bán) · mã trục (bán) · không có (AC-1, AC-3, AC-4). [CE: mọi chứng cứ định danh tin S03 đang có trên máy thu]
- **Trục người rao**: cùng · khác (AC-1). [CE: phân hoạch]
- **Trục dấu loại**: không trái · trái ở một dấu · thiếu một bên (AC-2). [CE: bảy dấu của GT19, thêm mã toà viết liền]
- **Trục ảnh**: không ảnh · ảnh riêng · ảnh chung · ảnh dùng tràn (AC-1, AC-2). [CE: phân hoạch theo số tin mang ảnh]
- **Ai đọc phía sau**: câu đếm và sheet của Căn giá tốt (AC-6); cổng Invest, thước giá, bậc dữ liệu không đọc cột nhóm (AC-5).

## Số đổi trên màn

Hàng này xong khi số trên dữ liệu thật đổi, không xong ở lúc gộp. Đo 30/12, DB máy thu, chỉ đọc.

| Trên `/ops/deals`, tin S03 | Hôm nay | Sau |
|---|---|---|
| Dòng mục Thuê (1.788 tin) | 1.788 | **1.679** |
| Dòng thuê lặp có bằng chứng | 109 | **0** |
| Dòng thuê nhìn giống hệt | 384 | 323 |
| Dòng mục Bán (720 tin) | 544 | **527** |
| Dòng bán lặp có bằng chứng | 17 | **0** |
| Dòng bán nhìn giống hệt | 12 | 5 |

Lệnh đo sau áp: số tin và số dòng bằng câu chỉ đọc trên DB máy thu, dòng lặp bằng phép đếm của AC-3 ở M5 trên bản chép DB sau khi áp (`ho-so-ap.md` mục 4). Số trôi theo ngày nên ngưỡng tính theo tỉ lệ, không ghim số dòng.

Bảng trên là số lúc duyệt phạm vi, theo luật trước lần sửa 02/01. Với luật sẽ áp, bản chép DB ở M5 (tin tới 30/12, đo 13:14 ngày 02/01) cho: thuê 1.675 tin còn 1.579 dòng (94,3%), bán 706 tin còn 526 dòng (74,5%), 0 dòng lặp ở cả hai. Hai tỉ lệ nằm trong khoảng của AC-3, khoảng không đổi.

Các số này đo khi chưa áp luật ngừng rao. GT22 «tin S03 ngừng rao sau 21 ngày» ghép sau hàng này, sẽ làm cả 1.679 và 527 giảm thêm; hồ sơ GT22 đo lại tỉ lệ của mình.

## Out of scope

- 323 dòng thuê còn nhìn giống hệt: không gom, vì không có bằng chứng cùng căn. Hiện thêm nội thất, loại căn, số WC, toà trên dòng để phân biệt là hàng GT23 «Căn giá tốt hiện đủ chỗ khác nhau», chưa mở (ước tính còn khoảng 116 dòng nhìn giống hệt).
- Căn thuê đăng lại bằng chữ giống nhau nhưng không chung ảnh, không chung mã, dù cùng người hay khác người: giữ hai dòng.
- Hai tin bán chỉ chung ảnh: giữ hai dòng.
- So ảnh gần giống (ảnh cắt, ảnh nén lại): chỉ so tệp trùng từng byte. Căn đăng lại bằng ảnh nén lại vẫn hai dòng.
- Tin S03 trùng căn với tin S06; tin thuê ngắn hạn.
- Cổng Invest, thước giá, bậc Gắn căn: như GT19, không đổi.
- `pipeline/transform-zalo.mjs`, `pipeline/lib/dvhc.mjs`, `pipeline/sync-cloud.mjs`, `db/migrations/**`: không sửa.

## Notes

- Hỏi-1: gom tin thuê tới mức nào? Khuyến nghị: chỉ khi có mã chung, ảnh chung, hoặc cùng người đăng lại gần y nguyên chữ; 1.788 còn 1.679 dòng. Lối khác: gom mọi dòng giống hệt của cùng người, còn 1.446 dòng, nhưng trong 40 cụm đọc mẫu ở phần gộp thêm, khoảng 17 cụm là căn khác nhau và sẽ bị giấu.
- Hỏi-2: gom luôn tin bán nhờ ảnh và mã trục trong vòng này? Khuyến nghị: có, cùng một hàm, 544 còn 527 dòng. Lối khác: chỉ đổi tin thuê, 12 dòng bán vẫn lặp.
- **Sửa sau khi duyệt** (Mạnh gõ 02/01/2027 ở phiên thợ: «Cho phép cả ba thay đổi»): tin thuê bỏ dấu chữ giống · tin bán bỏ dấu chung ảnh · so mọi bản chữ thay vì bốn bản đầu, kèm đổi một câu kiểm của GT19. Chạm AC-1, AC-3 (chỉ cách đếm dòng lặp), AC-7; mọi ngưỡng giữ nguyên. Lý do: đọc tay vòng 1 ngày 01/01 vượt ngưỡng AC-4.
  Nhóm thuê sai 8/112 và 7/112 (cận trên 13,5% và 12,3%), tất cả ở 16 nhóm chỉ dựa vào chữ; nhóm bán có tin mới sai 4/20, đều chỉ dựa vào ảnh (mặt bằng, tờ quảng cáo). Các nhóm còn lại 0 sai trên chính mẫu ấy nên chưa phải bằng chứng mới: sau khi sửa, hai người đọc khác đọc lại trọn mọi nhóm.
- **Giới hạn đã biết của GT19** (Mạnh gõ «Đồng ý» ở phiên thợ 2027-01-02T02:14:40Z): đọc tay vòng 2 ngờ 5 và 6 nhóm bán trên 115, cận trên 95% là 10,9%, quá trần 10% của AC-4 GT19. Không nhóm nào bị kết luận là khác căn; cả 7 nhóm bị ngờ đã chung nhóm từ 27/12, GT21 không sinh thêm. Ngoại lệ chỉ cho đúng bảng ấy, khoá theo mã băm; trần giữ nguyên. GT25 «siết dấu chữ tin bán» sửa, đo trên mẫu mới. Chạm một câu của AC-7.
- **Sửa sau vòng chấm 1** (02/01/2027, dừng giữa chừng vì chắc chắn đỏ; không tiêu chí, ngưỡng nào đổi): số căn viết liền không còn bị che bởi mã môi giới chung (AC-2) · danh sách trường đọc từ hằng sinh · phép đếm riêng của E3 đọc đủ ảnh đứng sau ảnh tải lỗi.
  Đo lại trên cùng bản DB: tập nhóm trùng khít từng thành viên với tập hai người đã đọc (cùng dấu 84adff809990f46c, 211 nhóm, 557 tin), số ảnh và số dòng lặp không đổi. Vì vậy giữ nguyên bảng đọc tay, chỉ cập nhật dấu luật trong `luot-e3.json`.
- **Sửa sau vòng chấm 2** (02/01/2027, dừng giữa chừng; không tiêu chí, ngưỡng nào đổi): mã của tin thuê giữ mọi cách đọc toà, số phân khu, tầng, trục rồi mới so, để hai căn khác nhau viết hai kiểu không vào một nhóm (AC-2); chung một mã môi giới không che chỗ khác toà, khác căn, kể cả khi mã ấy trùng chữ với tên toà; và mốc năm không còn làm tách hai tin chung ảnh (AC-1, AC-3).
  Mã chưa chắc chỉ một căn (S503.08, S6.01-37, S1010, BS1612) không tính là «mã căn đầy đủ» ở luật gom: chỉ dùng để tách. Phép đếm E3 giữ định nghĩa đã duyệt, vẫn coi các mã ấy là bằng chứng, nên cặp mà luật cố ý không gom vẫn bị đếm. Mọi dạng mã mà bộ đọc nhận ra trong 14.858 tin thuê đang sống đều có ca. Đo lại: tập nhóm GT21 và GT19 vẫn trùng khít bảng đã đọc tay.
  Bốn phép đo siết thêm, ngưỡng giữ nguyên: E3 đỏ khi tập nhóm khác bảng đọc tay trên cùng bản DB · dấu luật của E4 chỉ đổi bằng lệnh tự so · E5 so cả nhóm bán khi thiếu cột ảnh · E6 đọc màn đã dựng thay vì đọc mã nguồn.
- **Giới hạn đọc mã**: «S7.0237» tính là mã căn đầy đủ như luật GT19 (toà S7, tầng 2, căn 37), dù có dự án viết thế cho căn 37 của toà S7.02; bài viết rời «toà GS2 căn 1215» thì máy chỉ thấy toà (không tin nào trong 14.858 tin viết vậy). Hai tin cùng số căn mà hai mã môi giới khác nhau vẫn tách, theo dấu loại của GT19.
  Mã viết liền như «GS21215» chỉ đọc thành số căn khi một trong hai tin ghi toà cùng chữ đầu; không tin nào ghi thì không phân biệt được với mã môi giới, nên không dùng để tách.
- **Kiểu viết mà luật còn có thể gom nhầm hoặc tách nhầm** khi hai tin chung ảnh hay chung mã môi giới (người soát tìm ra 02/01/2027; luật đã đóng băng trước vòng chấm 3). Số trong ngoặc là tin thuê đang sống mang kiểu viết ấy, rồi tin có nhãn; đo trên bản chép tới 30/12, không nhóm nào trong 96 nhóm thuê có tin mang các kiểu này (kể cả tầng nằm trong mã: 0 nhóm trái tầng).
  Phép đếm E3 cũng không thấy các kiểu này, vì dùng chung bộ đọc chữ với luật.
  - Mã ba khúc «S503.06.37» bị đọc thêm thành «S503.06», nên hai căn khác số cuối có thể vào một nhóm, hoặc cùng căn mà bị tách vì tầng (3 · 0). Bốn số rồi hai khúc «S1203-12.37» cũng thế (1 · 1).
  - Tầng nằm trong mã viết liền («S503-0637», «GS21215») không đem so với tầng viết bằng chữ ở bài kia (30 · 3).
  - Mã che một số tầng («S9.3X12») chỉ giữ số căn, bỏ hàng chục của tầng đã lộ, như luật GT19 (14 · 0).
  - Số căn kèm chữ cái «S9.0812A» chỉ đọc ra toà (7 · 0); hai ba chữ kèm bốn số mà số cuối từ 40 («GS2845») coi là mã môi giới (22 · 1); tầng «12A» (0 · 0).
- **Mất dữ liệu ảnh ở một lượt** (câu đọc ảnh lỗi): nhóm thuê chỉ còn dựa vào mã; tin bán thiếu m² mất luôn cớ tách «hai bộ ảnh rời nhau», nên về lý thuyết có thể gom thêm. Đo trên bản chép: nhóm bán không đổi, 0 tin gom thêm; lượt sau đọc được ảnh thì nhóm tính lại.
- **Phép đo đổi sau ngày duyệt**: E8 so hợp đồng GT19 từng chữ ở mọi mục, trừ dòng `status` và các mục «Known limits» trong Notes, vì mở lại rồi ký lại GT19 tự đổi hai chỗ ấy. Đổi một ngưỡng, hạng rủi ro hay một ghi chú khác thì phép so phải đỏ.
- Known limits — chọn ở Cổng Bằng chứng 2027-01-02:
  - Trong hợp đồng, AC-2: mã viết kiểu «S5.03-1208» bị đọc mất số căn, nên hai căn khác nhau viết kiểu ấy và dùng chung ảnh có thể thành một dòng; đo bản chép tới 30/12 thì 0 trong 14.858 tin thuê viết đúng kiểu ấy, 15 tin cùng họ, không nhóm nào gom sai vì lỗi này. Sửa ở GT25 siết dấu chữ tin bán.
  - Ngoài-1: Một phép tự kiểm đỏ vì bản phá văng lỗi chứ không phải vì gom sai; nếu sau này luật không dùng mã trục cho tin thuê bị hỏng, phép tự kiểm có thể không báo đúng chỗ.
  - Ngoài-2: Bảng ca kiểm đưa thẳng mã vào luật, không đi qua bộ đọc chữ, nên có thể báo đạt trong khi vài kiểu viết mã ở bài thật vẫn khiến hai căn chung ảnh bị gộp.
- Hỏi-1 và Hỏi-2 ở trên ghi đúng câu lúc duyệt; phần «chữ của cùng người» và «tin bán nhờ ảnh» trong đó đã bị lần sửa này thay.
- Thước đóng MS4 theo «dòng lặp có bằng chứng» nằm ở thẻ chung của phiên audit, không hỏi ở đây.
- Giới hạn biết trước: một người dùng cùng một ảnh nhà trống cho hai căn khác nhau mà bài không nêu toà hay tầng thì máy và người đọc đều không thấy. Mọi tin vẫn mở được trong mục «Tin cùng căn».
- Hạng T2: không chạm schema, xác thực hay đường lên cloud. Gộp chính là áp: lượt nạp S03 kế tiếp ghi lại cột nhóm. Hồ sơ áp ghi sao lưu, số chạy thử, lệnh kiểm và cách lùi.
- Đổi ba tệp mà bằng chứng GT19 dựa vào, nên phải ghim lại GT19 trước khi gộp (AC-7). Ngưỡng AC-3 của GT19 là 72,6–78,6% dòng trên tin; mức mới 73,2% còn trong ngưỡng nhưng sát mép dưới.
- Kho công khai: hồ sơ, test, probe không chứa chữ bài, tên, SĐT, mã thật. Một lần trái (02/01/2027): bốn mã căn có thật trên tin rao công khai đã lên lịch sử nhánh trong các commit 7c2281882 tới 373b34f06, không kèm tên, SĐT hay chữ bài. Đã thay ở mọi tệp; còn trong lịch sử và một dòng `decisions.jsonl` vì sổ chỉ được thêm. Lệnh canh, chạy ở M5, chỉ in số đếm: `node _acceptance/gom-tin-thue-cung-can/probes/ma-bia.mjs`.
