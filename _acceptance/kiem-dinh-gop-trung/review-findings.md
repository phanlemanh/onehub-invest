## Trong hợp đồng

- **cheSdt để lọt số điện thoại đứng sau một ngày tháng, và số dạng «84 973 034 567»**
  file: `agent/src/enrich/gom-mu-s03/thuan.ts:54`
  severity: medium
  AC: AC-9
  source: bugs
  detail: Đã chạy thử hàm thật. «nhận nhà 02/12/2026 097 303 4567» và «lh 02/12/2026, 091.234.5678» ra nguyên văn, không che gì. Lý do: SDT_RE bắt luôn cả ngày cộng ba số đầu («02/12/2026 097»). Đoạn bắt được bắt đầu bằng ngày nên hàm trả lại nguyên văn. Ba số đầu đã bị lấy mất, nên phần còn lại «303 4567» không khớp nữa. Ngoài ra «84 973 034 567» và «84.973.034.567» cũng không che, vì nhánh 84 chỉ nhận số viết liền. Các số này vào evidence của thẻ và hiện trên /ops/review, trái AC-9 («không chữ nào trong thẻ chứa dãy số dạng SĐT»). Hướng sửa: tách ngày ra trước khi dò SĐT.

- **Hình dạng 4 (âm-tính không đối chứng): E7 băm silver_labels khi bảng rỗng**
  file: `agent/tests/gom-mu-s03-db.itest.ts:117`
  severity: medium
  AC: AC-6
  source: measurement
  detail: `nap()` chỉ nạp airbnb_snapshots, stg_zalo_posts, sale_offer_records; DB chạy --chay-trong. silver_labels không có dòng nào nên băm trước = băm sau dù lượt có UPDATE hay DELETE bảng này. Đối chứng dương (dòng 119–120) chỉ sửa sale_offer_records; stg_zalo_posts và silver_labels không có đối chứng. Test E8 của app đã tự nêu đúng lỗi này và chặn bằng kiểm bảng phải có dòng; E7 thì không.

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): E7 hứa «chỉ ba bảng có dòng mới» nhưng chỉ băm ba bảng cấm**
  file: `agent/tests/gom-mu-s03-db.itest.ts:67`
  severity: medium
  AC: AC-6
  source: measurement
  detail: evals.yaml E7 hứa «chỉ ai_calls, dq_check_results, review_queue có dòng mới». BANG_TIN chỉ có sale_offer_records, stg_zalo_posts, silver_labels; không có phép đếm mọi bảng trước/sau. Lượt ghi vào properties, property_candidates hay enrichment_proposals vẫn xanh. Test còn tiêm `recordCall: async () => {}` nên không chạy bộ ghi ai_calls thật.

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): E5 hứa «rổ/tìm không vào cặp» nhưng chỉ thử «ro»**
  file: `agent/tests/gom-mu-s03.test.ts:375`
  severity: medium
  AC: AC-5
  source: measurement
  detail: LOAI có bốn giá trị: mot_can, ro, tim, khac. Ma trận năm ca chỉ có một ca loại khỏi cặp, dùng "ro" (dòng 375); không ca nào dùng "tim" hay "khac". Đổi điều kiện trong so-sanh.ts từ `=== "mot_can"` thành `!== "ro"` thì ma trận vẫn xanh, trong khi bản «tìm» lọt vào cặp và làm sai số gộp nhầm, tách nhầm. `assert.equal(CA.length, 5)` chỉ đếm số ca, không phủ bốn loại.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Trên cloud, khối «Gom tin S03 — thước tuần» luôn báo lỗi vì cloud không có bảng review_queue**
  Người dùng thấy gì: Trên bản cloud, khối thước tuần ở trang chất lượng luôn hiện lỗi và bấm «Thử lại» vẫn lỗi, nên người vận hành từ xa không xem được tỉ lệ gộp nhầm, tách nhầm.
  Căn cứ: Nhẹ về dữ liệu nhưng người vận hành từ xa mất hẳn khối này và tự không gỡ được; sửa rẻ nên nên mở việc riêng.
  file: `app/src/lib/ops/quality-gom-mu.ts`
  severity: high
  Đề xuất: new-contract

