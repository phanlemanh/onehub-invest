# Review findings: so-nha-khong-ra-ngoai (vòng 3)

Commit được soát: 14c9ddc800981b02629fa0dd4720a133b9a3f355.

## Trong hợp đồng

- **Số nhà dính liền tên có tiếng đầu hai chữ cái (Lê, Lý, Võ, Hồ, Hà, Vũ, Đỗ, Tô, Bà, Âu) làm mất luôn tiếng đầu của tên đường** — `data-api/src/lib/ten-duong.ts:134` · medium · AC: AC-1
  Đã chạy hàm thật ở HEAD: tenDuong("45Lê Lợi") trả "Lợi"; "45Lý Thường Kiệt" trả "Thường Kiệt"; "45/6Võ Văn Tần" trả "Văn Tần"; "Hẻm 45Hồ Tùng Mậu" trả "Hẻm Tùng Mậu"; "45Hà Huy Tập, Phường 5" trả "Huy Tập, Phường 5"; "45Âu Cơ" trả "Cơ"; "45LÊ LỢI" trả "LỢI"; "45lê lợi" trả "lợi". Trong khi đó "45Thành Thái" và "45nguyễn trãi" đúng, và cả hai đều có trong bảng test. Nguyên nhân: DINH_TEN (dòng 134) đòi một chữ hoa kèm ít nhất hai chữ thường, DINH_THUONG (dòng 171) đòi tiếng dài từ ba chữ cái, nên tiếng hai chữ cái không được tách khỏi số. Sau đó chốt cuối dùng MOT_SO (dòng 180, `[\p{L}\d]*\d[\p{L}\d]*`) nuốt trọn "45Lê" như một mã số và bỏ đi. Đầu ra là một tên đường sai, không trống và không báo gì, đi thẳng ra API và trang tin. Với trang tin đây là hồi quy: streetOf cũ trả đúng "Lê Lợi" cho "45Lê Lợi". Trái AC-1 (tên đường giữ nguyên) và AC-7 (đầu ra giữ đủ các từ chữ của tên). Bản app/src/lib/ten-duong.ts giống từng byte nên cùng lỗi.
- **Phép đo E7 không thấy chữ của tên đường bị mất khi chữ ấy dính với số, nên vẫn in «mất chữ của tên đường: 0»** — `_acceptance/so-nha-khong-ra-ngoai/probes/so-that.mts:152` · medium · AC: AC-7
  Đã đưa các ô "45Lê Lợi" ra "Lợi", "45Lý Thường Kiệt" ra "Thường Kiệt", "45Đỗ Xuân Hợp" ra "Xuân Hợp", "45Bà Triệu" ra "Triệu" qua chính các hàm của probe: matChu trả false, batBien trả null, doLo rỗng, do_() trả mảng lỗi rỗng, tức là PASS. Hai lỗ: (1) tu() ở dòng 125 dùng `(?<![\p{L}\d])\p{L}{2,}` nên bỏ qua mọi tiếng đứng ngay sau chữ số ở đầu vào; (2) batBien ở dòng 152 miễn mọi tiếng dài tối đa ba chữ cái nằm cạnh số, coi là phần của mã số nhà, nên "lê", "lý", "võ" được bỏ qua. Vì vậy điều kiện «số tin vi phạm bằng 0» của AC-7 có thể xanh trên dữ liệu thật dù có tin bị mất tiếng đầu của tên đường, đúng loại lỗi mà phép đo này được viết để bắt.
