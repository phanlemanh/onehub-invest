---
schema_version: 1
feature: "Đếm tin đang rao theo toà ở máy thu chạy nhanh lại, số đếm không đổi; lược đồ mẫu data-api khớp lại cơ sở dữ liệu thật"
slug: dem-tin-theo-toa-nhanh-lai
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-27-dem-tin-theo-toa-nhanh-lai-design.md
lo_trinh_ma: HT108
approved_by: Mạnh
approved_at: 2026-12-27
---

# Acceptance Contract: dem-tin-theo-toa-nhanh-lai

## Context

Phép đếm tin đang rao theo toà ở máy thu quá chậm: trên bản chép ở M5, một lần đọc mất 822 giây (đo tối 27/12). Nó nằm trong lượt làm tươi bốn bảng chiếu, nay mất
877–1.078 giây mỗi lượt, và làm ba lệnh kiểm trọn bộ của data-api không chạy xong, nên HT106 chưa chấm được. Cùng lúc, lược đồ mẫu công khai của
data-api thiếu một cột đã có ở cơ sở dữ liệu thật từ 02/12.

Source input: lời giao của giám sát đợt `msd-nam-vong` 27/12, từ kết quả chạy thử HT106.

## Bảng phủ ca

Số dòng đếm trên bản chép DB máy thu ở M5, lượt đo tối 27/12. Ca có số 0 chỉ được phủ bằng dữ liệu giả.

| Ca | Số trên dữ liệu thật | Kết quả đúng | Chỗ chặn | AC |
|---|---|---|---|---|
| Toà có tin đang rao, trong bản chiếu | 152 toà | có dòng, đếm mỗi tin một lần | câu đếm | AC-1, AC-2 |
| Tin đã nghỉ mà gắn toà | 0 tin | không đếm | câu đếm | AC-2 |
| Tin chỉ gắn tới phân khu | 3.266 tin | không đếm | bước gắn tin, rồi câu đếm | AC-2 |
| Tin có hai bài trỏ hai toà khác nhau | 1 tin, tính mọi loại xung đột | không đếm | bước gắn tin, rồi câu đếm | AC-2 |
| Tin có nhiều bài cùng trỏ một toà | 5.320 tin gắn toà có nhiều bài | đếm một | bước gắn tin, rồi câu đếm | AC-2 |
| Toà thấp tầng, ngoài bản chiếu | 25 toà, 0 tin gắn tới | không có dòng | câu đếm | AC-2 |
| Toà đã ngừng, ngoài bản chiếu | 0 toà | không có dòng | bước gắn tin, rồi câu đếm | AC-2 |
| Toà không có tin nào | 761 trên 913 toà | không có dòng, không phải số 0 | câu đếm | AC-2 |

Đọc phía sau, chung cho mọi ca: bảng chiếu ở máy thu, rồi cloud, rồi `activeListingCount` của API.

## Criteria

- AC-1: Given một bản chép dữ liệu thật, When đếm bằng câu cũ và câu mới, Then hai kết quả bằng nhau từng toà, cả hai chiều, và có ít nhất một toà.
- AC-2: Given dữ liệu giả có dòng vi phạm từng điều kiện của câu đếm, When đếm bằng câu mới, Then tám ca của bảng trên ra đúng kết quả viết trước, và
  bỏ một điều kiện bất kỳ khỏi câu đếm thì ca của điều kiện ấy đỏ.
- AC-3: Given một bản chép dữ liệu thật ở M5, When đọc câu mới ba lần, Then lần chậm nhất không quá 10 giây (đo 27/12: 1,5 giây); đọc
  riêng vài toà cũng không quá 10 giây. Câu cũ đọc trọn trên cùng bản chép phải vượt 10 giây, nếu không thì phép đo không phân biệt được.
- AC-4: Given bản chép đã có migration 190, When chạy một lượt làm tươi bốn bảng chiếu, Then bốn bảng khớp câu tính của chúng, các ca kiểm đã ký của lượt
  làm tươi vẫn đạt, và cả lượt ngắn hơn lượt chạy trước 190 ít nhất 80%; giảm ít hơn thì không đạt. Căn cứ, đo 27/12: câu này
  822 giây, ba câu còn lại cộng 6 giây.
