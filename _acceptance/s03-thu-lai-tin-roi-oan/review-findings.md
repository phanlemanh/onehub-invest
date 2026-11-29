# Review findings: s03-thu-lai-tin-roi-oan (round 6)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **suyLoai mặc định luật mới trong khi parsePost/laYeuCau/coDauHieuBds mặc định luật cũ: người gọi không truyền luật nhận luật lai**
  Người dùng thấy gì: Một số công cụ đo cũ vẫn đọc tin theo cách pha trộn giữa luật cũ và luật mới. Số đo chúng in ra có thể lệch so với những gì hệ thống thật xử lý, mà không báo lỗi.
  Căn cứ: Không làm mất hay sai dữ liệu trên cổng, chỉ làm số đo nội bộ khó tin, nên sửa sau trong một việc riêng cũng không muộn.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: new-contract

- **phanLuatCua và mucDich của thước không đi theo khoá nhóm và thẻ nhóm của transform**
  Người dùng thấy gì: Bảng chia tin mới theo từng nhóm luật trong báo cáo đo có thể lệch vài tin. Tổng số tin thu lại thêm vẫn đúng, và người dùng cuối không thấy gì khác.
  Căn cứ: Hợp đồng đã thừa nhận trước giới hạn này, chỉ ảnh hưởng bảng phụ trong báo cáo chứ không ảnh hưởng tin đưa vào kho, nên ghi lại và giữ nguyên.
  file: `pipeline/scripts/do-tin-roi-oan.mjs`
  severity: medium
  Đề xuất: known-limits

- **Default luật lệch nhau: parsePost mặc định luật cũ, suyLoai mặc định luật mới, nên thước gọi không truyền luật đo theo luật lai**
  Người dùng thấy gì: Thước so sánh với bản nền có thể bỏ qua các giá viết kiểu «1t920» và cho số lệch mà không cảnh báo. Người dùng cuối không bị ảnh hưởng, nhưng người kiểm chất lượng có thể đọc nhầm kết quả.
  Căn cứ: Không mất hay sai dữ liệu thật, chỉ làm một thước đo nội bộ kém tin cậy, người vận hành tự nhận ra khi so số, nên đưa vào việc riêng.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: new-contract

