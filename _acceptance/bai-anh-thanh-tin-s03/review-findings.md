# Review findings: bai-anh-thanh-tin-s03 (round 2)

## Trong hợp đồng

- **Gán người đăng neo làm bỏ sót trùng với tin chữ của chính người đăng bài ảnh**
  AC: AC-5
  file: `pipeline/lib/bai-anh-thanh-tin.mjs:186`
  severity: medium
  source: bugs
  detail: Dòng 181 đặt `senderId = neo.get(label_id) ?? p.sender_id`. neo là người đăng bài sớm nhất mang cùng nhãn, có thể là người khác (AC-4 cố ý gộp bài của A và B). Sau đó cả bước dò trùng đều dùng senderId thay cho người thật của bài: `khoa.has(k)` (repostKey mang `sender:<neo>`) và `trungTinChu(..., chuCua(senderId, phone))` (dòng 186). Hệ quả: B đăng lại bộ ảnh mà A đã đăng trước, và B có tin chữ riêng cho đúng căn đó (cùng loại, giá lệch dưới 2%, ngoài cửa sổ 2 phút nên không được ghép). Khi đó bài ảnh của B chỉ được so với tin chữ của A, không so với tin chữ của B. Bài được nhận và gộp vào tin ảnh của A, nên căn hiện hai lần: một tin chữ của B và một tin đọc từ ảnh. Chỉ có SĐT trên nhãn mới cứu được ca này. Đây đúng là loại trùng mà AC-5 muốn chặn, nhưng ma trận AC-5 chỉ dựng ca một người nên không bắt được. Cách sửa: so trùng theo cả `p.sender_id` lẫn senderId neo.

- **Hình dạng 5 (tuyên quét lớp, chỉ có một điểm): AC-1 hứa «ma trận bài có nhãn» nhưng ca itest chỉ cấy một bài chữ và một bài ảnh nhãn mặc định**
  AC: AC-1
  file: `pipeline/tests/bai-anh-thanh-tin.itest.mjs:170`
  severity: medium
  source: measurement
  detail: AC-1 trong contract ghi: «When chạy transform S03 trên ma trận bài có nhãn, Then tập tin, giá trị từng cột và số phát biểu giống hệt bản không có móc». Ca «GT9-AC-1 …» (dòng 170–197) chỉ cấy `chu` và một bài ảnh `anh` mang nhãn mặc định (loại nhãn sẽ được nhận), rồi so `lechTin`/`phatBieu` trên `ids = [chu, anh]`. Không có ô nhãn bị chặn, không có tệp dùng chung, không có nhiều bài cùng băm, không có bài đã ghép vào tin chữ. Cả hai lượt công tắc tắt và thiếu bảng chỉ đo đúng một điểm. Ma trận viết trước đã có sẵn (`MA_TRAN_AC3`, `BAI_PHU_TEP_CHUNG`) nhưng AC-1 không dùng. Vì vậy câu «giống hệt trên ma trận» chưa có ma trận nào để đếm: số assert không bằng số ô.

- **Hình dạng 4 (assert âm tính một mình, không có đối chứng dương): AC-7 so «tin chữ giữ từng cột» mà không đòi tin chữ có thật**
  AC: AC-7
  file: `pipeline/tests/bai-anh-thanh-tin.itest.mjs:372`
  severity: medium
  source: measurement
  detail: Trong ca «GT9-AC-7 tắt rồi bật lại», dòng 368 lấy `chuTruoc = await tinCua(chu)` nhưng không có `assert.ok(chuTruoc)` nào. Dòng 372 `assert.deepEqual(await tinCua(chu), chuTruoc, "tin chữ giữ từng cột")`: nếu bài chữ không thành tin, hoặc tin chữ bị cho nghỉ ngay ở lượt bật, thì cả hai vế đều là `undefined` và assert vẫn xanh, nên vế «từng cột của tin chữ giữ nguyên» của AC-7 không được đo. Ca AC-1 (dòng 180) và AC-5 (dòng 320) có tiền đề dương kiểu này, riêng ca AC-7 thì thiếu. Thêm nữa, «mọi tin đọc từ ảnh được cho nghỉ» chỉ đo trên một tin ảnh (`p`): đây là một điểm, không phải tập.

