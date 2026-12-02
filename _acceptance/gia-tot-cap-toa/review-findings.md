# Review findings: gia-tot-cap-toa (round 1)

## Trong hợp đồng

- **Hình dạng 4 — assertion âm tính một mình: câu cấp dự án CG10 «không đổi» không có đối chứng dương rằng tin có hạng dự án**
  AC: AC-6
  file: `app/tests/gia-tot-toa-doc.test.tsx:186`
  severity: medium
  source: measurement
  detail: Dòng 186–187: `const duAn = (await m.deals.getDeal("T-0")).deal?.rank; assert.notEqual(duAn?.level, "toa", …)` chỉ là phép âm. Nó vẫn xanh khi `deal` là null hoặc `rank` là undefined (undefined khác "toa"). Phép so ở dòng 190–193 `assert.deepEqual(sau, truoc, …)` cũng xanh khi cả hai là undefined. Cả ca không có dòng nào kiểm `duAn`/`truoc` khác null hay có `level` mong đợi (vd phường/dự án), cũng không so với một số viết trước. Vậy lời hứa E6 «câu cấp dự án CG10 của cùng tin không đổi» không phân biệt được với trường hợp getDeal không trả hạng nào. Nếu bước 424 làm mất hạng cấp dự án ở cả hai lần chạy, ca vẫn xanh.
  rationale: AC-6 đòi câu cấp dự án CG10 của cùng tin không đổi và mỗi câu có cặp dương/âm; ca kiểm hiện xanh được cả khi không có hạng dự án nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Danh sách theo toà/phân khu dùng lại ô hạng của DealsGrid, nhưng ô này chỉ hiểu cấp du_an/phường: nhóm so sánh ra tên phường và lý do «toa-duoi-10» ra «Chưa chấm được hạng giá»**
  Người dùng thấy gì: Ở danh sách căn theo phân khu, nhóm so sánh ghi là phường và có thể hiện thêm dòng «Chưa chấm được hạng giá» ngay cạnh hạng đã có, nên người xem có thể hiểu nhầm. Số hạng và nhãn vẫn đúng.
  Căn cứ: Chỉ sai chữ giải thích ở màn nội bộ của đội vận hành, số liệu không sai và không mất dữ liệu, sửa sau không đắt.
  file: `app/src/app/ops/deals/hang-toa.tsx`
  severity: medium
  Đề xuất: known-limits

- **Component Ops đặt trong cây route app/src/app/ops/deals thay vì app/src/components/ops**
  Người dùng thấy gì: Không ảnh hưởng người dùng; chỉ là một tệp giao diện nằm khác chỗ so với các tệp cùng loại, gây bất tiện nhỏ cho người bảo trì.
  Căn cứ: Người dùng không thấy khác biệt nào và chức năng chạy đúng, nên chi phí dời tệp không đáng so với lợi ích.
  file: `app/src/app/ops/deals/hang-toa.tsx`
  severity: low
  Đề xuất: wont-fix

- **?subzone= có số 0 đứng đầu qua được bước kiểm nút có thật nhưng không khớp nut, nên trang báo sai «Phân khu chưa đủ căn để xếp hạng»**
  Người dùng thấy gì: Nếu ai đó gõ tay số phân khu có thêm số 0 ở đầu, trang báo phân khu chưa đủ căn dù thực tế đã có hạng. Đường dẫn bình thường do hệ thống sinh ra không bị ảnh hưởng.
  Căn cứ: Chỉ xảy ra khi gõ tay địa chỉ bất thường, người dùng bỏ số 0 là xem được ngay và không mất dữ liệu.
  file: `app/src/lib/deals-toa.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay đúng khuôn bên đọc: bảng offer_price_rank_toa ba cột và các dòng hạng toà tự chèn thay vì lấy từ 424/147**
  Người dùng thấy gì: Ca kiểm số mốc dùng dữ liệu mẫu viết tay nên chưa tự chứng minh dòng do bước chấm thật tạo ra khớp. Việc đó đã được kiểm riêng trên bản chép dữ liệu thật.
  Căn cứ: Rủi ro đã có lớp kiểm khác trên dữ liệu thật che, thêm một ca nữa tốn công mà người dùng không được lợi thêm.
  file: `pipeline/tests/so-moc-s03.itest.mjs`
  severity: medium
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 3/5 lỗi rơi vào file không bộ đo nào phủ (app/src/app/ops/deals/hang-toa.tsx, app/src/lib/deals-toa.ts) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
