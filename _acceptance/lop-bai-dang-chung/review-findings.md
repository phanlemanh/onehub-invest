# Review findings: lop-bai-dang-chung (vòng 2)

Phán GS 08/12: REJECT. Ngoài sáu mục trong hợp đồng dưới đây, các eval chạy tay đỏ E5, E6, E11, E12 là lỗi của thước (xem evidence-report.md). Vòng 3 là vòng cuối.

## Trong hợp đồng

- **Lệnh đo gắn nhãn tính lại lớp theo posted_at ≤ ghep.luc (giờ máy lúc ghép) nên báo lệch giả khi có bài thu bù**
  AC: AC-8
  file: `pipeline/do-lan-dang.mjs:82`
  severity: medium
  source: conventions
  detail: label-ghep.mjs ghi `luc: new Date().toISOString()`, tức giờ máy lúc chạy ghép. Sau đó soLechGanNhan dựng lại lớp từ các bài có `giay(p.posted_at) <= giay(luc)`. Nhưng tập bài label-ghep thực sự đã thấy lúc ghép được quyết định bởi captured_at (bài nạp vào stg trước giờ ghép), không phải posted_at. Bài S03 thu bù có posted_at trước `luc` nhưng nạp sau `luc` vẫn lọt vào lớp tính lại. Nếu bài đó là ảnh hay bài chữ nằm trong cửa sổ 120 giây, hoặc cùng khoá album, thì chu_ref hay anh_refs của lần đăng đổi. Khi đó cungCum sai và do-lan-dang thoát 1 với «lệch ở gan-nhan», dù label-ghep ghép đúng ở thời điểm của nó. Đầu docstring đã ghi giới hạn này cho nơi transform nhưng không ghi cho nơi gắn nhãn, và lát lan-dang@1 lại được tính là lệch thật. Hướng sửa: lọc theo captured_at ≤ luc (loadStgPosts không trả captured_at, cần thêm vào), hoặc ghi vào ghep tập post_id hay mốc captured_at đã dùng.
  lý do: AC-8 đòi số lệch của nơi gắn nhãn bằng 0 và thoát 0 trên bản chép DB; báo lệch giả làm phép đo này đỏ sai.

- **do-lan-dang dựng lại lớp theo posted_at <= ghep.luc thay vì theo bài đã có lúc ghép, nên báo «lệch gắn nhãn» sai khi bài về muộn**
  AC: AC-8
  file: `pipeline/do-lan-dang.mjs:90`
  severity: medium
  source: bugs
  detail: label-ghep ghi `luc` bằng new Date() (giờ đồng hồ lúc ghép) và tính cụm từ mọi bài ĐÃ NẠP lúc đó. Nhưng soLechGanNhan dựng lại lớp từ `posts.filter(p => giay(p.posted_at) <= giay(luc))`. Bộ thu S03 nạp bài trễ: có bài posted_at trước luc mà captured_at/import sau luc. Một bài ảnh như vậy, đăng trong cửa sổ 120 giây của một bài chữ đã ghép, sẽ có trong lớp dựng lại nhưng không có lúc ghép thật. Khi đó anh_refs hay chu_ref khác nhau, `lech` tăng và lệnh thoát 1 («lệch ở gan-nhan») dù label-ghep đúng. loadStgPosts không lấy captured_at nên phép lọc hiện tại không phân biệt được hai trường hợp này. Lời chú thích đầu tệp chỉ nêu giới hạn này cho phía transform, không nêu cho phía gắn nhãn.
  lý do: Cùng gốc với mục trên: phép đo gắn nhãn của AC-8 có thể ra số lệch khác 0 dù ghép đúng.

- **Dấu trùng giả của nhomTrung không mang `luat`, nên thẻ của lát mới bị tính vào «lát cũ không luat» và luôn bị đếm là khác lớp**
  AC: AC-6
  file: `pipeline/label-ghep.mjs:75`
  severity: low
  source: bugs
  detail: Khi một thẻ bài chữ không có cụm (ghepChoMau trả null) bị ẩn vì trùng, nhomTrung dựng ghep mặc định `{ chu_ref: it.ref_id, anh_refs: [], so_chu_gan: 0, trung_voi: null }` cùng trung_voi/khu_trung, và không có `luat`, `cach`, `luc`. Đến do-lan-dang.soLechGanNhan, thẻ này rơi vào nhánh lát cũ (cu_so++). cumCua trả null cho bài chữ không có lần đăng, còn g.chu_ref = ref_id, nên cu_khac++ luôn xảy ra. Kết quả: thẻ của lát vừa ghép theo lan-dang@1 bị báo là «lát cũ khác lớp hôm nay». Probe ba-noi.sh kiểm `lát cũ không luat: [1-9]` cũng có thể qua nhờ các thẻ này, không cần lát cũ thật.
  lý do: AC-6 đòi cột ghep của lát mới mang luat lan-dang@1; thẻ trùng ẩn thiếu luat nên bị xếp nhầm vào nhóm lát cũ.

