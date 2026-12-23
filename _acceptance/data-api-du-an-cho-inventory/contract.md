---
schema_version: 1
feature: Đường tìm dự án cho Inventory — /v1/projects trả tên khác, tỉnh, số căn, bậc, trạng thái, giờ đổi; lấy phần đổi từ một mốc; mã dự án đã giao ra tra được mãi
slug: data-api-du-an-cho-inventory
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api, docs]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-23
design_doc: docs/superpowers/specs/2026-12-21-data-api-du-an-cho-inventory-design.md
---

# Acceptance Contract: data-api-du-an-cho-inventory

## Context

Inventory (issue 822) cần giữ bản sao danh sách dự án VNRE trong ô chọn dự án của nó: đọc trọn một lần, mỗi ngày sau lấy phần đổi.
`/v1/projects` có trên main từ DN4, chưa triển khai, chưa có giờ đổi, trạng thái, tên khác, tỉnh, số căn; và 458 trong 706 dự án sẽ
mất mã khỏi API khi hết tin rao. Vòng này thêm một sổ dự án trên máy thu, đưa sổ lên cloud và mở phần đổi qua API. Đối chiếu từng mục
của issue, vòng đời, câu chữ điều khoản và hai chặng triển khai: `design_doc`. Áp lên cloud và triển khai không nằm trong vòng.

Source input: issue 822

## Bảng phủ ca (số từ DB máy thu 21/12, chỉ đọc)

| Ô | Số | Ai đọc đầu ra này phía sau | AC |
|---|---|---|---|
| Dự án đang đạt điều kiện công bố (hồ sơ hoặc toà) | 706 / 802 nút | sổ → sync → `/v1/projects` | AC-1 |
| Dự án không đạt điều kiện, chưa từng công bố | 96 | không ai: không vào sổ | AC-1 |
| Chỉ nhờ tin rao mà có mặt (không toà, không quỹ căn) | 458 | Inventory: mã không được mất | AC-2 |
| Dự án thành phân khu, nghỉ có đầu nhận, nghỉ không đầu nhận, mất nút | 0 · 0 · 0 · 0 (fixture; đón DA8, DA12) | Inventory: `merged`, `retired` | AC-2 |
| Dự án suy được đúng một tỉnh | 706 / 706 (nhiều tỉnh 0) | lọc `stateOrProvince` | AC-1, AC-6 |
| Dự án có căn / không có căn | 162 (305.881 căn) / 544 | `unitCount` (0 khi không có) | AC-1 |
| Bậc: xác minh / một lời khai (trên 802 nút) | 20 / 782 | `catalogTier` | AC-1 |
| Bí danh trùng tên chính / tên khu / dự án khác / giữ | 787 / 10 / 3 / 30 (17 dự án) | `alternateNames` | AC-4 |
| Bí danh mang tên nguồn hay mã nguồn | 0 / 0 trên 830 (fixture cấy) | phải không ra ngoài | AC-4, AC-5 |

## Criteria

- AC-1 (sổ dự án): Given DB thử có dự án có hồ sơ, dự án chỉ có toà, dự án không có gì, When làm tươi sổ lần đầu, Then sổ có đúng một dòng
  `active` cho mỗi dự án có hồ sơ hoặc có toà, dự án không có gì không vào sổ; mỗi dòng mang tên, slug, tỉnh (mã ISO 3166-2, null khi
  không suy ra đúng một tỉnh), phường, số căn active (0 khi không có) và bậc đúng với danh bạ; làm tươi lần hai không đổi gì thì không
  dòng nào đổi, kể cả giờ. Mã nằm trong bản chụp mã đã giao ra (`--them-ma`) mà hôm nay không đạt điều kiện vẫn có dòng trong sổ. Trên bản chép DB máy thu, số dòng bằng số đếm độc lập bằng SQL.
