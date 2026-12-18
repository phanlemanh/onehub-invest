# Review findings: ho-so-360-nguoi (round 2)

## Trong hợp đồng

- **Đối chứng đột biến của HS-AC-1 trỏ vào chuỗi không còn trong mã: lượt này sửa người-ho-so.ts nên neo cũ hỏng. Ngoài 6 hình, gần nhất là hình 4 vì chiều đỏ không còn đo được**
  AC: AC-1
  file: `app/tests/ho-so-360-nguoi.test.tsx:338`
  severity: high
  source: measurement
  detail: Dòng 338 gọi banDot(`so_tren_tin: "trên tin",\n  so_trong_bai: "trong bài",`, …) để đảo căn cứ hai số, rồi assert.throws ở dòng 340. Commit 347c72297 đã đổi people-ho-so.ts dòng 205-206 thành `[CONTACT_RULE.so_tren_tin]: "trên tin",` và `[CONTACT_RULE.so_trong_bai]: "trong bài",`. Tôi đếm bằng script: neo này còn 0 lần trong mã, sáu neo banDot còn lại đều khớp đúng 1 lần. Vì vậy chốt `assert.equal(goc.split(tu).length, 2, "HS đột biến lệch mã")` trong banDot (dòng 247) sẽ đỏ, và cả ca HS-AC-1 đỏ vì neo lệch chứ không vì hành vi. Ca đối chứng «đảo căn cứ thì phải bắt được» không còn chạy. Commit chỉ báo app_ui 10/10 và pipeline_b 13/13, không nhắc tới lượt chạy lại ho-so-360-nguoi.test.tsx sau khi đổi tệp này. Lý do thuộc hợp đồng: ca kiểm HS-AC-1 (căn cứ «trên tin», «trong bài» của số trên thẻ liên hệ) đỏ vì neo đối chứng lệch mã, nên AC-1 không còn được chứng minh.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình 5: lượt sửa chỉ kê 15 tệp person-*.tsx vào thước ON12, còn tệp lib mang chữ hiển thị nằm ngoài cả danh sách quét lẫn chốt đủ tệp**
  Người dùng thấy gì: Một số chữ hiện trên trang hồ sơ người (như dòng «Chưa có số tổng hợp») không được bộ kiểm tra chữ cấm và chữ tiếng Anh quét tới. Nếu sau này có chữ sai chính tả hay lẫn tiếng Anh ở đó, bộ kiểm tra sẽ không báo.
  Căn cứ: Chỉ ảnh hưởng chữ hiển thị sai lọt qua kiểm tra chứ không làm mất hay lộ dữ liệu, người dùng thấy ngay trên màn và sửa sau không tốn kém.
  file: `app/tests/ops-nhan/visible-strings.ts`
  severity: medium
  Đề xuất: known-limits

- **Tham số truy vấn tiếng Việt (?tt=dang-rao|da-nghi, ?trang=) lệch khuôn ?page= của trang anh em /ops/people (r1 · tệp đã đổi)**
  Người dùng thấy gì: Trang hồ sơ người dùng cách đặt tên tham số lọc và chia trang khác trang danh sách bên cạnh. Người vận hành không thấy khác biệt khi dùng, chỉ lộ ra trong địa chỉ trang.
  Căn cứ: Hậu quả rất nhẹ vì chỉ là cách đặt tên trong địa chỉ, không mất hay lộ dữ liệu, và đổi sau này vẫn rẻ nếu cần.
  file: `app/src/lib/ops/people-ho-so.ts`
  severity: low
  Đề xuất: known-limits

- **Thẻ liên hệ giấu lỗi đọc NG1: ngày thấy đầu, thấy cuối và điểm tiềm năng hiện «chưa biết» (r1)**
  Người dùng thấy gì: Nếu phần số tổng hợp bị lỗi khi đọc, thẻ liên hệ ghi «chưa biết» cho ngày thấy đầu, thấy cuối và điểm tiềm năng thay vì báo lỗi. Người vận hành có thể nhầm là người này thiếu dữ liệu.
  Căn cứ: Chỉ ba ô phụ bị ảnh hưởng và chỉ khi cơ sở dữ liệu đang lỗi, các vùng khác vẫn báo lỗi đúng; tải lại trang là tự gỡ được.
  file: `app/src/components/ops/people/person-lien-he.tsx`
  severity: medium
  Đề xuất: known-limits

