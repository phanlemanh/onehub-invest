# Review findings: ops-khach-api (round 2)

Soát mã ngữ cảnh mới trên 7a7075f63 (tác tử riêng, chỉ đọc: hợp đồng, evals, sổ quyết định, báo cáo vòng 1, `probes/pha.mjs`,
`probes/bay-ca.mjs`, thiết kế 2026-12-02, diff cả hàng và diff vòng 2, mã route, trang, thành phần, test, migration 141). Không
có lỗi mã nào làm hành vi trái câu AC-1…AC-9; không có mục high. Lỗi vòng 1 đã sửa: hộp «Khoá mới» chặn Esc và bấm ra ngoài; mã
khách, mã khoá kiểm khuôn UUID (hết ca 500); hạn mức kiểm khoảng int4.

## Trong hợp đồng

Các mục dưới là phép đo hẹp hơn câu AC; hành vi hiện tại đúng, nên không làm vòng này REJECT.

- **Lượt dùng hôm nay đo trên dữ liệu đọc, không đo trên ô hiển thị (AC-6)** — ca chỉ so `docKhachApi().khach[]` (`callsToday`,
  `dailyCallQuota`, `contactToday`); ô của bảng (`data-luot-hom-nay`) không ca nào đọc. Cột bảng đọc nhầm trường thì AC-6 vẫn xanh.
  Ảnh E8-05 cho thấy cột hiện đúng trên dữ liệu thử. Ranh ngày giờ VN đo tốt.
  file: `app/tests/khach-api-ops.test.tsx` (dòng 333-334), `app/src/components/ops/api-clients/api-clients-table.tsx` (dòng 56-74) · severity: medium
- **Ô «Khách API đang hoạt động» đo trên props, không trên chữ của trang (AC-1)** — ca đọc `props.ds.dangHoatDong` của
  `ApiClientsContent`, không so chữ ô và không đi qua page, layout bằng phiên thật.
  file: `app/tests/khach-api-ops.test.tsx` (dòng 115-119) · severity: low
- **Ô phá `bearer-mo` cấy hai chỗ, lời AC-9 chỉ nói một (AC-9)** — ô vừa bật `bearer: true` vừa xoá chốt `if (!q.nguoi) return 403`;
  chỉ bật bearer như lời AC thì chốt thứ hai vẫn trả 403 và AC-3 xanh. Ô đang đo «bearer lọt qua cả hai lớp»; ghi chú ở
  `pha.mjs:13` có nói, lời AC-9 và E9d chưa nói.
  file: `_acceptance/ops-khach-api/probes/pha.mjs` (dòng 45-46) · severity: low
- **Ô phá `xoay-hai-giao-dich` tách «đặt hạn khoá cũ», không tách «thu hồi» như lời AC-9 (AC-9)** — hồ sơ đã tự ghi và để treo ở
  `decisions.jsonl` (d-20261202T182005Z-17); nêu lại để Cổng Bằng chứng thấy.
  file: `_acceptance/ops-khach-api/probes/pha.mjs` (dòng 39-40) · severity: low
- **Ô bearer của ma trận quyền không đếm DB và audit (AC-3)** — chỉ xét mã 401/403, không so `demAudit`/`demBang` trước và sau như
  40 ô vai.
  file: `app/tests/khach-api-ops.test.tsx` (dòng 226-230) · severity: low
- **Audit thoả thuận chỉ soát lớp mới (AC-5)** — ca đòi `detail.truoc` có mặt và `detail.sau.layers`; không so lớp cũ và hai hạn mức
  trước, sau. Mã ghi đủ (`app/src/lib/khach-api.ts:242-245`).
  file: `app/tests/khach-api-ops.test.tsx` (dòng 286-287) · severity: low
- **«Trang trả 200» khi kho chưa dựng đo bằng mode của thành phần (AC-7)** — ca gọi `ApiClientsContent` và render
  `mode="chua-dung"` riêng, không qua page và layout; chỉ đổi tên `api_clients`, không bỏ cả bốn bảng. Ảnh E8-12 chụp trạng thái này
  qua dev server thật.
  file: `app/tests/khach-api-ops.test.tsx` (dòng 357-366) · severity: low

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Khổ 390: nút «Chi tiết» và nút «Xoay», «Thu hồi» nằm ngoài màn, phải cuộn ngang mới thấy**
  Người dùng thấy gì: Mở trang trên điện thoại, bảng khách bóp chữ thành nhiều dòng và nút «Chi tiết» bị đẩy ra sau thanh cuộn ngang; trong Sheet chi tiết, hàng khoá chỉ hiện mã, trạng thái, giờ tạo — nút «Xoay», «Thu hồi» nằm ngoài màn, không có dấu hiệu cuộn. Thu hồi gấp một khoá lộ từ điện thoại khó tìm nút.
  Căn cứ: ảnh `evidence/E8-08-co-khach-390.png`, `E8-09-sheet-owner-390.png`, `E8-16-admin-390.png`; bảng khách và bảng khoá giữ đủ cột ở mọi khổ (`api-clients-table.tsx`, `api-clients-sheet.tsx`).
  file: `app/src/components/ops/api-clients/api-clients-sheet.tsx`
  severity: medium
  Đề xuất: known-limits

