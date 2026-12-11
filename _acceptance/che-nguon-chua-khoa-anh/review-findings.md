## Trong hợp đồng

- **Ca «AC2-AC-3 đi trọn vòng» ở HEAD vẫn thiếu chiều đỏ «bản sao bỏ chừa → ca đỏ nêu ô» mà AC-3 và E3 đòi**
  file: `pipeline/scripts/anh-cong-khai.itest.mjs:711`
  severity: medium
  AC: AC-3
  source: bugs
  detail: Commit sửa 1ad935cd6 chỉ sửa ca chiều đỏ «bản sao không truyền từ điển». Ca đi trọn vòng (chèn «Fghij»/«Srqpo», đọc bằng localReadSql + selectList, rồi cheDuLieu + assertNoSourceNames) vẫn chỉ có chiều xanh: doesNotThrow và hai ô bằng giá trị cấy. Ca không dựng bản sao sync-cloud bỏ chừa (banSaoMoDun), cũng không assert bản ấy đổi ô hoặc ném nêu ô. Contract AC-3 («bản sao bỏ chừa → ca đỏ nêu ô») và expected của E3 đều đòi chiều đỏ này. Nếu bước chừa hỏng trên đường đọc thật của sync (cột hay thứ tự khác ca thuần), ca này vẫn xanh: chưa có gì chứng minh thước nhìn thấy lỗi trên DB.
  rationale: AC-3 nêu rõ phần đi trọn vòng phải có ca đỏ khi bản sao bỏ chừa, và ca này không có chiều đỏ đó.

- **Hình dạng 4 (assertion âm tính một mình): ca AC2-AC-3 «đi trọn vòng» không có đối chứng dương và thiếu chiều đỏ mà E3 hứa**
  file: `pipeline/scripts/anh-cong-khai.itest.mjs:715`
  severity: medium
  AC: AC-3
  source: measurement
  detail: Ca chèn hai tên bịa «Fghij» và «Srqpo» vào source_registry rồi chỉ kiểm hai điều. Thứ nhất là assert.doesNotThrow(assertNoSourceNames…) ở dòng 738. Thứ hai là media_key, object_key không đổi ở dòng 740–741. Không có assert nào cho thấy findSourceNames(khoa, tu) và findSourceNames(`${tep}.webp`, tu) thật sự trúng sau khi đọc lại từ điển. Ở ca AC-1 và AC-4 thì có kiểm như vậy: dòng «ô hỏng: … không trùng tên nguồn» trong kiemO và kiemChe. Nếu từ điển đọc lại không trúng hai giá trị (do cờ, do gập chữ, hoặc do câu selectList cheJs đã lọc), ca vẫn xanh mà không đo gì. evals.yaml E3 còn hứa «bản sao bỏ chừa đỏ nêu ô» cho ca đi trọn vòng, nhưng trong tệp không có banSaoMoDun nào phá chừa ở ca này. Chiều đỏ duy nhất của AC-3 (dòng 697) phá đường truyền từ điển, không phá chừa.
  rationale: Cùng khoảng trống với bản ghi trước: phần đi trọn vòng của AC-3 thiếu chiều đỏ bản sao bỏ chừa và không chứng minh từ điển đọc lại có trúng.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hàm sinh khoá công khai mặc định không soát gì khi thiếu từ điển, trái lối mặc định đóng chặt của HT26**
  Người dùng thấy gì: Nếu sau này có chỗ ghi ảnh quên đưa danh sách tên nguồn vào, khoá ảnh vẫn được tạo ra mà không ai báo là chưa kiểm tra. Hiện chưa có chỗ nào như vậy trong bản này.
  Căn cứ: Chỉ là rủi ro cho code viết thêm sau này, hiện không làm sai ảnh nào của người dùng, và lớp chặn ở đồng bộ vẫn bắt phần lớn ca.
  file: `pipeline/lib/anh-cong-khai.mjs`
  severity: medium
  Đề xuất: known-limits

- **Mã chạy thật nạp động có đường lùi `../mask-source-names.mjs` chỉ để chiều bản phá của bộ test**
  Người dùng thấy gì: Khi có lỗi thiếu thư viện, thông báo lỗi có thể chỉ sai chỗ gây khó tìm nguyên nhân. Người dùng cuối không thấy ảnh hưởng gì.
  Căn cứ: Chỉ làm khó người sửa lỗi chứ không ảnh hưởng dữ liệu hay ảnh của người dùng, sửa sau cũng không đắt nhưng chưa cần.
  file: `pipeline/lib/anh-cong-khai.mjs`
  severity: low
  Đề xuất: wont-fix

