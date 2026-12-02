# PB16 — Trang Khách API trên Ops (ops-khach-api)

Hàng PB16 của `docs/plan/lo-trinh.json` (đợt `quan-ly-khach-api-2811`, T2 có UI, chín tiêu chí, mốc MSA hạn 09/12): «Owner mở
trang Khách API trên Ops, cấp một khoá cho khách nội bộ và thấy khoá hiện đúng một lần cùng lượt dùng hôm nay». Bắt khi: ô «Khách
API đang hoạt động» trên `/ops/api-clients` từ 0 → 1 (khách nội bộ đầu tiên) không phải triển khai lại; thu hồi, xoay, sửa thoả
thuận ghi `ops_audit`; admin xem và thu hồi, chỉ owner cấp và mở lớp. Căn cứ: ROADMAP §3 mục 65 câu 3 («Chỉ owner cấp khoá và mở
lớp; admin xem và thu hồi»), câu 4 (tự xây, trang `/ops/api-clients`), câu 5, 8 (hạn mức mặc định), câu 7c (L0–L3 mặc định, owner
tắt được từng khách), rào «khoá chỉ hiện một lần trên Ops». Lược đồ PB13 (141). Khuôn khoá PB14 (`data-api/src/lib/khoa-khach.ts`)
— nhánh cắt từ `feat/data-api-kiem-khoa-khach-tu-db`. Không migration mới. Ra khỏi vùng làn M5 (`app/src/app/ops/**`) theo lời giao
của GS 02/12.

## 1. Vấn đề

Sau PB14, khoá chỉ tạo được bằng lệnh `npm run khoa:tao` trên máy có `DATABASE_URL`. Owner cần cấp, thu hồi, xoay khoá và sửa
thoả thuận bằng nút bấm, có nhật ký, không sửa biến môi trường hay triển khai lại.

## 2. Phương án

### 2.1 Quyền (thêm vào `QUYEN_OPS`, `app/src/lib/ops-access.ts`)

| Hành động | Vai tối thiểu | Vì sao |
|---|---|---|
| `api_client.read` | admin | mục 65 câu 3: admin xem |
| `api_client.revoke_key` | admin | admin thu hồi |
| `api_client.disable` | admin | tắt khách là thu hồi mọi khoá của khách một lần |
| `api_client.create` | owner | tạo khách đi kèm cấp khoá đầu tiên |
| `api_client.issue_key` | owner | chỉ owner cấp khoá |
| `api_client.rotate_key` | owner | xoay = cấp khoá mới |
| `api_client.agreement` | owner | sửa lớp, hạn mức = mở lớp |
| `api_client.enable` | owner | bật lại khách = mở lại quyền |

Bearer chung (`OPS_API_TOKEN`) không dùng được cho hành động nào (`bearer: false`): mỗi thao tác là một người thật. Viewer, ops không
thấy trang (404, như `/ops/sources`).

### 2.2 Đường ghi — `POST /api/v1/ops/api-clients` (một route, nhánh `action`)

Mỗi nhánh: `kiemQuyen(req, <hành động>)` → `trongGiaoDich(c => …; ghiAuditTrong(c, actor, "api_client.<…>", detail))`. Chi tiết
audit chỉ có mã khách, mã khoá, `key_prefix`, lớp, hạn mức — không bao giờ khoá thô.

| action | Làm gì | Trả |
|---|---|---|
| `create` | khách (`org_name`, `kind`, liên hệ) + thoả thuận mặc định theo loại (nội bộ 50.000/20.000, đối tác 5.000/2.000, L0–L3) + một khoá | khoá thô MỘT lần |
| `issue_key` | thêm một khoá cho khách | khoá thô MỘT lần |
| `rotate_key` | cấp khoá mới; khoá cũ hết hạn sau 24 giờ (`expires_at = least(expires_at, now() + 24h)`) trong cùng giao dịch — Hỏi-1 | khoá thô mới MỘT lần |
| `revoke_key` | `revoked_at = now()`, `revoked_by = <email>` | — |
| `agreement` | đóng thoả thuận đang hiệu lực (`valid_to = now()`) và chèn dòng mới (lớp ⊆ L0–L3, không rỗng; hạn mức > 0 / ≥ 0) | — |
| `disable` / `enable` | `api_clients.status` | — |