- **Lỗi ghi khi thêm khách không thấy toast báo lỗi trong ảnh**
  Người dùng thấy gì: Bấm «Tạo và cấp khoá» khi máy chủ lỗi, hộp vẫn mở và giữ chữ, nhưng không thấy dòng báo lỗi nào — người dùng không biết vì sao không tạo được.
  Căn cứ: ảnh `evidence/E8-03-loi-ghi-1440.png` chụp khoảng 3,7 giây sau khi bấm, console ghi route trả 500; mã có gọi `toast.error` (`api-clients-view.tsx:63`) và trang có `Toaster` (`components/providers.tsx`). Chưa rõ toast không hiện hay đã tắt trước ảnh; dev server vừa chạy Fast Refresh ngay trước lời gọi.
  file: `app/src/components/ops/api-clients/api-clients-view.tsx`
  severity: low
  Đề xuất: known-limits

- **Khách đã tắt vẫn xoay và cấp được khoá qua route; giao diện chỉ chặn nửa**
  Người dùng thấy gì: Khi khách đã tắt, nút «Cấp thêm khoá» mờ nhưng nút «Xoay» vẫn bấm được và ra khoá mới; route nhận `issue_key`, `rotate_key` cho khách đã tắt và xoay được cả khoá đã quá hạn.
  Căn cứ: `app/src/lib/khach-api.ts:203-226` không xét trạng thái khách, chỉ xét `revoked_at`; `api-clients-sheet.tsx:74` chặn cấp, `:101-105` không chặn xoay. data-api vẫn chặn khoá của khách tắt nên khoá mới không dùng được.
  file: `app/src/lib/khach-api.ts`
  severity: low
  Đề xuất: known-limits

- **Hộp xác nhận xoay luôn hứa «khoá cũ còn dùng 24 giờ»**
  Người dùng thấy gì: Xoay một khoá đang trong ân hạn còn vài giờ, hộp vẫn nói 24 giờ; mã giữ hạn sớm hơn.
  Căn cứ: `api-clients-view.tsx:30` so với `app/src/lib/khach-api.ts:221` (`least(...)`).
  file: `app/src/components/ops/api-clients/api-clients-view.tsx`
  severity: low
  Đề xuất: known-limits

- **Mục «Khách API» hiện trên thanh bên cho viewer và ops, bấm vào ra 404**
  Người dùng thấy gì: Người vai viewer hay ops thấy mục «Khách API» trong nhóm Quản trị, bấm vào gặp trang không tồn tại.
  Căn cứ: `app/src/components/shell/nav.tsx:186-193`; `ops-shell/ops-nav.ts:8-12` không lọc theo vai — cùng lệ có sẵn với «Nguồn dữ liệu».
  file: `app/src/components/shell/nav.tsx`
  severity: low
  Đề xuất: known-limits

- **Nút «Chép khoá» có thể im lặng khi Ops mở qua http không an toàn**
  Người dùng thấy gì: Mở trang qua `http://<IP mạng nội bộ>`, bấm «Chép khoá» không có gì xảy ra, cũng không có toast «chép tay»; khoá vẫn chọn được bằng tay.
  Căn cứ: `dialog-khoa-moi.tsx:30-33` — ngữ cảnh không an toàn thì `navigator.clipboard` là `undefined`, `.writeText` ném lỗi đồng bộ nên `.catch` không bắt.
  file: `app/src/components/ops/api-clients/dialog-khoa-moi.tsx`
  severity: low
  Đề xuất: known-limits

- **Máy chủ không kiểm thư điện tử, tên người liên hệ, và cho hai khách trùng tên**
  Người dùng thấy gì: Gọi route thẳng thì lưu được thư điện tử sai khuôn hay tên liên hệ rất dài; tạo hai khách cùng tên không bị chặn. Ô nhập trên giao diện có `type="email"`.
  Căn cứ: `app/src/lib/khach-api.ts:184-191` chỉ kiểm `orgName` 1–200 ký tự và `kind`.
  file: `app/src/lib/khach-api.ts`
  severity: low
  Đề xuất: known-limits

- **Route đọc thân JSON trước khi kiểm quyền**
  Người dùng thấy gì: Người chưa đăng nhập gửi thân sai hay hành động lạ nhận 400 thay cho 401 — lộ danh sách hành động của route, không lộ dữ liệu.
  Căn cứ: `app/src/app/api/v1/ops/api-clients/route.ts:26-31` đứng trước `cong(req)`.
  file: `app/src/app/api/v1/ops/api-clients/route.ts`
  severity: low
  Đề xuất: wont-fix

- **Thông báo «kho chưa dựng» lặp câu tiêu đề**
  Người dùng thấy gì: Tiêu đề Alert «Kho khách API chưa dựng ở đây», câu mô tả ngay dưới lại mở đầu đúng câu ấy.
  Căn cứ: `api-clients-view.tsx:50` và `api-clients-text.ts:25`.
  file: `app/src/components/ops/api-clients/api-clients-text.ts`
  severity: low
  Đề xuất: wont-fix

- **(chưa chắc) RLS của 141 trên cloud có thể chặn đường đọc, ghi của app**
  Người dùng thấy gì: Nếu sau này áp 141 lên cloud mà app nối bằng role không phải chủ bảng, trang hiện «chưa có khách» và mọi thao tác ghi ra lỗi 500.
  Căn cứ: `db/migrations/141_khach_api.sql` bật RLS, policy chỉ `TO onehub_data_api`; `app/src/lib/khach-api.ts:63-81` dùng pool của app. Chưa kiểm được role cloud của app; áp cloud ngoài phạm vi hàng này.
  file: `app/src/lib/khach-api.ts`
  severity: low
  Đề xuất: known-limits
