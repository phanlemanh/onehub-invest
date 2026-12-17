# VH17 — token cảnh báo chỉ ghi được một kho riêng chỉ để nhận cảnh báo

Hồ sơ: `_acceptance/canh-bao-day-kho-rieng-nhan/` · hàng VH17 (T3, mốc MSV1 08/12) · đứng trên VH1b (#681, đã gộp `d7bbf8ab7`).

## 1. Vấn đề

VH1b (Ngoài-2 ở Cổng Bằng chứng 05/12) cho bộ đẩy gửi `repository_dispatch` tới `phanlemanh/onehub-coord`. Gửi dispatch đòi
quyền **Contents: Read and write** trên kho đích, nên token cất ở máy thu ghi được mã vào kho điều phối — kho chứa lệnh `tin`,
sổ đợt và mọi lời giao mà các phiên Claude và ZCode chạy theo. Bộ xử lý của workflow nằm ở `.github/canh-bao/xu-ly.mjs`, ngoài
`.github/workflows/`, nên token lộ là đẩy được mã sẽ chạy mỗi lần có cảnh báo. Mạnh chọn «mở hợp đồng mới» cho mục này.

Mạnh cho cài VH1b ngay với `onehub-coord` (06/12 07:26Z, «Theo khuyến nghị cả ba»), nên vòng này là **đổi kho sau khi đã chạy**,
không phải cài lần đầu.

## 2. Hướng đã chọn

Một kho riêng tư mới chỉ để nhận cảnh báo — khuyến nghị `phanlemanh/onehub-canh-bao` (Hỏi-1). Kho chỉ chứa workflow nhận và
issue cảnh báo. Token mới chỉ chọn kho này (Contents đọc-ghi, Issues chỉ đọc, Metadata chỉ đọc). Token lộ thì người cầm nó chỉ
ghi được kho nhận — trong đó không có gì ngoài workflow mở issue; kho điều phối không còn trong tầm.

| Mảnh | Đổi gì |
|---|---|
| `scripts/lib/canh-bao/gui.mjs` | `KHO_MAC_DINH` → kho nhận; thêm `KHO_CAM = "phanlemanh/onehub-coord"`: `taoBoGui` ném `LoiGui` khi kho đích là kho cấm (so không phân biệt hoa thường — tên kho GitHub không phân biệt); thêm `kiemQuyen()` |
| `scripts/canh-bao-day.mjs` | cờ `--kiem-quyen` (bốn phép thử quyền) và `--kiem-thu-hoi` (token đã thu hồi): chạy rồi thoát, không xét điều kiện, không ghi trạng thái; tệp trạng thái mang khoá `kho`, lệch kho đích thì bỏ phần điều kiện của trạng thái cũ (§2.3) |
| `docs/ops/canh-bao-day.md` | kho nhận ở mọi chỗ nói đích gửi; mục Token chỉ kho nhận; mục «Đổi kho» (thứ tự chuyển, thu hồi token cũ, gỡ workflow cũ ở kho điều phối) |
| `_acceptance/canh-bao-day-kho-rieng-nhan/ho-so-ap.md` | thứ tự chuyển trên máy thu, năm thứ |
| `scripts/canh-bao-day/kho-nhan.test.mjs` (mới) | ca VH17-AC-1…5; tệp riêng để không chồng `cai.test.mjs` mà VH15 đang sửa |
| `scripts/canh-bao-day.test.mjs` | một assert đổi đích (dòng 289) |

Không đổi: plist và bộ cài (`cai.mjs`), bọc token (`cai-boc.mjs`), workflow và bộ xử lý (`cai-workflow.yml`, `cai-xu-ly.mjs`) —
chúng chép nguyên sang kho nhận bằng `xuat-workflow --dich`. Đích gửi là hằng trong mã, launchd chạy mã từ checkout chính, nên
đổi kho xảy ra lúc kéo `main` sau gộp: **không cần cài lại plist** cho VH17 (lượt cài lại duy nhất là của VH15).

### 2.1 Phép thử quyền `--kiem-quyen`

Chạy qua bọc token y như lượt thường: `CANH_BAO_TOKEN_TEP=… node scripts/canh-bao-day/cai-boc.mjs --kiem-quyen`. Bốn lời gọi
`gh api --include` bằng `GH_TOKEN` bọc đặt:

| # | Lời gọi | Kỳ vọng | Lệch thì |
|---|---|---|---|
| 1 | `gh api repos/phanlemanh/onehub-coord` | HTTP 404 (token không thấy kho) | «đọc được kho điều phối» |
| 2 | `gh api repos/phanlemanh/onehub-coord/dispatches -X POST` loại `kiem-quyen` | HTTP 404 hoặc 403 | «ghi được kho điều phối» (2xx) |
| 3 | `gh api repos/phanlemanh/onehub-coord/git/blobs -X POST` (một blob vài byte) | HTTP 404 hoặc 403 | «ghi được nội dung kho điều phối» (2xx) |
| 4 | `gh api repos/<kho nhận>/dispatches -X POST` loại `kiem-quyen` | HTTP 204 | «không gửi được kho nhận» |

Bốn dòng đúng → thoát 0, in `kiem-quyen: ĐẠT`. Lệch hay lỗi khác (mạng, hết giờ, mã HTTP không đọc được) → thoát 6, in dòng gọi
tên phép thử lệch; lỗi mạng không bao giờ thành ĐẠT. Mã HTTP đọc từ dòng trạng thái đầu stdout của `gh api --include`
(`HTTP/2.0 204 …`) — `gh` thành công thì thoát 0 và stderr rỗng, nên không đọc mã từ stderr; stdout không có dòng trạng thái
(lỗi kết nối) → «không kiểm được». Loại `kiem-quyen` không kích workflow (workflow chỉ nhận `types: [canh-bao]`), nên phép thử ở
kho nhận không mở issue nào.

Lời gọi 3 đo đúng ngưỡng «đẩy commit bị từ chối»: tạo blob là bước đầu của mọi lần đẩy qua API và đòi Contents ghi; blob không
gắn ref nào, nên nếu lọt cũng không để lại nhánh hay commit lạ (GitHub dọn đối tượng mồ côi). Lời gọi 2 đo thêm đường dispatch.
Không đẩy commit thật — đẩy mà lọt thì để lại nhánh lạ trên kho điều phối. Lời gọi 4 là đối chứng dương: cùng token, cùng máy,
gửi được.

`--kiem-thu-hoi` dùng cho token cũ sau khi Mạnh thu hồi: một lời gọi `gh api --include user`; HTTP 401 → thoát 0 «token đã thu
hồi»; mã khác hay lỗi mạng → thoát 6. Chạy qua bọc với `CANH_BAO_TOKEN_TEP` trỏ tệp token cũ Mạnh giữ riêng (hồ sơ áp bước 5, 8).

Phép thử không chứng token chỉ có MỘT kho: GitHub không cho token tự liệt kê kho nó được chọn. Số kho đã chọn đọc trên trang token
của Mạnh và ghi vào hồ sơ áp (bước 3).

### 2.3 Đổi kho giữa một sự cố đang mở

Tệp trạng thái của bộ đẩy giữ điều kiện đã gửi `mo`. Đổi kho mà giữ nguyên phần ấy thì bộ đẩy coi `s03` đã có issue, không gửi
lại tới kho nhận, và issue ở kho điều phối bị đóng tay ở bước 9 — sự cố không còn issue nào. Nên tệp trạng thái mang khoá `kho`;
lượt thấy `kho` khác kho đích (hoặc vắng, tức tệp ghi trước VH17) thì bỏ phần điều kiện cũ, ghi một dòng log
`canh-bao: đổi kho <cũ> → <mới> — gửi lại mọi điều kiện đang đỏ`, rồi xét như lượt đầu: điều kiện còn đỏ mở issue mới ở kho
nhận trong lượt ấy. Khoá lượt và phần ngoài điều kiện giữ nguyên.

### 2.2 Thứ tự chuyển trên máy thu (hồ sơ áp)

1. Mạnh tạo kho nhận riêng tư, bật Actions, Watch mức Issues (Hỏi-1).
2. Người vận hành chạy `xuat-workflow --dich <bản sao kho nhận>`, commit, đẩy lên kho nhận.
3. Mạnh tạo token mới chỉ trên kho nhận, giữ sẵn, CHƯA thay tệp (Hỏi-2).
4. GS gộp PR, kéo `main` vào checkout chính **khi Mạnh sẵn sàng**; Mạnh thay tệp token ngay sau đó (cùng khung 5′).
5. ZV chạy `--kiem-quyen` qua bọc → ĐẠT.
6. Diễn tập sự cố thật qua kho nhận (bốn bước của hồ sơ áp VH1b, kho đổi tên): issue mở ≤ 35′, tự đóng khi hồi.
7. Mạnh thu hồi token cũ có quyền trên kho điều phối; `--kiem-thu-hoi` trên tệp token cũ → 401; người vận hành xoá hai tệp
   workflow cũ khỏi kho điều phối.

Khoảng hở: giữa bước 4 (mã mới gửi tới kho nhận) và lúc tệp token mới vào chỗ, lượt gửi lỗi thoát 4; bộ đẩy giữ việc `mo` để lượt
sau gửi lại (luật VH1, §2.3), nên cảnh báo trễ chứ không mất. Hồ sơ áp ghi số lượt lỗi thật.

## 3. Phủ

Trục: kho (điều phối · nhận) × lời gọi (dispatch · đọc · liệt issue) × kết (được · từ chối · lỗi mạng) × nơi (giả lập · máy thu
thật sau ký). Không gian hẹp, kê tay ở `## Coverage` của hợp đồng (sổ d-10).

## 4. Ngoài phạm vi

Tạo kho, tạo và thu hồi token, đẩy workflow lên kho nhận, xoá workflow cũ ở kho điều phối (việc của Mạnh và người vận hành, sau
gộp). Node ổn định cho plist (VH15). Nhắc sau 6 giờ khi workflow nhận hỏng (Ngoài-4 VH1b, Known limits). Dead-man ngoài máy (VH4).
