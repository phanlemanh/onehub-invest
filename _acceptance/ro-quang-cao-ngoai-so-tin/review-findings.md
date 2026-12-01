# Review findings: ro-quang-cao-ngoai-so-tin (round 1)

## Trong hợp đồng

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ có điểm-case): E10 hồi quy «test S03 cũ» dùng danh sách 6 tệp viết tay, bỏ sót tệp test cũ thực sự bị đổi assert**
  AC: AC-9
  file: `pipeline/scripts/gt8-hoi-quy.sh:10`
  severity: medium
  source: measurement
  detail: Theo E10, «không dòng assert cũ nào bị xoá» trên «các tệp test S03 cũ». Mảng TEP ở dòng 10-17 là 6 tệp điểm viết tay, không sinh từ một quy tắc lớp nào. Đúng trong diff này, tệp test S03 cũ duy nhất bị đổi kỳ vọng là app/tests/data-flow-bai-chi-anh.test.tsx, và tệp đó nằm ngoài danh sách. Ở tệp này, `assert.equal(s03(FACTS.all).inquiry, 1, ...)` đổi thành `2`, KY_VONG inquiry đổi 1→2 ở cả ba cửa sổ, ca d_ai_co đổi từ «KHÔNG Yêu cầu» sang «Yêu cầu». Thước E10 vẫn in «0 dòng assert bị xoá». Ngoài ra, bộ lọc `grep -E 'assert|expect'` chỉ bắt dòng có chữ assert. Kỳ vọng nằm trong bảng hằng (như KY_VONG hay các hàng ma trận) mà bị sửa thì không bị bắt, kể cả khi tệp có trong danh sách.
  rationale: AC-9 đòi không dòng assert cũ nào bị đổi ngoài đúng một dòng nêu tên; finding chỉ ra tệp test cũ đổi kỳ vọng 1 thành 2 mà thước không bắt.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Nhánh data-flow «yeu-cau» không còn khớp bước loại tin của transform: bài tìm mở đầu «cho thuê/bán» bị đẩy sang «Không đọc được»**
  Người dùng thấy gì: Trên trang Ops, một số bài tìm nhà mở đầu bằng «cho thuê/bán» bị đếm vào «Không đọc được» thay vì «Yêu cầu». Tin trên cổng người dùng không đổi, chỉ số đếm ở Ops lệch nhẹ.
  Căn cứ: Chỉ lệch một vài con số thống kê nội bộ ở Ops, không mất dữ liệu và không ảnh hưởng người dùng cổng; sửa sau không tốn kém.
  file: `pipeline/lib/nhanh-bai-s03.mjs`
  severity: medium
  Đề xuất: known-limits

- **nhanBaiS03 chặn trước suyLoai nên lời tiêm `luatYeuCau` của runTransformZalo không phủ được nhánh Yêu cầu mới**
  Người dùng thấy gì: Một phép đo nội bộ về luật nhận diện bài tìm nhà có thể báo xanh hoặc đỏ không đúng lý do. Người dùng cuối không thấy ảnh hưởng.
  Căn cứ: Chỉ ảnh hưởng độ tin cậy của một thước đo nội bộ, không đụng dữ liệu hay cổng; có thể ghi chú và sửa sau.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: known-limits

- **KHUON_GIA_BAI: lookahead phần lẻ «3 tỷ 250» bị lùi chữ số, nên diện tích và số phòng ngủ bị đọc thành phần lẻ của giá và làm phồng số cụm giá**
  Người dùng thấy gì: Một số bài rao một căn có giá nhắc lại kèm diện tích có thể bị coi nhầm là rổ hàng hay quảng cáo, nên tin của căn đó biến mất khỏi cổng mà không có cảnh báo.
  Căn cứ: Tin bị mất lặng lẽ nhưng chỉ ở số ít bài có kiểu viết giá đặc biệt; tin sống lại khi sửa luật rồi chạy lại, nên chấp nhận và ghi vết là hợp lý.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): chiều đỏ E7 «bỏ khoá khỏi BRANCH_KEYS» chỉ bị bắt bởi assert trên hằng danh sách, không bởi đầu ra bộ đọc**
  Người dùng thấy gì: Một phép kiểm tự động của trang Ops chưa bắt được trường hợp bộ đọc làm rơi số rổ hàng, quảng cáo. Trang hiện vẫn hiện đúng số.
  Căn cứ: Không ảnh hưởng người dùng hiện tại, chỉ làm lưới an toàn về sau mỏng hơn; bổ sung sau rẻ.
  file: `app/tests/data-flow-ro-quang-cao.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assert âm tính một mình): ca «cờ nhánh tắt → không khoá» có thể qua rỗng**
  Người dùng thấy gì: Một phép kiểm tự động có thể báo xanh dù không đo gì thật. Số liệu trên trang Ops không bị sai vì chuyện này.
  Căn cứ: Rủi ro nằm ở phép kiểm chứ không ở dữ liệu người dùng; sửa sau rẻ và không gây mất mát.
  file: `pipeline/scripts/nhanh-ro-quang-cao.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính không ghim): chiều đỏ «NHANH LECH NHAN» qua với mọi hỏng hóc, kể cả khi khoá vắng**
  Người dùng thấy gì: Một phép kiểm tự động không phân biệt được lỗi nhãn với lỗi hỏng hẳn đường đếm. Người dùng không thấy ảnh hưởng.
  Căn cứ: Chỉ làm giảm khả năng chẩn đoán của phép kiểm nội bộ, không mất dữ liệu; có thể để lại và vá khi tiện.
  file: `pipeline/scripts/nhanh-ro-quang-cao.itest.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

