## Trong hợp đồng

- **ghiLichSuGia dùng ON CONFLICT DO NOTHING và không đối soát, nên giữ dòng lịch sử cũ khi chuỗi giá đổi** — `pipeline/lib/lich-su-gia.mjs:66` · medium · AC: AC-9
  Chuỗi `lichSu` dựng lại từ mọi bài ở mỗi lượt, nhưng bộ ghi chỉ thêm dòng: dòng có cùng (tin, trường, bài) giữ nguyên, dòng không còn trong chuỗi cũng không bị gỡ. `.claude/rules/migrations.md` đã nêu đúng bẫy này cho rollup («ON CONFLICT DO NOTHING giữ số cũ»). Đã chạy dungGiaTin: lượt 1 có A(32, ngày 1) và B(30, ngày 5) cho dòng khoá b là 32→30. Bài C(30, ngày 3) nạp muộn thì chuỗi đúng chỉ còn dòng khoá c là 32→30, nhưng DB có cả c lẫn b: hai dòng price_change cho một lần đổi giá. Nếu C = 31 thì dòng b phải là 31→30 nhưng DB vẫn giữ 32→30, lệch với previous_list_price = 31 trên tin. Bộ đọc giá đổi cũng gây cùng lỗi. Điều này phá bất biến AC-9 «số dòng price_change bằng đúng số lần giá đổi», và unit_data_level (087) đếm số dòng giá để lên B5. Các phép đo hiện chỉ thử bài đến theo thứ tự thời gian. Mục này đã ghi ở review-findings.md nhưng mã tại HEAD chưa đổi.
- **Tắt gom-tin:doi-gia sau khi đã bật để lại ba cột tín hiệu cũ, trái thiết kế «Tắt: đầu ra từng byte như GT5»** — `pipeline/transform-zalo.mjs:1269` · low · AC: AC-1
  Khi GT6 tắt, hàng ghi không mang `original_list_price`, `previous_list_price`, `price_change_timestamp`. writeOffers chỉ SET các cột có trong hàng, nên tin từng được gộp giữ tín hiệu của lượt bật dù thành phần bài và price_vnd đã về khoá GT5. View `sale_offers` vẫn đưa ra ba cột ấy, và mappings.yaml định nghĩa tăng hay giảm bằng cách so price_vnd với previous_list_price, nên tín hiệu có thể sai. Cùng lượt tắt đó, trigger 059 không còn bị biến phiên chặn: tin giữ offer_id mà price_vnd đổi do tách tin sẽ sinh một dòng price_change không ứng với lần đổi giá thật nào. Thiết kế §2.5 coi công tắc là đường lùi khi lịch sử giá sai, nên đường lùi này chưa sạch. E1 chỉ đo ca chưa từng nạp lúc bật; E7 có bật rồi tắt nhưng chỉ so thành phần tin, không so ba cột hay lịch sử. Mục này đã ghi ở review-findings.md nhưng mã tại HEAD chưa đổi.
- **Bài mới nhất chỉ ghi giá/m² bị gộp vào tin cũ rồi giá mới mất: tin giữ giá cũ, giá/m² tính lại từ giá cũ, không có dòng lịch sử** — `pipeline/lib/lich-su-gia.mjs:31` · medium · AC: AC-4
  Khi GT6 bật, `priceVnd` lấy bài mới nhất CÓ giá đồng, và `pricePerm2` luôn tính lại từ giá ấy (dòng 31-33). Bước gộp `gomDoiGia` lại không xét kiểu giá. Đã chạy: bài 1 «Bán căn S1.0612 2pn 69m2 giá 3,2 tỷ», bài 2 đăng sau «… 69m2 giá 40tr/m2» (tương đương 2,76 tỷ). Kết quả là một tin, price_vnd = 3.200.000.000, price_perm2 = 46.376.812, chuỗi lịch sử rỗng. Giá rao mới nhất (40tr/m2) bị bỏ, không log. Khi GT6 tắt, bài 2 là tin riêng mang đúng giá/m² của nó. Vì vậy bật GT6 làm mất một lần giảm giá thật. Đã có trong review-findings.md (đề xuất new-contract), mã HEAD chưa sửa.
