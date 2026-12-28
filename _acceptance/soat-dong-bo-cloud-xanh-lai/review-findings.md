# Review findings: soat-dong-bo-cloud-xanh-lai (round 2)

## Trong hợp đồng

- **quanHeDoc không thấy quan hệ viết dạng FROM ${q("ten")} hay FROM public."ten", nên phép «quan hệ đọc» của AC-8 xanh giả** — `pipeline/lib/check-cloud-sync-khai.mjs:119` · medium · AC: AC-8
  Regex ở dòng 119 `\b(?:FROM|JOIN)\s+(?:ONLY\s+)?(?:public\.)?([a-z_][a-z0-9_]*)\b` chỉ khớp tên bảng viết trần. sync-cloud.mjs lại có nhiều câu đọc bọc tên bằng hàm q(): `FROM ${q("property_offers")}`, `FROM ${q("sale_offers")}`, `FROM ${q("s03_image_offer_ids")}`.  Đã chạy thử trên cây hiện tại (chỉ đọc tệp, không DB): nối thêm vào chữ của sync-cloud.mjs câu ``x(`SELECT 1 FROM ${q("bang_la")}`)`` hoặc `SELECT 1 FROM public."bang_la"` thì quanHeDoc đều không trả `bang_la`.  Chỗ sót đã có thật hôm nay: sync-cloud.mjs dòng 678 đọc view `s03_image_offer_ids`. View này không nằm trong FILL, QUAN_HE_DOC_THEM hay VANG_CO_CHU_Y (danh sách chỉ khai `s03_image_post_reads`). Vì vậy ca «quan hệ đọc: đường đẩy chỉ đọc bảng mà bộ soát dựng, hoặc bảng đã khai là vắng có chủ ý» ở check-cloud-sync-khop.test.mjs không thể gọi tên nó, và xanh dù điều nó khẳng định đang sai.  Hậu quả: một PR thêm câu đọc bảng mới theo đúng lối viết q("...") của tệp sẽ không đỏ ở bộ test mỗi PR. DB mô phỏng thiếu bảng ấy và 12 ca chỉ gãy khi có người chạy bộ dài trên M5, đúng kiểu lệch thứ ba mà AC-8 hứa bắt. Bản phá của ca chỉ thử dạng tên trần (`FROM bang_moi_doc`) nên không lộ lỗ này.  Hướng sửa: cho quanHeDoc nhận thêm `${q("ten")}` và `"ten"` (có hoặc không có `public.`), khai `s03_image_offer_ids` vào VANG_CO_CHU_Y, và thêm một bản phá dùng dạng q().

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **`paths` của E5, E5b, E8, E9 không khai tệp mà phép đo thật sự chạy hay đọc, nên bằng chứng cũ vẫn được coi là còn đúng**
  Người dùng thấy gì: Sau này có người đổi một tệp mà phép đo dựa vào, ví dụ mở quyền đọc công khai cho một bảng, hệ thống vẫn có thể coi kết quả kiểm cũ là còn đúng và không đòi kiểm lại.
  Căn cứ: Hôm nay chưa lộ hay mất dữ liệu nào, nhưng trong đó có phép kiểm quyền đọc công khai nên cần ghi rõ hạn chế này; bổ sung sau thì rẻ.
  file: `_acceptance/soat-dong-bo-cloud-xanh-lai/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Danh sách trigger, khoá ngoại được bỏ và phép so từng ô chuyển sang `pipeline/lib/`, nhưng eval của các hồ sơ đã ký chỉ khai `check-cloud-sync.mjs`**
  Người dùng thấy gì: Nếu sau này ai đó nới cách so dữ liệu hay thêm mục được bỏ qua, các hồ sơ đã ký trước đây không tự báo là cần kiểm lại.
  Căn cứ: Không ảnh hưởng dữ liệu hôm nay và thay đổi kiểu đó vẫn phải qua duyệt mã; việc ghim lại hồ sơ cũ đã được để ngoài phạm vi.
  file: `pipeline/lib/check-cloud-sync-khai.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): pham-vi.mjs hứa mọi phép đo đã ký còn nguyên, nhưng bỏ qua ca, thoát sớm giữa ca vẫn PASS**
  Người dùng thấy gì: Công cụ soát xem phép kiểm cũ còn nguyên không sẽ không phát hiện nếu có người cho bỏ qua cả một phép kiểm hoặc dừng nó giữa chừng, và vẫn báo đạt.
  Căn cứ: Chưa thấy phép kiểm nào thật sự bị tắt, nhưng đây là lỗ ở lớp bảo vệ nên người ký cần biết và nên nhìn phần thay đổi của các phép kiểm khi duyệt.
  file: `_acceptance/soat-dong-bo-cloud-xanh-lai/probes/pham-vi.mjs`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 4 (âm-tính, đối chứng dương không phủ đúng ca cần bắt): phép đếm số ghi của E6 mù với bảng tạm bị xoá, đúng kiểu ghi của so-nhom.itest.mjs**
  Người dùng thấy gì: Nếu bộ kiểm lỡ chạy trên kho dữ liệu dùng chung, tạo bảng tạm rồi xoá đi, phép đếm vẫn báo là không ghi gì.
  Căn cứ: Dữ liệu thật không bị đổi theo kiểu ghi đó vì bảng tạm bị xoá ngay, nhưng lời xác nhận không ghi yếu hơn điều nó tuyên bố; chưa được chạy thử để khẳng định.
  file: `_acceptance/soat-dong-bo-cloud-xanh-lai/probes/khong-ghi-nguon.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert «có mặt» trong khi lời hứa là QUAN HỆ): số phép ghim chỉ được kiểm > 0, không so với bằng chứng đã ký**
  Người dùng thấy gì: Nếu sau này ai đó hạ số phép kiểm tối thiểu của một ca xuống rất thấp, không có gì báo đỏ và ca bị rút bớt phép kiểm vẫn có thể được tính là đạt.
  Căn cứ: Chỉ xảy ra khi có người cố ý hoặc vô tình sửa con số đó và lọt qua duyệt mã; hôm nay không ảnh hưởng dữ liệu.
  file: `pipeline/scripts/check-cloud-sync-gop.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (lời hứa là QUAN HỆ, không có phép so): E8 hứa «dưới 60 giây» nhưng không gì đo thời gian**
  Người dùng thấy gì: Nếu phép kiểm nhanh chạy mỗi lần thay đổi mã bị chậm đi, sẽ không có gì tự báo, người làm chỉ thấy phải chờ lâu hơn.
  Căn cứ: Hậu quả chỉ là chờ lâu hơn, dễ nhận ra bằng mắt, không đụng dữ liệu người dùng.
  file: `_acceptance/soat-dong-bo-cloud-xanh-lai/evals.yaml`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 2 (fixture VIẾT TAY đúng khuôn bên đọc): bộ đọc TAP của lệnh gộp chỉ được thử bằng chuỗi TAP tự gõ**
  Người dùng thấy gì: Nếu công cụ chạy kiểm đổi cách ghi kết quả sau một lần nâng cấp, một phép kiểm bị bỏ qua có thể bị đếm là đạt mà không ai hay.
  Căn cứ: Chỉ xảy ra khi nâng cấp công cụ, chưa xảy ra hôm nay, không đụng dữ liệu và bổ sung sau không tốn nhiều.
  file: `pipeline/scripts/check-cloud-sync-gop.test.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/8 lỗi rơi vào file không bộ đo nào phủ (_acceptance/soat-dong-bo-cloud-xanh-lai/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