- Khoá sinh ở máy chủ bằng khuôn PB14: bản chép `app/src/lib/khoa-khach.ts` (app không nhập được `data-api/`); test so từng hàm với
  `data-api/src/lib/khoa-khach.ts` (khuôn, băm, tiền tố).
- Đăng ký route ở `app/src/lib/api-surface.ts` (chế độ `ops-session`).

### 2.3 Đường đọc

- Trang `/ops/api-clients` (server component, `isAdmin` không đạt → 404): đọc bốn bảng bằng `pool` của app — danh sách khách
  (tên, loại, trạng thái, lớp và hạn mức đang hiệu lực, số khoá còn dùng, lượt hôm nay theo giờ VN), và khoá của từng khách
  (`key_prefix`, tạo lúc, hạn, thu hồi lúc/bởi). Không bao giờ đọc hay trả `key_hash`.
- Ô «Khách API đang hoạt động» = số khách `status = 'active'` có thoả thuận đang hiệu lực và ít nhất một khoá còn dùng (chưa thu
  hồi, chưa quá hạn).
- Bảng chưa có ở nơi đang chạy (cloud chưa áp 141 — áp cần lời riêng của Mạnh) → trang hiện thông báo «Kho khách API chưa dựng ở
  đây», không nút ghi; route ghi trả 503 `API_CLIENTS_NOT_SET_UP`.

### 2.3b Hỏi-1 — xoay khoá cắt ngay hay có ân hạn? (chỉ người có)

Khuyến nghị: **ân hạn 24 giờ** — xoay cấp khoá mới và đặt `expires_at` của khoá cũ thành `now() + 24h` (hay giữ hạn cũ nếu sớm
hơn); PB14 đã coi khoá quá hạn như khoá thu hồi, nên không cần cột mới. Khách đang chạy có một ngày đổi khoá, không bị 401 lúc
owner bấm; muốn cắt ngay thì bấm «Thu hồi» khoá cũ. Lối khác: **cắt ngay** — khoá cũ thu hồi cùng giao dịch; an toàn hơn khi khoá
lộ, nhưng khách đang chạy nhận 401 ngay. AC-4 đo theo lối chọn: ân hạn → `traKhoa` của khoá cũ còn trả khoá và `expires_at` cách
lúc xoay 24 giờ ± 1 phút; cắt ngay → `traKhoa` trả `null` ngay.

### 2.4 Khoá hiện một lần

- Khoá thô chỉ nằm trong thân trả về của lời gọi `create`, `issue_key`, `rotate_key`; UI hiện trong Dialog «Khoá mới» với nút chép
  và câu «Khoá chỉ hiện lần này». Đóng Dialog hay tải lại trang → không cách nào thấy lại. Không ghi vào log, audit, toast.

### 2.5 Từ vựng và URL

- `CONTEXT.md`: thêm «Khách API» (code `ApiClient`, slug `api-clients`) và «Khoá khách» (code `ApiKey`) cùng commit với trang.
- Mục điều hướng Ops nhóm «Quản trị»: «Khách API».

## 3. Bảng phủ ca

Số đếm: bản chép DB máy thu trên M5 (02/12) — bốn bảng khách chưa có (141 chưa áp), 0 khách; `ops_audit` có; vai từ
`ops-access.ts` (viewer < ops < admin < owner).

| Chiều | Giá trị | Số | Ai đọc phía sau |
|---|---|---|---|
| Vai | viewer · ops · admin · owner · không đăng nhập | 5 | owner, admin |
| Hành động | read · create · issue_key · rotate_key · revoke_key · agreement · disable · enable | 8 | ma trận quyền 5 × 8 |
| Trạng thái khách | chưa có khách · active có khoá · active hết khoá · disabled | 4 | ô «đang hoạt động» |
| Trạng thái khoá | còn dùng · đã thu hồi · quá hạn | 3 | data-api (PB14) |
| Thoả thuận | mặc định nội bộ · mặc định đối tác · đã sửa (lớp bớt, hạn mức đổi) | 3 | data-api (PB14, PB15) |
| Nơi chạy | máy thu (có bảng) · cloud chưa áp 141 | 2 | owner |
| Đầu vào sai | tên rỗng · kind lạ · lớp rỗng/lạ · hạn mức ≤ 0 · khách không có · khoá của khách khác | 6 | owner |

