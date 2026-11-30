## Trong hợp đồng

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ có điểm-case): E5/AC-5 khai 3 ca trùng và 4 ca không trùng, itest chỉ có 1 và 2**
  AC: AC-5
  file: `pipeline/tests/bai-anh-thanh-tin.itest.mjs:170`
  severity: medium
  source: measurement
  detail: Chỗ `expected` của E5 (evals.yaml) hứa «Ca trùng theo người, theo SĐT và ca cùng khoá gom không sinh tin… bốn ca không trùng sinh tin riêng». E5 chạy `db.sh GT9-AC-5`, tức chỉ chạy ca itest «GT9-AC-5» (dòng 170–191). Ca đó chỉ có một ca trùng (cùng người, `trung`) và hai ca không trùng (`khac` lệch giá trên 2%, `khacPhong` khác số phòng). Ca trùng theo SĐT và ca cùng khoá gom chỉ có trong test hàm thuần (bai-anh-thanh-tin.test.mjs dòng 106, 181), mà E5 không chạy tệp đó. Không có ma trận viết trước để đếm số assert bằng số phần tử, nên lớp «trùng / không trùng» mới phủ một phần mà phép đo vẫn xanh. Đột biến E5-bo-so-khoa-gom cũng bị khai «tương đương» vì không ca nào của E5 phủ ô khoá gom.
  rationale: AC-5 đòi phủ ca trùng theo người, theo SĐT, theo khoá gom và bốn ca không trùng; phép đo chỉ phủ một phần.

- **Hình dạng 5 (tuyên ma trận nhưng chỉ có điểm-case): E3/AC-3 không có ma trận đếm được, không chạy transform, không có đột biến từng luật**
  AC: AC-3
  file: `pipeline/lib/bai-anh-thanh-tin.test.mjs:20`
  severity: medium
  source: measurement
  detail: Hợp đồng AC-3 và E3 hứa «Ma trận viết trước, số assert bằng số ô… When chạy transform, Then… sổ dấu vết ghi đúng lý do… Gỡ từng luật chặn thì đúng ô đó đỏ». Test dòng 20–37 là một chuỗi `assert.equal(lyDo(...))` gọi thẳng `xetNhan`. Không có bảng ô viết trước, không có assert nào so số ô với số assert, cũng không so tập mã lý do của lib (13 mã, gồm `thieu-nguoi-dang`, `trung-tin-chu`) với tập đã phủ. Ô «tệp mang hai nhãn khác nhau» nằm ở một test khác (dòng 152). Test không chạy transform và không đọc sổ `s03_image_post_reads`, dù lời hứa nói về sổ. Thêm nữa, dot-bien.mjs không có đột biến nào cho E3, và `db.sh GT9-AC-3` đếm mọi dòng `✔` của cả tệp, không riêng các ô AC-3.
  rationale: AC-3 đòi ma trận viết trước, chạy transform và sổ ghi đúng lý do từng ô; test không đo được như vậy.

- **Hình dạng 3 (assert có mặt/vắng mặt trong khi lời hứa là quan hệ): AC-1 không bao giờ so với lượt bỏ móc**
  AC: AC-1
  file: `pipeline/tests/bai-anh-thanh-tin.itest.mjs:120`
  severity: medium
  source: measurement
  detail: Tên ca và E1 hứa «tin, cột, phát biểu giống hệt… bản bỏ móc», tức một quan hệ bằng nhau với lượt không có móc. Ca này chỉ assert tin chữ có mặt (`tat.some(...chu)`), tin ảnh vắng mặt (`!tat.some(...anh)`), sổ bằng 0 sau lượt đầu, rồi `deepEqual(tinS03(), tat)` giữa hai lượt CÙNG đi qua mã có móc (công tắc tắt và thiếu bảng). Không lượt nào chạy bản bỏ móc, không so `field_assertions` (phát biểu), và không đếm lại sổ sau lượt thiếu bảng. Một thay đổi làm móc lúc tắt vẫn sửa tin chữ sẽ đổi cả hai vế như nhau nên ca vẫn xanh. `assert.ok` dòng 127–128 không có thông điệp, nên bằng chứng đột biến chỉ ra «The expression evaluated to a falsy value», trái với lời hứa «thông điệp nêu offer_id lệch».
  rationale: AC-1 đòi giống hệt bản transform không có móc, nhưng test không bao giờ chạy bản đó.

