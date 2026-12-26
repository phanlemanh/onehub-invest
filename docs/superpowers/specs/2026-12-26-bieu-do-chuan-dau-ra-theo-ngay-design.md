# BT34 biểu đồ số thu theo ngày — thiết kế

Hàng BT34 của `docs/plan/lo-trinh.json`, mốc MSD1, đứng trên C2 ghi chỉ số thu thập mỗi đêm. Hợp đồng:
`_acceptance/bieu-do-chuan-dau-ra-theo-ngay/contract.md`. Bản mẫu bấm được: `discovery/ban-mau.html` cùng hồ sơ.

## Hiện trạng (26/12, main `298b7c606`)

- Bốn chuẩn của mỗi nguồn chỉ in ra terminal (BT21). Mạnh, 26/12: «Tôi nhìn trên ops và có biểu đồ mới dùng được».
- Trang Thu thập có «Luồng 7 ngày» cho S01 và S03, 7 ngày, không có mức, không nói ngày nào lệch chuẩn nào.
- C2 sẽ ghi mỗi ngày một dòng mỗi nguồn vào `dq_check_results`. Ngày trước đêm đầu của C2 không có dòng nào.
- Đếm từ tệp bản thu: 60 ngày qua S01 có 59 ngày, S03 60, S06 60, S08 8, S09 11, S10 7 (`discovery/ban-mau.html` vẽ đúng số ấy).
  Vẽ ra thấy ngay hai chuyện bảng chữ không nói: S03 tụt gần 0 ngày 09/11 và 13–14/11, S06 nhảy từ khoảng 24 nghìn lên 110 nghìn tin một ngày ở 15/11.

## Vẽ gì

Mỗi nguồn hai hình đứng cạnh nhau, cùng trục ngày. Không gộp một hình hai trục, vì hai số khác đơn vị.

| Hình | Số | Mức | Đọc từ |
|---|---|---|---|
| Cột «số thu mỗi ngày» | số mục kênh `scan` | trần số mục một ngày (S01 600, S06 150.000); nguồn không có trần thì không kẻ | `volume`, thước `scan.max_items_per_day` |
| Đường «số đo của chuẩn đủ» | số đo ô «đủ» | mức đã duyệt | `cells.completeness.measures[]` |
| Bốn hàng dấu dưới cột | kết luận từng ô mỗi ngày | — | `cells.*.verdict` |

- Một ngày X trên trục ghép từ hai dòng: cột đọc `volume` của dòng đo ngày X+1 (hoặc số cũ dựng lại), dấu và đường đọc dòng đo ngày X. Thiếu dòng
  X+1 thì ngày X không có cột và nhãn ghi «chưa đo», khác với «không thu». Hôm nay chưa có cột.
- Mức chỉ được kẻ khi đã duyệt. C2 có ba dạng khác: không có thước nào mang trần (nói «không có trần»), phần `<kênh>.limit` hay `completeness.limit` với
  mức null (nói «chưa khai mức»), mức có số mà kết luận «chưa khai» (nói «mức chờ duyệt», không kẻ).
- Số đo có giá trị mà kết luận «không đo được» (số đã quá cũ) vẽ thành vòng rỗng, đường không nối qua.
- S06 có hai thước «đủ»: vẽ tin bán 36 giờ, thước số vùng in thành chữ cạnh số đo. Thước đầu tiên khác `regions_36h` là thước được vẽ.
- Dấu có hình riêng, không chỉ khác màu: đạt chấm đặc, lệch dấu ✕, không đo được vòng rỗng, chưa khai chuẩn gạch ngang, không có dòng để trống.
- Rê chuột hay dùng phím mũi tên trên hình hiện đủ số của một ngày. Mỗi hình có một bảng số tương đương cho trình đọc màn hình.

### Trống hay là 0

C2 ghi 0 cho ngày không có bản thu nào. Với nguồn hằng ngày đó là tin xấu, với nguồn mỗi tuần một lượt đó là bình thường.

| Dòng của ngày | Nguồn hằng ngày (hạn tươi ≤ 72 giờ) | Nguồn hằng tuần |
|---|---|---|
| có bản, số mục > 0 | cột | cột |
| có bản, 0 mục | chữ «0» | chữ «0» |
| không có bản nào | chữ «0» | để trống |
| có bản, không đọc được số mục của bản nào | dấu «không đọc được» ở chân cột | như bên trái |
| có bản, một phần không đọc được | cột phần đọc được, kèm dấu và số bản hỏng ở nhãn | như bên trái |
| không có dòng | để trống | để trống |

