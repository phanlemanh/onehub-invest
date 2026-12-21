## Trong hợp đồng

- **Nhánh toà + trục không đòi mọi bài ghi tầng, khác luật vừa siết cho mã tên toà và khác vế «thiếu tầng ra hai tin» của AC-3** — `pipeline/lib/gom-tin-hai-tang.mjs:186` · medium · AC: AC-3
  `theoTang = !coDu && (lop.has("toa-truc") || (lop.has("toa-hoac-can") && moiBaiCoTang)) && !tang.xung && tang.v != null`. `moiBaiCoTang` chỉ áp cho `toa-hoac-can`. Khoá tầng hai của GT5 không chứa tầng, nên một tin GT5 cùng giá có thể gồm một bài ghi tầng 12 và một bài không ghi tầng. `motGiaTri` bỏ qua giá trị vắng nên coi cả tin là tầng 12. Đã chạy `gomDoiGia` với tin một mã S2xx13 giá 3,0 tỷ (hai bài: tầng 12 và không tầng) và tin hai S2xx13 giá 2,9 tỷ tầng 12: kết quả là 1 tin. Bài thiếu tầng có thể là căn khác cùng trục, đúng ca mà thiết kế §2.2 và Hỏi-2 muốn tránh («trục cộng diện tích giống nhau ở mọi tầng»). Hậu quả là mất một tin và có thể ghi `price_change` giả. Mã vừa có trục vừa có tên toà (S1.06 kèm S1xx13) cũng lọt qua nhánh trục mà không cần mọi bài ghi tầng. Test AC-3 chỉ thử tin một bài. `dem-cap` trong gt6-db.mjs chép lại đúng điều kiện này nên E8 không phát hiện được.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lùi 176 rồi áp lại và bật GT6 thì lịch sử giá theo bài bị nhân đôi**
  Người dùng thấy gì: Nếu có người gỡ tính năng rồi cài lại và bật, mỗi lần đổi giá của một căn sẽ hiện hai dòng trong lịch sử giá, làm số lần đổi giá bị đếm dư.
  Căn cứ: Chỉ xảy ra khi gỡ rồi cài lại, một thao tác hiếm và do người vận hành chủ động; dữ liệu giá hiện hành vẫn đúng và dòng thừa dọn được về sau.
  file: `db/migrations/lui/176_doi_gia_cung_can.sql`
  severity: medium
  Đề xuất: known-limits

- **Tắt `gom-tin:doi-gia` sau khi đã bật để lại ba cột tín hiệu cũ, lệch với `price_vnd`**
  Người dùng thấy gì: Sau khi bật rồi tắt tính năng, một số tin còn hiện nhãn tăng hay giảm giá cũ không khớp giá đang hiện.
  Căn cứ: Chỉ gặp khi bật rồi tắt lại, các cột này chưa lên cổng người dùng, và chạy lại với tính năng bật sẽ làm đúng lại.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: known-limits

- **Tệp itest chạm DB mới không được nối vào `_acceptance/config.yaml` hay eval nào, trái nếp của kho**
  Người dùng thấy gì: Một bài kiểm tra về đổi giá không được chạy tự động, nên nếu sau này hỏng thì không ai biết.
  Căn cứ: Không ảnh hưởng người dùng ngay; các phép đo chính của hồ sơ vẫn chạy, chỉ mất một lớp bảo vệ hồi quy.
  file: `pipeline/tests/doi-gia-transform.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hồ sơ tự ghi config.yaml là tệp bảo vệ, không sửa, nhưng cùng diff lại thêm khoá vào đó**
  Người dùng thấy gì: Hồ sơ nghiệm thu tự ghi một điều rồi làm khác, gây khó hiểu cho người đọc sau.
  Căn cứ: Chỉ là lệch lời ghi trong tài liệu, không đổi dữ liệu hay hành vi nào của người dùng, sửa chữ rất rẻ.
  file: `_acceptance/doi-gia-cung-can/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Bài mới nhất chỉ ghi giá/m² bị gộp vào tin cũ rồi giá mới mất hẳn: tin giữ giá cũ, giá/m² tính lại từ giá cũ, không có dòng lịch sử**
  Người dùng thấy gì: Khi người bán đăng lại chỉ ghi giá theo mét vuông và thấp hơn, tin vẫn hiện giá cũ và lần giảm giá đó biến mất.
  Căn cứ: Làm mất một tín hiệu giảm giá thật nhưng chỉ ở dạng bài hẹp; sửa cần quy tắc quy đổi giá mới nên nên làm thành việc riêng.
  file: `pipeline/lib/lich-su-gia.mjs`
  severity: medium
  Đề xuất: new-contract

