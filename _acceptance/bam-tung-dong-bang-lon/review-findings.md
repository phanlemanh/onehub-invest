# Review findings: bam-tung-dong-bang-lon (round 1)

## Trong hợp đồng

- **E4 bỏ sót tệp băm trọn dòng qua truy vấn con, nên lời «đã quét mọi tệp, tệp mới chưa xét thì đỏ» không đúng** — `_acceptance/bam-tung-dong-bang-lon/rang/do.mjs:59` · medium · AC: AC-4
  Biểu thức TRON xét từng dòng và đòi `string_agg(` đứng ngay trước `<bí danh 1–2 chữ cái>::text,` (hoặc to_jsonb/row_to_json, `(t.*)::text`). Khuôn `string_agg(x, …) FROM (SELECT t::text AS x FROM bang t …)` lọt lưới.  Ca thật đang có trong kho: `pipeline/tests/noi-du-an-s06-quyet.itest.mjs:59-61`, hàm bamBonBang, ghép trọn chữ của project_links, project_link_rules, registry_aliases và asset_nodes. Tệp này không có trong kết quả quét, không có trong CON_LAI, cũng không có trong MIEN. Nó chạy bằng `--chay-trong` trên DB trống nên hôm nay không vỡ, nhưng theo đúng luật của hồ sơ thì phải nằm trong MIEN kèm lý do.  Đã chạy thử TRON trên các chuỗi mẫu, các dạng sau đều không khớp: - `string_agg(x, '|' ORDER BY x)) FROM (SELECT t::text AS x FROM field_assertions t) s` - `string_agg(rec::text, '|' …)` (bí danh 3 chữ) - `string_agg(t1::text, '|')`  Hậu quả: một test mới băm trọn field_assertions theo các dạng này thì E4 vẫn xanh. Điều đó trái AC-4 («mọi tệp mã còn băm trọn chữ của một bảng»), mục Coverage của contract («mọi tệp mã… 34 tệp») và dòng coverage_plain trong card-plain.json/card.html mà người ký đã đọc.
- **E4 chỉ đối chiếu tên tệp; danh sách bảng của từng tệp là chép tay, đã thiếu bảng và không ai kiểm** — `_acceptance/bam-tung-dong-bang-lon/rang/do.mjs:62` · medium · AC: AC-4
  `thieu()` chỉ hỏi tệp có trong CON_LAI hay MIEN không. Không bước nào so danh sách bảng trong CON_LAI với bảng mà mã thật sự băm, và danh sách ấy đã lệch: - `pipeline/scripts/check-cloud-sync.mjs`: md5Map (dòng 383-385) và phép so ở dòng 674-683 băm trọn mọi bảng trong FILL của sync-cloud.mjs, hơn 30 bảng, gồm listings, nights, property_offers, media_public, party_aliases. CON_LAI chỉ khai 6 bảng. - `pipeline/scripts/dien-tich-suy-ra-db.sh:118-121`: còn băm project_area_band và offer_inferred_price_range. CON_LAI chỉ khai 2 bảng.  Bảng không khai thì không được đo, nhưng dòng `ok … lớn nhất …` vẫn in ra như đã phủ hết tệp. Tương tự, ai thêm `field_assertions` vào BANG_GIU của `agent/tests/vlm-anh-s03-db.itest.ts` (tệp đã có trong CON_LAI) thì E4 vẫn xanh dù test sẽ lỗi 54000. AC-4 đòi «không bảng nào quá 80%», nên phép đo hiện chưa chứng minh được tiêu chí. Tôi chưa đo cỡ các bảng bị thiếu, nên không khẳng định có bảng nào đang quá ngưỡng.