Mỗi nguồn được xếp hằng ngày hay hằng tuần MỘT lần, theo mức nhỏ nhất của `newest_age_hours` ở dòng đo mới nhất, rồi áp cho mọi ngày kể cả ngày cũ. S02 có mức
36 giờ nên là hằng ngày. Không có mức thì để trống, không ghi «0».

## Ngày cũ (Hỏi-2)

Lệnh `scripts/so-thu-cu.mjs` đọc tên và tệp mô tả của bản thu, ghi mỗi nguồn đang thu MỘT dòng `scorecard:so-thu-cu` vào
`dq_check_results`, `detail.days[]` tối đa 60 ngày `{ day, runs, items, snapshots, unreadable }`, `status` là `pass`. Chạy tay một lần sau khi áp, chạy lại thì
thay dòng cũ. Cờ `--thu` in số mà không ghi. Nó nhập hàm liệt kê bản thu và hàm ngày giờ VN của BT21, còn phần gộp theo ngày viết riêng vì hàm của BT21 chỉ
tính bảy ngày và ghi 0 cho tệp hỏng; phép đo so hai cách gộp trên bảy ngày cuối. Lệnh nằm ngoài `scripts/chuan-dau-ra/` để không làm cũ bằng chứng của BT21 và C2.

- Ngày có cả hai thì dòng của C2 thắng.
- Chỉ dựng lại số thu. Bốn chuẩn không dựng lại: S06 và S02 chỉ giữ bản mới nhất trong bảng, số cũ không còn; ba nguồn còn lại dựng được nhưng tin
  đã gộp hay xoá làm số thấp hơn thật, nên một nửa có một nửa không sẽ dễ hiểu sai.
- Không ghi dòng `scorecard:chuan-dau-ra` cho ngày cũ, vì lệnh đếm ngày liền của C2 sẽ đếm nhầm.
- Bảng «Kiểm chất lượng» bỏ dòng này ra, thêm vào hằng lọc `DQ_SHARED_TABLE_FILTER_SQL` như các kiểm có khối riêng.

## S02 (Hỏi-3)

Luật 5: số S02 chỉ ở `/ops/quality`. Khối ở trang Thu thập không có S02, và truy vấn của trang ấy loại S02 ngay trong câu SQL nên số không xuống trình
duyệt. Trang Chất lượng dựng cùng thành phần, chỉ với S02.

## Đọc và dựng

```
dq_check_results ──▶ app/src/lib/so-thu-theo-ngay.ts (1 câu SQL, hàm thuần gộp dòng → chuỗi ngày) ──▶ trang (server)
                                                          └──▶ components/ops/collections/so-thu-theo-ngay.tsx (client, recharts)
```

- Bảng đã trong danh sách gửi cloud, nên máy thu và máy chủ dùng cùng một câu, không đổi đường gửi.
- Đọc hỏng thì chỉ khối này báo lỗi kèm «Thử lại», phần còn lại của trang vẫn dựng (nếp `docNguonKhoAnToan`).
- Nguồn hiện ra là nguồn có dòng ở NGÀY ĐO MỚI NHẤT (nếp `NGUON_KHO_SQL`). C2 chỉ ghi nguồn đang thu và ghi cả lượt trong một giao dịch, nên nguồn tạm dừng
  mất hình từ lượt đo kế tiếp mà không cần hỏi sổ nguồn, thứ không có trên máy chủ. Nguồn mới tự hiện; thước chưa có nhãn thì in tên thước.
- Bước đo đứng: lấy ngày đo mới nhất dù cũ bao lâu. Ngày ấy cũ hơn hôm qua thì đầu khối có câu «Chưa đo từ ngày …» và nhãn từng nguồn mang ngày đo.
- Khối không vào API `/api/v1/ops/collections`.
- React chỉ đọc và vẽ, không tính trung bình hay so sánh nào (luật 10).

## Lối đã bỏ

