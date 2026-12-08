# Review findings: lop-bai-dang-chung (vòng 1)

Phán GS 08/12: REJECT vì AC-5 và AC-10 (E13c). Ba phép đo yếu trong hợp đồng dưới đây là mục PHẢI SỬA ở vòng 2: E12 chỉ chạy trên client giả (AC-10), ma trận E1 chỉ 12 ca điểm (AC-1), E6 «nguồn ghép khớp» chỉ kiểm thuộc tập (AC-5).

## Trong hợp đồng

- **Đường đọc ảnh bằng model (napTapDoc) không nạp album_meta: lớp lần đăng ở nơi này chạy mù album, vỡ bất biến «ba nơi đọc cùng một lớp»**
  AC: AC-5
  file: `pipeline/lib/vlm-anh.mjs:166`
  severity: high
  source: conventions
  detail: Hợp đồng GT2 yêu cầu transform-media, đọc ảnh bằng model và màn gắn nhãn cùng đọc một lớp lần đăng có dùng mã album (AC-2, AC-5). transform-media.mjs (baiAnhCuaTin), label-ghep.mjs và do-lan-dang.mjs đều gọi `kemAlbum(bai, await docAlbum(client))` trước khi gọi `lanDang`. Riêng `napTapDoc` vẫn truyền thẳng `loadStgPosts(client, "zalo").posts` vào `chonTapDoc`, mà loadStgPosts không SELECT cột album_meta (pipeline/lib/test-posts.mjs:60-61). Vì vậy `lanDang(that)` trong chonTapDoc không thấy khoá album nào. Hệ quả trên dữ liệu thật: (1) không ảnh nào ghi xuống `silver_labels.probabilities.anh[]` mang `cach: "album"`, trái AC-5; (2) không áp luật «album thắng luật thời gian», nên ảnh album nằm ngoài cửa sổ giờ bị xếp `chi-anh-khong-gan` và bị bỏ khỏi tập đọc, trong khi transform và màn gắn nhãn lại gắn ảnh đó vào bài chữ. Lệnh do-lan-dang tính `kq` có album rồi so với `napTapDoc(c).loai` không album, nên sẽ báo lệch `doc-anh` ngay khi có album_meta (sau khi áp migration 077 của GT0). Test hiện có không bắt được lỗi này: itest agent chỉ kiểm `cach` thuộc ba giá trị hợp lệ, còn unit test gọi chonTapDoc với posts đã gắn sẵn album_meta. Cách sửa: trong napTapDoc dùng `kemAlbum(posts, await docAlbum(client))`, như hai nơi kia đã làm.
  rationale: AC-5 đòi đọc ảnh bằng model đọc đúng lớp, mỗi ảnh mang cach đúng nguồn kể cả album; đường nạp thiếu album làm điều này thất bại.

- **Đường đọc ảnh bằng model (napTapDoc) không nạp album_meta, nên luật album của lớp lần đăng không bao giờ chạy ở nơi này**
  AC: AC-5
  file: `pipeline/lib/vlm-anh.mjs:166`
  severity: high
  source: bugs
  detail: GT2 chuyển chonTapDoc sang lanDang(that), nhưng napTapDoc vẫn lấy bài bằng loadStgPosts. Câu SELECT của loadStgPosts (pipeline/lib/test-posts.mjs:60) không có album_meta, còn napTapDoc không gọi kemAlbum(posts, await docAlbum(client)) như transform-media.mjs, label-ghep.mjs và do-lan-dang.mjs đã làm. Hệ quả trên lượt thật (pipeline/vlm-anh-s03.mjs:52): khoaAlbum luôn trả null, không ảnh nào được gắn cach "album", và ảnh album nằm xa bài chữ vẫn rơi thành "chi-anh-khong-gan". Model đọc thiếu ảnh và không ai thấy lỗi. Ca này cũng làm hai nơi lệch nhau: do-lan-dang.mjs tính kq có album, rồi đem so với loai của napTapDoc (tính không có album) trong soLechDocAnh. Khi DB có album vắt qua cửa sổ thời gian, doc-anh sẽ báo lệch, nhưng gốc lỗi nằm ở đường nạp chứ không ở luật. Test AC-5 (vlm-anh.test.mjs) chỉ gọi chonTapDoc với posts tự dựng, không qua napTapDoc, nên không bắt được. Cách sửa: trong napTapDoc, thay posts bằng kemAlbum(posts, await docAlbum(client)).
  rationale: Cùng gốc với mục trên: đường đọc ảnh bằng model bỏ qua album nên vi phạm AC-5.

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): E12 nói đo trên DB của lượt nhưng chỉ chạy client giả**
  AC: AC-10
  file: `pipeline/tests/lan-dang.test.mjs:77`
  severity: medium
  source: measurement
  detail: evals.yaml E12 hứa «Trên DB của lượt chưa có cột album_meta: docAlbum trả Map rỗng… có giá trị: đọc được». Nhưng khong-cot-album.sh chỉ chạy `node --test --test-name-pattern='docAlbum' tests/lan-dang.test.mjs`, và các ca này dùng `clientGia`. Client giả nhận câu SQL bằng regex /information_schema\.columns/ rồi trả dòng viết tay `{ post_id: 'a1', album_meta: meta }`, trong đó meta cũng viết tay, không rút qua bộ nạp. Câu SQL thật của docAlbum (DISTINCT ON, current_schema(), lọc NULL) không chạy trên DB nào. «Đối chứng dương» chỉ là `assert.match(c.cau[1], /album_meta IS NOT NULL/)`, tức kiểm một chuỗi có mặt trong câu lệnh chứ không kiểm kết quả đọc.
  rationale: AC-10 đòi docAlbum chạy được khi DB chưa có cột album_meta; bằng chứng chỉ dùng client giả nên chưa chứng minh trên DB thật.

