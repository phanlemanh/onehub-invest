## Trong hợp đồng

- Thước AC-7 nới ngưỡng Yêu cầu 250–330 thành 283–373, trong khi hợp đồng, thẻ và evals vẫn ghi 250–330
  file: `pipeline/scripts/do-chu-in-dam.mjs:38`
  severity: medium
  AC: AC-7
  source: bugs
  detail: `NGUONG.yeuCauTu/yeuCauDen = 283/373`. Hợp đồng AC-7 (contract.md:73, ô DB ba ở dòng 111), card-plain.json, card.html và evals.yaml E7 đều ghi khoảng nhận 250–330 (ước 307). Chỉ decisions.jsonl d-20261130T005413Z-16 (S3, sau Cổng Phạm vi) dời khoảng này, và lý do là số đo 347 đã vượt trần 330. Như vậy E7 có thể «đạt» ở giá trị mà tiêu chí đã ký trên hồ sơ vẫn coi là hỏng (331–373). Thước đã lặng lẽ khác cái người ký đọc. Cần hoặc sửa hợp đồng, thẻ và evals rồi xin ký lại, hoặc giữ 250–330 và để thước đỏ.

- Ngưỡng ô G có thể đạt suông khi tập ô G rỗng: không chốt đúng ba bài như hợp đồng hứa
  file: `pipeline/scripts/do-chu-in-dam.mjs:168`
  severity: low
  AC: AC-7
  source: bugs
  detail: Hợp đồng AC-7 nói «ba bài của ô G không còn trong tin nào». Code tính lại `oG` lúc chạy (bài chữ kiểu nằm trong tin sống ở lượt trước và `laYeuCauKieu` đúng), rồi chỉ đòi `o_g_con <= 0`. `kiemNguong` không kiểm `oG.size` (không đòi ≥ 1, cũng không đòi = 3). Nếu định nghĩa lệch với S1, ví dụ `laYeuCauKieu` chỉ dùng `laYeuCau` trong khi transform đi qua `suyLoai`, thì `oG` có thể rỗng và ngưỡng xanh suông. Khi đó dòng «KẾT: đạt» không chứng minh gì cho ô G. Chỉ số được in ra màn hình, không có gì chặn.

- Hình dạng 4 (kèm hình dạng 1): assert «bài thường giữ offer_id» ở AC-5 vẫn không đỏ khi khoá gom băm chữ NFKC. Đối chứng chỉ so chuỗi repostKey, không so offer_id
  file: `pipeline/scripts/s03-chu-in-dam-unicode.itest.mjs:61`
  severity: high
  AC: AC-5
  source: measurement
  detail: Vòng 1 thay bài nhánh text: bằng «65m²». Dòng 61 thêm chốt `assert.notEqual(repostKey(pr, {text: chuDocS03(chuText)}), khoa)`. Chốt này chỉ chứng minh CHUỖI khoá gom khác đi, tức đo một giá trị đại diện chứ không đo đầu ra của transform. Đầu ra mà AC-5 hứa là offer_id, và offer_id không lấy từ khoá ấy. Trong runTransformZalo (transform-zalo.mjs:1097–1140), hash của repostKey chỉ là khoá Map để gom bài. Sau đó dòng 1139–1140 gán đè `o.offerId = khoa[i].offer_id` bằng assignStickyIds (lib/offer-key.mjs): nhóm thừa kế offer_id của tin cũ có chung nhiều post nhất, nhóm mới thì băm 'S03|<post neo>'. Mỗi bài trong THUONG đứng riêng một nhóm. Ở pha PL46 nhóm ấy chung post với tin đã tạo ở pha luật cũ nên thừa kế đúng offer_id cũ, dù repostKey có băm chữ gốc hay chữ NFKC. Vì vậy vòng deepEqual [offer_id, kind, price_vnd] ở dòng 98–102 là assert âm tính đứng một mình: nó không có ca dương nào cho thấy đột biến «khoá gom băm chữ NFKC» làm đổi offer_id. Lời hứa chiều đỏ của E5 và AC-5 («đột biến … thì ca đỏ gọi tên bài thường bị đổi offer_id») vẫn không đạt được. evidence-report.md dòng 206 đã nêu hai nguyên nhân: normText xoá «…», và offer_id theo bài chứ không theo khoá gom. Vòng 1 mới sửa nguyên nhân thứ nhất.