- AC-2 (mã luôn tra được): Given một dự án đã vào sổ, When (a) hết tin và hết hồ sơ mà nút vẫn là dự án, (b) nút thành phân khu của dự án khác,
  (c) nút nghỉ có đầu nhận, (d) nút nghỉ không đầu nhận, (e) nút biến mất, (f) đầu nhận chưa từng công bố, (g) dự án nhận lại bị gộp tiếp,
  (h) nút sống lại, Then trạng thái lần lượt là active · merged · merged · retired · retired · retired · merged · active; `merged_into` luôn
  trỏ một dự án `active` trong sổ (ca g trỏ dự án cuối chuỗi, chuỗi vòng thì `retired`); không dòng nào bị xoá khỏi sổ. Lượt làm hơn 20 dự án rời
  `active`, hay đọc ra 0 nút dự án, thì không ghi gì, thoát khác 0 và in con số; chạy tay với số cho phép đúng bằng số ấy thì ghi.
- AC-3 (giờ đổi): Given sổ đã có, When đổi một trong các trường API trả (tên, slug, tên khác, tỉnh, phường, số toà, số căn, số phân khu, bậc, trạng
  thái, dự án nhận, chủ đầu tư, pháp lý, quy mô, tình trạng xây dựng, tình trạng bán), Then đúng dòng ấy nhận giờ của lượt làm tươi, dòng khác giữ giờ
  cũ; chỉ đổi giá hay quỹ căn thì giờ không đổi; giờ của lượt sau luôn lớn hơn mọi giờ đã có, kể cả khi đồng hồ máy lùi.
- AC-4 (tên khác): Given bí danh trùng tên chính sau khi bỏ dấu, trùng tên khu, trùng tên hay bí danh dự án khác, mang tên nguồn thật, trùng
  mã nguồn sống, và bí danh thường, When làm tươi, Then chỉ bí danh thường có trong `alternate_names`; dự án đổi tên thì tên cũ vào
  `alternate_names`; `q` tìm ra dự án bằng mọi bí danh như trước và bằng tên cũ.
- AC-5 (lên cloud): Given `sync-cloud` với cloud giả, When sổ đã làm tươi, Then bảng `registry_projects` chép trọn, chỉ gồm cột được phép;
  cloud chưa có bảng, máy thu chưa áp migration, hay sổ rỗng thì lượt bỏ qua đúng bảng ấy với một dòng và bảng khác chép như cũ; cấy tên
  nguồn thật hay mã nguồn sống vào tên hoặc tên khác thì giá trị ấy không rời máy ở chữ rõ. Tệp DDL và tệp quyền cloud áp hai lần không
  lỗi, cột khớp view máy thu, `anon` không đọc được bảng. Bước làm tươi hỏng thì tác vụ in một dòng `JOB WARN`, mã thoát của tác vụ vẫn là
  mã của lượt sync.
- AC-6 (tìm và lọc): Given DB chỉ có bảng chiếu, When gọi `/v1/projects` không có `updatedSince`, Then chỉ trả dự án `active`; mỗi phần tử có
  thêm `alternateNames`, `stateOrProvince`, `unitCount`, `catalogTier`, `status`, `mergedInto`, `modificationTimestamp`, các trường cũ giữ nguyên
  tên và nghĩa; `stateOrProvince=VN-HN` chỉ trả dự án của tỉnh ấy và ghép được với `q`, `limit`, `offset`; mã tỉnh sai khuôn → 400
  `BAD_REQUEST`; mọi trường trừ sáu trường giá, quỹ căn trả đúng giá trị trong dòng sổ; vắng bảng `registry_projects` → 503 `DIRECTORY_UNAVAILABLE`.
