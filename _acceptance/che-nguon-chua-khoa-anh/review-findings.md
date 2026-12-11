## Trong hợp đồng

- **Chiều đỏ AC-3 hỏng ngay trên mã đúng: bộ sinh tiêm chỉ làm trúng object_key, assert lại đòi trúng cả media_key**
  file: `pipeline/scripts/anh-cong-khai.itest.mjs:692`
  severity: high
  AC: AC-3
  source: conventions
  detail: sinhAC3() trả theo thứ tự [BAN_TRUNG[0], BAN_SACH[0], BAN_TRUNG[1], BAN_SACH[1]]. Thứ tự này viết theo đường xanh, nơi mỗi chuỗi trúng được sinh lại một lần. Bản sao `const tuDien = undefined;` đi vào sinhSach(undefined), nên mỗi hàm chỉ gọi bộ sinh đúng một lần. Lệnh dựng gọi tenTep trước (pipeline/anh-cong-khai.mjs:120) nên nhận BAN_TRUNG[0] và trúng «hrtmyqv». Sau đó sinhKhoa (dòng 126) nhận BAN_SACH[0] = «C»×22, là chuỗi sạch. Vậy soatDongAC3 chỉ trả ['media_public.object_key trùng tên nguồn'], còn assert của ca 'AC2-AC-3 chiều đỏ' lại đòi `sai.includes("media_public.media_key trùng tên nguồn") && sai.includes("media_public.object_key …")`. Ca này đỏ trên mã đúng, nên E3 không thể xanh, hoặc nếu xanh thì không đo đúng thứ nó khai. Sửa bằng một bộ sinh dựng theo số lần gọi của bản sao, ví dụ [BAN_TRUNG[0], BAN_TRUNG[1]].

- **Ca AC-3 «đi trọn vòng» thiếu chiều đỏ «bản sao bỏ chừa» và đối chứng dương mà contract và evals E3 bắt buộc**
  file: `pipeline/scripts/anh-cong-khai.itest.mjs:711`
  severity: medium
  AC: AC-3
  source: conventions
  detail: Contract AC-3 và expected của E3 đều ghi «bản sao bỏ chừa → ca đỏ nêu ô». Ca 'AC2-AC-3 đi trọn vòng' chỉ chạy chiều xanh, gồm doesNotThrow(assertNoSourceNames) và hai ô bằng giá trị cấy. Ca không gọi banSaoMoDun lên sync-cloud.mjs để bỏ `dungKhuonChua`/`chuaDong`. Ca cũng không assert rằng 'Fghij'/'Srqpo' đọc lại từ DB thật sự trúng khoá và tên tệp (thiếu `findSourceNames(khoa, tu).length > 0`). Nếu từ điển đọc lại không trúng (cờ match_whole, cách gập), ca vẫn xanh suông. Thước bị mù đúng ở lớp cross-layer (localReadSql + selectList thật) mà AC-3 dựng ra để đo.

- **Ca AC2-AC-3 «đi trọn vòng» thiếu chiều đỏ «bản sao bỏ chừa → ca đỏ nêu ô» mà hợp đồng AC-3 và eval E3 đòi**
  file: `pipeline/scripts/anh-cong-khai.itest.mjs:711`
  severity: medium
  AC: AC-3
  source: bugs
  detail: contract.md AC-3 và evals.yaml E3 (expected) đều ghi rằng ca đi trọn vòng trên DB của lượt phải kèm «bản sao bỏ chừa → ca đỏ nêu ô». Ca `AC2-AC-3 đi trọn vòng: từ điển lớn dần…` (dòng 711–740) chỉ có chiều xanh: đọc bằng localReadSql + selectList, rồi gọi cheDuLieu và assertNoSourceNames, rồi so hai ô. Ca không dựng bản sao sync-cloud bỏ chừa (banSaoMoDun bỏ dòng `dungKhuonChua` trong cheDong, hay bỏ `chuaDong` trong assertNoSourceNames). Vì vậy không có lần chạy nào chứng minh thước trên đường đọc thật của sync đỏ khi bỏ phần chừa. Nếu câu đọc thật (`selectList` với `cheJs`, `locTinAnh`) đổi hay lọc mất ô khoá, ca xanh này vẫn qua vô nghĩa, và E3 bị chấm đạt theo một vế mà mã test không chạy. Chiều đỏ ở tầng thuần (AC-4, AC-5 trong che-chua-khoa-anh.test.mjs) không thay được, vì AC-3 đòi chiều đỏ trên dòng đọc từ DB. Cách sửa: thêm vào ca đi trọn vòng một lần chạy cheDuLieu, assertNoSourceNames bằng bản sao bỏ chừa, và assert rằng ô media_key hay object_key bị đổi (hoặc bộ chặn ném) có nêu tên ô. Nếu không làm thì phải sửa expected của E3 và AC-3 cho khớp với mã.