- **E9 trên dữ liệu thật không phát hiện vùng lỗi: VungHong và khung chờ vẫn qua được kiểm «đủ bảy vùng» (r1)**
  Người dùng thấy gì: Lượt kiểm trên dữ liệu thật có thể báo đạt dù một vùng của hồ sơ đang hiện lỗi. Người dùng cuối không bị ảnh hưởng trực tiếp, nhưng đội có thể bỏ sót lỗi trước khi ra mắt.
  Căn cứ: Không ảnh hưởng người dùng ngay mà chỉ giảm độ tin của lượt kiểm; người ký vẫn soát được bằng mắt ở bước nhìn thấy, và sửa sau rẻ.
  file: `app/tests/ho-so-360-nguoi-that.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): tin() gán originating_system_key = offer_id và tự viết subject_key `<nguồn>:<offer_id>`, nên không đo được bên đọc nối theo khoá nào (r1)**
  Người dùng thấy gì: Dữ liệu thử dựng tay làm hai loại mã tin trùng nhau nên không bắt được lỗi nếu hồ sơ nối nhầm tin của người. Lỗi như vậy sẽ làm danh sách tin hay vùng hoạt động của một người sai.
  Căn cứ: Rủi ro có thật nhưng bị lượt đo trên dữ liệu thật bắt được, không làm mất hay lộ dữ liệu, và bổ sung dữ liệu thử là việc rẻ.
  file: `app/tests/ho-so-360-nguoi.test.tsx`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): «các vùng khác không có Thử lại» vẫn xanh khi vùng bị mất hẳn (r1)**
  Người dùng thấy gì: Lượt kiểm có thể vẫn đạt khi một vùng lỗi làm các vùng khác biến mất hẳn khỏi hồ sơ. Người dùng có thể gặp hồ sơ thiếu vùng mà không ai báo trước.
  Căn cứ: Chỉ là khe hở trong phép kiểm, sản phẩm hiện chạy đúng; các vùng đã có phép kiểm riêng nên rủi ro thấp.
  file: `app/tests/ho-so-360-nguoi.test.tsx`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): đếm ranh Suspense bằng regex trên mã nguồn person-body.tsx (r1)**
  Người dùng thấy gì: Việc mỗi vùng có khung chờ riêng được kiểm bằng cách đọc chữ trong mã, không bằng trang dựng thật. Người dùng vẫn thấy hành vi đúng hiện nay.
  Căn cứ: Không tác động người dùng; chỉ làm phép kiểm dễ gãy hoặc dễ lọt, và chữa sau không tốn.
  file: `app/tests/ho-so-360-nguoi.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên ma trận nhưng chỉ có điểm-case): HS-AC-2 hứa «tám ô × ba giá trị, số dương lệch nhau từng ô» nhưng chỉ đo một phần, và các giá trị trùng nhau (r1)**
  Người dùng thấy gì: Một số ô của hàng số (như mới 30 ngày, số dự án) chưa được kiểm đầy đủ, và hai ô có cùng giá trị nên đảo nhầm sẽ không bị bắt. Số hiện cho người vận hành có thể sai mà không ai hay.
  Căn cứ: Số hiện được đọc thẳng từ bảng tổng hợp nên khả năng sai thấp; thêm ca thử bổ sung rẻ và có thể làm sau.
  file: `app/tests/ho-so-360-nguoi.test.tsx`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính không đối chứng dương cùng danh sách): viewer không thấy CHUOI_AN, nhưng vai ops/admin chỉ kiểm acc-a hoặc acc-m (r1)**
  Người dùng thấy gì: Lượt kiểm chưa chứng minh vai vận hành thấy đủ tên và số, nên việc ẩn số với vai Người xem có thể chưa được thử chặt. Chưa có bằng chứng người xem thật sự thấy số.
  Căn cứ: Chưa thấy lộ dữ liệu thật, chỉ là phép kiểm lỏng; nhưng liên quan thông tin liên hệ nên nên bổ sung khi có dịp.
  file: `app/tests/ho-so-360-nguoi.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert chuỗi có mặt trong khi lời hứa là quan hệ): chiều đỏ HS-AC-8 ghim «lỗi một vùng làm mất vùng khác» nhưng chỉ đo vùng lỗi thiếu chữ «Thử lại» (r1)**
  Người dùng thấy gì: Phép thử kiểm lỗi một vùng làm mất vùng khác chưa đo đúng điều đó, nên một thay đổi sau này gộp các vùng lại có thể lọt. Hiện người dùng chưa bị ảnh hưởng.
  Căn cứ: Chỉ là khe hở phép kiểm về hồi quy tương lai, sản phẩm hiện đúng và sửa phép kiểm sau rẻ.
  file: `app/tests/ho-so-360-nguoi.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (danh sách kỳ vọng lấy từ chính mã đang kiểm, không viết trước): E9 (a) «đủ bảy tiêu đề vùng» duyệt TIEU_DE_VUNG của person-vung.tsx (r1)**
  Người dùng thấy gì: Lượt kiểm trên dữ liệu thật lấy danh sách vùng từ chính mã giao diện nên nếu một vùng bị gỡ đi, lượt kiểm vẫn báo đủ bảy vùng. Hồ sơ có thể thiếu vùng mà không bị phát hiện.
  Căn cứ: Hiện đủ bảy vùng nên chưa có hậu quả; chỉ là khe hở nếu sau này ai đó gỡ vùng, và sửa rất rẻ.
  file: `app/tests/ho-so-360-nguoi-that.ts`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
