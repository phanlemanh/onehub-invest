# Review findings — bo-phong-ngu-giu-cho, round 2

## Trong hợp đồng

Không có lỗi nào map vào tiêu chí của hợp đồng ở vòng này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Phép đo của hồ sơ DA81 đã ký còn đếm phòng ngủ theo luật cũ nên sẽ đỏ khi chạy lại; sổ quyết định của DA84 lại ghi hồ sơ ấy vẫn xanh**
  Người dùng thấy gì: Một hồ sơ đã ký trước đây sẽ báo đỏ nếu kiểm lại, vì còn đếm phòng ngủ theo luật cũ, trong khi sổ ghi là vẫn xanh. Người ký không biết bằng chứng cũ ấy không còn lặp lại được.
  Căn cứ: Người dùng cuối không thấy gì và dữ liệu không mất, nhưng người ký cần biết hạn chế này để không tin vào dòng ghi là vẫn xanh.
  file: `_acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/dem-doc-lap.sql`
  severity: medium
  Đề xuất: known-limits

- **E10 không khai pipeline/CLAUDE.md trong paths dù probe của nó đọc và có thể đỏ vì tệp đó**
  Người dùng thấy gì: Nếu sau này phần ghi chú nội bộ về việc này bị sửa hay xoá, hệ thống nghiệm thu không tự nhắc rằng bằng chứng đã cũ.
  Căn cứ: Người dùng không bị ảnh hưởng, không mất hay lộ dữ liệu; chỉ là một chỗ hở nhỏ trong việc theo dõi bằng chứng, sửa sau rẻ.
  file: `_acceptance/bo-phong-ngu-giu-cho/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Tờ áp ghi sai lượt đồng bộ đưa thay đổi lên cloud: lượt in «lam-tuoi-ban-chieu: xong» chưa gửi gì, lượt kế mới gửi**
  Người dùng thấy gì: Người áp làm đúng hướng dẫn có thể kiểm quá sớm, vẫn thấy số 1 phòng ngủ, tưởng áp hỏng rồi lùi. Hướng dẫn cũng khiến máy thu bị giữ khoá tới khoảng một ngày.
  Căn cứ: Không mất dữ liệu và áp lại được, nhưng có thể gây lùi nhầm và chiếm máy thu lâu; chỉ là chữ trong hướng dẫn nên sửa rẻ, người ký nên cân nhắc trước khi áp.
  file: `_acceptance/bo-phong-ngu-giu-cho/ap.md`
  severity: low
  Đề xuất: known-limits

- **Bộ dựng dữ liệu giả của DA40 không có house_style, nên luật mới lặng lẽ xoá phòng ngủ của mọi căn hộ trong ảnh chứng E10**
  Người dùng thấy gì: Nếu chụp lại ảnh chứng của một hồ sơ cũ, các căn hộ mẫu sẽ không còn số phòng ngủ mà không có cảnh báo nào. Dữ liệu thật không bị ảnh hưởng.
  Căn cứ: Chỉ đụng dữ liệu mẫu dùng để chứng minh, không chạm người dùng hay dữ liệu thật, sửa sau rẻ.
  file: `_acceptance/thuoc-tinh-can-s16/probes/dung-db-gia.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (có mặt chữ thay vì quan hệ): phép kiểm «số của lượt chạy thử» trong ap.md chỉ so hai bảng viết tay với nhau, không so với đầu ra của lệnh**
  Người dùng thấy gì: Nếu số theo từng dự án trong hướng dẫn áp bị chép sai, kiểm tự động vẫn báo đạt. Người áp khi so từng cột có thể dừng nhầm hoặc tin vào số sai.
  Căn cứ: Tổng số vẫn được đối chiếu với lệnh chạy thật và dữ liệu không bị đụng; rủi ro chỉ ở bảng chi tiết viết tay.
  file: `_acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng còn lọt): bộ lần chuỗi nhập tệp của AC-10 nuốt mất import thật khi tệp có `export type X = …` đứng trước**
  Người dùng thấy gì: Hiện chưa có trang công khai nào đọc số phòng ngủ này, nhưng nếu sau này có người thêm vào theo một kiểu viết nhất định thì kiểm tự động có thể không phát hiện.
  Căn cứ: Chưa có hậu quả nào cho người dùng hôm nay; chỉ là lưới phòng ngừa còn hở, sửa sau rẻ.
  file: `app/tests/thuoc-tinh-can-giu-cho.test.tsx`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/6 lỗi rơi vào file không bộ đo nào phủ (_acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/dem-doc-lap.sql, _acceptance/bo-phong-ngu-giu-cho/evals.yaml, _acceptance/thuoc-tinh-can-s16/probes/dung-db-gia.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