- **Hình dạng 4 (không có đối chứng, không ghim thông điệp): luat-7.mjs không tự chạy đối chứng «xoá một câu cũ», thông điệp đỏ không nêu câu nào**
  AC: AC-9
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs:40`
  severity: medium
  source: measurement
  detail: `expected` của E12 ghi: «Đối chứng xoá một câu cũ thì đỏ, thông điệp nêu câu đó». Probe chỉ chạy chiều lành: `if (boKhoi(nay) !== goc) loi.push(`${tep}: câu gốc của luật 7 bị đổi ngoài khối LUAT7-GT9`)`. Không có lượt đối chứng nào xoá một câu của `goc` rồi đòi bộ so phải đỏ, nên chưa có gì chứng minh bộ so phân biệt được. Thông điệp đỏ cũng chỉ là một câu chung «bị đổi ngoài khối», không trích câu bị mất. Vậy cả hai vế đối chứng của E12 không có trong phép đo; lần XANH hiện tại chỉ là một kết quả âm tính đứng một mình (không thấy khác biệt).

- **Hình dạng 2 (fixture viết tay, không round-trip từ bên ghi): do-dung.mjs chỉ soát khuôn của mau-do-dung.csv đã điền tay, không đối chiếu với mẫu do-may-thu sinh ra**
  AC: AC-11
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/do-dung.mjs:28`
  severity: low
  source: measurement
  detail: E11 hứa: «Bảng đối chiếu đúng 100 dòng do hạt cố định chọn». Hàm `cham()` chỉ kiểm điều kiện nội tại: 100 dòng, `stt` chạy 1..100, `bam === sha256(gt9-1911:offer_id)`, `bam` tăng dần, ô chấm thuộc {dung, sai, khong-co}. Probe không đọc `.acceptance-runs/bai-anh-thanh-tin-s03/mau-100.csv` (đầu ra của do-may-thu.mjs, bên ghi) để so tập `offer_id`. Một bảng bỏ bớt tin sai rồi chèn tin khác của quần thể, sắp lại theo băm, vẫn qua mọi kiểm. Bộ chấm cũng không đọc cột `ghi_chu`: 92/100 dòng mang `nhap-may` (nháp do GLM-5.3 Flash đọc lại, không phải người so với ảnh gốc) vẫn được tính là «đã chấm» như 8 dòng `manh-cham`. Hôm nay hai tệp khớp `offer_id` (đã so), nhưng probe không giữ quan hệ đó.

- **Hình dạng 3 (đếm thay cho quan hệ): do-may-thu.mjs tính `mat` (tin chữ mất) nhưng ngưỡng chỉ so số lượng**
  AC: AC-10
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.mjs:195`
  severity: low
  source: measurement
  detail: Dòng 137 tính `mat` = các offer_id tin chữ sống ở lượt A mà vắng ở lượt B, nhưng `mat` chỉ được in ra báo cáo, không được đẩy vào `truot`. Ngưỡng ở dòng 195 là `if (chuB.length < chuA.length)`, tức chỉ so số lượng. `doiCot` (dòng 130–136) chỉ duyệt các tin có mặt ở cả hai lượt. Vì vậy một tin chữ biến mất cùng lúc với một tin chữ mới xuất hiện sẽ bù trừ nhau: số không giảm, không cột nào «đổi», mà vế «không tin chữ nào đổi … người đăng» của AC-10 đã bị vi phạm mà probe vẫn XANH.

- **Hình dạng 6 (đo một cây khác cây đang kiểm): dot-bien-ket-qua.txt ghi kết quả đột biến ở sha 519d735, trước lượt viết lại itest và lib**
  AC: AC-7
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/dot-bien-ket-qua.txt:1`
  severity: low
  source: measurement
  detail: Dòng đầu của tệp: `root …/bai-anh-thanh-tin-s03 sha 519d735ed…`. Sau sha đó còn các commit a6bd53d68 (viết lại thước AC-1, AC-3, AC-5, AC-7, AC-8) và 24c999fbd (đổi `chonNhanChoBai`, chỉ mục `chuTheo` trong lib), nên kết quả đột biến được lưu không thuộc cây đang kiểm. Có dấu hiệu thấy được: «E7-ngay-theo-utc … (không bắt được thông điệp)» và «E1 … The expression evaluated to a falsy value». Ca AC-1 hiện tại có thông điệp cho mọi assert, nên thông điệp đỏ của E1 phải là «offer_id lệch». Vậy tệp này không phải bằng chứng cho `expected` của E1 và E7 («thông điệp nêu offer_id lệch», «nêu số tin bị cho nghỉ và số tin mới») trên HEAD.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Model đọc số phòng ngủ từ ảnh, nhưng field_assertions ghi là bộ đọc chữ (method parser, tier observed), không phải e2_llm**
  Người dùng thấy gì: Số phòng ngủ do model đọc từ ảnh được ghi vào sổ phát biểu như thể do bộ đọc chữ xác định trích ra. Người soát sau này không phân biệt được hai nguồn này khi nhìn riêng một giá trị.
  Căn cứ: Giá trị vẫn đúng và truy ngược được qua sổ dấu vết riêng của tin đọc từ ảnh; chỉ nhãn xuất xứ lệch, không mất hay lộ dữ liệu.
  file: `pipeline/lib/bai-anh-thanh-tin.mjs`
  severity: medium
  Đề xuất: known-limits

