# Review findings: s01-bat-gia-khoi-dat-phong (vòng 7)

## Trong hợp đồng

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): lọc căn tương tự ở cách đọc theo cấu trúc không có ca nào chạm tới, bản phá gộp hai chỗ nên che mất** — `_acceptance/s01-bat-gia-khoi-dat-phong/probes/dot-bien.mjs:35` · high · AC: AC-4
  AC-4 hứa không lấy giá căn khác «ở cả cách đọc theo cấu trúc lẫn mẫu chữ lối cũ». Fixture s01-can-tuong-tu-gia.json chỉ có `{__typename, price}` cho mỗi căn, và pham-vi.mjs còn ép đúng 2 khoá này. `giaTuKhoiGia` chỉ đọc `structuredDisplayPrice.primaryLine`, nên lớp lọc `!laNhanhGoiY(k)` trong `visit` không bao giờ bị thử. Bản phá `lay-gia-can-tuong-tu` bỏ CÙNG LÚC hai lớp lọc (`tu` ở `visit` và `them` ở `boNhanhGoiY`), nên màu đỏ chỉ đến từ lớp mẫu chữ. Đã chạy thử trên bản chép tạm: chỉ bỏ lọc ở `visit` thì 30/30 ca xanh (bản phá sống); chỉ bỏ lọc ở `boNhanhGoiY` thì 3 ca đỏ. Cần fixture căn tương tự có `structuredDisplayPrice` và hai bản phá tách riêng.
- **Hình dạng 3 (assert chuỗi có mặt thay cho quan hệ): «giữ nguyên tham số ngày» chỉ đếm phần đầu dòng URL, cắt trước check_in/check_out** — `_acceptance/s01-bat-gia-khoi-dat-phong/probes/pham-vi.mjs:105` · medium · AC: AC-11
  Mục GIU_DONG cho URL là chuỗi "const url = `https://www.", rồi `dem(moi, x) !== dem(banCu, x)` chỉ so số lần xuất hiện của đoạn đầu ấy. Phần `?adults=1&check_in=${ci}&check_out=${co}`, tức chính tham số ngày, không nằm trong phép so. Probe vẫn in «bộ thu giữ 11 dòng nhịp/số trang/tham số ngày ... như bản cũ» (E12/AC-11). Bộ test cũng không bắt được: `goto` giả chỉ giữ đoạn cuối của pathname (`st.goi`), và không tệp test nào trong collector/src/test nhắc `check_in`. Đã chạy thử trên bản chép tạm: xoá `&check_in=${ci}&check_out=${co}` khỏi URL thì 30/30 ca vẫn xanh. Số đếm trong pham-vi cũng không đổi, vì đoạn đầu dòng còn nguyên.
- **Hình dạng 3 (assert chuỗi có mặt thay cho quan hệ): vế DATA-CONTRACT của AC-12 chỉ được kiểm bằng hai chuỗi con** — `_acceptance/s01-bat-gia-khoi-dat-phong/probes/pham-vi.mjs:136` · low · AC: AC-12
  AC-12 đòi DATA-CONTRACT có mục lịch sử v17 và bảng payload nêu rõ `primaryLine.price` là giá TỔNG cho số đêm ở `qualifier`, giá một đêm phải chia theo `qualifier` hoặc lấy ở `explanationData`. Phép kiểm nội dung tài liệu duy nhất là `d.some((l) => l.includes(KHOA_MOI)) && d.some((l) => l.includes("schemaVersion 17"))`, cộng điều kiện chỉ thêm dòng. Tài liệu ghi ngược luật (ví dụ gọi đó là giá một đêm) hay bỏ hẳn luật chia theo `qualifier` vẫn qua. Ba eval gắn AC-12 (E14, E15, E16) không đọc DATA-CONTRACT, nên quan hệ giá tổng với số đêm không được đo ở đâu.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **DATA-CONTRACT v17 khai «cả ba khoá của lần hai» nhưng bộ thu vẫn ghép lịch của lần nạp một vào item của lần hai**
    Người dùng thấy gì: Tài liệu dữ liệu nói lịch trống của căn luôn thuộc cùng lần mở trang với giá, nhưng khi lần mở lại không tải được lịch thì lịch vẫn là của lần đầu. Người phân tích phía sau có thể tin sai rằng lịch và giá được lấy cùng một lúc.
    Căn cứ: Hành vi ghép lịch đã có từ trước, không lộ dữ liệu, giá không bị sai, chỉ cần ghi rõ ngoại lệ và sửa sau rất rẻ.
    file: `collector/docs/DATA-CONTRACT.md`
    severity: medium
    Đề xuất: known-limits

