# GT7 — ngăn bài đã gộp và bảng Gom tin S03 (`ngan-bai-da-gop`)

Ngày 2026-12-01 · dãy P4 · GS giao (đợt dot0-cam-mau, hàng GT7 của đợt dinh-vi-gom-tin-s03-1011) · mốc MS4 · T2.
Cổng Đáng chưa có lời riêng (đợt 10/11 «Đồng ý cả 7» chỉ nêu GT7 trong bản phạm vi) → thẻ này gom Cổng Đáng và Cổng Phạm vi
(GS phán P4-234, tiền lệ GT8).

## Vì sao — số đo 01/12 trên DB máy thu (chỉ đọc)

- 10.931 tin S03 có bài; 7.960 tin gộp hơn một bài, tổng 136.638 bài nhưng chỉ 39.864 bản chữ khác nhau.
- 3.934 tin mang hơn một bản chữ (chỗ có thể gộp nhầm khác căn); tin lớn nhất 2.044 bài (tin «514 bài» của audit 09/11 nay lớn hơn).
- Ngăn tin của `/ops/data-flow` chỉ hiện MỘT bài (bài sớm nhất, 600 ký tự, KHÔNG che SĐT) và dòng «Số bài gộp vào tin». Người vận hành
  không thấy tin gồm những bản chữ nào, nên tin bảng giá quảng cáo hay tin gộp nhầm chỉ lộ khi đọc từng bài ở DB.

## Thiết kế

### 1. Ngăn «Bài đã gộp» trong hồ sơ tin (`/ops/data-flow`, ngăn chi tiết)

Chỉ tin S03, chỉ máy thu, chỉ vai Vận hành trở lên (`xemNoiDungTin`, cùng luật với bài gốc hiện có). Một câu đọc theo `offer_id`
khi mở ngăn (không nạp sẵn cho 150 tin của bảng):

- Bản chữ = nhóm bài của tin theo chữ đã chuẩn hoá (cùng phép chuẩn hoá khoảng trắng + chữ thường của `normText` bộ đọc, viết lại
  trong SQL). Mỗi bản chữ một dòng: chữ (đã che SĐT, cắt 600 ký tự), số lần đăng, số nhóm + tối đa ba tên nhóm, từ ngày → tới ngày.
  Xếp theo số lần đăng giảm dần; 20 bản chữ đầu, còn lại một dòng «còn N bản chữ».
- Dòng đầu ngăn: «N bài · M bản chữ · K nhóm».
- **Khoá gom** hiện các phần đọc được từ tin: loại · phường · giá · diện tích · số phòng ngủ (chính các phần của `repostKey`); phần
  «người» không hiện khi khoá dùng chữ bài. Ghi rõ «theo khoá hiện tại — GT5 sẽ đổi».
- **Che SĐT**: một hàm `cheSdt` (app) thay mọi dãy giống SĐT VN (bắt đầu 0 hay +84, 9–11 chữ số, cho phép dấu chấm, cách, gạch)
  bằng «•••» (cả dạng «84…» không dấu +; giá viết nguyên dãy số như «2.700.000.000» không bị che vì không mở đầu 0/84 đúng độ dài). Áp cho cả bài gốc đang hiện ở ngăn (hiện chưa che).

### 2. Bảng «Gom tin S03» trên `/ops/quality`

Số tính sẵn (luật 10): thêm khối `gomTin` vào `600_data_flow.sql` → `data_flow_snapshot.facts` (cùng nhịp làm tươi, cùng bản tin lên
cloud). Khối lên cloud mang số đếm, tên nhóm và tên hiển thị người đăng (`sender_name`) — cả hai là tầng C (AGENTS luật 6: tên nhóm
S03 thu, định danh người bán); không chữ bài, không SĐT, không `sender_id`; tên nào mang tên nguồn thật (đối chiếu `source_registry`) về NULL
trong câu tính. Ba bảng nhỏ, cửa sổ 30 ngày: theo ngày (bài S03 đọc được · tin · bài/tin · bản chữ/tin), theo nhóm
(20 nhóm nhiều bài nhất), theo người đăng (20 người, tên người bán là tầng C). Trang đọc khối; khối vắng → trạng thái «chưa tính».

### 3. Hai nhãn — Hỏi-1

