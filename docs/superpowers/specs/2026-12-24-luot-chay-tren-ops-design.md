# BT6b xem lượt chạy trên Ops: thiết kế

Hồ sơ: `_acceptance/luot-chay-tren-ops/`. Hạng T2. Dựng trên BT6 sổ lượt chạy mọi job (đã áp máy thu 24/12).

## 1. Kết quả cần

Người vận hành mở `/ops/collections` ở máy thu và trả lời được ba câu mà không mở nhật ký: tác vụ nào của nguồn nào đã chạy trong 7 ngày,
mỗi lượt lúc nào và bao lâu, lượt hỏng thì hỏng ở bước nào.

Trạng thái trước vòng: trang chỉ có lưới «Máy móc», mỗi tác vụ một dòng nhật ký cuối. Sổ `job_step_runs` đã có số nhưng không màn nào đọc.

## 2. Số đọc từ đâu

- View `job_runs` (migration 182) là chỗ duy nhất định nghĩa một lượt và kết quả của nó. App không tính lại kết quả từ dòng bước.
- Một câu đọc các lượt có `started_at` từ 00:00 giờ VN của sáu ngày trước; một câu lấy giờ lượt đầu tiên có ghi giờ theo (lịch, tác vụ) và
  `max(loaded_at)`. Hai câu chạy trong một giao dịch chỉ đọc, hạn 5 giây; quá hạn hay lỗi thì vùng hiện lỗi, phần còn lại của trang vẫn hiện.
- View gom trọn bảng (24/12: khoảng 31 nghìn dòng, thêm khoảng 4,4 nghìn dòng mỗi ngày). Bước đầu của kế hoạch là đo câu này trên bảng cỡ
  90 ngày (400 nghìn dòng); quá 2 giây thì dừng, báo giám sát, không tự thêm chỉ mục hay bảng gộp (đó là migration, đổi hạng).
- Lượt cũ trước 22/12 không có giờ trong nhật ký, nên không xếp được vào ngày nào. Ngày trước mốc ấy hiện ô nét đứt «chưa ghi giờ», không
  phải «không có lượt». Đủ bảy ngày có giờ từ khoảng 29/12.

## 3. Bản máy chủ (cloud) của Ops

Sổ lượt chạy chỉ ở DB máy thu; vòng này không đưa nó lên máy chủ.

- Pha này (trong vòng): xem được ở Ops máy thu. Trên máy chủ, vùng «lượt chạy 7 ngày» đứng trong hộp «Phần còn lại của trang chưa có số trên
  máy chủ». Không truy vấn bảng sổ ở đó, không sửa `push-ops-facts.mjs`, `sync-cloud.mjs`, migration.
- Pha sau (hàng riêng, cần lời riêng của Mạnh): hai lối.
  - Thêm một khối đã gộp vào bản tin `ops_heartbeat`: không DDL, chỉ nhãn và số đếm, trễ tối đa 15 phút. Đây là lối khuyên. Vẫn là đưa dữ
    liệu mới lên cloud.
  - Đồng bộ bảng sổ: cần DDL trên cloud, và tên bước thô có thể mang tên nguồn thật nên phải che trước.

## 4. Danh mục tác vụ và nhãn

`app/src/lib/luot-chay-danh-muc.ts` khai nhãn tiếng Việt cho 7 mục đã có sổ và 18 lịch chưa có. Tên trong sổ mà mang tên nguồn thật thì
danh mục ghi băm `sha256:`; câu SQL trả băm của tên và app so băm với băm. Tên thô và câu lỗi của DB không vào giá trị trung gian nào của lượt dựng, vì `next dev` đẩy chúng xuống trình duyệt qua kênh gỡ lỗi (E14).

- Bước không có nhãn: «bước n/N (chưa có nhãn)». Bước tệp bọc đã in mà bên ghi chưa khai thì sổ không có số thứ tự: n là vị trí của bước trong lượt,
  N không nhỏ hơn n. Tác vụ lạ: «Tác vụ chưa có nhãn», kèm mã nguồn nếu sổ có, và số thứ tự khi có nhiều.
  Tên lịch, tên tác vụ, tên bước lấy từ sổ không bao giờ xuống trình duyệt, kể cả khi đã có nhãn: máy chủ đổi sang nhãn trước khi truyền.
- Lịch khai «chưa đo» mà sổ đã có số thì hiện như tác vụ đã đo, không đợi sửa danh mục.
- Lịch `s16-thuoc-tinh` đã gỡ khỏi máy, nên không đứng trong danh mục app; dòng khai của pipeline sẽ được bỏ trong vòng ZC36.
- Test so danh mục app với `MUC`, `CHUA_IN` của pipeline: lệch tên lịch, tác vụ, mã nguồn, hay thứ tự bước thì đỏ.

Sáu lịch ở ba dòng sau không chờ hàng nào: chúng sẽ tiếp tục là «Chưa đo».

