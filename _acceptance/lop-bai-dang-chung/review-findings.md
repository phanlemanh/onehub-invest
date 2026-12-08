# Review findings: lop-bai-dang-chung (vòng 4)

Vòng 4 (vòng thêm theo lời Mạnh «Cho chấm vòng 4») REJECT vì E13c vẫn đỏ ở GN2-AC-5 (xem evidence-report.md). Các mục dưới là phát hiện của lượt kit vòng 4: ba mục đo lường trong hợp đồng, năm mục ngoài hợp đồng.

## Trong hợp đồng

- **Hình dạng 4 (âm tính một mình): phần sha256 và nguồn ảnh của E6 không có đối chứng dương, nên trên M5 phép so rỗng mà vẫn xanh**
  AC: AC-5
  file: `_acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.mjs:139`
  severity: medium
  source: measurement
  detail: AC-5 hứa 'tập sha256 mỗi bài giống hệt' và 'ảnh nguon rieng ⇒ cach rieng, nguon ghep ⇒ suy-ra|album'. Dòng 139 thêm khoá `tap:<post_id>` từ `tap` của napTapDoc. Chính chú thích dòng 136 ghi rằng M5 không có kho ảnh nên `tap` rỗng. Bước `--so` chỉ đòi tổng số khoá `r.so > 0` (dòng 173); tổng này đã đủ nhờ các khoá `bai:` và `chu:` (evidence: 140591 khoá). Vì vậy không có bước nào đòi ít nhất một khoá `tap:`, và kết luận 'sha256 lệch 0' là âm tính rỗng. Ở chế độ nguon-anh cũng vậy: vòng lặp ảnh của `kiemNguon` (dòng 71-75) không chạy khi `tap` rỗng, còn mã thoát 3 ở dòng 153 chỉ xét `cay.size` và `dem.album`, không xét `dem.anh`/`dem.anh_rieng`/`dem.anh_ghep`. Hai luật 'nguon rieng ⇒ cach rieng' và 'nguon ghep ⇒ suy-ra|album' vì thế xanh mà không được đo lần nào.

- **Hình dạng 3 (đo có mặt thay vì quan hệ): đường ghi của E6 chỉ kiểm cach thuộc tập cho phép, không kiểm cach khớp nguồn của từng ảnh**
  AC: AC-5
  file: `agent/tests/vlm-anh-s03-db.itest.ts:702`
  severity: medium
  source: measurement
  detail: AC-5 hứa mỗi ảnh trong `silver_labels.probabilities.anh[]` có `cach` đúng nguồn: ảnh riêng là rieng, ảnh ghép là suy-ra hoặc album. Test chỉ assert `x === "rieng" || x === "suy-ra" || x === "album"` cho từng phần tử, cộng thêm `cach.includes("suy-ra")`. Fixture biết trước đúng hai ảnh: ảnh của t_gt2_chu phải là rieng, ảnh ghép t_gt2_anh phải là suy-ra. Dù vậy test không so `cach` với `nguon` của từng ảnh, cũng không deepEqual với ['rieng','suy-ra']. Một bản tác tử ghi 'suy-ra' cho mọi ảnh, hoặc tráo cach giữa hai ảnh, vẫn xanh. Chiều đỏ duy nhất (bỏ cach) chỉ bắt được trường hợp cach vắng mặt.