- AC-7 (phần đổi): Given một bên gọi chỉ giữ `meta.asOf`, When nó đọc trọn một lần rồi sau mỗi lượt công bố gọi `updatedSince=<meta.asOf đã lưu>`,
  Then bản sao của nó khớp từng dòng với lần đọc trọn mới của chính API (cả ba trạng thái, trừ sáu trường giá, quỹ căn), gồm dự án mới, đổi tên,
  gộp, gộp nối chuỗi, ngừng, sống lại, và cả khi hồ sơ hay toà lên cloud giữa hai lượt làm tươi rồi quay về như cũ; `meta.asOf` luôn cùng
  bản với các dòng trả kèm; gọi hai lần cùng `updatedSince`
  trên cùng bản công bố ra cùng kết quả; chưa có gì đổi thì trả danh sách rỗng; phần đổi xếp theo giờ rồi mã và chia trang đủ, không
  trùng; `updatedSince` sai khuôn hoặc thiếu múi giờ → 400 `BAD_REQUEST`; mang ngày không có thật (31/02, 31/04, 29/02 của năm không
  nhuận) → 400 `BAD_REQUEST`, 29/02 của năm nhuận vẫn nhận.
- AC-8 (tra một mã): Given mã dự án đã gộp hoặc đã ngừng, When gọi `/v1/projects/{projectId}`, Then mã đã gộp trả 404 `MERGED` kèm
  `mergedInto` là một mã đang dùng được, như căn đã gộp hôm nay; mã đã ngừng trả 404 `RETIRED`; mã chưa từng công bố trả 404 `NOT_FOUND`; hết
  tin rao thì vẫn trả 200.
- AC-9 (tài liệu, bản mẫu): Given `/openapi.json`, trang tài liệu và DB mẫu dựng từ `data-api/db/schema.sql` + `seed.sql`, When đọc và gọi, Then
  ba tham số và mọi trường mới có mô tả, kể cả ba điều: mốc lần sau lấy từ `meta.asOf` đã lưu, `meta.asOf` đổi giữa hai trang thì đọc lại từ đầu, giờ đổi không tính giá
  và quỹ căn; mã lỗi `RETIRED` có trong bảng mã lỗi; nhật ký thay đổi có bản
  0.3.0 nêu `/v1/projects`; trang Điều khoản có đúng đoạn được duyệt ở Cổng Phạm vi (Hỏi-2) và năm đoạn cũ không đổi một chữ; bản mẫu
  trả ít nhất một dự án mỗi trạng thái và một dự án có tên khác, `/v1/projects?updatedSince=…` chạy được bằng khoá thử;
  mọi chữ của `/openapi.json`, mọi trang `/docs` và README không mang mã việc, mã quyết định, mục ROADMAP, số migration hay ngày chốt, và
  phép quét bắt được mọi mã đang có trong `docs/plan/lo-trinh.json`.
- AC-10 (hồ sơ áp, judgment): Given `ap.md` của hồ sơ này, When người ký đọc, Then mỗi bước của chặng B (migration và làm tươi trên máy thu, DDL
  và quyền cloud, lượt sync đầu, triển khai, bản mẫu) có đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau;
  thứ tự buộc «bảng trên cloud trước, mã sau» và hai lần chụp mã đã giao ra được nêu; lệnh kiểm sau in số dự án của vnre.io cạnh số dòng sổ máy thu.
  Hai vế máy đo (E15): lệnh kiểm sau không đọc được mã nguồn thử thì dừng trước khi gọi API, nói thiếu gì, thoát 2, không báo đạt; tệp tạo
  bảng trên cloud nói đúng rằng chưa có bảng hay bảng rỗng thì bản 0.3.0 trả 503, nên bảng và dữ liệu đi trước mã.

## Coverage

Trục liệt kê tay từ issue 822 và số đếm DB (sổ `bỏ coverage-scan`):
- Vòng đời một mã: chưa công bố · mới · đổi trường · hết tin · thành phân khu · nghỉ có đầu nhận · nghỉ không đầu nhận · mất nút · gộp nối chuỗi · sống lại → AC-1, AC-2, AC-3.
- Loại lời gọi: trọn · tìm tên · lọc tỉnh · phần đổi · chia trang · một mã · tham số sai → AC-6, AC-7, AC-8.
- Chặng: danh bạ → sổ → view → sync → bảng cloud → API → tài liệu → bản mẫu → AC-1, AC-5, AC-6, AC-9.
- Điều không được ra ngoài: tên nguồn, mã nguồn, từ khoá dò tin mang tên phường, cột nội bộ → AC-4, AC-5.

## Đường đo