- **Ghi kết quả tuần không nằm trong một giao dịch, hỏng giữa chừng thì tuần bị coi là đã xong**
  Người dùng thấy gì: Nếu việc ghi kết quả tuần đứt giữa chừng, tuần đó bị coi là đã xong dù thiếu số hoặc thiếu thẻ lệch, và không ai được báo.
  Căn cứ: Hiếm xảy ra, chỉ làm thiếu số đo của một tuần chứ không đụng dữ liệu tin, và chạy lại bằng tay là hồi được.
  file: `agent/src/enrich/gom-mu-s03/ghi.ts`
  severity: medium
  Đề xuất: known-limits

- **Dòng số tuần ghi sai model khi đã lùi sang đường dự phòng**
  Người dùng thấy gì: Khi hệ thống lùi sang đường dự phòng, số liệu tuần ghi tên model của đường khác với đường thật đã dùng, làm sổ đối chiếu lệch nhãn.
  Căn cứ: Chỉ sai nhãn ghi chú, số đo và tiền vẫn đúng, nên ảnh hưởng nhẹ và sửa sau cũng được.
  file: `agent/src/enrich/gom-mu-s03/luot.ts`
  severity: low
  Đề xuất: known-limits

- **Bật tu_lui nhưng không lùi khi hết tiền hoặc khoá sai giữa lượt, cũng không dừng sớm**
  Người dùng thấy gì: Khi đường chính hết tiền hoặc khoá sai, lượt gom tuần không chuyển sang đường dự phòng mà thất bại và không nói rõ lý do.
  Căn cứ: Tuần đó mất số đo và người vận hành khó biết nguyên nhân, nhưng không hỏng dữ liệu tin và chạy lại được sau khi sửa khoá.
  file: `agent/src/enrich/gom-mu-s03/gom.ts`
  severity: medium
  Đề xuất: new-contract

- **Bước gom không theo mốc hết giờ chung của job đêm**
  Người dùng thấy gì: Bước gom có thể chạy thêm nhiều chục phút sau mốc hết giờ của job đêm, làm các bước đêm sau trễ.
  Căn cứ: Chỉ làm trễ lịch đêm trong trường hợp hiếm, không mất dữ liệu và tự hết khi job kết thúc.
  file: `pipeline/doc-gop-hang-ngay.sh`
  severity: medium
  Đề xuất: known-limits

- **Trên cloud, khối «Gom tin S03 — thước tuần» luôn báo lỗi vì không có bảng review_queue**
  Người dùng thấy gì: Trên bản cloud, khối thước tuần luôn hiện lỗi dù số liệu đã lên cloud, nên người vận hành từ xa không xem được.
  Căn cứ: Người dùng mất khối này và không tự gỡ được, nhưng dữ liệu không hỏng và sửa rẻ nên nên mở việc riêng.
  file: `app/src/lib/ops/quality-gom-mu.ts`
  severity: medium
  Đề xuất: new-contract

- **Ghi kết quả tuần không nằm trong một giao dịch: hỏng giữa chừng thì tuần bị coi là xong**
  Người dùng thấy gì: Nếu việc ghi đứt giữa chừng, tuần bị coi là xong dù thiếu số hoặc thiếu thẻ, và các đêm sau bỏ qua mà không báo.
  Căn cứ: Hiếm gặp, chỉ thiếu số đo một tuần, không đụng dữ liệu tin và chạy lại bằng tay là hồi được.
  file: `agent/src/enrich/gom-mu-s03/ghi.ts`
  severity: medium
  Đề xuất: known-limits

