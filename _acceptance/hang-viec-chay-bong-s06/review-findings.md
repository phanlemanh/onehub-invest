# Review findings: hang-viec-chay-bong-s06 (round 1)

## Trong hợp đồng

- **Lượt lệnh cũ hỏng giữa lúc nạp bị ghi «khong-ro» thay vì «nap-hong», làm báo cáo 7 ngày đỏ sai (mã 1)** — `pipeline/hang-viec/doi-chieu.mjs:82` · medium · AC: AC-6
  Mã coi dòng `manifest ok: <id>` là «bản đã nạp xong» (chú thích dòng 15, `d.ok` ở dòng 40-41). Nhưng bộ nạp S06 dòng 122 in dòng ấy ngay sau khi kiểm checksum, TRƯỚC mọi câu ghi DB (INSERT bảng sổ snapshot, vòng UPSERT bảng stg của S06). Dòng báo nạp xong thật là `✅ N ads → bảng stg của S06` ở dòng 201, và ngay cả sau dòng ấy importer vẫn thoát 2 nếu vượt ngưỡng 1% tin thiếu region_v2.  Ca hỏng: DB đứt giữa lúc UPSERT (`Connection terminated`, không phải ECONNREFUSED nên import_one không thử lại), lỗi SQL, hoặc vượt ngưỡng 1%. tệp bọc của lệnh S06 vẫn `cat` log có `manifest ok`, đặt IMPORT_FAILED=1, nạp tiếp vùng sau rồi exit 1 trước transform. Log có đủ `manifest ok` của mọi vùng và không có bước chế biến nào. Điều kiện dòng 82 (`q.snapshots.some((id) => !ok.includes(id))`) là false, nên rơi xuống dòng 85 và trả `khong-ro`, «bước chế biến khác quyết định».  Đã chạy lại bằng doiChieu thật với dữ liệu mẫu (năm vùng có `manifest ok`, không bước nào, quá 3 giờ): ra `mismatch khong-ro bước chế biến khác quyết định`.  Hậu quả: thiết kế và AC-6 nói lượt lệnh cũ hỏng ở bước nạp được đếm riêng (`hong`) và không làm báo cáo đỏ. Ở ca này bao-cao.mjs dòng 75 đưa lượt vào `khongRo`, `--bao-cao` thoát 1 «không khớp» dù bóng quyết đúng. Ô kết quả chỉ điền được một lần (trigger 185) nên không sửa lại được; theo hồ sơ áp phải đặt mốc mới và đo lại 7 ngày.  Bộ thử không bắt được vì mẫu log `chuLuot` cũng giả định `manifest ok` là nạp xong; ca «nạp đủ rồi chết, không bước nào» còn ghim `khong-ro` làm kết quả đúng.  Hướng sửa: nhận bản đã nạp xong từ dòng `✅ … → stg_…` đứng sau `manifest ok`, hoặc nhận dòng tệp bọc in khi dừng trước transform (`❌ import … fail — dừng trước transform`) là dấu vết `nap-hong`.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **evals.yaml khai `paths` thiếu tệp quyết định kết quả, nên làn ghim lại có thể bỏ qua eval đáng lẽ phải chạy**
  Người dùng thấy gì: Về sau, nếu ai sửa một phần liên quan, một số phép kiểm có thể không được chạy lại, và bằng chứng cũ vẫn hiện xanh dù không còn đúng.
  Căn cứ: Hiện chưa có gì chạy sai và không lộ hay mất dữ liệu; rủi ro chỉ đến ở lần sửa sau, nên ghi lại là đủ.
  file: `_acceptance/hang-viec-chay-bong-s06/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Thẻ cổng và hồ sơ áp gọi hàng khác bằng mã trơn, trái luật «Gọi tên việc»**
  Người dùng thấy gì: Người ký đọc thẻ thấy việc khác chỉ được gọi bằng mã, không biết đó là việc gì khi quyết định.
  Căn cứ: Chỉ ảnh hưởng độ dễ đọc của thẻ và hồ sơ, không đụng dữ liệu hay cách hệ thống chạy, sửa sau rất rẻ.
  file: `_acceptance/hang-viec-chay-bong-s06/card-plain.json`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4, assertion âm-tính-một-mình: `early === 0` ở E4 không thể đỏ, kể cả khi bỏ luật «nhịp chỉ thấy snapshot đã xong»**
  Người dùng thấy gì: Phép phát lại lịch sử chưa thật sự chứng minh được rằng hàng việc không nhìn trước dữ liệu chưa thu xong; nếu luật này bị hỏng về sau, phép kiểm vẫn báo đạt.
  Căn cứ: Chưa thấy quyết định nào bị sai và bóng không chạy bước nào, còn 7 ngày chạy thật vẫn là thước chính, nên có thể ghi nhận là hạn chế.
  file: `_acceptance/hang-viec-chay-bong-s06/probes/lich-su.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2, fixture viết tay đúng khuôn bên đọc: dòng thu và dòng nạp trong log của AC-5/AC-6 không đi qua bộ thu và bước nạp thật**
  Người dùng thấy gì: Nếu bộ thu hay bước nạp đổi cách ghi nhật ký, bộ thử vẫn xanh trong khi chạy bóng thật sẽ báo lệch hàng loạt.
  Căn cứ: Hỏng kiểu này sẽ lộ ngay trên báo cáo chạy bóng, không làm mất hay lộ dữ liệu và không ảnh hưởng lệnh hằng ngày.
  file: `pipeline/scripts/hang-viec-bong-mau.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 6, đo cây khác cây đang kiểm: E7 chỉ đo hai sha đóng băng và không báo khi HEAD đã đi tiếp**
  Người dùng thấy gì: Phần được thêm sau lần đo chưa được soát lại xem có lộ tên thật của nguồn hay đụng vào lệnh hằng ngày không.
  Căn cứ: Chưa thấy vi phạm nào nhưng liên quan việc giữ kín tên nguồn, nên người ký cần biết phần mới thêm chưa được đo.
  file: `_acceptance/hang-viec-chay-bong-s06/probes/diff-vong.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5, thiếu ô của danh sách đã khai: E6 hứa ca «đặt mốc mới sau ca đỏ rồi đủ 14 lượt ra 0», nhưng lệnh của E6 không chạy ca ấy**
  Người dùng thấy gì: Việc đo lại từ mốc mới sau một lần lệch chưa được thử trọn đường; nếu nó sai thì người vận hành chỉ biết khi dùng thật.
  Căn cứ: Phần tính kết quả đã được thử riêng, không ảnh hưởng dữ liệu, và nếu vướng có thể sửa rồi đo lại.
  file: `_acceptance/hang-viec-chay-bong-s06/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5, số assert so với chính mảng đang chạy: ma trận AC-5 bớt ô mà vẫn xanh**
  Người dùng thấy gì: Nếu sau này ai bỏ bớt một tình huống đối chiếu khỏi bộ thử, sẽ không có gì báo động.
  Căn cứ: Người dùng không gặp hậu quả nào hiện tại và việc bớt tình huống vẫn thấy được khi soát thay đổi.
  file: `pipeline/scripts/hang-viec-bong.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 5, trục khai mà không có ca: ô «DB chết» của Trục D không được thử ở đâu**
  Người dùng thấy gì: Trường hợp không kết nối được cơ sở dữ liệu chưa được thử, nên chưa chắc chạy bóng báo lỗi gọn và không in thông tin kết nối.
  Căn cứ: Lệnh hằng ngày không phụ thuộc phần này và chưa thấy lỗi thật, nên ghi nhận là chỗ chưa thử.
  file: `pipeline/scripts/hang-viec-bong.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 4/9 lỗi rơi vào file không bộ đo nào phủ (_acceptance/hang-viec-chay-bong-s06/evals.yaml, _acceptance/hang-viec-chay-bong-s06/card-plain.json, pipeline/scripts/hang-viec-bong-mau.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