- **Hình dạng 4 (assertion âm tính một mình): AC-7 tiêm lỗi assert «không tin nào đổi» mà không đối chứng cho thấy có gì cần hoàn lại**
  AC: AC-7
  file: `pipeline/tests/bai-anh-thanh-tin.itest.mjs:247`
  severity: medium
  source: measurement
  detail: E7 hứa «tiêm lỗi ở ba điểm thì cả lượt hoàn lại, không tin nào đổi trạng thái». Ca dòng 226–250 tiêm lỗi bằng `Promise.reject` ở tầng JS, nên giao dịch Postgres không bị huỷ. Cả ba điểm (đọc nhãn, đọc băm, ghi sổ) đều nằm trong `baiAnhThanhBaiDoc`, chạy trước bước 4 và `writeOffers`. Chính chú thích dòng 224–225 thừa nhận «kho tin không đổi ngay cả khi chưa hoàn lại». Vì vậy `assert.deepEqual(await tinS03(), tinTruoc)` là phép âm tính không phân biệt được: nó xanh cả khi lượt không hoàn lại gì. Không có đối chứng dương nào (chẳng hạn tiêm lỗi sau một bước đã ghi) cho thấy thiếu hoàn lại thì ca đỏ. Chỉ phần `assert.rejects` ghim thông điệp «lỗi <điểm>» là đo thật.
  rationale: AC-7 đòi cả lượt hoàn lại khi lỗi giữa lượt; phép đo không phân biệt được có hoàn lại hay không.

- **Hình dạng 2 (đầu vào viết tay đúng khuôn bên đọc): AC-8 tự truyền `{ coAnh: true }`, không đi qua đường dò view của syncOnce**
  AC: AC-8
  file: `pipeline/tests/bai-anh-thanh-tin.itest.mjs:278`
  severity: medium
  source: measurement
  detail: E8 hứa đo «câu đọc thật của sync-cloud». Ca itest dựng câu bằng `localReadSql(t, "*", { coAnh: true })`: cờ được viết tay đúng khuôn bên đọc cần. Trong mã chạy thật, cờ do `syncOnce` suy từ `SELECT to_regclass('s03_image_offer_ids') IS NOT NULL` rồi truyền `{ coAnh: anh.ok }` (sync-cloud.mjs, đoạn thêm quanh dòng 1011 và 1025). Không test nào chạy đường đó: test hàm thuần ở sync-cloud.test.mjs cũng chỉ gọi `childFilterSql` hay `localReadSql` với cờ tự đặt. Nếu dòng dò view hay dòng truyền cờ hỏng (ví dụ luôn false), tin đọc từ ảnh sẽ lên cloud mà cả E8 lẫn test hàm thuần vẫn xanh.
  rationale: AC-8 đòi câu đọc thật của sync-cloud; cờ được đặt tay nên đường thật chưa được đo.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Số phòng ngủ do model đọc từ ảnh được ghi vào field_assertions với method 'parser', tier 'observed', không phải 'e2_llm'**
  Người dùng thấy gì: Số phòng ngủ do model đọc từ ảnh bị ghi nhận như thể do bộ đọc chữ thường đọc ra, nên khi rà soát không phân biệt được nguồn gốc. Giá trị hiển thị vẫn đúng.
  Căn cứ: Chỉ ảnh hưởng nhãn xuất xứ nội bộ, không làm sai số liệu người dùng thấy, và sổ dấu vết vẫn ghi việc xét bài; sửa được sau mà không mất dữ liệu.
  file: `pipeline/lib/bai-anh-thanh-tin.mjs`
  severity: medium
  Đề xuất: known-limits

