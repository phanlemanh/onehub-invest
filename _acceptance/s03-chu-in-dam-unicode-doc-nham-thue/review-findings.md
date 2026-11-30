# Review findings: s03-chu-in-dam-unicode-doc-nham-thue (round 1)

## Trong hợp đồng

- **Một ô của ma trận AC-1 không có chữ kiểu nào; bước khứ hồi vẫn cho qua vì so chuỗi NFD với chuỗi NFC**
  AC: AC-1
  file: `pipeline/scripts/s03-chu-in-dam-unicode.test.mjs:45`
  severity: medium
  source: bugs
  detail: Họ «chữ số đậm» có A = null và a = null. Câu trộn CAU_TRON lại sinh với { chiHoa: true }, nên mọi nhánh đổi ký tự trong kieu() đều bị bỏ qua (chữ hoa vì A null, chữ thường và chữ số vì chiHoa). Kết quả chỉ là bản NFD của câu thường: tôi đã chạy và thấy k === c.normalize('NFD'), không có ký tự nào trong dải U+1D400–1D7FF. Bước kiểm «kiểu chưa đổi ký tự» (assert.notEqual(k, c)) vẫn xanh vì chuỗi NFD khác chuỗi NFC nguồn. Vì vậy ô «chữ số đậm × BÁN căn 2pn giá 2,15 tỷ» chỉ thử NFD→NFC, không thử chữ kiểu, mà vẫn được đếm vào «50 ô». Rộng hơn, bước khứ hồi so với c thô, nên mọi câu có dấu đều khác k chỉ vì NFD. Đột biến kiểu «chỉ tách dấu, không đổi ký tự» sẽ không bị bắt. Nên so k với c.normalize('NFD') hoặc kiểm có ký tự trong dải kiểu (coKieuChu), và sửa ô CAU_TRON của họ chữ số đậm.

- **Ngưỡng ORIGAMI của thước AC-7 vẫn đạt khi bài ORIGAMI vắng hẳn hoặc tin của nó không còn là tin thuê**
  AC: AC-7
  file: `pipeline/scripts/do-chu-in-dam.mjs:76`
  severity: low
  source: bugs
  detail: Hàm demO chỉ tăng origami_ban khi tin đang xét là rent_lt, chứa BAI_ORIGAMI và có bài bán chữ kiểu. Hợp đồng AC-7 đòi «tin thuê ORIGAMI … chỉ còn bài thuê», nhưng thước không kiểm bài 68758fbd… có nằm trong một tin thuê sống ở lượt sau hay không. Bản chép thiếu bài ấy, bài bị rơi khỏi mọi tin, hay tin của nó thành sale (vì bị trộn với bài bán) thì origami_ban = 0 và ngưỡng «origami» vẫn đạt. Ca mình muốn bảo vệ hỏng mà thước không báo. Nên đòi đúng một tin sống rent_lt chứa BAI_ORIGAMI, và mọi bài khác trong tin ấy không phải bài bán. Nếu không có tin như vậy thì đẩy tên ngưỡng vào hong.

- **evals.yaml E7 vẫn ghi khoảng Yêu cầu 250–330, còn thước chấm theo 283–373**
  AC: AC-7
  file: `_acceptance/s03-chu-in-dam-unicode-doc-nham-thue/evals.yaml:62`
  severity: low
  source: bugs
  detail: Dòng quyết định fix d-20261130T005413Z-16 đã dời khoảng Yêu cầu sang 283–373, và NGUONG.yeuCauTu, NGUONG.yeuCauDen trong do-chu-in-dam.mjs dùng khoảng này. Nhưng expected của E7 trong evals.yaml vẫn ghi «bài chữ kiểu là Yêu cầu trong 250–330», card-plain.json AC-7 và contract.md AC-7 cũng vậy. Người ký Cổng Bằng chứng đọc E7 và thẻ sẽ thấy một khoảng khác với khoảng máy thật sự chấm. Ví dụ số đo 340 thì thước báo đạt dù vượt mức 330 ghi trong eval.

- **Hình dạng 4 + 5: chốt «kiểu chưa đổi ký tự» bị NFD vô hiệu, ma trận «50 ô» thực có một ô không mang chữ kiểu nào**
  AC: AC-1
  file: `pipeline/scripts/s03-chu-in-dam-unicode.test.mjs:84`
  severity: medium
  source: measurement
  detail: Hàm kieu() chạy s.normalize("NFD") trước khi đổi ký tự (dòng ~29). Chốt dương của bước khứ hồi ở dòng 84 là `assert.notEqual(k, c)`, với c là chuỗi NFC trong mã nguồn. Vì vậy bất kỳ câu có dấu nào cũng qua chốt này dù không ký tự nào được đổi kiểu. Tôi đã chạy lại hàm kieu với đúng bảng HO và CAU của test: ô «chữ số đậm × BÁN căn 2pn giá 2,15 tỷ» (CAU_TRON với chiHoa: true, họ «chữ số đậm» có A=null và chữ số bị chiHoa bỏ qua) ra đúng c.normalize("NFD"). Không có ký tự toán học nào, vậy mà notEqual(k, c) vẫn là true. Ở dòng 92 ô này là `doc(cur, NFD(c))` so với `doc(cur, c)`, bằng nhau một cách tầm thường, nên ma trận hứa 50 ô kiểu chữ thật ra chỉ có 49 ô có kiểu. Với đột biến kieu() trả về s.normalize("NFD") (đồng nhất sau NFD), cả 49 câu có dấu vẫn qua chốt notEqual; chỉ câu «2PN2WC full 9tr» bắt được. Như vậy lời E1 «đột biến hàm đổi ký tự thành hàm đồng nhất thì bước khứ hồi đỏ» chỉ đúng với đồng nhất trên chuỗi gốc. Chốt đúng phải so k với c.normalize("NFD") hoặc kiểm k có code point thuộc U+1D400–1D7FF hay U+FF01–FF5E.