- **Số nhà, số hẻm đứng trước tên đường «Tháng N», «Tháng Tám» được giữ nguyên và ra ngoài** — `data-api/src/lib/ten-duong.ts:55` · medium · AC: AC-3
  Đã chạy: tenDuong("45 Tháng 8") trả "45 Tháng 8"; "Số 45 Tháng 8" trả "Số 45 Tháng 8"; "Hẻm 45 Tháng 8" trả "Hẻm 45 Tháng 8"; "Hẻm 86 Tháng Tám" trả "Hẻm 86 Tháng Tám"; "45 Tháng 3, Phường 5" giữ số 45. Số ba chữ số thì đúng ("145 Tháng 8" trả "Tháng 8"). Mẫu ở dòng 55 của TEN_CO_SO nhận mọi `\d{1,2}` đứng trước «tháng» là ngày và che đi, không giới hạn 1–31, nên 32–99 chắc chắn không phải ngày vẫn được bảo vệ như một phần tên. AC-2 kể «Tháng N» là một họ tên đường riêng, nên số đứng trước nó là số nhà hoặc số hẻm; trái AC-1 và AC-3. Với trang tin đây là hồi quy cho ô "45 Tháng 8": streetOf cũ trả "Tháng 8". Bộ dò của probes/so-that.mts mù cùng chỗ: soLaTen (dòng 39) chấp nhận mọi số một, hai chữ số trước «tháng», và nhánh hẻm loại trừ `\d{1,2} tháng`, nên doLo trả rỗng cho "45 Tháng 8" và "Hẻm 45 Tháng 8"; E7 không đếm các tin này là còn lộ.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Đổi ý nghĩa trường công khai `streetName` nhưng không tăng API_VERSION, không ghi nhật ký thay đổi**
  Người dùng thấy gì: Đối tác dùng API có thể thấy tên đường đổi nội dung hoặc thành trống mà số phiên bản và trang lịch sử thay đổi không báo gì.
  Căn cứ: Không lộ thêm dữ liệu và sửa sau rẻ, nhưng phải ghi phiên bản và lịch sử thay đổi trước khi bản mới được phát hành hay đồng bộ ra kho công khai.
  file: `data-api/src/routes/listings.ts`
  severity: medium
  Đề xuất: known-limits

- **`paths` của E6 và E7 thiếu chính tệp đo, nên sửa phép đo không làm bằng chứng cũ đi**
  Người dùng thấy gì: Người dùng không thấy gì khác; rủi ro là về sau ai đó sửa phép đo mà kết quả cũ vẫn được coi là còn hiệu lực.
  Căn cứ: Không đụng tới dữ liệu người dùng thấy, chỉ ảnh hưởng độ tin của lần kiểm sau và bổ sung rất rẻ.
  file: `_acceptance/so-nha-khong-ra-ngoai/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert «chuỗi có mặt» thay cho quan hệ): loiCuaO của bộ sinh chấm đúng cho đầu ra còn mẩu số nhà**
  Người dùng thấy gì: Hiện người dùng không gặp gì; nếu sau này một thay đổi để sót mẩu số nhà thì bài kiểm quét rộng có thể không báo.
  Căn cứ: Chưa lộ dữ liệu nào, các bảng so đúng từng ô vẫn chặn được một phần, và siết bài kiểm sau này rẻ.
  file: `data-api/test/sinh-o-dia-chi.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assert âm tính không đối chứng dương): ba phép dò của E7 (trái bất biến, mất phường/quận, bỏ số của tên) không được chứng là biết đỏ**
  Người dùng thấy gì: Người dùng không thấy gì ngay; rủi ro là nếu một trong ba phép đếm trên dữ liệu thật bị hỏng thì kết quả vẫn báo đạt.
  Căn cứ: Chưa có dấu hiệu phép đếm nào hỏng, không lộ dữ liệu, và thêm đối chứng sau này rẻ.
  file: `_acceptance/so-nha-khong-ra-ngoai/probes/so-that.mts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp mà số assert không bằng số phần tử): bộ sinh chỉ đòi ≥ 90.000 trong khi ma trận có 111.468 ô**
  Người dùng thấy gì: Người dùng không gặp gì; chỉ là bài kiểm có thể lặng lẽ chạy ít trường hợp hơn mà không báo.
  Căn cứ: Hậu quả rất nhẹ, không liên quan dữ liệu người dùng và chỉ xảy ra khi có người chủ động thu hẹp bộ kiểm.
  file: `data-api/test/ten-duong.test.ts`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (assert âm tính không đối chứng dương): phép «khoá khác không đổi» của E4 so bản mới với chính bản mới**
  Người dùng thấy gì: Nếu thay đổi này vô tình làm hỏng thông tin khác của tin trả qua API, riêng bài kiểm này sẽ không phát hiện.
  Căn cứ: Hồ sơ đã khai giới hạn này và còn dựa vào bộ kiểm sẵn có; chưa thấy thông tin nào khác bị đổi.
  file: `data-api/test/ten-duong-route.test.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
