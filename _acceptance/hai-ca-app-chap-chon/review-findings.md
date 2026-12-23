# Review findings: hai-ca-app-chap-chon (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bản đột biến ghi thẳng vào app/tests, không nằm trong thư mục _<mã>-mut/ đã gitignore như quy ước của kho**
  Người dùng thấy gì: Nếu lượt kiểm bị ngắt giữa chừng, một tệp kiểm tạm có thể sót lại và bị đưa nhầm vào lần lưu mã sau. Người dùng sản phẩm không thấy gì.
  Căn cứ: Chỉ ảnh hưởng người làm kỹ thuật, không mất hay lộ dữ liệu, xoá tệp sót là xong và sửa sau cũng rẻ.
  file: `_acceptance/hai-ca-app-chap-chon/rang/nua-dem.mjs`
  severity: low
  Đề xuất: known-limits

- **Chú thích đầu hai phép đo còn trỏ mã tiêu chí cũ**
  Người dùng thấy gì: Người đọc lại hồ sơ có thể lần nhầm phép kiểm sang tiêu chí khác. Người dùng sản phẩm không bị ảnh hưởng.
  Căn cứ: Hậu quả rất nhẹ, không đụng dữ liệu hay kết quả kiểm, không đáng mở thêm một lượt việc chỉ để sửa chú thích.
  file: `_acceptance/hai-ca-app-chap-chon/rang/pham-vi.sh`
  severity: low
  Đề xuất: wont-fix

- **pham-vi.sh: nhánh «đã gộp» nhận commit của vòng bằng chuỗi slug trong lời commit, nên đỏ oan và xanh oan khi ghim lại**
  Người dùng thấy gì: Sau khi vòng này đã gộp, nếu chạy kiểm lại thì phép soát phạm vi có thể báo lỗi oan hoặc bỏ sót một thay đổi vào sản phẩm. Lượt kiểm trước khi gộp không bị ảnh hưởng.
  Căn cứ: Không ảnh hưởng người dùng hay dữ liệu, chỉ có thể làm người soát sau này hiểu sai; ghi lại hạn chế là đủ vì sửa sau vẫn rẻ.
  file: `_acceptance/hai-ca-app-chap-chon/rang/pham-vi.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 — tuyên quét LỚP nhưng chỉ có điểm-case: than-ca.mjs hứa «lời và ngưỡng của năm ca đã ký không đổi» nhưng chỉ so khối test(...), bỏ sót các hàm kiểm nằm ngoài khối**
  Người dùng thấy gì: Phép kiểm hứa rằng các ca đã ký không bị nới, nhưng nếu ai đó nới một phần điều kiện nằm ngoài chỗ được so thì nó vẫn báo đạt. Hiện tại chưa phần nào bị đổi.
  Căn cứ: Chưa gây hại gì cho người dùng hay dữ liệu, nhưng làm yếu độ tin của phép canh về sau, nên cần ghi rõ để người ký biết và không coi nó là bảo đảm trọn vẹn.
  file: `_acceptance/hai-ca-app-chap-chon/rang/than-ca.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