- **ON CONFLICT DO NOTHING giữ dòng lịch sử sai khi bài tới muộn chen vào giữa chuỗi, hoặc bộ đọc giá đổi** — `pipeline/lib/lich-su-gia.mjs:67` · medium · AC: AC-9
  Chuỗi lịch sử dựng lại từ mọi bài ở mỗi lượt, nhưng dòng đã có khoá (tin, trường, bài) thì không được cập nhật hay rút. Đã chạy `dungGiaTin`: lượt 1 có a=3,2 và b=3,0, sinh dòng `b: 3,2→3,0`. Sau đó bài c (giá 3,1, posted_at nằm giữa) vào kho muộn, chuỗi đúng thành `c: 3,2→3,1` và `b: 3,1→3,0`. Bảng thì giữ `b: 3,2→3,0`, nên previous_value sai và lệch với previous_list_price của tin. Nếu c cũng có giá 3,0 thì chuỗi đúng chỉ còn `c: 3,2→3,0`, nhưng dòng cũ của b vẫn nằm lại, thành hai dòng cho một lần đổi giá. Trái AC-9 (số dòng price_change bằng số lần giá đổi). Bộ ghi chỉ in số dòng thêm nên lệch này không lộ ra. Đã khai trong so-gioi-han.tsv (may-6).
- **Tắt gom-tin:doi-gia sau khi đã bật: ba cột tín hiệu đứng ở giá trị cũ và trigger 059 ghi price_change giả** — `pipeline/transform-zalo.mjs:1270` · medium · AC: AC-1
  Khi `doiGiaBat` là false, hàng ghi không mang ba khoá original_list_price, previous_list_price, price_change_timestamp. `writeOffers` chỉ SET các cột có trong hàng, nên tin từng được gộp giữ tín hiệu cũ dù price_vnd đã đổi. Cùng lượt đó tin gộp tách lại thành các tin GT5. Tin thừa kế offer_id có thể mang giá của cụm bài cũ (ví dụ B→A). Biến phiên `onehub.gia_tu_bai` không được đặt (dòng 1371), nên trigger history_doi_gia ghi một dòng price_change với modification_timestamp là giờ nạp. Đây là lần đổi giá không có thật do gạt công tắc, và dòng này nằm lại cả khi bật lại. Đã khai trong so-gioi-han.tsv (may-2, may-8).

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **doi-gia-transform.itest.mjs lệch luật gộp hiện tại và không lệnh nào chạy nó**
    Người dùng thấy gì: Một bộ kiểm tự động cho việc gộp tin đổi giá đã cũ và không được chạy, nên nó không canh được lỗi nào về sau. Người dùng chưa thấy gì khác.
    Căn cứ: Không đụng dữ liệu người dùng, nhưng để lâu thì lớp bảo vệ bị thiếu mà không ai biết; sửa rẻ nên ghi lại làm sau.
    file: `pipeline/tests/doi-gia-transform.itest.mjs`
    severity: medium
    Đề xuất: known-limits

- **Lùi 176 rồi áp lại và bật GT6 sẽ nhân đôi mọi dòng price_change theo bài**
    Người dùng thấy gì: Nếu gỡ tính năng rồi cài lại và bật lên, mỗi lần đổi giá trong lịch sử của tin có thể hiện hai lần.
    Căn cứ: Chỉ xảy ra khi người vận hành chủ động gỡ rồi cài lại, hiếm và đã được dặn trong hồ sơ áp; ghi nhận là hạn chế.
    file: `db/migrations/lui/176_doi_gia_cung_can.sql`
    severity: medium
    Đề xuất: known-limits

- **doi-gia-transform.itest.mjs dùng bài mồi «S1.06» không ghi tầng nên không còn tới nhánh gộp GT6; các ca mong một tin sẽ đỏ**
    Người dùng thấy gì: Một bộ kiểm tự động dùng ví dụ đã lỗi thời và không được chạy, nên không canh được việc gộp tin đổi giá. Người dùng chưa thấy gì khác.
    Căn cứ: Không ảnh hưởng dữ liệu hiện có, sửa rẻ; ghi lại để làm sau thay vì mở việc riêng.
    file: `pipeline/tests/doi-gia-transform.itest.mjs`
    severity: medium
    Đề xuất: known-limits

- **Tin mới tạo từ nhiều bài khác giá: dòng new_listing ghi giá MỚI NHẤT tại thời điểm bài ĐẦU**
    Người dùng thấy gì: Với tin mới gom từ nhiều bài khác giá, lịch sử ghi giá ban đầu bằng giá mới nhất, nên người xem lịch sử thấy giá rao đầu không đúng.
    Căn cứ: Giá hiện tại và giá gốc trên tin vẫn đúng, không mất dữ liệu gốc; chỉ một dòng lịch sử hiển thị lệch.
    file: `pipeline/transform-zalo.mjs`
    severity: low
    Đề xuất: known-limits