- **sync-cloud thêm câu `import` giữa tệp, trùng module với câu import đầu tệp**
  Người dùng thấy gì: Không ảnh hưởng gì tới người dùng; chỉ là cách sắp xếp mã hơi lộn xộn.
  Căn cứ: Không có hậu quả nào với dữ liệu hay người dùng, sửa chỉ để gọn mã.
  file: `pipeline/sync-cloud.mjs`
  severity: low
  Đề xuất: wont-fix

- **Đường dùng lại object_key theo nội dung ảnh ghi tên tệp chưa soát vào dòng media_public mới, trái lời «lệnh dựng không bao giờ ghi khoá trúng»**
  Người dùng thấy gì: Với ảnh trùng nội dung đã có từ trước, tên tệp cũ có thể chứa đoạn giống tên nguồn và làm lượt đồng bộ lên cloud dừng lại. Ảnh không hỏng và không lộ gì, nhưng việc đồng bộ có thể kẹt lặp lại.
  Căn cứ: Hậu quả là đồng bộ bị dừng chứ không lộ hay mất dữ liệu, nhưng có thể lặp lại và cần người xử lý tay nên đáng làm thành việc riêng.
  file: `pipeline/anh-cong-khai.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): chiều đỏ AC-7 truyền tay hunks và tepDoi, không đi qua git diff → docHunks**
  Người dùng thấy gì: Phép kiểm ranh giới có thể không bắt được một lỗi đọc diff hiếm gặp, nên thay đổi ngoài vùng cho phép có thể lọt mà không báo đỏ.
  Căn cứ: Chỉ làm lỏng một lớp kiểm tra nội bộ, không ảnh hưởng trực tiếp người dùng, và lớp rà soát khác vẫn còn khi duyệt PR.
  file: `pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có một điểm ca): bộ quét bộ ghi media_public AC-9 chỉ có một chiều đỏ**
  Người dùng thấy gì: Bộ quét có thể bỏ sót một số cách viết câu ghi vào bảng ảnh công khai, nên một chỗ ghi thứ hai có thể không bị phát hiện.
  Căn cứ: Chỉ làm bộ kiểm yếu hơn mong muốn, không gây hại trực tiếp cho dữ liệu, và có thể bổ sung ca thử sau với chi phí thấp.
  file: `pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs`
  severity: low
  Đề xuất: known-limits

- **Tệp dò đột biến của AC1 ảnh đầu tin rao còn ba neo trỏ dòng mã cũ (T4, D33, D34), nay không khớp sau khi AC2 đổi hai hàm sinh khoá**
  Người dùng thấy gì: Người dùng không thấy gì; chỉ người chạy tay tệp dò của AC1 sẽ thấy ba ô báo không tìm thấy chỗ cấy đột biến.
  Căn cứ: Nhẹ: tệp dò không nằm trong lệnh chấm nào nên không chặn ghim lại, chiều đỏ của hai hàm sinh đã có ca riêng ở AC2; sửa là đổi ba chuỗi neo trong hồ sơ AC1 đã ký, nên để anh định ở Cổng Bằng chứng.
  file: `_acceptance/anh-tin-cong-khai/probes/dot-bien.mjs`
  severity: low
  Đề xuất: new-contract

- **Điều kiện đầu mới của ca ACT-AC-1 «tệp lùi» dựng «trước 157» bằng chính tệp 157-lui, nên tệp lùi bỏ DROP media_public mà ca vẫn xanh (đo trên cây phá, vòng 2)**
  Người dùng thấy gì: Người dùng không thấy gì; nếu tệp lùi 157 của AC1 sau này hỏng ở bước xoá bảng media_public, ca kiểm của AC1 trên M5 không còn báo, nên lùi thật trên máy thu có thể để sót bảng.
  Căn cứ: Đo ở evidence/do-chieu-do-act-ac1-r2.md: phá 163, phá 157, phá tệp lùi bỏ xoá ref đều làm ca đỏ; riêng tệp lùi bỏ DROP media_public thì «tệp lùi» vẫn xanh. Ca thuộc hồ sơ AC1 đã ký, sửa ở nhánh này; M5.AC2 có thể vá ở vòng 3 (vd sau lùi assert to_regclass('media_public') IS NULL, hoặc so với dấu chụp trước khi chạy lùi), không thì người định ở Cổng Bằng chứng.
  file: `pipeline/scripts/anh-cong-khai.itest.mjs`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
