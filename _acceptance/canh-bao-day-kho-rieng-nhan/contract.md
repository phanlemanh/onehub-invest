---
schema_version: 1
feature: "Token gửi cảnh báo trên máy thu chỉ có quyền trên một kho riêng chỉ để nhận cảnh báo; nó không còn ghi được mã vào kho điều phối"
slug: canh-bao-day-kho-rieng-nhan
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-06-canh-bao-day-kho-rieng-nhan-design.md
approved_by: Mạnh
approved_at: 2026-12-06
---

# Acceptance Contract: canh-bao-day-kho-rieng-nhan

## Context

Hàng VH17 (mốc MSV1 08/12). Mạnh chọn «mở hợp đồng mới» cho Ngoài-2 ở Cổng Bằng chứng VH1b 05/12: gửi `repository_dispatch` đòi
quyền Contents ghi, nên token cảnh báo ghi được mã vào kho điều phối. VH1b đã gộp và Mạnh cho cài ngay với `onehub-coord`
(06/12); vòng này đổi đích sang một kho riêng tư chỉ để nhận cảnh báo và thêm phép thử quyền. Tạo kho, token và đẩy workflow là
việc của Mạnh và người vận hành sau gộp.

## Criteria

- AC-1 (đích là kho nhận, đầu-cuối trong giả lập): Given gốc kho tạm có bộ đẩy thật, `gh` giả nối dispatch vào `cai-xu-ly.mjs` và
  ghi sổ mọi lời gọi, đồng hồ giả, When chạy lượt qua bọc token theo nhịp 300 giây, cấy chuỗi DOWN `s03` rồi hồi hai lượt, Then
  mọi lời gọi `gh` mang kho nhận (`repos/<kho nhận>/dispatches`, `repo view <kho nhận>`, `issue list -R <kho nhận>`) và 0 lời gọi
  mang `onehub-coord`; đúng 1 issue mở ở kho nhận, giờ mở − giờ cấy ≤ 35′; issue đóng sau hai lượt hồi. Ca đổi kho giữa sự cố:
  tệp trạng thái SINH bằng bộ đẩy thật chạy với hằng cũ (không viết tay) đang giữ `s03` đã gửi `mo`, rồi đổi hằng, hai lượt gửi
  lỗi thoát 4 (khoảng hở token), rồi token đúng → log có dòng «đổi kho», đúng 1 issue mở ở kho nhận trong lượt đầu có token đúng,
  đóng sau hai lượt hồi, 0 lời gọi tới kho điều phối. Chiều đỏ: bản chép `gui.mjs` giữ hằng cũ thì ca đỏ gọi «onehub-coord»;
  bản chép bỏ nhánh lệch kho thì ca đổi kho đỏ gọi «đổi kho».
- AC-2 (kho điều phối bị cấm): Given bộ đẩy, When lượt chạy với `--kho phanlemanh/onehub-coord`, với cùng tên khác hoa thường
  (`PhanLeManh/OneHub-Coord`), hoặc `taoBoGui({ kho })` nhận các tên ấy, Then lượt thoát 4, một dòng log có chữ «kho điều phối bị
  cấm», 0 lời gọi `gh`, tệp trạng thái không đổi băm; kho nhận và một kho riêng tư khác vẫn gửi được (đối chứng). Chiều đỏ: bản
  chép bỏ phép cấm thì ca đỏ gọi «kho điều phối bị cấm».
