## Trong hợp đồng

- **Hình dạng 3 (quan hệ giữa các giá trị): dem-cap xét «chỉ khác giá» ở mức cả nhóm, không theo cặp, nên cặp còn sót bị che khi nhóm có một tin thứ ba khác trường** — `_acceptance/doi-gia-cung-can/probes/gt6-db.mjs:375` · high · AC: AC-8
  AC-8 và E8 hứa số CẶP tin chỉ khác giá về 0. Dòng 375-376 tính `khac` trên hợp giá trị của CẢ nhóm (`new Set(ds.flatMap((x) => x[f])).size > 1`); khác một trường thì cả nhóm vào `con_lai` rồi `continue`, không cộng `gop_duoc`. Đã chạy thử nhóm ba tin cùng người, cùng mã S1.06: (3,2 tỷ, 69 m2), (3,0 tỷ, 69 m2), (3,1 tỷ, 75 m2), chưa gộp gì. Công thức này ra khac=[dt], gop_duoc=0, trong khi gomDoiGia phải gộp hai tin 69 m2. Nếu mã không gộp cặp ấy thì `dem-cap --kiem` vẫn in «đạt: 0 cặp chỉ khác giá», còn kiem-gop cũng không bắt được. Trên bản chép 20/12, 377 trong 680 nhóm nằm ở phần không đếm này (680 trừ 303). Số nền cũng bị đếm thiếu. Dòng 377 còn xếp nhóm cùng giá, đủ điều kiện gộp vào «còn lại» mà không báo đỏ.
- **Hình dạng 3 (chỉ kiểm «khác null» trong khi lời hứa là quan hệ): price_perm2 và «diện tích của bài mới nhất có ghi» ở AC-4** — `pipeline/scripts/lich-su-gia.test.mjs:40` · medium · AC: AC-4
  AC-4 hứa price_perm2 tính lại từ giá và diện tích, và diện tích là của bài MỚI NHẤT có ghi, cả khi GT6 tắt. Ô diện tích chỉ có `assert.notEqual(r.pricePerm2, null)`; giá trị price_perm2 chỉ được so ở một ca A→B với GT6 bật, dù evals E4 ghi bốn ô giá đều so «giá và price_perm2». Mọi chuỗi bài trong tệp có tối đa một giá trị diện tích, nên không phân biệt được mới nhất với cũ nhất. Đã thử trên bản sao tạm: đổi areaM2 thành bài ĐẦU TIÊN có diện tích, đồng thời cho pricePerm2 trả hằng số 1 khi GT6 tắt. Kết quả vẫn 24 pass, 0 fail. Itest và các probe không kiểm price_perm2.
- **Hình dạng 3 (đọc giá trị nhưng không so quan hệ A→B, B→A): dem-ls của E5** — `_acceptance/doi-gia-cung-can/probes/gt6-db.mjs:320` · medium · AC: AC-5
  AC-5 hứa đúng hai dòng A→B và B→A. Câu SQL ở dòng 302 lấy `previous_value`, `new_value`, nhưng khối kiểm (dòng 316-323) chỉ so số dòng, khoá bài `l.k === x.id` và `modification_timestamp`; hai cột giá không được assert ở đâu trong lệnh này. Bản mã ghi đảo previous và next, hay ghi cùng một giá cho cả hai cột, vẫn qua E5. E9 cũng chỉ đếm số dòng. Hai giá trị này hiện chỉ được so trong pipeline/tests/doi-gia-transform.itest.mjs, không phải ở phép đo khai cho AC-5.
- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): khối history_transactional trong mappings.yaml chỉ có chính test này đọc** — `pipeline/scripts/doi-gia-reso.test.mjs:41` · low · AC: AC-10
  AC-10 nói «chạy bộ kiểm từ vựng của kho». `loadRegister` (vocab-core.mjs) chỉ đọc `enums`, `enums_lint_allow`, `canonical.fields`, `nguon_khong_hien_thi`; không đọc khối `history_transactional` và không đọc khoá `dd` của trường. Test ở dòng 41 lọc `if (khoi === "canonical")`, tức bỏ qua trường thứ tư. Phần còn lại, kể cả hai chiều đỏ, đi qua hàm `loiKhai` viết ngay trong tệp test, so YAML với danh sách BON_TRUONG gõ tay cùng tệp. Bộ kiểm của kho không đỏ khi đổi tên chuẩn. Tên DD cũng không được đối chiếu với bản trích DD 2.1, khác với KTT-AC-8 trong kho-thuoc-tinh-du-an.test.mjs.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lùi 176 rồi áp lại và bật GT6 thì mọi dòng price_change bị ghi trùng**
  Người dùng thấy gì: Nếu đã lùi tính năng rồi áp lại và bật, lịch sử đổi giá của các tin sẽ bị ghi trùng, mỗi lần đổi giá hiện thành hai dòng.
  Căn cứ: Chỉ xảy ra khi lùi rồi áp lại, một việc hiếm do người vận hành chủ động làm, và dòng trùng dọn được bằng tay.
  file: `db/migrations/lui/176_doi_gia_cung_can.sql`
  severity: medium
  Đề xuất: known-limits