| Lý do chưa đo | Lịch |
|---|---|
| Nhật ký chưa ghi giờ từng bước: 12 lịch, chờ ZC36, ZC37 | S01 ×2, S02, S06 ×2, S08, S09, S10, đo chỉ tiêu, sao lưu ×3 |
| Chạy quá dày, có cảnh báo riêng | S03 ×2, cảnh báo dây, áp lệnh Ops |
| Chỉ chạy khi cơ sở dữ liệu chưa lên | bật cơ sở dữ liệu |
| Chạy liên tục, không chia lượt | cổng nhận tin |

## 5. Bảng phủ ca

Số đếm từ nhật ký thật của máy thu lúc 05:52 ngày 24/12, chỉ lượt có giờ. Người đọc đầu ra phía sau: người vận hành trên màn; chưa máy nào đọc.

| Tác vụ | Lượt | Xong | Hỏng | Dừng giữa chừng |
|---|---|---|---|---|
| S03 nạp 15 phút | 119 | 118 | 1 (bước 2) | 0 |
| S03 nạp đêm | 2 | 2 | 0 | 0 |
| S03 đọc gộp trong lượt đêm | 2 | 2 | 0 | 0 |
| S05 thu và nạp | 8 | 2 | 0 | 6 (sau bước 1) |
| S06 chế biến hằng ngày | 4 | 4 | 0 | 0 |
| Đồng bộ máy chủ | 87 | 84 | 3 (bước 2) | 0 |
| Nạp sổ lượt chạy | 106 | 106 | 0 | 0 |
| Lượt không có giờ (trước 22/12) | 3.752 | ngoài phạm vi, vì không biết ngày | | |

Trong 25 tác vụ có 7 đã đo. Ba nguồn có số, nhưng không cùng nghĩa: S05 đo cả bước thu lẫn nạp; S03 đo nạp, đọc gộp; S06 mới đo phần chế biến,
hai lịch thu của S06 chưa đo. Chú thích trên màn nêu cả nguồn chưa đo lẫn nguồn mới đo một phần.

S05 mang nhãn «Tạm dừng» trong sổ nguồn nhưng lịch vẫn chạy bốn lần mỗi ngày (ROADMAP §2.3); nhãn ấy chỉ tắt đo độ tươi.

Ca chưa gặp trong 7 ngày thật, phải cấy: lượt đang chạy; bước lạ; tác vụ lạ; hai bước cùng hỏng; lượt vắt nửa đêm; sổ ngừng nạp.

## 6. Giao diện

Kế hoạch bảy dòng (ReUI):

1. Bề mặt: vận hành. 2. Khuôn: Dashboard grid. 3. Khung: Frame. 4. Mật độ: mặc định của `StatusGrid`.
5. Vùng: cảnh báo sổ cũ (khi có) · bảng tác vụ có tab · chú thích · ngăn từng lượt.
6. Trạng thái: đang tải (khung xương trong Suspense) · trống · lỗi có «Thử lại» · sổ cũ · chưa đo.
7. Chuyển động: chỉ ngăn chi tiết, do thành phần có sẵn.

Vùng đứng sau lưới «Nguồn và lệnh», trước «Nguồn kho».

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: mở Thu thập → đọc dải 7 ngày và cột «Lượt hỏng, dừng» → bấm tên tác vụ → ngăn liệt kê từng lượt, chọn tab «Hỏng» → biết bước và mã thoát (điểm ra: đóng ngăn)
- Biên: tác vụ chưa đo không bấm được và nói lý do; ngày trước 22/12 là ô nét đứt; lịch hay bước lạ vẫn hiện
- Lỗi & quay lại: không đọc được sổ → hộp đỏ trong vùng, «Thử lại» tải lại trang; các vùng khác vẫn dùng được

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Vùng «Lượt chạy 7 ngày» trong Thu thập | Chỉ ra tác vụ nào có lượt hỏng và hỏng ở bước nào | thanh bên Ops / ngăn từng lượt |
| Ngăn từng lượt | Xem mọi lượt của một tác vụ, lọc theo kết quả | bấm tên tác vụ hoặc dải 7 ngày / đóng về bảng |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-luotchay-loading | Lượt chạy 7 ngày | khung xương sáu hàng trong khung có tiêu đề | chờ; vùng khác đã dùng được |
| ST-luotchay-empty | Lượt chạy 7 ngày | «Chưa có lượt chạy nào trong 7 ngày» · «Tác vụ «Nạp sổ lượt chạy» ghi sổ mỗi 15 phút.» | Tải lại |
| ST-luotchay-error | Lượt chạy 7 ngày | «Không đọc được sổ lượt chạy» · «Thử lại sau giây lát; nếu vẫn lỗi, kiểm cơ sở dữ liệu của máy thu.» | Thử lại |
| ST-luotchay-stale | Lượt chạy 7 ngày | «Sổ lượt chạy ngừng cập nhật» kèm giờ nạp cuối; bảng vẫn hiện | kiểm tác vụ nạp sổ |
| ST-luotchay-ready | Lượt chạy 7 ngày | bảng tác vụ, hàng có lượt hỏng đứng đầu | bấm tên tác vụ |
| ST-luotchay-unmeasured | Lượt chạy 7 ngày | nhãn «Chưa đo» kèm lý do | không cần làm gì |
| ST-luotchay-cloud | Thu thập trên máy chủ | «lượt chạy 7 ngày» trong hộp «Phần còn lại của trang chưa có số trên máy chủ» | xem ở Ops máy thu |
| ST-nganluot-ready | Ngăn từng lượt | từng lượt: giờ bắt đầu, kết quả, bước hỏng, thời lượng | lọc theo tab, đóng |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Thứ tự hàng: có lượt hỏng · có lượt dừng giữa chừng · không lượt hỏng · không có lượt · chưa đo; trong nhóm theo mã nguồn, «Hệ thống» cuối.
- Tab «Có lượt hỏng» và «Dừng giữa chừng» đếm riêng; tác vụ có cả hai loại đứng ở cả hai tab.
- Lượt ngắn mà tệp bọc cho phép (Đồng bộ máy chủ, 1 hoặc 4 bước) vẫn «Xong», kèm chữ «Chạy 4/11 bước». Trong hai giờ đầu sổ còn để
  lượt ấy là đang chạy: màn nói thêm «đã chạy 4/11 bước, có thể đã xong», không tự đổi kết quả.