- Một hình hai trục: hai đơn vị khác nhau, chỗ cắt nhau không có nghĩa.
- Sửa «Luồng 7 ngày» cho thành hình này: hình ấy đếm từ bảng đã nạp, trả lời câu khác, có ca thử riêng. Giữ nguyên, bỏ hay không là việc sau.
- Đợi C2 chạy đủ 30 đêm mới dựng: Mạnh không thấy gì trong một tháng.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: mở Ops → Thu thập → thấy ngay khối «Số thu theo ngày» dưới hàng thẻ → lướt từng nguồn, thấy cột tụt hay dấu ✕ → rê vào ngày ấy đọc số và mức.
- Biên: đêm đầu tiên đường «đủ» chỉ có một điểm; nguồn hằng tuần nhiều ngày trống; S02 chỉ dẫn sang trang Chất lượng.
- Lỗi & quay lại: đọc số hỏng → khối báo lỗi kèm «Thử lại», phần khác của trang vẫn dùng được.

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Thu thập (`/ops/collections`) | biết số thu của từng nguồn đúng hay sai theo thời gian | menu Ops / trang Chất lượng (S02) |
| Chất lượng (`/ops/quality`) | xem cùng hình cho S02 | menu Ops, dòng S02 ở Thu thập |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-thu-thap-day-du | Thu thập | mỗi nguồn hai hình, bốn hàng dấu, nhãn «Đạt cả bốn chuẩn» hay «Lệch: …» | rê vào ngày lạ |
| ST-thu-thap-dem-dau | Thu thập | cột đủ ngày cũ, đường «đủ» một điểm, chữ «mỗi đêm thêm một điểm» | xem cột trước |
| ST-thu-thap-chua-co-dong | Thu thập | «Chưa có số. Bước đo chạy mỗi ngày từ 11:00.» | xem khối Lượt chạy |
| ST-thu-thap-dung-do | Thu thập | hình cũ còn nguyên, câu «Chưa đo từ ngày …» ở đầu khối, nhãn mang ngày đo | xem khối Lượt chạy |
| ST-thu-thap-loi | Thu thập | «Không đọc được số thu theo ngày» và nút «Thử lại» | bấm Thử lại |
| ST-thu-thap-dang-tai | Thu thập | khung xương đúng chỗ các hình | chờ |
| ST-chat-luong-s02 | Chất lượng | cùng hình, chỉ S02 | rê vào ngày lạ |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Chọn 14, 30 hay 60 ngày; mặc định 60. Đổi khoảng không tải lại trang.
- Dưới 820 px hai hình xếp dọc; không cuộn ngang ở 375 px.
- Phím mũi tên trái, phải đi từng ngày; nhãn hiện như khi rê chuột.

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| Frame, SectionHeader, Badge, ToggleGroup, ChartContainer, Empty, Alert, Skeleton | dùng | đã có trên chính trang này |
| Hàng dấu bốn chuẩn | tạo | danh mục chưa có dải trạng thái theo ngày |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: bảng-điều-khiển (dashboard-first)
Căn cứ: trang Thu thập đã là khuôn này trong `routes.md`; khối mới là một vùng của nó. Hướng B của bản mẫu là danh-sách-chi-tiết trong một vùng.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | người vận hành, ở đây là Mạnh |
| Việc chính | nhìn số thu của từng nguồn theo thời gian để tự biết đúng hay sai |
| Tần suất | mỗi ngày |
| Số bản ghi | bảy nguồn, tới 60 ngày |
| Thiết bị | cả hai |
<!-- UX-SPEC-TEMPLATE>>> -->

## Kế hoạch giao diện (7 dòng)

1. Bề mặt: operational. 2. Khuôn: Dashboard grid. 3. Khung: Frame. 4. Mật độ: dense. 5. Vùng: hàng thẻ (giữ) → «Số thu theo ngày» → «Luồng 7 ngày» và
phần còn lại (giữ). 6. Trạng thái: trống, đang tải, lỗi như bảng trên. 7. Chuyển động: không.

## Không gian đã quét

Preset ma trận kiểm. Thước đủ: khuôn dòng C2 đã chốt 26/12, sổ nguồn máy thu, số đếm từ tệp. Chân ngành: cách để hở khi thiếu số và dải trạng thái theo
thời gian [NGÀNH: Grafana, Time series và State timeline].

- A. Một ngày của một nguồn: có mục · lượt 0 mục · không có lượt · số mục không đọc được · không có dòng · hôm nay chưa trọn.
- B. Kết luận ô: đạt · lệch · không đo được · chưa khai chuẩn, ở bốn ô.
- C. Nguồn: hằng ngày · hằng tuần · S02 · vừa tạm dừng · mới, chưa có nhãn.
- D. Chỗ đọc: Thu thập trên máy thu · Thu thập trên máy chủ · Chất lượng.

Core: A × C(hằng ngày, hằng tuần) đủ 12 ô; B đủ 4; C(S02) × D đủ 3; đọc hỏng và chưa có dòng nào. Later: tách hai lịch thu của S01 và S09, kênh đuôi và số
người bán của S06, ghi chú sự kiện trên hình. Never: báo động từ hình này, vì báo cáo buổi sáng đã đếm.