- **Chọn «label_id nhỏ nhất» bằng phép so chuỗi, vì pg trả bigserial về dạng string**
  Người dùng thấy gì: Khi các nhãn của một bộ ảnh vắt qua mốc đổi số chữ số của mã nhãn, máy có thể chọn nhầm nhãn đại diện. Một căn có thể bị tách thành hai tin hoặc gom khác giữa các lượt chạy.
  Căn cứ: Chỉ xảy ra ở đúng mốc đổi số chữ số nên hiếm, không mất dữ liệu, và chạy lại không sửa được nhưng hậu quả là một tin lặp, gỡ được.
  file: `pipeline/lib/bai-anh-thanh-tin.mjs`
  severity: medium
  Đề xuất: known-limits

- **Chưa cập nhật tài liệu as-built cho đường mới (ROADMAP §2 và §5 cho ADR-0018, pipeline/CLAUDE.md)**
  Người dùng thấy gì: Tài liệu mô tả hệ thống chưa nhắc đường tin đọc từ ảnh mới. Người đọc sau có thể không biết công tắc và bảng mới tồn tại.
  Căn cứ: Không ảnh hưởng dữ liệu hay người dùng cuối, chỉ làm người vận hành khó tìm; bổ sung tài liệu sau rất rẻ.
  file: `docs/ROADMAP.md`
  severity: low
  Đề xuất: known-limits

- **Tin đọc từ ảnh có seller_name của người này, seller_ref của người khác**
  Người dùng thấy gì: Tin gộp bài của hai người có thể hiện tên người này nhưng gắn số điện thoại của người kia. Thông tin liên hệ trên tin đó mâu thuẫn.
  Căn cứ: Chỉ ở tin gộp nhiều người đăng, tin đọc từ ảnh không lên cổng công khai nên người dùng ngoài không thấy; sửa sau không mất dữ liệu.
  file: `pipeline/lib/bai-anh-thanh-tin.mjs`
  severity: low
  Đề xuất: known-limits

- **nhanBam giữ cả nhãn cũ đã bị thay, gây xung đột giả hoặc chọn nhầm nhãn cũ**
  Người dùng thấy gì: Khi một bài được model đọc lại với kết quả khác, các bài ảnh cùng tệp có thể bị loại nhầm hoặc lấy số liệu từ lần đọc cũ. Một số tin bị bỏ sót hoặc mang số liệu cũ.
  Căn cứ: Chỉ phát sinh khi đổi model đọc, việc này chưa xảy ra và nằm ngoài phạm vi; tin bỏ sót nạp bù lại được.
  file: `pipeline/lib/bai-anh-thanh-tin.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
