# Review findings: che-ten-nguon-trong-chu-bai (round 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Ba hàng sổ giới hạn vẫn ghi `song` dù chính HEAD đã sửa lỗi ấy**
  Người dùng thấy gì: Sổ giới hạn còn ghi ba chỗ yếu là đang tồn tại dù đã được sửa, nên người ký có thể tưởng còn nợ nhiều hơn thực tế. Người dùng trang Ops không thấy khác gì.
  Căn cứ: Hậu quả nhẹ, chỉ làm lệch thông tin sổ sách, không chạm dữ liệu hay màn hình người dùng và đính chính rất rẻ.
  file: `_acceptance/so-gioi-han.tsv`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm-tính-một-mình): AC-7 ô «Căn giá tốt» khi sổ rỗng hay vắng bảng đạt cả khi danh sách trả 0 căn**
  Người dùng thấy gì: Nếu sau này danh sách Căn giá tốt bị trống trơn khi sổ tên nguồn hỏng, bộ kiểm tra có thể không báo. Hiện chưa có bằng chứng người dùng đang gặp tình trạng đó.
  Căn cứ: Chỉ là chỗ yếu của phép kiểm trong tình huống hiếm, không làm lộ tên nguồn, và bổ sung sau cũng rẻ.
  file: `app/tests/che-ten-trong-chu-bai.test.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): luat-do.test.mjs không thử đối chứng «nhóm kép», xoá luật ấy mà 6/6 ca vẫn xanh**
  Người dùng thấy gì: Một trong các chốt tự kiểm của công cụ đo có thể hỏng mà không ai được báo. Người dùng trang Ops không bị ảnh hưởng trực tiếp.
  Căn cứ: Hậu quả nhẹ vì chỉ nằm ở công cụ kiểm nội bộ, không lộ hay mất dữ liệu, và bổ sung sau rẻ.
  file: `_acceptance/che-ten-nguon-trong-chu-bai/rang/luat-do.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Vòng import mới giữa collections-queries, che-chu-bai và source-roles (r1)**
  Người dùng thấy gì: Hiện người dùng không gặp gì. Rủi ro là một lần sửa về sau có thể làm trang lỗi khi mở vì các phần mã đang phụ thuộc vòng vào nhau.
  Căn cứ: Chưa có hậu quả nào với người dùng và không lộ dữ liệu, nên chỉ cần ghi vết để lần sửa sau để ý.
  file: `app/src/lib/collections-queries.ts`
  severity: low
  Đề xuất: known-limits

- **tinKe và doiChieu bỏ qua client `q` được truyền vào khi đọc sổ tên, làm hỏng ca test KTA-AC-8 «không DB» đã ký (r1 · tệp đã đổi)**
  Người dùng thấy gì: Người dùng Ops không thấy khác biệt trên màn. Nhưng một phép kiểm đã ký của tính năng khử trùng ảnh tin sẽ báo đỏ ở máy không có cơ sở dữ liệu, hoặc lặng lẽ đọc dữ liệu thật của máy thu.
  Căn cứ: Không ảnh hưởng người dùng cuối, nhưng làm hỏng lưới kiểm của một tính năng khác và sửa khá rẻ, nên đáng có một việc riêng thay vì để nguyên; người ký nên cân nhắc làm trước khi gộp.
  file: `app/src/lib/labels-queries.ts`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 4 (âm-tính-một-mình): AC-7 nhận MỌI lỗi là đạt, ô API nhãn và ô «Căn giá tốt, sổ đọc lỗi» không có đối chứng (r1 · tệp đã đổi)**
  Người dùng thấy gì: Chưa thấy lỗi nào trên màn. Nhưng nếu sau này trang gắn nhãn hay Căn giá tốt lỡ hiện chữ chưa che khi sổ tên hỏng, phép kiểm hiện tại có thể không phát hiện.
  Căn cứ: Đây là độ chắc của phép kiểm cho tình huống hiếm (sổ tên hỏng), chưa có bằng chứng lộ tên; người ký có thể đảo đề xuất nếu coi việc chặn lộ tên nguồn cần phép kiểm chặt ngay.
  file: `app/tests/che-ten-trong-chu-bai.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): nhật ký hook S03 của HT102 không rút từ bên ghi (r1)**
  Người dùng thấy gì: Nếu bộ thu đổi cách ghi nhật ký, số liệu phễu ở trang Thu thập có thể sai mà không phép kiểm nào báo.
  Căn cứ: Việc thuộc hàng khác đã gộp, hiện chưa gây sai số và không lộ dữ liệu, nên ghi lại hạn chế là đủ.
  file: `app/tests/pheu-s03-nhip-do.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm-tính-một-mình): phép soát «lọt ngoài 24 ô» của E1 không có đối chứng dương, và đạt rỗng khi không cấy được cột nào (r1 · tệp đã đổi)**
  Người dùng thấy gì: Chưa thấy tên nguồn nào lọt ra màn. Nhưng phần soát thêm ngoài 24 ô đã liệt kê chưa chứng minh được là sẽ bắt được chỗ lọt, nên không nên coi đó là bảo đảm rằng không còn ô nào sót.
  Căn cứ: 24 ô chính vẫn có đối chứng, phần yếu chỉ là lớp soát thêm; ghi rõ hạn chế để người ký không hiểu kết quả đạt là đã soát hết trang.
  file: `_acceptance/che-ten-nguon-trong-chu-bai/rang/luat-do.mjs`
  severity: medium
  Đề xuất: known-limits