- **GT6 tắt vẫn đổi price_perm2 so với đường GT5 ở tin ghi cả giá đồng lẫn giá/m², và E1 không so cột này**
    Người dùng thấy gì: Một số tin ghi cả giá tổng lẫn giá mỗi mét vuông sẽ hiện giá mỗi mét vuông do máy tính lại, khác con số người rao viết, kể cả khi tính năng đổi giá đang tắt.
    Căn cứ: Con số tính lại thường lệch nhẹ và khớp với giá tổng, không mất bài gốc; rủi ro chính là khi giá tổng đọc nhầm, nên cần người ký biết.
    file: `pipeline/lib/lich-su-gia.mjs`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «thừa kế đa số: 0 vi phạm» của E7 không có đối chứng dương, và đã bỏ in mẫu số**
    Người dùng thấy gì: Phép kiểm việc tin gộp giữ đúng mã tin cũ có thể báo đạt dù không xét trường hợp nào. Nếu có sai, đường dẫn cũ tới tin có thể trỏ nhầm mà không ai biết.
    Căn cứ: Chưa thấy bằng chứng sản phẩm sai, đây là lỗ hổng của phép đo; ghi nhận hạn chế, sửa sau được.
    file: `_acceptance/doi-gia-cung-can/probes/gt6-db.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «tin gộp mất diện tích = 0» của E8 không có đối chứng dương**
    Người dùng thấy gì: Phép kiểm tin gộp không bị mất diện tích có thể luôn báo không lỗi ngay cả khi phép đếm hỏng.
    Căn cứ: Việc lấy diện tích đã có ca kiểm riêng ở mức dựng tin; đây chỉ là lỗ hổng của phép đo trên dữ liệu thật, rủi ro thấp.
    file: `_acceptance/doi-gia-cung-can/probes/gt6-db.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 3 (đẳng thức luôn đúng thay cho quan hệ cần đo): kiem-gop của E8 không bắt được gộp quá tay**
    Người dùng thấy gì: Phép kiểm trên dữ liệu thật không phát hiện được trường hợp hai căn khác nhau bị gộp thành một tin.
    Căn cứ: Luật gộp đã được kiểm từng ô trên ví dụ dựng sẵn, nhưng gộp nhầm sẽ làm người dùng thấy sai giá, nên cần người ký biết giới hạn này.
    file: `_acceptance/doi-gia-cung-can/probes/gt6-db.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay lệch khuôn bên đọc): bài mồi «S1.06» của itest không còn tới nhánh gộp GT6**
    Người dùng thấy gì: Một bộ kiểm tự động dùng ví dụ đã lỗi thời và không được chạy, nên lớp bảo vệ này coi như không có. Người dùng chưa thấy gì khác.
    Căn cứ: Không ảnh hưởng dữ liệu hiện có, sửa rẻ; ghi lại để làm sau.
    file: `pipeline/tests/doi-gia-transform.itest.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 5 (tuyên phủ bốn ô nhưng chỉ có một điểm): price_perm2 chỉ được so ở một trong bốn ô giá hiện hành**
    Người dùng thấy gì: Giá mỗi mét vuông chỉ được kiểm ở một trong bốn tình huống đổi giá; các tình huống còn lại chỉ kiểm giá tổng.
    Căn cứ: Giá mỗi mét vuông được tính chung một cách cho mọi tình huống nên khả năng sai riêng ở ba tình huống kia rất thấp.
    file: `pipeline/scripts/lich-su-gia.test.mjs`
    severity: low
    Đề xuất: wont-fix

- **Hình dạng 4 (âm tính một mình): «0 dòng lượt bật ghi với khoá bài NULL» của E9 không có chiều đỏ**
    Người dùng thấy gì: Phép kiểm rằng không có dòng lịch sử thừa do cơ chế cũ sinh ra chưa được chứng minh là bắt được lỗi.
    Căn cứ: Lỗi cùng loại đã có ca kiểm riêng ở lượt nạp thử; đây là lỗ hổng nhỏ của phép đo, không đụng dữ liệu.
    file: `_acceptance/doi-gia-cung-can/probes/gt6-db.mjs`
    severity: low
    Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 8/16 lỗi rơi vào file không bộ đo nào phủ (pipeline/tests/doi-gia-transform.itest.mjs, _acceptance/doi-gia-cung-can/probes/gt6-db.mjs, pipeline/scripts/lich-su-gia.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