- **suyLoai mặc định dùng luật MỚI (LUAT_PL43), trái với quy ước «không truyền luật thì giữ hành vi trước PL43» của parsePost/laYeuCau/coDauHieuBds (r5)**
  Người dùng thấy gì: Hai thước đo cũ có thể cho số lệch nhẹ so với bản nền đã ghim vì trộn luật cũ và mới. Tin thật vào kho không bị ảnh hưởng, chỉ số đo nội bộ khó so sánh.
  Căn cứ: Chỉ ảnh hưởng con số đo nội bộ, không làm mất hay sai tin của người dùng, và sửa sau không tốn nhiều.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Mẫu Yêu cầu «động từ tìm + một chữ chen» (S4 r3) kéo tin bán «cần ra …» về Yêu cầu, làm mất tin đang sống (r5)**
  Người dùng thấy gì: Một số tin môi giới rao bán gấp bằng chữ «cần ra» bị coi là người đang đi tìm nhà nên không vào kho. Người dùng sẽ thiếu một ít tin bán thật.
  Căn cứ: Mất tin bán thật nhưng chỉ ở một cách nói hẹp, dữ liệu gốc còn nguyên nên thu lại được khi sửa luật; cần đo riêng độ chính xác trước khi đổi.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 4 (âm tính một mình): rào «không đổi kỳ vọng» của pl43_loai_tin qua khi git diff lỗi (r5)**
  Người dùng thấy gì: Trên máy thiếu lịch sử git, phép kiểm không sửa kỳ vọng test cũ có thể báo xanh dù chưa so thật. Người dùng không thấy ảnh hưởng trực tiếp, chỉ là bằng chứng nghiệm thu yếu hơn vẻ ngoài.
  Căn cứ: Không ảnh hưởng dữ liệu người dùng và chỉ xảy ra ở môi trường lạ; máy chấm chính có đủ lịch sử nên rủi ro thấp.
  file: `_acceptance/config.yaml`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, đếm tự suy): ma trận «80 câu» của AC-3 không ghim kích thước viết trước (r5)**
  Người dùng thấy gì: Nếu ai đó bớt dạng câu trong bộ kiểm, bộ kiểm co lại mà không báo đỏ. Người dùng không bị ảnh hưởng ngay, chỉ là độ phủ kiểm câu tìm có thể giảm âm thầm.
  Căn cứ: Chỉ là độ phủ của bộ kiểm, không làm sai dữ liệu hiện tại, và thêm một dòng ghim con số là sửa được sau với chi phí rất nhỏ.
  file: `pipeline/scripts/s03-thu-lai-tin-roi-oan.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Mặc định luật tách đôi: hàm đọc giữ luật cũ, hàm quyết loại dùng luật mới, nên đường đọc ảnh S03 (KC3) lệch với transform S03 (r4)**
  Người dùng thấy gì: Những bài mà đường chính đã nhận thành tin rao vẫn có thể bị đường đọc ảnh coi là thiếu dấu hiệu rồi đem đi đọc ảnh, tốn công mà vô ích. Câu tìm nhà cũng có thể lọt qua đường này.
  Căn cứ: Hậu quả nhẹ: chỉ gây lệch và tốn xử lý ở một đường phụ, không mất hay lộ dữ liệu, chạy lại là sửa được; sửa sau không đắt nhưng cần đo riêng.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: new-contract

- **Rào «không sửa kỳ vọng cũ» của pl43_loai_tin cho qua lặng lẽ khi git diff lỗi (r4)**
  Người dùng thấy gì: Nếu môi trường kiểm thiếu lịch sử git, bước kiểm xem có ai sửa kỳ vọng cũ sẽ báo đạt dù chưa kiểm được gì.
  Căn cứ: Rủi ro thấp vì CI lấy đủ lịch sử, không ảnh hưởng người dùng cuối; chỉ là lưới an toàn nội bộ, sửa sau rẻ.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: known-limits

- **Hằng YEU_CAU_TRUOC_PL43 không được dùng, mà comment nói là có dùng (r4)**
  Người dùng thấy gì: Không ảnh hưởng người dùng; chỉ có thể làm người đọc mã sau này hiểu lầm.
  Căn cứ: Không có tác động lên dữ liệu hay màn hình nào, dọn lúc nào cũng được nên không đáng mở việc riêng.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: wont-fix

- **suyLoai mặc định dùng luật PL43, còn parsePost, coDauHieuBds và laYeuCau mặc định dùng luật cũ: gọi không truyền luật ra luật lai (r4)**
  Người dùng thấy gì: Hai công cụ đo phụ có thể in số liệu theo một luật lai, ví dụ bài giá «1t920» bị tính là không có giá, nên số đo ở đó không khớp với kho thật.
  Căn cứ: Chỉ làm sai số đo nội bộ, không đổi dữ liệu người dùng thấy và chạy lại là có số đúng; sửa rẻ nhưng cần quyết hướng thống nhất.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Rào «không đổi kỳ vọng» của pl43_loai_tin cho qua im lặng khi git diff lỗi, và bỏ sót dòng trống bị xoá (r4)**
  Người dùng thấy gì: Bước kiểm không ai sửa kỳ vọng cũ có thể báo xanh dù chưa kiểm được, và bỏ sót việc xoá dòng trống.
  Căn cứ: Tác động thấp, không chạm dữ liệu người dùng, và sửa sau rẻ; rủi ro thực tế nhỏ vì lịch sử git luôn đủ trên CI.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 — hàm che trong test tệp mẫu là bản viết tay, không phải hàm che mà lượt --kiem dùng; phép che tên nguồn không được đo (r4)**
  Người dùng thấy gì: Không có phép đo tự động nào xác nhận tên nguồn thật được thay bằng mã trong tệp mẫu đưa lên kho công khai, nên nếu hàm che hỏng thì không ai biết trước.
  Căn cứ: Nếu lỗi thật thì lộ tên nguồn và không rút lại được trên kho công khai, nhưng hiện chỉ là thiếu kiểm chứ chưa có lỗi, và người ký đọc tệp mẫu trước khi đẩy.
  file: `pipeline/scripts/do-tin-roi-oan.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 — ca «PL43-AC-6» đo câu hướng dẫn in sẵn ở đầu tệp, không đo đầu ra AC-6 (r4)**
  Người dùng thấy gì: Một bài kiểm tự động mang tên tiêu chí chất lượng nhưng chỉ kiểm câu hướng dẫn, nên dễ bị tưởng là đã có bằng chứng.
  Căn cứ: Không ảnh hưởng người dùng, chỉ gây nhầm khi đọc hồ sơ; người ký chấm tay nên không mất gì.
  file: `pipeline/scripts/do-tin-roi-oan.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 3 — ca đối chứng «sàn giá bán 300 triệu» ghim một câu đi đường không chạm sàn (r4)**
  Người dùng thấy gì: Quy tắc bài giá dưới 300 triệu không thành tin bán chưa được kiểm trên đúng các ca sát ngưỡng, nên nếu luật mới làm lệch chỗ này thì bài tự động không báo.
  Căn cứ: Nếu lệch thì chỉ vài tin bán giá thấp bị nhận sai, người dùng ít thấy và chạy lại luật là sửa được; thêm ca kiểm sau rẻ.
  file: `pipeline/scripts/s03-thu-lai-tin-roi-oan.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