## Chi tiết kỹ thuật

### 1. Sổ giới hạn (_acceptance/so-gioi-han.tsv:378, low, nguồn: conventions)

Các hàng che-ten-nguon-trong-chu-bai#may-1, #may-2 và #may-4 (dòng 378, 379, 381) còn status `song`, cột closed_by trống, nhưng commit HEAD 082728ab3 đã sửa cả ba. #may-1 (vòng import): che-chu-bai.ts nay chỉ import ./db và ./mask-source-names, không còn đi qua source-roles. #may-2 (AC-7 nhận mọi lỗi): `loi()` đã ghim đúng thông điệp lỗi của sổ tên, API nhãn và Căn giá tốt đã có chiều đỏ. #may-4 (soát ngoài 24 ô không có đối chứng): luat-do.mjs đã thêm `hutSoat` và SO_COT_CAY, thoát 3 khi thiếu đối chứng. Nếp của sổ là lỗi đã sửa thì chuyển `chet` kèm sha ở closed_by, ví dụ chan-tin-anh-len-cloud#may-1 đóng bằng 840392b74. Để nguyên thì người ký Cổng Bằng chứng thấy ba giới hạn không còn tồn tại. Riêng #may-3 (nhật ký mẫu của HT102) không được commit này chạm tới nên giữ `song` là đúng. Không ảnh hưởng mã chạy.

### 2. Phép đo AC-7 ở Căn giá tốt (app/tests/che-ten-trong-chu-bai.test.tsx:435, low, nguồn: measurement)

Dòng 435-436: `for (const [duong, rows] of Object.entries(await t.can())) for (const d of rows) assert.deepEqual([d.block, d.floor, ...], Array(7).fill(null), ...)`. Mọi khẳng định nằm trong vòng lặp qua `rows` và không có câu nào đòi `rows.length > 0`. Với getDeals, getDealsTrang, getCanCungTieuChi, getXacMinh, mảng rỗng cho 0 khẳng định và ca vẫn xanh; chỉ getDeal chắc chắn có một dòng (`[(await m.getDeal("d1")).deal!]`). AC-7 hứa Căn giá tốt «để trống ô chữ hoặc hiện khối lỗi», nên bản làm mất cả danh sách khi sổ hỏng sẽ lọt. Hai chỗ cạnh đó đã có đối chứng này: dòng Thu thập ngay trên (`nhom.some((r) => r.realPosts7d + r.mockPosts7d > 0)`, «bảng nhóm phải còn dòng») và ca AC-5 (`assert.ok(co.length > 0, `${duong} không trả căn nào`)`). Chiều đỏ ở dòng 457 (`assert.notDeepEqual(conTen(await tNuot.can()), [])`) chạy trên bản chép đột biến và gộp cả năm đường, nên không chứng minh từng đường của mã thật còn dòng.

### 3. Đối chứng «nhóm kép» (_acceptance/che-ten-nguon-trong-chu-bai/rang/luat-do.test.mjs:52, low, nguồn: measurement)

Vòng này evals.yaml E1 hứa ba đối chứng cho phép soát ngoài 24 ô: đủ 14 cột đã cấy; tên ở số nhà và mã căn thấy trên cả hai cây; nhóm kép lọt ở cây không che; «thiếu → exit 3». Đầu tệp test khai «mỗi lỗi cấy vào phải bị gọi đúng tên». Mảng CA của ca «phép soát ngoài 24 ô không có đối chứng thì là phép đo rỗng» chỉ có hai loại: `chỉ cấy 0/`, `chỉ cấy 13/` và bốn ca `cột ... không thấy ở cây ...`. Không ca nào bỏ KEP.ten khỏi `truoc`. Đã thử trên bản chép ngoài kho: xoá trọn dòng 43 của luat-do.mjs (`for (const t of KEP.ten) if (!tim(truoc, t)) hutSoat.push("nhóm kép không lọt ở cây không che")`) rồi chạy luat-do.test.mjs, kết quả 6 đạt, 0 đỏ. luong.sh dùng chính test này làm chốt trước khi đo, nên nhánh thứ ba hỏng hay mất thì chốt không báo.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