- **E8 đo diện tích và giá do lich-su-gia.mjs dựng, nhưng paths không khai tệp đó nên bằng chứng AC-8 không thành cũ khi tệp đổi**
  Người dùng thấy gì: Khi sửa luật chọn diện tích, bằng chứng đã ký có thể vẫn được coi là còn hiệu lực dù chưa đo lại. Người dùng cuối không thấy ngay, nhưng lỗi có thể lọt qua mà không ai biết.
  Căn cứ: Không làm sai dữ liệu người dùng, chỉ làm lưới kiểm lỏng hơn, và sửa danh sách tệp khai rất rẻ khi làm sau.
  file: `_acceptance/doi-gia-cung-can/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **doi-gia-transform.itest.mjs không được eval, suite hay script nào gọi**
  Người dùng thấy gì: Hai ca kiểm về đổi mã tin và công tắc không được chạy tự động, nên nếu mã hỏng ở đó sẽ không có cảnh báo.
  Căn cứ: Không ảnh hưởng dữ liệu hiện tại, chỉ mất một lớp canh tự động, và nối test vào sau rất rẻ.
  file: `pipeline/tests/doi-gia-transform.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **lopMa coi mã TOÀ «S1.06», «S2.03», «S106» là mã căn đầy đủ, nên GT6 gộp hai căn khác tầng của cùng một toà thành một tin và ghi đổi giá giả**
  Người dùng thấy gì: Hai căn khác tầng của cùng một toà do một môi giới rao có thể bị gộp thành một tin. Khi đó mất một tin và hiện nhầm là giảm giá.
  Căn cứ: Hậu quả nặng vì làm mất tin thật và tạo tín hiệu giảm giá không có thật, nhưng chỉ xảy ra khi bật công tắc, nên cần việc riêng sửa cách nhận mã toà trước khi bật.
  file: `pipeline/lib/gom-tin-ma.mjs`
  severity: high
  Đề xuất: new-contract

- **Bài mới nhất chỉ ghi giá/m² thì tin giữ giá cũ, và giá/m² mới bị ghi đè bằng số tính từ giá cũ**
  Người dùng thấy gì: Khi bài mới nhất chỉ ghi giá theo m², tin vẫn hiện giá cũ và lần giảm giá bị bỏ sót.
  Căn cứ: Làm người xem thấy giá lỗi thời ở một số tin, nhưng không mất dữ liệu gốc và chỉ ảnh hưởng ca bài ghi kiểu giá/m².
  file: `pipeline/lib/lich-su-gia.mjs`
  severity: medium
  Đề xuất: new-contract

- **Bật gom hai tầng (kể cả GT6 tắt) thì giá/m² ghi trong bài bị thay bằng giá tổng chia diện tích**
  Người dùng thấy gì: Giá theo m² do môi giới ghi trong bài có thể bị thay bằng số tính lại, chênh vài phần trăm.
  Căn cứ: Sai lệch nhỏ, không mất tin, và số gốc vẫn còn trong chữ bài.
  file: `pipeline/lib/lich-su-gia.mjs`
  severity: medium
  Đề xuất: known-limits