Ngoài phạm vi, vì: áp 141 lên cloud và cấp khoá thật đầu tiên trên cloud (lời riêng), lịch sử lượt dùng nhiều ngày (một tuần đo
sau), gửi khoá cho khách qua kênh nào (người làm, không qua kênh điều phối).

## Đặc tả UX

### 1. Luồng

- Suôn sẻ: Ops → nhóm «Quản trị» → «Khách API» → «Thêm khách» (Dialog: tên tổ chức, loại, người liên hệ) → «Tạo và cấp khoá» →
  Dialog «Khoá mới» hiện khoá một lần, nút Chép → Đóng → bảng có một khách, ô «Khách API đang hoạt động» = 1 (điểm ra: bảng).
- Biên: chưa có khách (rỗng, nút «Thêm khách» với owner; admin chỉ thấy lời rỗng); cloud chưa dựng kho (thông báo, không nút);
  admin thấy nút «Thu hồi», «Tắt khách», không thấy nút cấp, xoay, sửa thoả thuận, thêm khách.
- Lỗi & quay lại: lời gọi ghi lỗi → toast lỗi có mã, Dialog giữ dữ liệu đã nhập; đọc lỗi → RegionError với «Thử lại».

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Khách API (danh sách) | thấy mọi khách, trạng thái và lượt hôm nay | nav Ops / Sheet chi tiết, Dialog thêm khách |
| Sheet chi tiết khách | quản khoá và thoả thuận của một khách | hàng của bảng / về bảng |
| Dialog thêm khách | tạo khách + khoá đầu | nút «Thêm khách» / Dialog khoá mới |
| Dialog khoá mới | chép khoá một lần | tạo, cấp, xoay / về bảng hay Sheet |
| Dialog sửa thoả thuận | đổi lớp, hai hạn mức | Sheet / Sheet |
| AlertDialog thu hồi, tắt | xác nhận việc khó đảo | Sheet / Sheet |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-ds-loading | Danh sách | Skeleton bảng 5 hàng | chờ |
| ST-ds-empty | Danh sách | «Chưa có khách API nào» + nút «Thêm khách» (owner) | thêm khách |
| ST-ds-error | Danh sách | RegionError «Không đọc được danh sách khách API» + «Thử lại» | thử lại |
| ST-ds-chua-dung | Danh sách | Alert «Kho khách API chưa dựng ở đây — áp migration 141 cần lời riêng» | không |
| ST-ds-co | Danh sách | Ô số «Khách API đang hoạt động», bảng khách (badge trạng thái, lớp, lượt hôm nay / trần) | mở chi tiết |
| ST-khoa-moi | Dialog khoá mới | Khoá đầy đủ, nút Chép, «Khoá chỉ hiện lần này» | chép, đóng |
| ST-ghi-loi | Dialog / Sheet | toast lỗi kèm mã, dữ liệu nhập giữ nguyên | sửa, thử lại |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Tên tổ chức bắt buộc, 1–200 ký tự; loại `internal` / `partner`; lớp chọn bằng ô tích L0–L3, phải có ít nhất một; hạn mức số
  nguyên > 0 (lượt gọi), ≥ 0 (tin có liên hệ).
- Thu hồi, xoay, tắt khách đi qua AlertDialog xác nhận; khoá mới không bao giờ vào toast.

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| `reui/frame` + `reui/data-grid` | ghép | khuôn bảng của `/ops/people`, `/ops/group-cards` |
| `reui/badge` | dùng | trạng thái khách, khoá |
| `ui/sheet` | dùng | chi tiết khách bên phải, giữ bảng phía sau |
| `ui/dialog`, `ui/alert-dialog` | dùng | thêm khách, khoá mới, sửa thoả thuận; xác nhận việc khó đảo |
| `ui/field`, `ui/input`, `ui/select`, `ui/checkbox` | dùng | form |
| `sonner` | dùng | báo kết quả ghi |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: một danh sách khách (vài chục) và thao tác theo từng khách — cùng khuôn `/ops/group-cards` (data-grid → Dialog) và
`/ops/people` (bảng → chi tiết) trong `.claude/skills/onehub-ui/routes.md`; luồng hiển nhiên, không tra thêm.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | owner (cấp, sửa), admin (xem, thu hồi) |
| Việc chính | cấp, thu hồi, xoay khoá và chỉnh thoả thuận cho khách API |
| Tần suất | hiếm |
| Số bản ghi | vài chục |
| Thiết bị | máy tính |
