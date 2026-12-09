# Review findings: lop-bai-dang-chung (round 5)

## Trong hợp đồng

- **E6 đỏ: thứ tự ảnh ghép đổi theo lớp lần đăng, trần 4 ảnh làm 3 bài của tập đọc đọc một tập ảnh khác**
  AC: AC-5
  file: `pipeline/lib/vlm-anh.mjs:138`
  severity: high
  source: product
  detail: Lượt tay-r5-E6-20261209T014021Z thoát 1: 6/53 bài tập đọc lệch danh sách sha256 giữa bản trước (5c3cb891f) và HEAD. Chẩn đoán cùng bản chép, cùng kho ảnh tạm (evidence/E6-chan-doan-r5.txt): ở trần 1000 cả 6 bài cùng tập ảnh, chỉ khác thứ tự — việc gán ảnh ghép không đổi. chonTapDoc nay lấy thứ tự ảnh ghép từ l.anh_refs của lanDang thay vì thứ tự bài chỉ-ảnh của ganBaiAnh cũ; danhSachAnh xếp ảnh riêng trước rồi ảnh ghép theo thứ tự chèn và cắt ở TRAN_ANH = 4, nên ba bài có hơn 4 ảnh ghép đọc tập khác (chung 3/4, 3/4, 1/4).
  rationale: AC-5 hứa tập sha256 mỗi bài của tập đọc giống hệt bản trước; ở trần thật model sẽ nhìn ảnh khác cho các bài này.

- **Hình dạng 4 (chỉ có phép âm, không đối chứng): E10 nói lát cũ «không tính lệch, kể cả khi có ảnh album», nhưng lát cũ không có ảnh album, và cũng không kiểm cu_khac > 0**
  AC: AC-8
  file: `_acceptance/lop-bai-dang-chung/probes/ba-noi.sh:101`
  severity: medium
  source: measurement
  detail: E10/AC-8 hứa: «lát không luat in riêng, không tính lệch — ca dựng lát cũ có ảnh album vẫn thoát 0». Probe chỉ đòi rc = 0 và grep «lát cũ không luat: [1-9][0-9]* thẻ», tức là chỉ đếm số thẻ của lát cũ. Lát cũ dựng bởi gan-nhan.mjs `dung` (dòng 44-45, 59): `chu = [...album, ...phần còn lại không thuộc album]` với album tối đa 10 phần tử, và gt2-cu = chu.slice(30, 40). Vì vậy lát cũ chỉ gồm lần đăng không album, ghep lại có anh_refs: [], nên không có ảnh album nào. Ca «lát cũ có ảnh album» được tuyên trong expected mà không được dựng ở đâu; do-lan-dang.test.mjs dòng 65 cũng chỉ có thẻ khuôn cũ anh_refs ['A9'] không album. Thêm nữa, kết luận «không tính vào lệch» chỉ dựa vào thoát 0 (phép âm). Không có đối chứng dương rằng lát cũ thật sự khác lớp: không assert «0 khác lớp» > 0, tức cu_khac. Nếu lát cũ trùng lớp thì rc = 0 cũng chẳng chứng minh được gì.
  rationale: AC-8 ghi rõ lát đóng băng không tính lệch «kể cả khi lát cũ có ảnh album», nhưng probe không dựng ca đó nên điều kiện này chưa được chứng minh.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **pipeline/CLAUDE.md không cập nhật theo lớp lần đăng: transform-media và label-ghep còn ghi luật PL28 qua lib/gop-anh.mjs, thiếu dòng cho do-lan-dang.mjs**
  Người dùng thấy gì: Tài liệu hướng dẫn cho người và agent làm việc sau còn ghi cách ghép ảnh cũ và thiếu lệnh đo mới, nên dễ hiểu sai nguồn ghép. Sản phẩm chạy đúng, chỉ có chỉ dẫn lệch.
  Căn cứ: Nhẹ: không ảnh hưởng dữ liệu hay người dùng cuối, chỉ gây hiểu nhầm cho người làm sau, và sửa lại sau rất rẻ.
  file: `pipeline/CLAUDE.md`
  severity: low
  Đề xuất: known-limits

- **Album không có bài chữ hiện cùng một cụm trên nhiều thẻ mà không có dấu trùng (trung_voi)**
  Người dùng thấy gì: Trên màn gắn nhãn, một album ảnh không có bài chữ có thể hiện thành hai thẻ giống hệt nhau, nên người gắn nhãn có thể gắn hai lần cùng một nội dung.
  Căn cứ: Mức vừa: không mất hay lộ dữ liệu nhưng làm nhãn bị đếm đôi và tốn công người gắn; người dùng tự nhận ra được nhưng khó tránh hết, sửa gọn khi làm riêng.
  file: `pipeline/lib/ghep-mau.mjs`
  severity: medium
  Đề xuất: new-contract

- **gt2-ui-seed bỏ mất stderr của tiến trình con, lỗi chỉ còn «thoát N»**
  Người dùng thấy gì: Khi dựng dữ liệu thử cho màn kiểm tra mà bị lỗi, người chạy chỉ thấy mã thoát chứ không thấy lý do thật. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Rất nhẹ: chỉ là công cụ nội bộ để chấm, không chạm dữ liệu thật, lỗi vẫn hiện nên người chạy thử lại và tự gỡ được.
  file: `pipeline/scripts/gt2-ui-seed.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 3 (chỉ kiểm chuỗi có mặt trong khi lời hứa là quan hệ M và N): seed E9 cho M = N nên ảnh chụp không phân biệt được nhãn album lấy số từ đâu**
  Người dùng thấy gì: Ảnh chụp kiểm tra trên giao diện thật không chứng minh được số «ảnh cùng album» lấy đúng nguồn, vì hai con số trùng nhau. Phần này đã được kiểm ở bài test riêng.
  Căn cứ: Nhẹ: chỉ là bằng chứng quan sát yếu hơn, số hiển thị đã được kiểm bằng test khác nên rủi ro người dùng thấy số sai thấp.
  file: `pipeline/scripts/gt2-ui-seed.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn của bên đọc): test album_thang trong do-lan-dang.test viết tay album_meta, trái với luật «fixture album rút từ bộ nạp GT0» của hồ sơ**
  Người dùng thấy gì: Một bài test đếm số ca album thắng luật thời gian dùng dữ liệu album viết tay thay vì lấy từ bộ nạp thật, nên nếu bộ nạp đổi dạng thì test này không báo.
  Căn cứ: Nhẹ: các test khác đã phủ đường bộ nạp thật, người dùng không thấy ảnh hưởng và sửa sau rẻ.
  file: `pipeline/tests/do-lan-dang.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 6 (đường dẫn hardcode về gốc kho): seed E9 lấy SnapshotWriter từ ~/dev/onehub-invest khi cây đang kiểm chưa build collector**
  Người dùng thấy gì: Khi chấm trên máy này, dữ liệu thử có thể được ghi bằng bản bộ ghi ở checkout chính thay vì bản đang kiểm. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Rất nhẹ: chỉ ảnh hưởng công cụ chấm nội bộ trên máy tác giả, có rào bắt trường hợp thiếu album và dễ nhận ra khi chạy lại.
  file: `pipeline/scripts/gt2-ui-seed.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