- **Biến phiên tắt trigger 059 cho cả giao dịch: price_vnd đổi ngoài chuỗi bài thì mất lịch sử, không cảnh báo**
  Người dùng thấy gì: Một số lần giá đổi do cách đọc chữ thay đổi sẽ không được ghi vào lịch sử giá nữa.
  Căn cứ: Mất một ít dòng lịch sử ở ca hiếm, không phải giá đang hiển thị, và không có cách khôi phục sau nhưng ảnh hưởng nhỏ.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Tin mới nhiều giá: dòng new_listing mang giá bài MỚI NHẤT tại first_seen, mâu thuẫn với chuỗi price_change**
  Người dùng thấy gì: Lịch sử giá của tin mới có nhiều giá có thể đọc như rao lần đầu bằng giá sau, rồi mới đổi giá, gây khó hiểu.
  Căn cứ: Chỉ làm dòng đầu của lịch sử hiển thị lệch ở tin mới có nhiều bài, số liệu giá hiện hành vẫn đúng.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **ON CONFLICT DO NOTHING giữ dòng lịch sử sai khi chuỗi giá của bài đã có khoá thay đổi**
  Người dùng thấy gì: Nếu một bài cũ được nạp muộn, lịch sử giá có thể giữ một dòng đổi giá không còn đúng.
  Căn cứ: Hiếm gặp, chỉ lệch lịch sử chứ không đổi giá hiện hành, và không có cảnh báo nên khó phát hiện.
  file: `pipeline/lib/lich-su-gia.mjs`
  severity: medium
  Đề xuất: known-limits

- **Lùi 176 rồi áp lại và bật GT6 sẽ nhân đôi mọi dòng lịch sử giá theo bài**
  Người dùng thấy gì: Lùi rồi áp lại tính năng làm lịch sử đổi giá bị ghi trùng sau lần bật kế tiếp.
  Căn cứ: Chỉ xảy ra khi lùi rồi áp lại, hiếm, và dọn được bằng tay.
  file: `db/migrations/lui/176_doi_gia_cung_can.sql`
  severity: low
  Đề xuất: known-limits

- **Tắt gom-tin:doi-gia sau khi đã bật để lại ba cột tín hiệu cũ, lệch với price_vnd**
  Người dùng thấy gì: Nếu bật rồi tắt tính năng, một số tin vẫn mang dấu tăng hay giảm giá cũ không còn khớp với giá hiện tại.
  Căn cứ: Chỉ xảy ra khi tắt tính năng sau khi đã bật, và hiện chưa có chỗ nào trên cổng dùng tín hiệu này.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (đẳng thức luôn đúng thay cho quan hệ cần đo): kiem-gop không bắt được gộp quá tay**
  Người dùng thấy gì: Phép kiểm trên dữ liệu thật không phát hiện được trường hợp mã gộp nhầm các tin khác diện tích, nên vẫn báo đạt.
  Căn cứ: Lưới kiểm lỏng có thể để lọt gộp sai, nhưng chỉ là thiếu một lớp bảo vệ chứ chưa thấy sai thật, và thêm phép so khá rẻ.
  file: `_acceptance/doi-gia-cung-can/probes/gt6-db.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 4 (âm tính một mình): «tin gộp mất diện tích = 0» không có đối chứng dương**
  Người dùng thấy gì: Phép đếm tin gộp mất diện tích có thể hỏng mà vẫn báo 0, nên con số này tin được ít hơn vẻ ngoài.
  Căn cứ: Chỉ làm một con số kiểm kém chắc chắn hơn, không ảnh hưởng người dùng, và đã có kiểm đơn vị riêng cho việc chọn diện tích.
  file: `_acceptance/doi-gia-cung-can/probes/gt6-db.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, thiếu ô): ma trận lớp mã của AC-2 thiếu lớp ma-tin**
  Người dùng thấy gì: Tin có mã dạng mã tin chưa có ca kiểm riêng cho việc gộp khi đổi giá.
  Căn cứ: Lớp này rất ít tin (khoảng 20) và hợp đồng không yêu cầu, nên rủi ro nhỏ.
  file: `pipeline/scripts/gom-tin-doi-gia.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): ca «tin không mã đầy đủ giữ nguyên object GT5» xanh cả khi mất tin**
  Người dùng thấy gì: Một ca kiểm có thể vẫn xanh khi mã làm rơi tin, nhưng ca khác trong cùng bộ đã bắt được lỗi đó.
  Căn cứ: Đã có lớp kiểm khác che, nên sửa thêm không đáng chi phí.
  file: `pipeline/scripts/gom-tin-doi-gia.test.mjs`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 10/19 lỗi rơi vào file không bộ đo nào phủ (_acceptance/doi-gia-cung-can/evals.yaml, pipeline/tests/doi-gia-transform.itest.mjs, _acceptance/doi-gia-cung-can/probes/gt6-db.mjs, pipeline/scripts/lich-su-gia.test.mjs, pipeline/scripts/doi-gia-reso.test.mjs, pipeline/scripts/gom-tin-doi-gia.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
