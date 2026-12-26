# Review findings: kiem-duong-lui-khong-bao-trung-oan (round 1)

## Trong hợp đồng

- **Phép quét mới (choGhep) sót hai câu băm trọn dòng mà phép quét HT80 thấy; E6 vẫn báo ok vì chỉ so theo tệp** — `_acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs:146` · medium · AC: AC-6
  Đã chạy choGhep và biểu thức TRON của HT80 trên từng dòng của kho thật. Hai câu băm trọn bảng HT80 bắt được nhưng choGhep không bắt:  (1) pipeline/scripts/check-cloud-sync.mjs:680: const h = `SELECT ... md5(coalesce(string_agg(row_to_json(x)::text, '|' ...)), '')) AS h FROM`. Bí danh x nằm ở template khác (`${h} (SELECT ...) x`), nên `if (!bi.has(...)) continue` lặng lẽ bỏ qua. Câu này băm mọi bảng của FILL.  (2) pipeline/scripts/don-nhom-hai-lan.itest.mjs:42: string_agg((to_jsonb(t) ${loaiCot})::text, ...) FROM ${bang} t. CA_DONG chỉ nhận phần trừ cột dạng - '...', không nhận ${...} giữa to_jsonb(t) và ::text.  Thử riêng từng dạng trong một chuỗi: choGhep trả 0 chỗ, TRON của HT80 trả true. Điều này trái AC-6 («các dạng HT80 đã nhận ... đều bị quét thấy»).  E6 không phát hiện vì dòng 182-184 so danh sách TỆP: hai tệp trên vẫn lọt danh sách nhờ một câu băm khác trong cùng tệp (dòng 385 và 1351; dòng 128). Mười một mẫu DO cũng không có hai dạng này.  Hậu quả: tệp chỉ dùng một trong hai dạng sẽ không vào quetKho, nên E7 không đo bảng của nó. Trong tệp đã có lý do ở LY_DO, thêm một câu băm viết theo hai dạng này không làm dấu đổi (hàm dau chỉ lấy dòng từ choGhep), nên lý do miễn vẫn được coi là còn hiệu lực, trái AC-7.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E7 khai thiếu paths: 13 trên 15 tệp có lý do miễn trong LY_DO không nằm trong paths**
  Người dùng thấy gì: Sau này khi mã ở một số chỗ được miễn thay đổi, kết quả đạt cũ có thể vẫn được giữ mà không ai đo lại, nên một bảng quá lớn có thể không được cảnh báo.
  Căn cứ: Không mất hay lộ dữ liệu ngay, nhưng làm yếu lớp canh về sau; chạy lại phép đo bằng tay vẫn thấy vấn đề, nên ghi thành hạn chế đã biết là đủ.
  file: `_acceptance/kiem-duong-lui-khong-bao-trung-oan/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **paths của E3 và E4 không khớp thứ phép đo thật sự đọc**
  Người dùng thấy gì: Người làm có thể bị đòi chấm lại dù không cần, hoặc không bị đòi khi mốc so sánh đổi. Người dùng sản phẩm không thấy khác gì.
  Căn cứ: Hậu quả nhỏ và chỉ trong quy trình nội bộ: mốc so sánh hiếm khi đổi, không ảnh hưởng dữ liệu.
  file: `_acceptance/kiem-duong-lui-khong-bao-trung-oan/evals.yaml`
  severity: low
  Đề xuất: wont-fix

- **ghi_chu của moc.json còn tả cách làm đã bỏ**
  Người dùng thấy gì: Người đọc hồ sơ có thể tưởng các tệp đã ký trước đây đã bị sửa, trong khi không phải.
  Căn cứ: Chỉ là một lời ghi chú gây hiểu nhầm, không đổi hành vi hay kết quả đo nào.
  file: `_acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/moc.json`
  severity: low
  Đề xuất: wont-fix

- **paths của E6 và E7 thiếu tệp mà phép đo thật sự đọc, nên bằng chứng không bị coi là cũ khi các tệp ấy đổi**
  Người dùng thấy gì: Khi một số tệp liên quan thay đổi, hệ thống vẫn giữ kết quả đạt cũ mà không đòi kiểm lại, nên lỗi mới có thể lọt qua.
  Căn cứ: Không ảnh hưởng dữ liệu ngay, chỉ làm lớp canh về sau yếu hơn; ghi lại để người chấm biết là đủ.
  file: `_acceptance/kiem-duong-lui-khong-bao-trung-oan/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): ca lành «script chung của HT81» trong E6 không thể đỏ**
  Người dùng thấy gì: Nếu sau này có ai viết kiểm đường lùi theo kiểu ghép cả dòng qua một biến trung gian, hệ thống sẽ không cảnh báo, và một phép kiểm hiện đang báo đạt không chứng minh được điều gì.
  Căn cứ: Công cụ hiện tại vẫn chạy đúng; rủi ro chỉ đến khi có người viết lại theo kiểu đó, nên nên ghi rõ giới hạn này để không tin quá mức.
  file: `_acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (chỉ kiểm chuỗi có mặt): E5 không đo lời báo «đừng dùng bản cũ» mà AC-5 hứa**
  Người dùng thấy gì: Hôm nay người đọc vẫn thấy đúng lời báo đừng dùng bản cũ. Nhưng nếu sau này lời báo bị xoá hay viết sai, phép kiểm sẽ không phát hiện.
  Căn cứ: Tài liệu đang đúng và ít khi bị sửa, còn việc đo chính xác ý nghĩa của câu chữ tốn công hơn lợi ích mang lại.
  file: `_acceptance/kiem-duong-lui-khong-bao-trung-oan/rang/do.mjs`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 3/7 lỗi rơi vào file không bộ đo nào phủ (_acceptance/kiem-duong-lui-khong-bao-trung-oan/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