- **Hình dạng 4 (assertion âm tính một mình): ca «AC2-AC-3 đi trọn vòng» chỉ assert «không ném, không đổi», không có đối chứng dương và không có chiều đỏ «bản sao bỏ chừa» mà E3 đòi**
  file: `pipeline/scripts/anh-cong-khai.itest.mjs:711`
  severity: high
  AC: AC-3
  source: measurement
  detail: Dòng 711–740 chèn «Fghij», «Srqpo» vào source_registry, đọc lại bằng localReadSql + selectList, rồi chỉ có ba assert. Dòng 734 là assert.doesNotThrow(assertNoSourceNames…), dòng 736–737 so ra.media_key === khoa và ra.object_key === tep. Cả ba đều xanh suông nếu từ điển đọc lại từ DB không trúng giá trị đã ghi (token khác, cách gập khác hay match_whole): khi ấy che không đổi gì và chặn cũng không ném. Ca không có guard dương kiểu findSourceNames(khoa, tu).length > 0, trong khi kiemChe của bộ test thuần có. Ca cũng không có lời gọi banSaoMoDun nào lên sync-cloud.mjs để bỏ dòng chừa trong cheDong hay bỏ chuaDong. Lời gọi banSaoMoDun duy nhất ở dòng 694 nhắm lệnh dựng, không nhắm bước che. evals E3 ghi rõ «bản sao bỏ chừa đỏ nêu ô». Vòng 1 đã nêu lỗi này (run-log dòng 23) mà HEAD chưa sửa.

- **Hình dạng 2 (fixture viết tay theo khuôn bên đọc): chiều đỏ AC-7 tự dựng hunks, bỏ qua git diff và docHunks; không có cây tạm nào được dựng**
  file: `pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs:115`
  severity: medium
  AC: AC-7
  source: measurement
  detail: doiChung (dòng 109–128) gọi kiemRanhGioi với hunks viết tay đúng khuôn mà hàm đọc chờ: `{ cu: [iLeak + 1, 1], moi: [iLeak + 1, 1] }` ở dòng 115 và `{ cu: [2, 1], moi: [2, 1] }` ở dòng 121. Chiều đỏ vì thế không đi qua `git diff -U0` hay docHunks, trong khi evals E7 hứa «dựng ba cây tạm». Đường xanh ở main() (dòng 140) dùng docHunks trên diff thật, nhưng không assert hunks.length > 0 dù sync-cloud.mjs có đổi. Nếu docHunks parse hỏng và trả [], vòng lặp ở dòng 63–65 không bắt được vi phạm nào: đường xanh in «sạch · 0 khối đổi», còn chiều đỏ vẫn đỏ đúng tên vì nó không chạm tới docHunks. Bộ chặn ngoai-muc-ht26 trên diff thật vì thế không có đường round-trip nào kiểm từ chỗ ghi (git) tới chỗ đọc (docHunks).

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Mã chạy thật đổi sang import động có đường lùi «../» chỉ để chiều bố cục chép tệp của bộ test AC1**
  Người dùng thấy gì: Hiện chưa có tác hại nhìn thấy với người dùng. Về sau nếu có tệp trùng tên ở chỗ khác, lỗi nạp có thể bị nuốt im lặng và khó dò.
  Căn cứ: Nhẹ: hiện không ảnh hưởng dữ liệu hay ảnh, chỉ là cách viết lệch quy ước, sửa sau vẫn rẻ.
  file: `pipeline/lib/anh-cong-khai.mjs`
  severity: low
  Đề xuất: known-limits

- **Executor ac2_do chép lại câu SQL của bộ nạp sổ nguồn và ghim cứng tên DB oneinvest_may_thu**
  Người dùng thấy gì: Lệnh chấm chỉ chạy được trên máy M5 và có thể lệch nếu cách nạp sổ nguồn đổi. Người dùng cuối không thấy gì.
  Căn cứ: Nhẹ: chỉ ảnh hưởng công cụ chấm nội bộ, không động đến dữ liệu hay ảnh của người dùng, sửa sau rẻ.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: known-limits

- **Câu import đặt giữa tệp sync-cloud.mjs và lặp nguồn với import đầu tệp**
  Người dùng thấy gì: Không có hậu quả với người dùng; chỉ là cách sắp xếp mã hơi lệch thói quen.
  Căn cứ: Rất nhẹ: không đổi hành vi, sửa chỉ để gọn nên chi phí vượt lợi ích.
  file: `pipeline/sync-cloud.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 5 (tuyên lớp «≥6 ký tự» nhưng chỉ có ca điểm 7 ký tự): ngưỡng 6 của bộ chặn không có ca nào ghim**
  Người dùng thấy gì: Nếu ai đó vô tình lệch ngưỡng một ký tự, bộ kiểm có thể không báo. Khi đó khoá ảnh có đoạn trùng đúng 6 ký tự có thể lọt qua hoặc bị chặn nhầm.
  Căn cứ: Vừa phải: hiếm xảy ra và chỉ lộ khi có người sửa ngưỡng, nhưng thêm một ca kiểm sau này rất rẻ.
  file: `pipeline/tests/che-chua-khoa-anh.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Tệp dò đột biến của AC1 ảnh đầu tin rao còn ba neo trỏ dòng mã cũ (T4, D33, D34), nay không khớp sau khi AC2 đổi hai hàm sinh khoá**
  Người dùng thấy gì: Người dùng không thấy gì; chỉ người chạy tay tệp dò của AC1 sẽ thấy ba ô báo không tìm thấy chỗ cấy đột biến.
  Căn cứ: Nhẹ: tệp dò không nằm trong lệnh chấm nào nên không chặn ghim lại, chiều đỏ của hai hàm sinh đã có ca riêng ở AC2; sửa là đổi ba chuỗi neo trong hồ sơ AC1 đã ký, nên để anh định ở Cổng Bằng chứng.
  file: `_acceptance/anh-tin-cong-khai/probes/dot-bien.mjs`
  severity: low
  Đề xuất: new-contract

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
