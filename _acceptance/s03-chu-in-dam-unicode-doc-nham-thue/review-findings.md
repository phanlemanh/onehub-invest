## Trong hợp đồng

- **Hình dạng 3: khoá pl46_hoi_quy (E8) hứa «không đổi kỳ vọng» nhưng chỉ kiểm diff không có dòng «-»; chính diff này thêm một dòng đổi thứ mà SLT-DC-7 đo**
  AC: AC-8
  file: `pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs:908`
  severity: medium
  source: measurement
  detail: E8 hứa test cũ (gồm transform-zalo-loai-tin-doi-chieu.test.mjs) «xanh và không đổi kỳ vọng so với merge-base». Khoá config `pl46_hoi_quy` (_acceptance/config.yaml:448) chỉ đo một dấu hiệu trên chữ: `git diff … | grep -q "^-[^-]" && exit 1`, tức diff không có dòng bị xoá. Vòng này thêm đúng hai dòng (907–908) `for (const [id, t] of chuCua) chuCua.set(id, chuDocS03(t));` ngay trước `demNhomLech(rows…, chuCua)`. Hai dòng ấy ghi đè đầu vào của assert SLT-DC-7 có sẵn: bộ đếm PN/DT nay đọc trên chữ NFKC thay vì chữ gốc. Cái SLT-DC-7 đo đã đổi, mà diff vẫn chỉ có dòng thêm, nên cổng «chỉ thêm dòng» vẫn qua. Phép đo là có hay không có ký tự «-» trong diff, trong khi lời hứa là quan hệ «kỳ vọng không đổi». Lỗ này khác finding vòng 1 về pipefail.
  rationale: AC-8 đòi các tệp test cũ không đổi kỳ vọng nào so với merge-base (chỉ được thêm ca), mà diff thêm dòng ghi đè đầu vào của một assert có sẵn nên thực chất đổi cái assert ấy đo.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test thường trực PL46-AC-6 so tệp với SHA cố định nên mọi PR sửa bốn tệp này sau khi gộp sẽ làm đỏ bộ pipeline**
  Người dùng thấy gì: Sau khi tính năng này gộp, bất kỳ thay đổi hợp lệ nào ở bốn đường đọc tin khác sẽ làm bộ kiểm tra tự động báo đỏ dù không liên quan. Người dùng cuối không thấy gì, nhưng đội phát triển bị chặn và mất thời gian tìm nguyên nhân.
  Căn cứ: Chỉ ảnh hưởng đội phát triển, không mất hay lộ dữ liệu, và sửa lúc nào cũng được vì chỉ là đổi cách đặt mốc so sánh của phép kiểm.
  file: `pipeline/scripts/s03-chu-in-dam-unicode.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **pipeline/CLAUDE.md chưa ghi thước mới do-chu-in-dam.mjs và luật đọc NFKC của transform-zalo**
  Người dùng thấy gì: Tài liệu hướng dẫn chưa nhắc công cụ đo mới và quy tắc đọc chữ in đậm, nên người hoặc agent làm sau có thể không biết quy tắc này và vô tình làm sai.
  Căn cứ: Hậu quả nhẹ, không ảnh hưởng dữ liệu hay người dùng, và bổ sung tài liệu sau rất rẻ.
  file: `pipeline/CLAUDE.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2: ca AC-9 lấy giá trị mong đợi bằng cách viết lại công thức của chính nhanhCuaBai, không lấy từ nhánh của transform**
  Người dùng thấy gì: Phép kiểm xem bài có được xếp đúng nhánh trên trang vận hành chỉ so với công thức chép lại, nên nếu hai đường xếp lệch nhau thật thì có thể không bị phát hiện sớm. Thước đo trên dữ liệu thật vẫn đối chiếu hai đường này.
  Căn cứ: Rủi ro nhẹ vì thước đo dữ liệu thật vẫn bắt lệch lớn giữa hai đường, không mất dữ liệu, và củng cố phép kiểm sau rất rẻ.
  file: `pipeline/scripts/s03-chu-in-dam-unicode.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Test AC-6 khóa bốn tệp ngoài vùng vào một sha cố định, đang nằm trong suite npm test (r2 · tệp đã đổi)**
  Người dùng thấy gì: Sau khi gộp, nếu ai đó sửa hợp lệ một trong bốn tệp đọc tin khác thì bộ kiểm tự động báo đỏ dù việc đó không liên quan. Người dùng cuối không thấy gì, chỉ làm chậm đội phát triển.
  Căn cứ: Hậu quả nhẹ, không mất hay lộ dữ liệu, chỉ gây báo đỏ giả cho lập trình viên, gỡ được bằng cách bỏ hoặc đổi phép kiểm sau này với chi phí thấp.
  file: `pipeline/scripts/s03-chu-in-dam-unicode.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Dòng thông tin «tangLoai lệch transform» đếm sai: coi mọi bài «moi-nhan» là lệch (r2 · tệp đã đổi)**
  Người dùng thấy gì: Một con số tham khảo trong báo cáo đo có thể bị đọc sai, làm người xem tưởng còn lệch trong cách phân loại tin. Không ảnh hưởng tin hiển thị cho người dùng.
  Căn cứ: Chỉ là số phụ trong báo cáo nội bộ, không đổi dữ liệu hay kết quả đạt/đỏ, người đọc tự hiểu lại được và sửa sau rất rẻ.
  file: `pipeline/scripts/do-chu-in-dam.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