- AC-3 (phép thử quyền): Given `gh` giả phát lại đúng khuôn đầu ra của `gh api --include` (thành công: thoát 0, dòng trạng thái
  đầu stdout, stderr rỗng; lỗi HTTP: thoát 1, dòng trạng thái đầu stdout; lỗi kết nối: thoát 1, không dòng trạng thái — khuôn
  401 và lỗi kết nối ghi một lần từ `gh` thật với `GH_TOKEN` giả, không cần token thật), When chạy `canh-bao-day.mjs
  --kiem-quyen`, Then ma trận viết trước (bảng §2.1 của thiết kế, bốn lời gọi) cho đúng mã thoát và dòng in từng ô: (404, 404,
  404, 204) và (404, 403, 403, 204) → thoát 0 «kiem-quyen: ĐẠT»; lời gọi 1 trả 200 → thoát 6 «đọc được kho điều phối»; lời gọi 2
  trả 204 → 6 «ghi được kho điều phối»; lời gọi 3 trả 201 → 6 «ghi được nội dung kho điều phối»; lời gọi 4 trả 404 → 6 «không gửi
  được kho nhận»; lỗi kết nối ở bất kỳ lời gọi nào → 6 «không kiểm được», không bao giờ ĐẠT. Bốn lời gọi đúng đích, dispatch mang
  `event_type: kiem-quyen`; lượt không ghi tệp trạng thái, không gửi gói `canh-bao`. `--kiem-thu-hoi`: 401 → thoát 0 «token đã thu
  hồi»; 200 → 6 «token cũ còn sống»; lỗi kết nối → 6 «không kiểm được». Chiều đỏ: bản chép đọc mã từ stderr thì ô ĐẠT (thoát 0,
  stderr rỗng) đỏ gọi «kiem-quyen: ĐẠT»; bản chép coi lỗi kết nối là từ chối thì ca đỏ gọi «không kiểm được».
- AC-4 (phép thử quyền qua bọc, không lộ token): Given tệp token mang chuỗi gác (sentinel) quyền 0600, When chạy
  `cai-boc.mjs --kiem-quyen` và `cai-boc.mjs --kiem-thu-hoi` với `gh` giả ghi sổ biến môi trường nó nhận, Then `gh` nhận
  `GH_TOKEN` = giá trị tệp, bọc trả đúng mã thoát của con (0 khi ĐẠT, 6 khi lệch); sentinel không có trong stdout, stderr, log ở
  mọi ca; `cai-workflow.yml` chỉ kích bởi
  `types: [canh-bao]` nên gói `kiem-quyen` không kích workflow (đọc YAML, chiều đỏ: bản chép thêm `kiem-quyen` vào `types` thì ca đỏ
  gọi «kiem-quyen»).
- AC-5 (không còn đường gửi tới kho cũ): Given cây mã sau vòng, When quét `scripts/canh-bao-day.mjs`, `scripts/canh-bao-day/**`,
  `scripts/lib/canh-bao/**` và `docs/ops/canh-bao-day.md` tìm chuỗi `onehub-coord`, Then chuỗi chỉ còn ở đúng hằng `KHO_CAM` của
  `gui.mjs`, ở các tệp test, và ở mục «Đổi kho» của runbook; mọi hằng hay mặc định đích gửi (`KHO_MAC_DINH`, mặc định của
  `taoBoGui`, mặc định `kho` của `luot`) trỏ kho nhận. Chiều đỏ: bản sao cây thêm một dòng `kho = "phanlemanh/onehub-coord"` vào
  `canh-bao-day.mjs` thì ca đỏ gọi tên tệp và dòng.
- AC-6 (hồ sơ áp và runbook) (judgment): Given `ho-so-ap.md` và `docs/ops/canh-bao-day.md`, Then hồ sơ áp có đủ năm thứ (lệnh áp
  theo thứ tự §2.2 của thiết kế, số chạy thử, sao lưu hay trạng thái trước, cách lùi, lệnh kiểm sau gồm `--kiem-quyen` ĐẠT và diễn
  tập sự cố thật ≤ 35′ qua kho nhận), có bước thu hồi token cũ kèm `--kiem-thu-hoi` trên tệp token cũ (401), có bước ghi số kho
  token mới đã chọn (phải 1), có bước gỡ workflow cũ khỏi kho điều phối, có câu nói khoảng hở giữa kéo `main` và thay tệp token; runbook nói token chỉ trên kho nhận với ba quyền, đích gửi là kho nhận, và không câu nào bảo agent
  tạo, đọc, in hay cầm token.

## Coverage