«Rổ» (bộ nhận rổ ở `pipeline/transform-zalo.mjs`) và «nghi khác căn» (hai bản chữ khác phân khu — cần bộ đọc phân khu và danh bạ) đều
cần bộ đọc của pipeline; app không được import pipeline. Khuyến nghị: GT7 KHÔNG làm hai nhãn; nhãn rổ thuộc GT8 (nhãn trước khi gom), nghi
khác căn thuộc GT5 (khoá hai tầng có phân khu) — làm ở đây là chép bộ đọc hai lần và đổi lại khi GT5 vào. Lối khác: thêm bước tính sẵn
trong pipeline (kiểu `flow_s03_branch` của DF6) chạy bộ nhận rổ + bộ đọc phân khu mỗi bản chữ — vùng nới sang `pipeline/`, việc gấp đôi.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX
### 1. Luồng
- Suôn sẻ: `/ops/data-flow` → bấm một tin S03 → ngăn hồ sơ tin → mục «Bài đã gộp» (bản chữ, số lần, nhóm, ngày) (điểm ra: đóng ngăn).
- Suôn sẻ 2: `/ops/quality` → bảng «Gom tin S03» (theo ngày / nhóm / người).
- Biên: tin một bài (một dòng, không «còn N»); tin 2.044 bài (20 dòng + «còn N»); vai Người xem (chỉ dòng số, không chữ); máy chủ cloud (không bảng bài → «chỉ có ở máy thu»).
- Lỗi & quay lại: câu đọc lỗi → lỗi tại chỗ kèm «Thử lại»; khối `gomTin` vắng → «chưa tính, chờ lượt làm tươi».
### 2. Kiểm kê màn
| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| /ops/data-flow ngăn tin | xem tin S03 gồm những bản chữ nào | bảng tin / đóng ngăn |
| /ops/quality bảng Gom tin S03 | xem bài/tin, bản chữ/tin theo ngày, nhóm, người | thanh bên Ops / — |
### 3. Bảng trạng thái
<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-ngan-tin-loading | /ops/data-flow | Skeleton ba dòng trong mục «Bài đã gộp» | chờ |
| ST-ngan-tin-du | /ops/data-flow | «N bài · M bản chữ · K nhóm» + bảng bản chữ | đọc, cuộn |
| ST-ngan-tin-mot-bai | /ops/data-flow | một bản chữ, không dòng «còn N» | — |
| ST-ngan-tin-khong-quyen | /ops/data-flow | dòng số, câu «chữ bài chỉ hiện cho vai Vận hành» | — |
| ST-ngan-tin-cloud | /ops/data-flow | «Bài đã gộp chỉ có ở máy thu» | — |
| ST-ngan-tin-loi | /ops/data-flow | lỗi tại chỗ + nút «Thử lại» | thử lại |
| ST-gom-tin-du | /ops/quality | ba bảng theo ngày, nhóm, người | đọc |
| ST-gom-tin-chua-tinh | /ops/quality | «Chưa tính — chờ lượt làm tươi dòng chảy» | chờ |
<!-- UX-STATE-TABLE>>> -->
### 4. Hành vi
- Chữ bài cắt 600 ký tự, giữ xuống dòng; SĐT che «•••» trước khi rời máy chủ (không che ở trình duyệt).
### 5. Xuất xứ component
| Component | Nấc | Vì sao |
|---|---|---|
| Sheet hồ sơ tin (`record-sheet.tsx`) | mở rộng | thêm một Section, cùng khuôn |
| `data-grid` (reui) | dùng | ba bảng của Gom tin S03 |
| `Skeleton`, `Alert` | dùng | tải, lỗi |
### 6. Khuôn IA đã chọn + căn cứ
Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: ngăn là chi tiết của bảng tin có sẵn; bảng Gom tin là thêm một vùng vào trang chất lượng có sẵn — không cần tra mẫu.
### 7. Thẻ việc
| Trường | Giá trị |
|---|---|
| Ai dùng | Người vận hành (vai ops) |
| Việc chính | Soi một tin S03 gộp từ những bài nào để bắt gộp nhầm, quảng cáo |
| Tần suất | mỗi ngày |
| Số bản ghi | hàng trăm trở lên |
| Thiết bị | máy tính |
<!-- UX-SPEC-TEMPLATE>>> -->

## Ngoài phạm vi

- Đổi khoá gom (GT5), nhãn rổ/quảng cáo trước khi gom (GT8), nhãn «nghi khác căn» (Hỏi-1).
- Chữ bài lên cloud hay Invest (luật 6: nội dung bài chỉ `/ops/**`, vai ops).

## Đo

Test app trên DB của lượt (`db/db-thu.sh --chay`, bản chép dữ liệu thật): câu đọc bản chữ so với đếm độc lập; `cheSdt` ma trận viết trước;
khối `gomTin` của 600 so với đếm độc lập trên lược đồ tạm; một eval `ui-check` nhìn ngăn và bảng trên bản đang chạy.
