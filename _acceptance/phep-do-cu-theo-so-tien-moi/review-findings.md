# Review findings: phep-do-cu-theo-so-tien-moi (vòng 2)

## Trong hợp đồng

- **Hình dạng 3 (assert giá trị có mặt trong khi lời hứa là quan hệ): AC-5 hứa test HT68 «chỉ ghi vào lược đồ tạm trong DB của lượt», nhưng E5 chỉ so tên DB, không xét lược đồ** — `_acceptance/phep-do-cu-theo-so-tien-moi/rang/do.mjs:414` · medium · AC: AC-5
  AC-5 trong contract.md hứa: «Test của HT68 chỉ ghi vào lược đồ tạm trong DB của lượt (oneinvest_suite_*)». Phép đo duy nhất cho vế này ở lượt chạy qua chốt là dòng 414: `r.so.length > 1 && r.so.every((x) => (x.db ?? tenDb(x.url)) === "oneinvest_suite_ht97_1")`. Nó chỉ so tên DB. `tenDb` lấy pathname nên bỏ mất tham số `options=-c search_path=…`, và không câu ghi nào được đối chiếu với lược đồ. Đối chiếu: E1 của PL29 có `loiHoanTac` soát đúng quan hệ «vào lược đồ tạm trước khi ghi».  Đã chạy riêng đoạn này với pg giả, cổng DB đặt hỏng nên không chạm máy chủ nào: 1. Bản sao test đổi `schemaUrl(S)` thành `localDbUrl()`: 052, 183 và các INSERT vào airbnb_snapshots, ai_calls chạy trên kết nối không có search_path, tức vào public. Dòng 414 vẫn in «ok». 2. Ngay bản thật, sổ câu lệnh đã có một câu `SET search_path TO public; -- 140_source_registry_slo_hours.sql …` (ALTER TABLE và UPDATE source_registry), do `makeOpsSchema` gọi `ap122NeuThieu` khi sổ thiếu cột 122 hoặc 140. Sổ của phép đo có câu ghi vào public, trái lời hứa, mà E5 vẫn in «ok … chạy qua chốt».  E1 có so diff của tệp test với commit gốc, nhưng việc đó không đo nơi ghi và không thấy đường ghi public nằm trong fixture.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E5 của hàng: assert «E5 (ai-calls.test.mjs): không nối DB nào» không thể đỏ, vì tệp test qua symlink nạp pg thật chứ không nạp pg giả**
    Người dùng thấy gì: Một bước kiểm luôn báo đạt dù phép đo được canh có bắt đầu đụng cơ sở dữ liệu. Nếu sau này điều đó xảy ra, không ai được báo và dữ liệu dùng chung trên máy thu có thể bị ghi vào.
    Căn cứ: Hôm nay chưa có hại và người dùng không thấy gì, nhưng đây là lỗ canh an toàn dữ liệu nên cần ghi rõ để người ký biết phép đo này chưa chứng minh được điều nó nói.
    file: `_acceptance/phep-do-cu-theo-so-tien-moi/rang/do.mjs`
    severity: medium
    Đề xuất: known-limits

- **`paths` của E1 và E5 thiếu tệp mà phép đo thật sự phụ thuộc, nên bằng chứng không bị coi là cũ khi các tệp đó đổi**
    Người dùng thấy gì: Khi một số tệp mà phép đo dựa vào bị đổi, hệ thống không đòi đo lại, nên bằng chứng cũ có thể vẫn được coi là còn đúng.
    Căn cứ: Không ảnh hưởng người dùng cuối và không lộ hay mất dữ liệu; chỉ làm việc canh thay đổi về sau yếu đi, bổ sung sau tốn ít công.
    file: `_acceptance/phep-do-cu-theo-so-tien-moi/evals.yaml`
    severity: low
    Đề xuất: known-limits