- **«Luật đọc giá» trong DATA-CONTRACT cho lấy giá đêm từ dòng «N đêm x P», cách mà pipeline đã cấm (HT76)**
    Người dùng thấy gì: Tài liệu cho phép một cách tính giá một đêm mà bước xử lý dữ liệu đang chạy đã cấm. Ai viết công cụ đọc mới theo tài liệu có thể hiển thị giá đêm sai ở căn đang giảm giá.
    Căn cứ: Bộ đọc đang chạy không dùng cách này nên số hiện tại không sai; câu chữ lại đúng như hợp đồng nghiệm thu đã nêu, nên người ký cần biết để chỉnh sau với chi phí thấp.
    file: `collector/docs/DATA-CONTRACT.md`
    severity: medium
    Đề xuất: known-limits

- **Chú thích trong bộ thu ghi mốc trang mất giá là 21/12/2026, trái với 13/12/2026 ở DATA-CONTRACT và hợp đồng nghiệm thu**
    Người dùng thấy gì: Ghi chú nội bộ ghi lệch ngày nguồn thôi trả giá, người bảo trì có thể tưởng dữ liệu từ 13/12 tới 20/12 vẫn còn giá. Người dùng sản phẩm không thấy gì khác.
    Căn cứ: Chỉ là ghi chú sai ngày, không ảnh hưởng dữ liệu hay người dùng, sửa sau rất rẻ.
    file: `collector/src/collectors/airbnb-listing.ts`
    severity: low
    Đề xuất: known-limits

- **hasSource coi mọi thân phản hồi khối đặt phòng (kể cả thân lỗi) là có dữ liệu: căn thành «live» và bị đánh dấu đã thu**
    Người dùng thấy gì: Khi nguồn trả một phản hồi báo lỗi, căn có thể bị ghi là đã thu thành công và còn sống dù không có dữ liệu, nên không được thu lại. Số căn còn sống, đã rời và lỗi của đợt thu có thể sai.
    Căn cứ: Có thể mất dữ liệu của căn mà người vận hành không nhận ra và không tự gỡ được bằng cách chạy lại, nên đáng làm thành một việc riêng trước khi chạy rộng.
    file: `collector/src/collectors/airbnb-listing.ts`
    severity: medium
    Đề xuất: new-contract

- **DATA-CONTRACT v17 chỉ cách lấy giá một đêm từ «N đêm x P», trái luật đọc giá đang chạy ở pipeline**
    Người dùng thấy gì: Tài liệu chỉ một cách lấy giá một đêm có thể cho ra giá cao hơn thật ở căn đang khuyến mãi. Chỉ ảnh hưởng khi ai đó làm công cụ đọc mới theo tài liệu.
    Căn cứ: Công cụ đang chạy không dùng cách này nên chưa có số sai; sửa câu chữ sau này rẻ.
    file: `collector/docs/DATA-CONTRACT.md`
    severity: low
    Đề xuất: known-limits

- **Luật bất biến «cùng một lần nạp» của DATA-CONTRACT v17 sai với mã: calendar có thể là của lần một**
    Người dùng thấy gì: Bản ghi của một căn có thể chứa lịch của lần mở trang đầu cùng giá của lần mở lại mà không có dấu hiệu nào cho biết, trong khi tài liệu nói chúng cùng một lần.
    Căn cứ: Giá không sai, chỉ lịch có thể cũ hơn vài giây và trường hợp hiếm; ghi nhận hạn chế là đủ.
    file: `collector/docs/DATA-CONTRACT.md`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): trình duyệt giả trả null khi phản hồi không tới, còn Playwright thật ném lỗi hết giờ**
    Người dùng thấy gì: Hiện căn không tải được khối đặt phòng vẫn được ghi đúng, nhưng bộ kiểm tra tự động sẽ không báo nếu sau này ai làm hỏng phần đó, khi ấy các căn này có thể bị mất khỏi đợt thu.
    Căn cứ: Chưa có hậu quả cho người dùng hôm nay, đây là lỗ hổng của bộ kiểm; người ký nên cân nhắc vì nó làm yếu bằng chứng cho trường hợp phản hồi không tới.
    file: `collector/src/test/s01-bat-gia-khoi-dat-phong.test.ts`
    severity: high
    Đề xuất: known-limits

- **Hình dạng 4 (âm tính không ghim thông điệp): «đỏ trước» chấp nhận 9/27 ca đỏ chỉ vì thiếu tên hàm**
    Người dùng thấy gì: Một phần bằng chứng rằng bộ kiểm phân biệt được mã cũ với mã mới yếu hơn mô tả. Người dùng sản phẩm không bị ảnh hưởng.
    Căn cứ: Chỉ là độ mạnh của bằng chứng, các phép phá mã khác vẫn đo hành vi; không lộ hay mất dữ liệu.
    file: `_acceptance/s01-bat-gia-khoi-dat-phong/probes/do-truoc.mjs`
    severity: medium
    Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