- **Bộ quét TRON của E4 bỏ sót câu băm trọn dòng viết qua truy vấn con, và kho đang có một tệp như vậy** — `_acceptance/bam-tung-dong-bang-lon/rang/do.mjs:59` · medium · AC: AC-4
  TRON xét từng dòng riêng, chỉ khớp khi `<bí danh 1-2 chữ>::text,` nằm ngay trong string_agg( cùng dòng. Khuôn `string_agg(x, '|' ORDER BY x) FROM (SELECT t::text AS x FROM bang t …)` không khớp. Đã chạy chính regex này trên kho: pipeline/tests/noi-du-an-s06-quyet.itest.mjs:59-61 băm trọn t::text của project_links, project_link_rules, registry_aliases, asset_nodes nhưng không được quét thấy, và cũng không có trong CON_LAI hay MIEN. Thử thêm: `string_agg(rec::text, '|')` (bí danh 3 chữ), `string_agg(t::text ORDER BY id)` và câu xuống dòng sau `string_agg(` đều trả false. Tệp hiện có chạy bằng --chay-trong trên DB trống nên chưa gây đỏ. Nhưng một test mới băm field_assertions theo khuôn này sẽ qua E4 xanh, trái với contract («Tệp mới xuất hiện mà chưa xét thì E4 đỏ», «mọi tệp mã ghép trọn chữ») và câu trên thẻ duyệt. Chiều đỏ của E4 chỉ thử đúng khuôn regex đã biết nên không lộ lỗ này.
- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): E4 quét tên TỆP, còn BẢNG được đo là danh sách gõ tay, đã sót bảng** — `_acceptance/bam-tung-dong-bang-lon/rang/do.mjs:62` · medium · AC: AC-4
  AC-4 và evals E4 hứa «không bảng nào quá 80%» cho mọi tệp còn băm trọn dòng. Nhưng quet() (dòng 60) chỉ trả tên tệp, và assert dòng 123 chỉ so tên tệp với khoá của CON_LAI/MIEN. Bảng đem đo (dòng 125–128) lấy từ mảng gõ tay trong CON_LAI, không đối chiếu với bảng mà tệp thật sự băm. Danh sách đang thiếu: (a) pipeline/scripts/dien-tich-suy-ra-db.sh dòng 118–121 còn băm `(to_jsonb(x) - …)::text` của project_area_band và offer_inferred_price_range, CON_LAI dòng 68 chỉ khai sale_offer_records và offer_price_rank; (b) pipeline/scripts/check-cloud-sync.mjs dòng 674–683 (và md5Map dòng 383–385) băm mọi bảng của sync.FILL (listings, nights, property_offers, media_public, sellers, asset_nodes, listing_stats…), CON_LAI dòng 67 chỉ khai 6 bảng. Kịch bản xanh giả: thêm field_assertions vào BANG_GIU của agent/tests/vlm-anh-s03-db.itest.ts (đúng lỗi 54000 mà hàng này sửa) thì tệp vẫn nằm trong CON_LAI, field_assertions không vào danh sách của tệp ấy, nên E4 vẫn in ok. Chiều đỏ dòng 124 chỉ thử «tệp lạ», không thử «bảng lạ trong tệp đã khai».

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E3 neo vào merge-base với origin/main nên đỏ vĩnh viễn sau khi nhánh gộp**
  Người dùng thấy gì: Sau khi việc này được gộp, phép kiểm phạm vi thay đổi của nó sẽ luôn báo đỏ khi chạy lại, dù không có gì hỏng. Người làm việc sau sẽ phải xử lý cảnh báo giả này.
  Căn cứ: Không ảnh hưởng người dùng sản phẩm hay dữ liệu, chỉ gây phiền cho lần chấm lại về sau, nên ghi nhận là hạn chế đã biết.
  file: `_acceptance/bam-tung-dong-bang-lon/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): regex TRON chỉ nhận bí danh bảng 1–2 chữ cái thường, không có ma trận dạng viết**
  Người dùng thấy gì: Phép canh có thể không nhận ra một bài kiểm viết sau này theo cách đặt tên khác. Khi đó bài ấy vẫn có thể lỗi vì bảng quá lớn mà không được cảnh báo trước.
  Căn cứ: Hiện chưa có trường hợp nào bị lọt, không mất hay lộ dữ liệu, và nếu xảy ra thì bài kiểm đỏ rõ ràng và sửa được.
  file: `_acceptance/bam-tung-dong-bang-lon/rang/do.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