- **Hình dạng 3 (đo có mặt thay vì quan hệ): E7 kiem-lop chỉ kiểm khoá `cach` có mặt trong ghep, không so với cach của lớp**
  AC: AC-6
  file: `_acceptance/lop-bai-dang-chung/probes/gan-nhan.mjs:73`
  severity: medium
  source: measurement
  detail: Điều kiện `ok` gồm `r.ghep.luat === "lan-dang@1" && "cach" in r.ghep && ... chu_ref === l.chu_ref && anh_refs === l.anh_refs`. Với `cach`, phép kiểm chỉ là khoá có mặt (kể cả khi giá trị là null hay sai); không có so sánh `r.ghep.cach === l.cach`. Ràng buộc album duy nhất là đếm `album > 0` khi lớp có album (dòng 79-81). Vì vậy label-ghep có thể ghi 'album' cho một lần đăng suy-ra, hoặc ngược lại cho vài thẻ, mà E7 vẫn xanh. Trong khi đó AC-6 hứa cột ghep mang `cach` của lớp. Phép đo cụm có so quan hệ với lớp, riêng dấu nguồn ghép chỉ được kiểm là có mặt.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **lan-dang.mjs chép lại luật hoà của PL28 (totHon) thay vì dùng một luật chung, trái với lời đầu tệp «không viết luật thứ hai»**
  Người dùng thấy gì: Hai chỗ trong hệ thống có thể chọn bài chữ cho cùng một album theo hai luật hoà hơi khác nhau nếu sau này một chỗ được sửa. Hiện kết quả vẫn khớp nên người dùng chưa thấy gì.
  Căn cứ: Hiện không làm sai kết quả nào, chỉ có nguy cơ lệch về sau khi có người sửa luật ở một nơi, nên ghi lại là đủ.
  file: `pipeline/lib/lan-dang.mjs`
  severity: low
  Đề xuất: known-limits

- **Test đơn vị mới của lớp lần đăng không có trong npm test hay test-nua.json, nên CI không bao giờ chạy**
  Người dùng thấy gì: Nếu sau này có người sửa nhầm lớp ghép bài ảnh, kiểm tra tự động trước khi gộp có thể vẫn báo xanh. Lỗi chỉ lộ khi chạy bộ nghiệm thu riêng.
  Căn cứ: Không ảnh hưởng người dùng ngay, nhưng làm mất lưới an toàn cho các lần sửa sau; thêm vào danh sách test là việc rẻ và tách riêng được.
  file: `pipeline/tests/lan-dang.test.mjs`
  severity: low
  Đề xuất: new-contract

- **Cụm album không có bài chữ (chu_ref null, nhiều ảnh) không được khử trùng: nhiều thẻ trong cùng một lát hiện y hệt một cụm**
  Người dùng thấy gì: Người gắn nhãn có thể gặp nhiều thẻ giống hệt nhau cho cùng một album không có chữ. Họ phải gắn nhãn lặp lại và số «Ghép sai» bị đếm trùng.
  Căn cứ: Gây việc thừa cho người gắn nhãn và làm số đo lệch nhẹ, nhưng không mất dữ liệu; chỉ xảy ra khi album có mã nên nên xử lý trong một việc riêng.
  file: `pipeline/lib/ghep-mau.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 3 (đo có mặt thay vì quan hệ): seed E9 để M = N = 2 ở cả hai thẻ album, nên ảnh chụp không phân biệt được nhãn lấy số từ đâu**
  Người dùng thấy gì: Ảnh chụp bằng chứng của màn gắn nhãn chưa chứng minh được số «ảnh cùng album» lấy đúng nguồn. Màn thật vẫn đúng theo test khác.
  Căn cứ: Chỉ làm bằng chứng bằng ảnh yếu hơn, không ảnh hưởng người dùng; test đơn vị đã bù.
  file: `pipeline/scripts/gt2-ui-seed.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 6 (đường dẫn hardcode ROOT): seed E9 nạp SnapshotWriter từ checkout chính của tác giả khi cây đang kiểm chưa build**
  Người dùng thấy gì: Kịch bản chấm chỉ chạy đúng trên máy của người làm và dùng bản dựng ở thư mục chính. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ là công cụ nội bộ chạy trên đúng máy này, sửa tốn công mà không đổi gì cho người dùng.
  file: `pipeline/scripts/gt2-ui-seed.mjs`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 3/8 lỗi rơi vào file không bộ đo nào phủ (_acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.mjs, agent/tests/vlm-anh-s03-db.itest.ts, _acceptance/lop-bai-dang-chung/probes/gan-nhan.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