- **Đổi chữ ký childFilterSql làm đột biến SDT-AC-5 của sdt-trong-duong.itest.mjs hết khớp, ca test này đỏ**
  Người dùng thấy gì: Một bài kiểm tra của tính năng số điện thoại khác sẽ báo đỏ vì mã đã đổi, nên có thể che mất lỗi thật ở tính năng đó cho tới khi cập nhật.
  Căn cứ: Không ảnh hưởng người dùng cuối, chỉ làm một bài kiểm tra hỏng giả; sửa rẻ nhưng thuộc hợp đồng khác nên cần người quyết.
  file: `pipeline/scripts/sdt-trong-duong.itest.mjs`
  severity: medium
  Đề xuất: new-contract

- **Chọn «label_id nhỏ nhất» bằng phép so chuỗi: bigserial về từ pg là string, nên so theo từ điển chứ không theo số**
  Người dùng thấy gì: Khi một bộ ảnh có thêm nhãn mới, tin đọc từ ảnh có thể đổi nhãn gốc và bị tách hoặc gom khác đi giữa các lượt. Chỉ xảy ra khi số mã nhãn đổi độ dài.
  Căn cứ: Hiếm gặp, lệch nhẹ ở tin đọc từ ảnh vốn chỉ nằm ở máy thu và tự ổn định ở lượt sau; sửa sau rẻ.
  file: `pipeline/lib/bai-anh-thanh-tin.mjs`
  severity: low
  Đề xuất: known-limits

- **Bộ lọc properties vẫn đẩy lên cloud căn có tin sống duy nhất là tin đọc từ ảnh, nếu căn còn dòng property_offers trỏ tin đã nghỉ**
  Người dùng thấy gì: Một căn chỉ có tin đọc từ ảnh (kèm một tin cũ đã nghỉ) vẫn có thể lên cloud cùng giá, trái ý định giữ ở máy thu.
  Căn cứ: Là rò dữ liệu lên cloud dù hiếm và chỉ gồm căn đặc thù; đã lên cloud thì khó thu hồi nên nên xử lý bằng việc riêng.
  file: `pipeline/sync-cloud.mjs`
  severity: low
  Đề xuất: new-contract

- **Hình dạng 6 (đo cây khác cây đang kiểm): bằng chứng đột biến ghi ở sha 519d735, sau đó lib, itest và gop-anh đã đổi; dot-bien chỉ lấy HEAD dù chú thích nói có phần đang sửa**
  Người dùng thấy gì: Bằng chứng kiểm thử đột biến được ghi trên bản mã cũ hơn bản đang nộp, nên chưa chắc phản ánh mã cuối cùng.
  Căn cứ: Chỉ làm yếu độ tin của hồ sơ chứ không đổi hành vi cho người dùng; chạy lại phép đo trên bản cuối là xong.
  file: `_acceptance/bai-anh-thanh-tin-s03/probes/dot-bien-ket-qua.txt`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert chuỗi có mặt thay cho quan hệ loại dòng): test hàm thuần GT9-AC-8 chỉ kiểm câu SQL chứa tên view**
  Người dùng thấy gì: Một bài kiểm tra phụ về lọc tin chỉ soi tên chứ không soi kết quả, nên có thể bỏ sót lỗi chiều lọc ở lớp đó.
  Căn cứ: Đã có bài kiểm tra khác đo trên dữ liệu thật che phần này, nên rủi ro thấp và sửa không đáng công.
  file: `pipeline/sync-cloud.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): nhãn silver_labels trong itest tự dựng, không sinh từ bộ ghi đọc gộp**
  Người dùng thấy gì: Các bài kiểm tra dùng nhãn tự dựng, nên nếu bộ ghi nhãn đổi khuôn thì chúng không báo đỏ.
  Căn cứ: Đã có phép đo trên dữ liệu thật bắt được lỗi đó, nên chỉ là han chế của bài kiểm tra nhỏ, không chạm người dùng.
  file: `pipeline/tests/bai-anh-thanh-tin.itest.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Không có.

⚠ Cụm ngoài vùng phủ: 2/12 lỗi rơi vào file không bộ đo nào phủ (pipeline/scripts/sdt-trong-duong.itest.mjs, _acceptance/bai-anh-thanh-tin-s03/probes/dot-bien-ket-qua.txt) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