- AC-5: Given bản chép đã có migration 190, When chạy trọn bộ kiểm của data-api, Then mọi ca đạt và cả lượt chạy tới hết.
- AC-6: Given lược đồ mẫu công khai của data-api, When so với cơ sở dữ liệu thật bằng phép so đã ký, Then 0 cột lệch, dữ liệu mẫu vẫn nạp được; bỏ cột vừa thêm thì phép so
  đỏ và nêu đúng cột.
- AC-7: Given cơ sở dữ liệu dựng từ các migration trước 190, When áp 190 hai lần rồi lùi, Then lần hai không lỗi, sau khi lùi câu đếm trở lại nguyên
  văn bản trước khi áp, và không bảng hay dòng dữ
  liệu nào đổi.
- AC-8 (judgment): Given hồ sơ áp ở máy thu, When người ký đọc, Then có đủ lệnh áp, số chạy thử, sao lưu trước, cách lùi và lệnh kiểm chạy được ngay
  sau khi áp; lượt áp không chặn lượt làm tươi đang chạy; nói rõ không câu nào chạm cloud.

## Coverage

- Trục tin: đang rao hay đã nghỉ; gắn tới toà, tới phân khu, hay xung đột; một bài, hai bài cùng toà, hai bài khác toà → AC-2.
- Trục toà: trong bản chiếu, thấp tầng, đã ngừng, không có tin → AC-2. Dữ liệu thật phủ các tổ hợp còn lại → AC-1.
- Trục bên dùng: lượt làm tươi (AC-4), bộ kiểm data-api (AC-5). Lượt đồng bộ và cổng đọc bảng đã tính sẵn, không đọc câu này.
- Trục vòng đời migration: áp, áp lại, lùi → AC-7; áp thật ở máy thu → AC-8.
- Trục bên đọc: quét tên câu đếm trên main 27/12. Hàm làm tươi, bộ kiểm và lệnh đếm danh bạ gọi theo tên nên không phải sửa. Hai phép đo đã ký so nguyên
  văn thân câu cũ (`ghi-thuoc-tinh-s16-con-thieu`, `thuoc-tinh-can-theo-tung-ma`): xem Out of scope.

## Out of scope

- Ba câu chiếu còn lại (tên toà, căn, mã băm). Lượt đo 27/12: 0,4, 1,4 và 4,0 giây, không chậm.
- Đổi luật gắn tin vào toà, hay đổi toà nào nằm trong bản chiếu.
- Đổi lịch hay tần suất làm tươi.
- Sửa hai phép đo đã ký đang so nguyên văn câu cũ. Chúng đo lượt ghi dữ liệu đã áp xong; sau 190, ai chạy lại thì chúng dừng và báo thân câu khác.
  Muốn ghim lại hai hồ sơ ấy thì phải sửa một câu so ở mỗi phép.
- Các chỗ khác của lược đồ mẫu mà phép so đã ký không xét, và cơ sở dữ liệu bản mẫu đã dựng sẵn: nó chỉ có cột mới khi dựng lại.
- Lỗi thỉnh thoảng đứt kết nối khi dựng cơ sở dữ liệu trống dùng một lần, gặp hai lần ở lượt chạy thử HT106.

## Notes

- Hàng nền: không ô nào trên màn đổi. Số chứng minh là số giây một lượt `lam-tuoi-ban-chieu` ở máy thu, nay 877–1.078, sau khi áp: chưa đo.
- Chỉ máy thu. Không DDL cloud, không ghi dữ liệu.
- Phép đo chạm cơ sở dữ liệu chỉ chạy trên M5.
- HT106 chờ hàng này gộp, áp ở máy thu và bản chép ở M5 làm mới.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-28:
  - Ngoài-2: người chấm hồ sơ áp chưa đối chiếu số chạy thử với kết quả đo thật và chưa đọc câu kiểm chạy sau khi áp.
  - Ngoài-3: trường hợp toà đã ngừng chưa được thử tách riêng; nó được thử giống hệt một toà không nằm trong danh sách hiển thị.
  - Ngoài-4: phép kiểm bước lùi chỉ đếm số dòng trên cơ sở dữ liệu trống, nên nếu bước lùi lỡ sửa hay xoá dữ liệu thì có thể không phát hiện.