- Tác vụ trong danh mục mà sổ chưa có dòng nào ghi giờ thì «Chưa đo».
- Màu một ngày theo kết quả xấu nhất: hỏng, dừng giữa chừng, xong, đang chạy.
- Dải 7 ngày có nhãn đọc màn đủ bảy ngày; màu không phải dấu hiệu duy nhất (số đếm và chữ ở cột «Lượt hỏng, dừng», thẻ nổi khi rê).
- 375 px: tên tác vụ và dải 7 ngày nằm trong tầm nhìn, cột còn lại cuộn trong khung; trang không cuộn ngang.

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| StatusGrid | dùng | lưới có tab của chính trang này |
| InsightGrid | dùng | bảng có phân trang trong ngăn |
| Sheet, Tabs, HoverCard, Alert, Empty, Skeleton, Badge | dùng | bản đã cài |
| Dải 7 ngày | ghép | theo dải lịch sử chạy của block solution-dev-ops-1, đổi từ 20 lượt sang 7 ngày |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: công cụ tra mẫu không nối được hôm 24/12; lấy từ block solution-dev-ops-1 đã nằm trong danh mục của kho, cùng việc: lưới tác vụ có dải lịch sử, ngăn liệt kê lượt.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | người vận hành |
| Việc chính | biết lượt nào hỏng và hỏng ở bước nào |
| Tần suất | mỗi ngày |
| Số bản ghi | 25 tác vụ; vài trăm tới vài nghìn lượt trong 7 ngày |
| Thiết bị | cả hai |
<!-- UX-SPEC-TEMPLATE>>> -->

## 7. Tệp chạm

- Mới: `app/src/lib/luot-chay.ts` (kiểu, hàm thuần), `luot-chay-danh-muc.ts` (nhãn), `luot-chay-doc.ts` (đọc DB, chỉ máy chủ Next);
  `app/src/components/ops/collections/luot-chay.tsx`, `luot-chay-ngan.tsx`, `luot-chay-vung.tsx` (nạp trong Suspense); `app/tests/luot-chay*.test.tsx`.
- Sửa: `collections-view.tsx`, `collections-content.tsx`; `CONTEXT.md` (thuật ngữ «Lượt chạy»); `.claude/skills/onehub-ui/catalog.md`.
- Bản mẫu bấm được ở Cổng Phạm vi dùng chính `luot-chay.tsx`, `luot-chay-ngan.tsx` với số đọc từ nhật ký; trang mẫu không nằm trong cây.

## 8. Lùi

Hoàn lại PR. Vòng không ghi DB, không migration, không lịch mới.

## 9. Kiểm trên màn thật sau khi gộp

App Ops trên máy thu không chạy thường trực; ai xem thì mở từ checkout chính. Vì vậy không có bước dựng lại, chỉ cần checkout chính đã kéo `main`.

1. Mở: `npm --prefix app run dev -- -p 3456` từ checkout chính, đăng nhập, vào `/ops/collections#luot-chay`.
2. Đếm trên sổ máy thu (chỉ đọc, dưới khoá s4): số lượt có giờ theo từng tác vụ trong bảy ngày VN, cùng câu đếm của `probes/ban-chep.sh`.
3. Ghi hai cột số cạnh nhau, kèm giờ, vào `ap-may-thu.md`. Lệch thì báo giám sát, không sửa cho khớp.
4. Tắt máy chủ đã mở. Không ghi gì vào DB. Lùi: hoàn lại PR rồi kéo `main`.