- **doi-gia-transform.itest.mjs hỏng sau luật mới của AC-2 (S1.06 không tầng không còn là mã căn đầy đủ), và không lệnh nào chạy nó nên hỏng mà không ai thấy**
  Người dùng thấy gì: Một bài kiểm tra phụ về đổi giá đã lỗi thời và sẽ báo đỏ nếu có ai chạy.
  Căn cứ: Không ảnh hưởng người dùng; hành vi thật vẫn được các phép đo chính phủ, chỉ cần sửa mẫu bài khi có dịp.
  file: `pipeline/tests/doi-gia-transform.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **ON CONFLICT DO NOTHING giữ dòng lịch sử sai khi chuỗi giá của bài đã có khoá thay đổi (bài nạp muộn hoặc bộ đọc giá đổi)**
  Người dùng thấy gì: Khi một bài cũ vào kho muộn, lịch sử giá của căn có thể ghi giá trước đó sai ở một dòng.
  Căn cứ: Chỉ gặp khi bài đến muộn xen giữa chuỗi, hiếm, và sai lệch nằm ở dòng lịch sử chứ giá hiện hành vẫn đúng.
  file: `pipeline/lib/lich-su-gia.mjs`
  severity: medium
  Đề xuất: known-limits

- **Lùi 176 rồi áp lại và bật GT6 sẽ ghi trùng mọi dòng price_change theo bài**
  Người dùng thấy gì: Gỡ rồi cài lại tính năng làm mỗi lần đổi giá hiện hai dòng, số lần đổi giá bị đếm dư.
  Căn cứ: Chỉ xảy ra khi gỡ rồi cài lại, thao tác hiếm; giá hiện hành không sai và dòng thừa dọn được.
  file: `db/migrations/lui/176_doi_gia_cung_can.sql`
  severity: medium
  Đề xuất: known-limits

- **Tắt gom-tin:doi-gia sau khi đã bật: ba cột tín hiệu đứng ở giá trị cũ và trigger 059 ghi dòng đổi giá giả**
  Người dùng thấy gì: Nếu bật rồi tắt tính năng, một số tin có thể hiện thêm một lần đổi giá không có thật trong lịch sử.
  Căn cứ: Chỉ gặp khi bật rồi tắt lại, tính năng chưa lên cổng người dùng; lịch sử giả là dữ liệu ít, dễ nhận ra.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Tin mới tạo từ nhiều bài khác giá: dòng new_listing ghi giá bài MỚI NHẤT tại thời điểm bài ĐẦU, mâu thuẫn với dòng price_change**
  Người dùng thấy gì: Với tin mới gộp từ nhiều bài khác giá, lịch sử ghi giá rao đầu bằng giá mới nhất nên đọc lên thấy lệch.
  Căn cứ: Chỉ làm lịch sử khó đọc ở dòng đầu, giá gốc đúng vẫn nằm ở cột giá ban đầu, và chưa hiện ra cổng người dùng.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay lệch khuôn bên đọc): bài mồi «S1.06» của doi-gia-transform.itest.mjs không còn tới nhánh gộp GT6, ba ca mong một tin sẽ đỏ**
  Người dùng thấy gì: Một bài kiểm tra phụ dùng mẫu bài cũ nên sẽ báo đỏ nếu được chạy.
  Căn cứ: Không ảnh hưởng người dùng; chỉ mất một lớp kiểm hồi quy và sửa mẫu bài là xong.
  file: `pipeline/tests/doi-gia-transform.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (đẳng thức luôn đúng thay cho quan hệ cần đo): kiem-gop của E8 không bắt được gộp quá tay**
  Người dùng thấy gì: Bộ kiểm trên dữ liệu thật không phát hiện được nếu hai căn khác nhau bị gộp nhầm thành một tin.
  Căn cứ: Là điểm yếu của phép đo chứ không phải lỗi đã thấy trên dữ liệu; các phép đo khác trong hồ sơ vẫn chặn phần lớn ca gộp nhầm.
  file: `_acceptance/doi-gia-cung-can/probes/gt6-db.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «tin gộp mất diện tích = 0» của E8 không có đối chứng dương**
  Người dùng thấy gì: Phép kiểm tin gộp không mất diện tích có thể báo đạt dù phép đếm bị hỏng.
  Căn cứ: Chỉ là độ chắc của phép đo, không làm sai dữ liệu người dùng, và diện tích đã được kiểm ở ô riêng của AC-4.
  file: `_acceptance/doi-gia-cung-can/probes/gt6-db.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): `treo --chuoi` của E7 xếp tin mất đường nối vào «rời kho» rồi báo đạt, không có chiều đỏ**
  Người dùng thấy gì: Khi tắt tính năng, một mã tin cũ có thể mất liên kết sang tin mới mà bộ kiểm vẫn báo đạt.
  Căn cứ: Chỉ là chỗ phép đo lỏng ở ca hiếm; chưa thấy mất liên kết thật và có thể siết phép đo sau.
  file: `_acceptance/doi-gia-cung-can/probes/duong-noi-luat.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên phủ đủ ô nhưng chỉ có một điểm): price_perm2 chỉ được so ở một trong bốn ô giá hiện hành**
  Người dùng thấy gì: Bài kiểm chỉ so giá theo mét vuông ở một trường hợp, dù lời khai nói phủ cả bốn.
  Căn cứ: Giá theo m² tính thẳng từ giá hiện hành nên rủi ro sai thấp, và thêm so sánh vào bài test rất rẻ về sau.
  file: `pipeline/scripts/lich-su-gia.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 8/16 lỗi rơi vào file không bộ đo nào phủ (pipeline/tests/doi-gia-transform.itest.mjs, _acceptance/doi-gia-cung-can/evals.yaml, _acceptance/doi-gia-cung-can/probes/gt6-db.mjs, _acceptance/doi-gia-cung-can/probes/duong-noi-luat.mjs, pipeline/scripts/lich-su-gia.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
