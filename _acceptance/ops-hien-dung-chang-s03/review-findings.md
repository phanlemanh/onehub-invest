# Review findings: ops-hien-dung-chang-s03 (round 2)

## Trong hợp đồng

Không có finding.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Cờ «chờ khớp» của bảng Tin mới nhất không còn cùng luật với ô locatedPending của 600 sau ON25 (r1)**
  Người dùng thấy gì: Trên trang luồng dữ liệu của Ops, một tin đã khớp toà vẫn có thể mang nhãn «chờ khớp» trong bảng tin mới nhất, trong khi số tổng ở ô trên cùng đã trừ tin đó. Hai chỗ cùng trang có thể cho hai đáp án khác nhau. Đếm trên dữ liệu thật máy thu (chỉ đọc, 28/11 18:58Z): trong 150 dòng S03 mới nhất bảng đang hiện, 93 dòng mang cờ «chờ khớp», 61 dòng trong số đó HIỆN SAI vì tin đã khớp toà; trên toàn S03, 3.201/5.444 tin mang cờ là sai.
  Căn cứ: Chỉ lệch hiển thị ở màn nội bộ Ops, không mất hay lộ dữ liệu, số tổng vẫn đúng; sửa sau là việc nhỏ và rẻ.
  file: `app/src/lib/data-flow-queries.ts`
  severity: medium
  Đề xuất: known-limits

- **Fixture VIẾT TAY đúng khuôn bên đọc: offer_building là bảng 4 cột tự dựng, không rút từ view 117 (r1)**
  Người dùng thấy gì: Bài kiểm tự động dựng tay bảng gắn toà nên không bắt được trường hợp bên ghi đổi tên cột hay đổi giá trị mà bên đọc không đổi theo. Người dùng chỉ thấy hậu quả nếu sau này có người đổi bên ghi mà bài kiểm vẫn xanh.
  Căn cứ: Không ảnh hưởng người dùng hiện tại, chỉ là khoảng hở của bài kiểm; phép đo trên dữ liệu thật vẫn bắt được lệch, và có thể bổ sung sau.
  file: `pipeline/tests/so-moc-s03.itest.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