Trục: kho (điều phối · nhận · riêng tư khác) × lời gọi (dispatch · đọc kho · liệt issue) × kết (được · từ chối · lỗi mạng) × nơi
(giả lập · máy thu thật sau ký).
- Kho nhận × mọi lời gọi × được → AC-1 (đầu-cuối), AC-3 lời gọi 4.
- Kho điều phối × dispatch, đọc, ghi nội dung × từ chối → AC-3 lời gọi 1–3; bị cấm ở phía máy → AC-2.
- Kho điều phối × được (token còn quyền) → AC-3 ô đỏ «đọc được», «ghi được», «ghi được nội dung».
- Token cũ × thu hồi → AC-3 `--kiem-thu-hoi`, chạy thật ở hồ sơ áp (AC-6).
- Đổi kho giữa sự cố đang mở → AC-1 ca đổi kho.
- Lỗi mạng × mọi lời gọi → AC-3 «không kiểm được».
- Kho riêng tư khác → AC-2 (đối chứng: không cấm nhầm); token có quyền thêm một kho khác → không đo được bằng máy (GitHub không
  cho token tự liệt kê kho), số kho đọc trên trang token ghi ở hồ sơ áp (AC-6).
- Đường gửi phụ còn trỏ kho cũ → AC-5.
- Máy thu thật: thứ tự chuyển, `--kiem-quyen`, diễn tập ≤ 35′ trong hồ sơ áp → AC-6 (máy chỉ chấm hồ sơ; chạy thật sau chữ ký).
- Bỏ quét hình thái đầy đủ: xem sổ quyết định (dòng «bỏ coverage-scan»).

## Đường đo

- Issue mở ≤ 35′ qua kho nhận và tự đóng khi hồi: số phút từ ca `VH17-AC-1` (giả lập) và từ diễn tập thật ở bước 7 hồ sơ áp · AC-1, AC-6
- Đẩy vào kho điều phối bị từ chối: mã HTTP lời gọi 2 (dispatch) và 3 (tạo blob) của `--kiem-quyen` ở bước 6, 10 hồ sơ áp · AC-3, AC-4, AC-6
- Token cũ đã thu hồi: mã 401 của `--kiem-thu-hoi` trên tệp token cũ ở bước 8 hồ sơ áp · AC-3, AC-6
- Runbook ghi đúng kho và quyền: hội đồng đọc `docs/ops/canh-bao-day.md` · AC-6

## Out of scope

- Tạo kho nhận, tạo và thu hồi token, đẩy workflow lên kho nhận, xoá workflow cũ ở kho điều phối — việc của Mạnh và người vận
  hành sau gộp (Hỏi-1, Hỏi-2).
- Node ổn định cho plist và lượt cài lại (VH15).
- Nhắc khi workflow nhận hỏng mà vẫn nhận dispatch (Ngoài-4 VH1b, Known limits).
- Dead-man ngoài máy (VH4).

## Notes

- Đích gửi là hằng trong mã; launchd chạy mã từ checkout chính nên đổi kho xảy ra lúc kéo `main`, không cài lại plist.
- Ca test ở tệp mới `scripts/canh-bao-day/kho-nhan.test.mjs` để không chồng `cai.test.mjs` mà VH15 sửa. `docs/ops/canh-bao-day.md`
  có thể chồng VH15: hàng gộp sau lấy main.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-08:
  - Ngoài-1: Thẻ cổng và trang bằng chứng từng lệch nhau, s4-args.json còn là bản lượt 2; người đọc hồ sơ có thể hiểu sai tình trạng thẻ.
  - Ngoài-2: Trang bằng chứng ghi sai lý do mang E5 sang cho một kết quả vẫn đạt.
  - Ngoài-3: Sửa dữ liệu mẫu của E3, E4 về sau có thể không kích hai phép kiểm này chạy lại.
  - Ngoài-5: Phép kiểm bộ test dữ liệu thật (E7) không chạm mã cảnh báo, nên không chứng minh thêm gì cho việc gửi đúng kho.
  - Ngoài-6: Gõ tên kho điều phối dạng địa chỉ đầy đủ thì công cụ không chặn ngay mà báo lỗi gửi; token không đủ quyền ghi vào kho điều phối.
  - Ngoài-7: Phép thử quyền chưa đo với ca thành công thật của gh; khuôn thật lộ ở bước kiểm quyền trên máy thu sau khi ký.