- **Hình dạng 4: assert «bài thường giữ offer_id» ở AC-5 không có đối chứng nhạy, đột biến «khoá gom băm chữ NFKC» không làm ca đỏ**
  AC: AC-5
  file: `pipeline/scripts/s03-chu-in-dam-unicode.itest.mjs:98`
  severity: high
  source: measurement
  detail: AC-5 và E5 hứa: «Đột biến khoá gom băm chữ NFKC thì ca đỏ gọi tên bài thường bị đổi offer_id». Trong fixture, chỉ bài pl46_thuong_text (dòng 25, «Bán căn 2PN 70m2 view hồ… giá 3,2 tỷ», sender_id null) đi nhánh khoá `text:${normText(post.text)}` của repostKey. Hai bài thường còn lại có sender_id nên khoá không chứa chữ. Ký tự NFKC-đổi duy nhất trong bài nhánh text là «…», nhưng normText xoá dấu câu. Tôi đã chạy thử: normText("view hồ… giá") và normText của bản NFKC đều ra "view hồ giá", và repostKey(pr, {text: t}) bằng repostKey(pr, {text: NFKC(t)}), cùng ra `sale|?|3200000000|70|2|?|text:bán căn 2pn 70m2 view hồ giá 3 2 tỷ`. Vì vậy nếu đưa `chu` (NFKC) vào khoá gom, offer_id của cả ba bài thường vẫn giữ nguyên và vòng assert deepEqual [offer_id, kind, price_vnd] ở dòng 95–98 vẫn xanh. Đây là assert âm tính (không đổi) chỉ đứng một mình: fixture không có ca nào mà khoá theo chữ thật sự khác đi dưới NFKC. Ví dụ «65m²» thì có khác: normText cho «65m² giá» và «65m2 giá», nhưng bài ấy lại nằm ở nhánh sender. Lời hứa chiều đỏ của E5 vì thế không đạt được với fixture này.

- **Hình dạng 1: ma trận AC-1 đến AC-4 đo một bản đường đọc test tự ráp (helper `doc`), không đo đầu ra của runTransformZalo**
  AC: AC-1
  file: `pipeline/scripts/s03-chu-in-dam-unicode.test.mjs:66`
  severity: medium
  source: measurement
  detail: Helper `doc` (dòng 66–72) tự ghép lại chuỗi docBaiS03 → suyLoai(pr, chu, "ca-hai", …) → chinhLoaiThueTy(pr, chu, …). Cả 50 ô của AC-1 và các ca AC-2, AC-3, AC-4 đều gọi helper này chứ không gọi đường của transform. E1 lại hứa «đột biến bỏ bước NFKC ở đường đọc transform S03 thì ca đỏ gọi tên ô». Đột biến ở chính runTransformZalo, chẳng hạn đổi lại một chỗ gọi từ `chu` về `p.text` (suyLoai ở dòng ~1043 hay chinhLoaiThueTy ở dòng ~1050 của transform-zalo.mjs), hoặc đổi default `chuDoc = chuDocS03` của runTransformZalo, sẽ không làm pl46_unit đỏ: helper vẫn tự truyền `chu` và docBaiS03 vẫn dùng default của riêng nó. Chỉ đột biến bên trong chuDocS03 hay docBaiS03 mới bị bắt. Đường thật chỉ được đo ở itest AC-5, với 3 bài in đậm, không phải ma trận 50 ô.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Thước mới do-chu-in-dam.mjs và luật chữ đọc NFKC chưa được ghi vào bảng Key Scripts của pipeline/CLAUDE.md**
  Người dùng thấy gì: Tính năng chạy đúng, nhưng người sửa phần đọc bài S03 về sau không thấy ghi chú rằng khoá gom bài vẫn dùng chữ gốc. Họ có thể đổi nhầm và làm đổi mã tin của các bài thường.
  Căn cứ: Chỉ là thiếu ghi chú cho người làm sau, không làm sai dữ liệu hay màn hình nào, và bổ sung tài liệu lúc nào cũng rẻ.
  file: `pipeline/CLAUDE.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4: khoá pl46_hoi_quy kiểm «chỉ thêm dòng» bằng một phép âm tính không có pipefail, git diff lỗi thì vẫn qua**
  Người dùng thấy gì: Khi máy chấm thiếu lịch sử git, bước kiểm tra test cũ không bị sửa kỳ vọng có thể báo đạt mà thật ra không kiểm gì. Một thay đổi sai ở test cũ có thể lọt qua mà không ai biết.
  Căn cứ: Chỉ xảy ra trên máy chấm bị lỗi môi trường, tải lại đầy đủ lịch sử là hết, và không làm sai dữ liệu của người dùng.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/8 lỗi rơi vào file không bộ đo nào phủ (_acceptance/s03-chu-in-dam-unicode-doc-nham-thue/evals.yaml, _acceptance/config.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