- **E5: bước «ai-calls.test.mjs: không nối DB nào» luôn xanh, vì tệp test nạp pg thật chứ không phải pg giả nên sổ luôn trống**
    Người dùng thấy gì: Một bước kiểm luôn báo đạt dù phép đo được canh có bắt đầu đụng cơ sở dữ liệu. Nếu sau này điều đó xảy ra, không ai được báo và dữ liệu dùng chung có thể bị ghi vào.
    Căn cứ: Trùng với phát hiện đầu tiên; hiện chưa có hại, nhưng liên quan an toàn dữ liệu nên cần ghi lại cho người ký.
    file: `_acceptance/phep-do-cu-theo-so-tien-moi/rang/do.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình, không ghim kết quả): hai đối chứng đỏ «do LECH SO» và «do LECH KHUON» chỉ assert `!==`, nên trang không đọc được sổ cũng tính là bắt lỗi**
    Người dùng thấy gì: Hai bước thử cố ý gây lỗi có thể được tính là bắt được lỗi ngay cả khi trang chỉ đơn giản là không đọc được dữ liệu.
    Căn cứ: Mức nhẹ vì lượt đo đúng ngay trước đó trên cùng đường đã cho thấy trang đọc được dữ liệu; người dùng không bị ảnh hưởng và sửa sau rẻ.
    file: `_acceptance/so-cuoc-goi-ai/probes/trang.mjs`
    severity: low
    Đề xuất: known-limits

Mục mang nhãn (r1) mang sang nguyên văn từ lượt 1 — lượt 2 không chấm lại chúng (chạy --no-carry).

- **E5 nối thật vào Postgres localhost:5433 dù cây giả hứa «không chạm máy chủ nào»; ca «chạy qua chốt» in ok khi 2/3 ca test đỏ (r1 · tệp đã đổi)**
    Người dùng thấy gì: Một bước kiểm nội bộ nói là không chạm kho dữ liệu nào nhưng thật ra có thử nối vài lần, và vẫn báo đạt dù phần lớn ca bên trong hỏng. Người dùng sản phẩm không thấy gì khác, nhưng người đọc báo cáo có thể tin bước kiểm này chặt hơn thực tế.
    Căn cứ: Không mất hay lộ dữ liệu vì kho được gọi tới không tồn tại, hậu quả chỉ là một dòng báo đạt đáng tin ít hơn vẻ ngoài, nên ghi lại hạn chế là đủ.
    file: `_acceptance/phep-do-cu-theo-so-tien-moi/rang/do.mjs`
    severity: low
    Đề xuất: known-limits

- **Hình dạng 3 (assert chuỗi có mặt trong khi lời hứa là quan hệ giá trị): AC-2 hứa «số trên trang = số của hàm tổng hợp», nhưng phép đo so data.nhom, còn HTML chỉ được dò chuỗi (r1)**
    Người dùng thấy gì: Nếu trang Cuộc gọi AI hiện nhầm cột, sai chi phí hoặc sai đơn vị tiền, bước kiểm tự động vẫn có thể báo đạt. Người vận hành khi đó đọc số sai mà không được cảnh báo.
    Căn cứ: Chưa có dấu hiệu trang đang hiện sai và giao diện này đã được chấm ở hồ sơ trước, không mất hay lộ dữ liệu; người ký nên biết bước kiểm chưa canh từng con số trên màn.
    file: `_acceptance/so-cuoc-goi-ai/probes/trang.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính, không ghim thông điệp): dòng «canh bao so cu» mà E3 đòi chỉ dựa vào `s.html !== t.html` (r1)**
    Người dùng thấy gì: Nếu cảnh báo «số đã cũ» biến mất khỏi trang, bước kiểm tự động vẫn báo đạt. Người vận hành có thể tưởng số cũ là số mới.
    Căn cứ: Lỗ hổng có từ trước và chỉ ở bước kiểm, chưa cho thấy cảnh báo đang hỏng, không mất hay lộ dữ liệu, siết lại sau thì rẻ.
    file: `_acceptance/so-cuoc-goi-ai/probes/facts.mjs`
    severity: medium
    Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không đối chứng dương): «không còn DB thử nào của lượt» ở E2 chỉ assert danh sách rỗng (r1 · tệp đã đổi)**
    Người dùng thấy gì: Bước kiểm việc dọn kho dữ liệu thử có thể luôn báo sạch kể cả khi còn sót. Hậu quả nếu có chỉ là kho thử nằm lại trên máy chấm.
    Căn cứ: Chỉ ảnh hưởng chỗ chứa trên máy chấm, không đụng dữ liệu thật hay người dùng và dọn tay được, nên không đáng mở việc riêng.
    file: `_acceptance/phep-do-cu-theo-so-tien-moi/rang/do.mjs`
    severity: low
    Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