- **Lời gọi hỏng bị tính tiền cao nhất và không lùi đường, nên vài đêm hết tiền ở Anthropic là khoá luôn tuần đó**
  Người dùng thấy gì: Vài đêm liên tiếp lỗi hết tiền có thể làm tuần đó bị coi là chạm trần tiền dù chưa tốn đồng nào thật, và lượt gom tuần bị khoá.
  Căn cứ: Chỉ làm mất số đo của tuần đó, không mất dữ liệu hay tiền thật; đổi lệnh chạy bằng tay có thể mở lại.
  file: `agent/src/enrich/gom-mu-s03/gom.ts`
  severity: medium
  Đề xuất: known-limits

- **Không gọi được lời nào vẫn ghi 0/0 «pass» và đóng tuần vĩnh viễn**
  Người dùng thấy gì: Nếu tuần không có bài nào để gom, hệ thống vẫn ghi số 0/0 là đạt và không chạy lại tuần đó dù bài nạp bù sau.
  Căn cứ: Hiếm gặp, chỉ làm thiếu số đo của một tuần và có thể chạy lại bằng cờ lặp tuần.
  file: `agent/src/enrich/gom-mu-s03/gom.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay): thẻ và dòng dq ở app không lấy từ ghi.ts**
  Người dùng thấy gì: Nếu bên ghi đổi tên trường, màn hình có thể hỏng mà bộ kiểm vẫn báo đạt.
  Căn cứ: Rủi ro chỉ lộ khi có người sửa sau này, không ảnh hưởng người dùng hiện tại, và sửa sau không đắt.
  file: `app/tests/gom-mu-s03-the.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay): phép dò «mù» E3 dùng trường mà layMau không bao giờ tạo**
  Người dùng thấy gì: Bộ kiểm có thể không phát hiện nếu sau này tên nhóm lọt vào yêu cầu gửi model qua một trường khác.
  Căn cứ: Rủi ro tiềm ẩn mức thấp, hiện chưa có dữ liệu lộ, và sửa sau không đắt.
  file: `agent/tests/gom-mu-s03.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm-tính trên chữ đã che sẵn): kiểm «không SĐT» của thẻ E12**
  Người dùng thấy gì: Phép kiểm số điện thoại trên thẻ hẹp hơn thực tế nên có thể bỏ sót vài dạng số.
  Căn cứ: Lỗi chặn thật nằm ở khâu che chữ đã xử lý riêng, test chỉ yếu nên mức nhẹ, sửa sau được.
  file: `app/tests/gom-mu-s03-the.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (chuỗi có mặt thay cho quan hệ): bộ lọc bảng chung E10**
  Người dùng thấy gì: Bộ kiểm có thể bỏ sót nếu dòng thước tuần bị lặp ở bảng kiểm chất lượng chung.
  Căn cứ: Chỉ là test yếu, người dùng chưa gặp lỗi và sửa sau rẻ.
  file: `app/tests/gom-mu-s03-khoi.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (chuỗi có mặt thay cho quan hệ): thuMucNhanRieng chỉ so phần đuôi đường dẫn**
  Người dùng thấy gì: Bộ kiểm không chứng được rằng thước nền đọc nhãn từ thư mục của kho chính thay vì thư mục làm việc phụ.
  Căn cứ: Nếu sai thì thước nền dừng báo thiếu nhãn chứ không cho số sai, nên mức nhẹ và sửa sau được.
  file: `agent/tests/gom-mu-s03.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm-tính tự đúng): E9 nhánh «gom không chạy» so một mảng với chính nó**
  Người dùng thấy gì: Một phép so thứ tự trong bộ kiểm lịch đêm không bắt thêm được lỗi nào, nhưng việc không chạy gom khi hết tiền vẫn được kiểm.
  Căn cứ: Không ảnh hưởng người dùng và phần quan trọng đã được kiểm ở chỗ khác, nên không đáng tốn công sửa.
  file: `pipeline/scripts/doc-gop-gom-mu-tuan.test.mjs`
  severity: low
  Đề xuất: wont-fix

## Chưa adversarial-verify (refuter chết)

Không có.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