| Thước | Số từ đâu | AC |
|---|---|---|
| Số dự án một đối tác đọc được qua vnre.io: 0 (404) → bằng số dòng `active` của sổ (21/12 dự kiến 706) | lệnh kiểm sau trong `ap.md` | AC-10 |
| Số mã đã giao ra mà API trả `NOT_FOUND`: phải là 0 | hai bản chụp mã của chặng A so với sổ và với API sau chặng B | AC-1, AC-2 |

Con số chỉ đổi trên vnre.io sau các lời triển khai của Mạnh; vòng này đưa mã, dữ liệu máy thu và tờ áp tới sát bước ấy.

## Out of scope

- Đường ghi để bên dùng đề xuất dự án, toà, căn (Yêu cầu 3 của issue): vòng riêng khi Inventory đã gọi đường đọc.
- Dọn dữ liệu danh bạ: gập dự án trùng, sửa bí danh, bổ sung tên khác từ cách các nguồn gọi dự án (DA8, DA12 và hàng danh bạ).
- `/v1/properties?project=` với mã dự án đã gộp: giữ hành vi hôm nay.
- Mọi việc trên Supabase, Vercel, `/sync-public`, cấp khoá, và trả lời trên issue 822: lời riêng của Mạnh.
- Mã việc trong chú thích và tên test của mã nguồn `data-api/` (hơn 1.800 chỗ, cũng lên kho công khai): lệnh chấm của các hồ sơ đã ký gọi test
  theo chính các tên ấy.
- Năm giới hạn đã biết Mạnh nhận 23/12 (đánh số theo `review-findings.md` của lượt 2): Ngoài-1 bậc danh bạ chưa có ràng buộc giá trị ở bảng sổ; Ngoài-2
  `pipeline/mappings.yaml` còn ghi nguồn cũ của năm trường dự án; Ngoài-4 tên dự án đã gộp hay đã ngừng trùng đúng một mã nguồn mới thì sổ
  ngừng lên cloud tới khi sửa tay; Ngoài-8 chưa có ca chạy liền từ chụp mã tới kiểm mã; Ngoài-9 phép đo đồng bộ dùng sổ dựng tay. Ngoài-10 (ngưỡng 21600
  đo bằng chữ trong tệp lệnh) được chấp nhận, không sửa.

## Notes

- Đổi so với issue: giờ đổi mang tên RESO `modificationTimestamp` thay cho `updatedAt`; `updatedSince` là «sau mốc» và mốc lấy từ `meta.asOf`.
- Đường nền hạ tầng chưa đo: bộ test chạm DB không chạy trên Mac mini khi chưa có khoá máy; giám sát xếp khe M5 khi tới bước làm.
- Mọi phép đo chạm DB chạy trên DB của riêng lượt trên M5, không chạm DB máy thu.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-23:
  - Ngoài-1: lộ trình có thêm mã việc kiểu mới thì kết quả «đạt» cũ của phần kiểm tài liệu vẫn được giữ tới lần đo lại.
  - Ngoài-2: bước kiểm tài liệu chưa chặn ngày chốt hay mã quyết định viết khác kiểu đã biết; tài liệu hiện sạch.
  - Ngoài-3: lệnh kiểm sau triển khai mới được thử với máy chủ giả; người áp phải đọc kết quả thật.
  - Ngoài-5: đối tác có thể nhận một bậc xác nhận thứ ba chưa công bố trong tài liệu, không lớp nào chặn lại.
  - Ngoài-6: bản khai nguồn dữ liệu còn ghi nguồn cũ cho năm thông tin dự án.
  - Ngoài-8: tên một dự án đã gộp hay đã ngừng trùng đúng mã của nguồn thì danh sách trên cloud ngừng cập nhật tới khi có người sửa tay.
  - Ngoài-12: chưa có phép thử chạy liền từ bước chụp mã dự án đã giao tới bước kiểm mã.
  - Ngoài-13: phép thử đưa sổ dự án lên cloud dùng dữ liệu gõ tay, chưa đi từ bước lập sổ thật.
