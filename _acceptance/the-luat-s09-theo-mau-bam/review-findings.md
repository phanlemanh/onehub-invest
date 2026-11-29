# Review findings: the-luat-s09-theo-mau-bam

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **--dao hứa giữ asset_node_id/rule_id để truy, nhưng lượt dựng kế (chạy đêm) xoá mất**
  Người dùng thấy gì: Sau khi đảo một luật nối dự án, lượt cập nhật đêm kế tiếp xoá mất thông tin cho biết dự án từng nối vào nút nào. Việc nối vẫn đúng, chỉ khó truy lại lịch sử đảo.
  Căn cứ: Không mất dữ liệu nối đúng và không ảnh hưởng người dùng cuối, chỉ mất dấu truy vết nội bộ; sửa sau không đắt hơn bây giờ.
  file: `pipeline/lib/s09-dung.mjs`
  severity: medium
  Đề xuất: known-limits

- **Lý do miễn DBS-AC-6 ghi «không đọc hàng chờ» nhưng mã đếm thẻ entity_match đang pending**
  Người dùng thấy gì: Ghi chú giải thích vì sao được miễn một phép kiểm mô tả sai: thực tế lệnh có đọc và đếm các thẻ đang chờ. Người ký có thể hiểu nhầm, nhưng số liệu người dùng thấy không sai.
  Căn cứ: Chỉ là chữ giải thích sai, không mất hay lộ dữ liệu; sửa lúc nào cũng rẻ.
  file: `scripts/ops-local-dong-bang.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Thẻ luật S09 từng bị hoãn (deferred) mà trở lại thành thẻ hiện tại thì kẹt ở deferred, hàng chờ không còn thẻ pending nào**
  Người dùng thấy gì: Trong một tình huống hiếm, còn cặp dự án chờ duyệt luật nhưng hàng chờ duyệt không hiện thẻ nào, nên người duyệt không biết có việc. Không mất dữ liệu, nhưng việc duyệt bị bỏ sót lặng lẽ.
  Căn cứ: Hiếm gặp và không mất dữ liệu, nhưng im lặng khiến việc duyệt bị bỏ sót; nên sửa trong một hàng riêng.
  file: `pipeline/lib/s09-dung.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): hàng «hai luật hợp tập» và «luật đã đảo» của ma trận 12 ô không mang đầu vào riêng**
  Người dùng thấy gì: Bài kiểm nói phủ 12 tình huống nhưng thực chất chỉ đo khoảng 6, nên trường hợp có hai luật cùng phủ chưa được kiểm thật. Hành vi thật chưa thấy sai.
  Căn cứ: Không ảnh hưởng người dùng trực tiếp; rủi ro là lỗi tương lai lọt qua, bổ sung ca kiểm sau vẫn rẻ.
  file: `pipeline/lib/s09-danh-ba-can.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (khẳng định quan hệ nhưng hai vế lấy từ cùng một mảng, nên không thể sai): «cặp thẻ mới = trùng tên − phủ» và «cấy: cặp thẻ phần thêm = C − F»**
  Người dùng thấy gì: Hai ô báo đạt trong bản đo thật luôn đạt vì so một số với chính nó, nên không chứng minh được gì thêm. Số liệu hiển thị cho người dùng không bị sai vì chuyện này.
  Căn cứ: Chỉ làm bằng chứng nghiệm thu yếu hơn vẻ ngoài; không gây hại cho người dùng và các ô khác vẫn đo thật.
  file: `_acceptance/the-luat-s09-theo-mau-bam/probes/that.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (khẳng định âm tính đứng một mình): quét «đầu ra không chứa mã hay tên dự án» không có đối chứng dương, và vẫn đạt khi tập soát rỗng**
  Người dùng thấy gì: Phép kiểm rằng đầu ra không lộ tên hay mã dự án có thể báo đạt dù không soát gì. Hiện chưa có dấu hiệu lộ thật.
  Căn cứ: Chỉ có nguy cơ khi mã đổi sau này, hiện chưa lộ gì; thêm đối chứng sau rẻ.
  file: `_acceptance/the-luat-s09-theo-mau-bam/probes/that.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo giá trị trong hàm thay vì đầu ra in ra): E3 hứa «--the in dòng cuối băm: <64 hex>» nhưng itest không chạy CLI**
  Người dùng thấy gì: Chưa có bài kiểm nào chạy lệnh thật để xác nhận dòng băm in đúng dạng. Giá trị bên trong đúng, chỉ định dạng chữ in ra chưa được kiểm.
  Căn cứ: Lệnh chỉ dùng nội bộ và giá trị đã được kiểm; nếu dòng in sai, người dùng thấy ngay và sửa dễ.
  file: `pipeline/scripts/noi-du-an-s09-luat.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên cả tập, chỉ có một điểm): «sửa tay thẻ đã duyệt thì luật phủ 0 cặp» chỉ kiểm một trong hai cặp**
  Người dùng thấy gì: Bài kiểm việc sửa tay thẻ đã duyệt chỉ xem một trong hai cặp. Một lỗi chỉ bỏ cặp đầu vẫn có thể lọt, nhưng chưa thấy lỗi thật.
  Căn cứ: Điểm yếu nhỏ của bài kiểm, không ảnh hưởng người dùng; chi phí bổ sung nhỏ nhưng lợi ích thấp.
  file: `pipeline/scripts/danh-ba-s09-toa.itest.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