- **Hình dạng 5 (tuyên ma trận toàn phần nhưng chỉ có ca điểm): ma trận E1**
  AC: AC-1
  file: `pipeline/tests/lan-dang.test.mjs:34`
  severity: medium
  source: measurement
  detail: E1 hứa «Ma trận viết trước (cùng/khác nhóm × cùng/khác người × trong/ngoài 120 s × hai phía × hoà × thiếu khoá × không bài chữ), số assert bằng số ô». Test chỉ có 12 lời gọi `o(...)`, mỗi lời gọi đổi một chiều so với ca gốc. Chẳng hạn không có ô khác nhóm × ảnh trước chữ, khác người × hoà, hay thiếu khoá × ngoài cửa sổ. Ma trận không được liệt kê sẵn thành tích các chiều, nên «số assert = số ô» không kiểm được. E1 cũng hứa «bài rút từ bài thật của bản chép (ẩn chữ)», nhưng đầu tệp ghi rõ mọi bài đều giả, viết tay qua `bai()`.
  rationale: AC-1 đòi ma trận đủ ô, một assert mỗi ô; test chỉ có 12 ca điểm nên chưa phủ đủ.

- **Hình dạng 3 (kiểm thuộc tập trong khi lời hứa là quan hệ): E6 «cach khớp nguồn của nó» chỉ kiểm thuộc {rieng, suy-ra, album}**
  AC: AC-5
  file: `_acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.mjs:39`
  severity: medium
  source: measurement
  detail: E6 hứa «mỗi ảnh có cach thuộc {rieng, suy-ra, album} và khớp nguồn của nó». Probe chỉ ghi `co_cach`, `sai` (không thuộc CACH) và `tong`, và ba-noi-truoc-sau.sh:28 chỉ đỏ khi `sai || co_cach !== tong`. Không chỗ nào so cach với nguon, ví dụ nguon='rieng' ⇒ cach='rieng', nguon='ghep' ⇒ cach ∈ {suy-ra, album}, hay cach album ⇔ ảnh có khoá album. Ảnh ghép mang cach 'rieng', hoặc ảnh album mang 'suy-ra', vẫn qua.
  rationale: AC-5 đòi mỗi ảnh có cach đúng nguồn; probe chỉ kiểm cach thuộc tập hợp lệ nên không chứng minh đúng nguồn.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lệnh đo gắn nhãn dựng lại lớp theo posted_at <= luc thay vì theo thời điểm bài đã có trong DB, nên báo lệch giả khi có bài thu trễ**
  Người dùng thấy gì: Khi có bài được thu hoặc nạp muộn sau lúc ghép, lệnh kiểm tra có thể báo lệch dù việc ghép ảnh không sai. Người vận hành có thể phải xem lại một cảnh báo giả.
  Căn cứ: Hậu quả nhẹ: chỉ là báo động giả, không làm mất hay lộ dữ liệu, và người dùng chạy lại hoặc kiểm tay được.
  file: `pipeline/do-lan-dang.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): test «báo cáo không chứa chữ bài, tên nhóm, tên người» không có tên nào để lộ**
  Người dùng thấy gì: Bài kiểm tra nói là bảo đảm báo cáo không lộ tên nhóm, tên người nhưng thật ra chỉ thử với chữ bài. Trên thực tế báo cáo không nhận các tên này nên khó lộ.
  Căn cứ: Rủi ro thấp vì báo cáo vốn không nhận các tên đó, sửa test không đổi gì cho người dùng.
  file: `pipeline/tests/do-lan-dang.test.mjs`
  severity: medium
  Đề xuất: wont-fix

- **Hình dạng 5 (tuyên quét lớp nhưng chiều đỏ chỉ một ca): bộ soát đầu ra E11 chỉ được thử với chữ bài**
  Người dùng thấy gì: Bộ soát chống lộ dữ liệu trong báo cáo mới được thử với chữ bài, chưa thử với tên nhóm và tên người. Nếu nhánh đó hỏng thì có thể không ai biết.
  Căn cứ: Chỉ là độ phủ kiểm thử còn mỏng, chưa có dấu hiệu lộ thật, và bổ sung sau rẻ.
  file: `_acceptance/lop-bai-dang-chung/probes/so-truoc-sau.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 6 (đường dẫn hardcode ROOT): bản tạm đột biến/trước mượn node_modules của checkout chính**
  Người dùng thấy gì: Công cụ kiểm tra chỉ chạy đúng trên máy của tác giả và mượn thư viện từ bản chính. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ ảnh hưởng nội bộ lúc chấm, không chạm dữ liệu người dùng, và chi phí sửa vượt lợi ích.
  file: `_acceptance/lop-bai-dang-chung/probes/ban-tam.sh`
  severity: low
  Đề xuất: wont-fix

## Chưa adversarial-verify (refuter chết)

⚠ Cụm ngoài vùng phủ: 3/9 lỗi rơi vào file không bộ đo nào phủ (_acceptance/lop-bai-dang-chung/probes/ba-noi-truoc-sau.mjs, _acceptance/lop-bai-dang-chung/probes/so-truoc-sau.sh, _acceptance/lop-bai-dang-chung/probes/ban-tam.sh) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