- **Probe gan-nhan.mjs (kiem-lop, dung) dựng lớp không kèm khoá album, nên so lệch với label-ghep (có kemAlbum)**
  AC: AC-6
  file: `_acceptance/lop-bai-dang-chung/probes/gan-nhan.mjs:50`
  severity: medium
  source: bugs
  detail: label-ghep.mjs dựng cụm từ `kemAlbum(bai, await docAlbum(client))`. Còn kiemLop và dung trong probe gọi `lanDang(posts)` trên loadStgPosts trần, không có album_meta. Trên bản chép DB máy thu có cột album_meta mang giá trị, các lần đăng album (ảnh xa bài chữ quá 120 giây, hay album vắt hai bài chữ) sẽ khác giữa hai bên. Lúc đó kiem-lop đỏ giả, hoặc nếu không có ca album thì E7 không thật sự kiểm lớp có album. Cả hai trường hợp đều làm phép đo AC-6 không so đúng cùng một lớp như tiêu đề probe khẳng định («cụm bằng lớp»). do-lan-dang.mjs thì dùng kemAlbum, nên hai thước đo của cùng AC đang lệch nhau.
  lý do: AC-6 đòi cụm mỗi thẻ bằng cụm của lớp; probe đo AC này lại dựng lớp khác với label-ghep nên không đo đúng.

- **Hình dạng 5 (tuyên quét lớp, thiếu ma trận ghim trước): số ô của ma trận E1 so với chính nó, không ghim 192**
  AC: AC-1
  file: `pipeline/tests/lan-dang.test.mjs:650`
  severity: medium
  source: measurement
  detail: Test «ma trận E1 đủ tích các chiều» làm `soO = Object.values(CHIEU).reduce((n, vs) => n * vs.length, 1)` rồi `assert.equal(O_MA_TRAN.length, soO)`, trong khi `O_MA_TRAN = tich(Object.entries(CHIEU))` sinh ra từ cùng CHIEU. Phép so số ô này luôn đúng. evals.yaml E1 hứa ma trận viết trước gồm đủ bảy chiều, cụ thể 2×2×2×2×2×3×2 = 192 ô, và «test đếm số ô bằng tích số giá trị». Nhưng không chỗ nào ghim 192, cũng không ghim danh sách chiều hay giá trị đã hứa. Bỏ một giá trị (ví dụ `thiếu conversation_id`) hay cả một chiều khỏi CHIEU thì ma trận co lại mà test vẫn xanh, và lan-dang-don-vi.sh vẫn qua (chỉ đòi ≥ 2 ô hoà đỏ). Ma trận bị cắt bớt vẫn qua được phép kiểm tuyên «đủ tích».
  lý do: AC-1 nêu rõ ma trận đủ các chiều, một assert mỗi ô; test không ghim số ô nên ma trận bị cắt vẫn xanh.

- **Hình dạng 4 (âm tính một mình): test «báo cáo không chứa chữ bài, tên nhóm, tên người» không có đầu vào nào có thể lộ**
  AC: AC-9
  file: `pipeline/tests/do-lan-dang.test.mjs:391`
  severity: low
  source: measurement
  detail: Test gọi `inBaoCao({ dem: demBaiAnh(POSTS, KQ), nhan: nhomNhan([]), noi: { transform: {...} } })`. Đầu vào của inBaoCao chỉ có số đếm, và mã của inBaoCao (pipeline/do-lan-dang.mjs:165) chỉ ghép số với post_id, không nhận chữ bài hay tên nào. Rồi test assert `!ra.includes(p.text)`. Fixture POSTS (dòng 305-309) không có `group_name` hay `sender_name`, nên phần «tên nhóm, tên người» trong tên test không được đo chút nào. Không có đối chứng dương, ví dụ đưa vào một đường mà chữ bài có thể chảy ra đầu ra, hay một bản đột biến in chữ bài. Phép âm này đúng sẵn theo kiểu dữ liệu đầu vào và không phân biệt được bản đúng với bản lộ.
  lý do: AC-9 đòi không in chữ bài, tên nhóm, tên người và có chiều đỏ cấy chữ bài; test này thiếu đối chứng dương nên không chứng minh được.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