- Hình dạng 1: AC-6 đo việc tệp nguồn transform-fb, vlm-anh, eval-classify, yeu-cau.mjs không đổi, không đo kết quả đọc của các đường ấy
  file: `pipeline/scripts/s03-chu-in-dam-unicode.test.mjs:167`
  severity: medium
  AC: AC-6
  source: measurement
  detail: Hợp đồng AC-6 và E6 hứa rằng gọi `transform-fb` (S05), `vlm-anh`, `eval-classify`, `yeu-cau.mjs` trên bộ câu kiểu chữ thì «kết quả giống hệt trước PL46 (ghim)». Vòng lặp ở dòng 167–170 lại chỉ assert `git diff --name-only GOC_PL46 -- <tệp>` rỗng, tức đo tệp gọi thay vì đầu ra. Các tệp này nhập hàm từ transform-zalo.mjs, là tệp có đổi trong diff: transform-fb nhập matchPhuong, chonSdtTin, chonNguoiGuiTin, demTinNhieuSdt; yeu-cau.mjs nhập normText, extractPhones, gatSo, lyDoGiaPhiLy, parseVnNumber, soTy; vlm-anh nhập coDauHieuBds, gatSo. Phần so hành vi với bản gốc (dòng 160–164) chỉ phủ parsePost và laYeuCau. Nếu đưa NFKC vào normText, gatSo hay matchPhuong, đường S05 và yeu-cau.mjs đổi kết quả nhưng ca vẫn xanh vì tệp gọi không đổi byte nào.

- Hình dạng 1: ô yeu_cau_kieu của thước AC-7 tính lại từ parser, không đọc kết quả lượt transform PL46
  file: `pipeline/scripts/do-chu-in-dam.mjs:195`
  severity: medium
  AC: AC-7
  source: measurement
  detail: Dòng 193 gán `yeu_cau_kieu: yeuCauKieu(chuGoc)` cho «trước», dòng 195 gán `yeu_cau_kieu: yeuCauKieu(chuDocS03)` cho «sau». yeuCauKieu (dòng 378, laYeuCauKieu dòng 265) chỉ gọi docBaiS03 và laYeuCau trên `posts` đọc trước khi chạy transform. Nó không dùng `truoc.rows` hay `sau.rows`, cũng không đọc nguồn loại hay inquiry mà runTransformZalo sinh ra, và bỏ qua suyLoai, mục đích nhóm. Hợp đồng AC-7 đặt khoảng «bài S03 chữ kiểu là Yêu cầu» 250–330 «ở lượt PL46», nhưng con số này giữ nguyên dù runTransformZalo đọc chữ nào. Ví dụ đột biến truyền `p.text` thay `chu` vào suyLoaiBaiS03 thì ô vẫn ra cùng số. Ngưỡng yeuCauTu và yeuCauDen vì thế không đo hành vi của transform đang kiểm.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test AC-6 khóa bốn tệp ngoài vùng vào một sha cố định, đang nằm trong suite npm test**
  Người dùng thấy gì: Sau khi gộp, nếu ai đó sửa hợp lệ một trong bốn tệp đọc tin khác thì bộ kiểm tự động báo đỏ dù việc đó không liên quan. Người dùng cuối không thấy gì, chỉ làm chậm đội phát triển.
  Căn cứ: Hậu quả nhẹ, không mất hay lộ dữ liệu, chỉ gây báo đỏ giả cho lập trình viên, gỡ được bằng cách bỏ hoặc đổi phép kiểm sau này với chi phí thấp.
  file: `pipeline/scripts/s03-chu-in-dam-unicode.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Dòng thông tin «tangLoai lệch transform» đếm sai: coi mọi bài «moi-nhan» là lệch**
  Người dùng thấy gì: Một con số tham khảo trong báo cáo đo có thể bị đọc sai, làm người xem tưởng còn lệch trong cách phân loại tin. Không ảnh hưởng tin hiển thị cho người dùng.
  Căn cứ: Chỉ là số phụ trong báo cáo nội bộ, không đổi dữ liệu hay kết quả đạt/đỏ, người đọc tự hiểu lại được và sửa sau rất rẻ.
  file: `pipeline/scripts/do-chu-in-dam.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
