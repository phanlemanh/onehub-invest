## Trong hợp đồng

- **Hình dạng 3 — assert «chuỗi có mặt» trong khi lời hứa AC-7 là quan hệ số giữa khối và bảng**
  file: `app/tests/ngan-bai-da-gop.test.tsx:343`
  severity: medium
  AC: AC-7
  source: measurement
  detail: Ca 'GT7-AC-7 /ops/quality hiện ba bảng đúng số của khối' chỉ đếm số dòng data-gom-dong và kiểm html.includes với "120", "40", "Nhóm Mỹ Đình", "Anh Tuấn", "(tên đã che)". Hai cột chính của bảng ngày là Bài/tin và Bản chữ/tin (gom-tin.tsx dòng 89–90, hàm ti) không được assert ở đâu. Chưa ô nào trong 90/30/50/33 hay 70/21/25/44/4/5 được kiểm, cũng không kiểm số nào đứng đúng dòng nào: «40» có thể nằm ở bất kỳ ô nào. Vì vậy khi ti() hay thứ tự cột sai (ví dụ hoán bai/banChu) ca vẫn xanh, trong khi E7 hứa «đúng số của khối». Nên viết trước một ma trận theo từng dòng và cột, so với giá trị của KHOI, kể cả hai tỉ lệ.
  rationale: AC-7 hứa ba bảng hiện đúng số của khối, mà ca kiểm chỉ xác nhận chuỗi có mặt nên không chứng minh được lời hứa đó.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bước E8 gọi refresh-data-flow.mjs mà không truyền tệp SQL: lệnh thoát mã 2 nên app dev không bao giờ khởi động**
  Người dùng thấy gì: Người chấm làm đúng từng chữ sẽ không mở được màn hình thử nên bước xem bằng mắt bị kẹt. Người dùng cuối không thấy gì sai ở sản phẩm.
  Căn cứ: Chỉ làm bước chấm bị kẹt, không mất hay lộ dữ liệu, và chạy lại với lệnh đúng là qua; sửa rẻ nhưng nằm ngoài tiêu chí sản phẩm.
  file: `_acceptance/ngan-bai-da-gop/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 — chiều đỏ GT7-AC-1 đo bản chép trong test chứ không đo đầu ra gomBanChu**
  Người dùng thấy gì: Bài kiểm tra bảo vệ cách gom bản chữ chưa chứng minh được là sẽ báo đỏ khi cách gom bị hỏng. Màn hình cho người dùng vẫn đúng ở dữ liệu hiện tại.
  Căn cứ: Chỉ làm yếu lưới an toàn về sau, không ảnh hưởng người dùng hôm nay; có thể bổ sung sau mà không mất dữ liệu.
  file: `app/tests/ngan-bai-da-gop.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 — chiều đỏ GT7-AC-3 «bỏ cheSdt» không chạy đường ngăn đã bỏ che**
  Người dùng thấy gì: Bài kiểm tra chưa chứng minh được là sẽ báo đỏ nếu ai đó vô tình bỏ bước che số điện thoại. Hiện số điện thoại vẫn được che đúng.
  Căn cứ: Rủi ro chỉ xuất hiện nếu về sau có người làm hỏng bước che mà không bị phát hiện; hiện chưa lộ gì và bổ sung kiểm tra sau không đắt.
  file: `app/tests/ngan-bai-da-gop.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Che tên nguồn thật cho khối gomTin tự viết lại, bỏ qua bộ nạp sổ nguồn chung (thiếu source_ids, match_whole, fold) (r1)**
  Người dùng thấy gì: Nếu tên một nhóm hay người đăng chứa mã nguồn hoặc tên miền dưới dạng khác tên thật, bước che có thể sót. Khi đó bộ soát chặn cả lượt đẩy số liệu lên Ops trên cloud, nên các màn Ops không được cập nhật cho tới khi sửa.
  Căn cứ: Bộ soát phía sau chặn lượt đẩy nên tên nguồn không lọt ra ngoài; hậu quả là số liệu Ops trên cloud đứng yên tạm thời, người vận hành thấy ngay và sửa sau không đắt.
  file: `pipeline/lib/ban-chu-s03.mjs`
  severity: medium
  Đề xuất: known-limits

- **Khối gomTin 30 ngày bị gắn vào cả ba cửa sổ 7d, 30d và all (r1)**
  Người dùng thấy gì: Số liệu gom tin 30 ngày bị chép thêm vào dòng 7 ngày và toàn bộ, làm gói dữ liệu đẩy lên cloud nặng hơn chút. Màn hình chỉ đọc cửa sổ 30 ngày nên người dùng không thấy số sai.
  Căn cứ: Chỉ tốn thêm dung lượng nhỏ, không làm hiện sai số cho người vận hành, và sửa sau không đắt.
  file: `pipeline/sql/600_data_flow.sql`
  severity: low
  Đề xuất: known-limits

- **docGomTin (cloud) bỏ qua lỗi/khối vắng của dataFlow, hiện «Chưa tính» thay vì báo lỗi (r1 · tệp đã đổi)**
  Người dùng thấy gì: Khi lượt đo dòng chảy hỏng, bảng Gom tin vẫn ghi «Chưa tính, chờ lượt làm tươi» thay vì báo lỗi, nên người vận hành có thể không biết lượt đo đang hỏng.
  Căn cứ: Không mất hay lộ dữ liệu, chỉ thông báo kém rõ; lỗi gốc vẫn hiện ở các khối khác của trang và tự hết khi lượt đo chạy lại.
  file: `app/src/lib/data-flow-queries.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4: khẳng định âm một mình cho dòng «còn N», không có đối chứng dương (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bài test chưa chứng minh được dòng «còn N bản chữ» thật sự hiện trên màn khi tin có hơn 20 bản chữ. Nếu dòng này biến mất do sửa code sau này, test có thể không bắt được.
  Căn cứ: Không ảnh hưởng người dùng hôm nay, chỉ làm lưới an toàn lỏng hơn; bổ sung ca đối chứng sau rất rẻ.
  file: `app/tests/ngan-bai-da-gop.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3: GT7-AC-7 hứa «đúng số của khối» nhưng chỉ khẳng định chuỗi có mặt (r1 · tệp đã đổi)**
  Người dùng thấy gì: Bài test chỉ kiểm các con số có xuất hiện trên trang, chưa kiểm số nằm đúng dòng đúng cột. Nếu sau này bảng đảo cột bài và tin, test vẫn xanh.
  Căn cứ: Hiện chưa có dấu hiệu bảng hiện sai; rủi ro chỉ ở lần sửa sau, và siết test sau không đắt.
  file: `app/tests/ngan-bai-da-gop.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1: chiều đỏ GT7-AC-1 đo một hàm chép tại chỗ, không đo đầu ra của gomBanChu (r1 · tệp đã đổi)**
  Người dùng thấy gì: Phép thử kiểm tra «nếu bỏ bước hạ chữ thường thì có đỏ không» đang chạy trên một hàm viết riêng trong test, nên chưa chứng minh được bước gom bản chữ thật sẽ báo đỏ khi bị phá.
  Căn cứ: Người dùng không thấy gì khác đi; chỉ làm lưới bảo vệ sau này kém chắc, sửa sau rẻ.
  file: `app/tests/ngan-bai-da-gop.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1: chiều đỏ GT7-AC-3 không chạy cheSdt hay docBaiDaGop, chỉ đếm SĐT trong chữ thô (r1 · tệp đã đổi)**
  Người dùng thấy gì: Phép thử «bỏ bước che SĐT thì phải đỏ» chỉ đếm số điện thoại trong chữ gốc chứ chưa chạy đường hiển thị thật. Việc che SĐT hiện tại vẫn được kiểm ở ca khác.
  Căn cứ: Không làm lộ SĐT hôm nay vì ca che chính đã kiểm; chỉ là lưới an toàn phụ yếu, sửa sau rẻ.
  file: `app/tests/ngan-bai-da-gop.test.tsx`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
