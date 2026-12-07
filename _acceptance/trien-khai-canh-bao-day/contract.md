---
schema_version: 1
feature: "Bộ đẩy cảnh báo VH1 chạy thật trên máy thu mỗi 5′: lịch launchd, bọc token, workflow ở kho riêng tư mở/nhắc/đóng issue bằng bot; cài, gỡ, diễn tập theo hồ sơ áp"
slug: trien-khai-canh-bao-day
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-01-trien-khai-canh-bao-day-design.md
approved_by: Mạnh
approved_at: 2026-12-01
---

# Acceptance Contract: trien-khai-canh-bao-day

## Context

Hàng VH1b (mốc MSV1, GS giao P4 01/12). Cổng Đáng: Mạnh «Theo khuyến nghị» 30/11 16:43Z. VH1 (PR #636) viết bộ đẩy nhưng để
lịch 5′ và workflow ở kho riêng tư cho hàng này. Vòng này dựng bộ cài, bọc token, workflow và hồ sơ áp; cài thật trên máy thu
và đẩy workflow lên kho riêng tư là bước sau gộp, cần lời riêng của Mạnh (plist launchd mới, cam kết ra ngoài kho).

## Criteria

- AC-1 (plist đúng khuôn): Given gốc kho tạm là checkout chính giả, When chạy `cai.mjs ve`, Then plist qua `plutil -lint`; `Label`
  = `com.oneinvest.canh-bao-day`, `StartInterval` = 300, `RunAtLoad` = true, `ProgramArguments` = [node tuyệt đối,
  `<ROOT>/scripts/canh-bao-day/cai-boc.mjs`], `WorkingDirectory` = `<ROOT>`, hai đường log = `<ROOT>/pipeline/logs/canh-bao-day.log`;
  `EnvironmentVariables` chỉ có `PATH` và `CANH_BAO_TOKEN_TEP` (một đường); chuỗi token gác (sentinel) đặt trong tệp token không
  xuất hiện trong plist. Ma trận viết trước, mỗi khoá một assert; chiều đỏ: bản sao bộ vẽ đổi `StartInterval` 600 thì ca đỏ gọi
  tên khoá.
- AC-2 (cài, gỡ, chạy lại): Given `HOME` tạm và `launchctl`/`plutil` giả ghi sổ, When `cai` rồi `cai` lần hai rồi `go`, Then lần
  một ghi plist 0600 và gọi đúng chuỗi `plutil -lint` → `bootout gui/<uid>` → `bootstrap gui/<uid>`; lần hai cho plist cùng băm và
  cùng chuỗi lời gọi; `go` gọi `bootout`, sau đó không còn plist nhãn ấy, không còn tệp trạng thái bộ đẩy, log còn nguyên, tệp
  token ở chỗ đã chốt còn nguyên (băm bằng trước) và stdout có đúng một dòng nhắc thu hồi; `go --xoa-token` xoá thêm tệp token
  (Hỏi-3); `cai` từ chối (mã khác 0, không lời gọi `launchctl` nào) khi `<ROOT>` nằm trong `.claude/worktrees/`, khi nhánh
  không phải `main`, khi token vắng, khi quyền token khác 0600 — mỗi ca một thông điệp có tên.
- AC-3 (bọc token không lộ): Given tệp token mang sentinel, When launchd chạy `cai-boc.mjs` (giả lập bằng tiến trình con), Then
  tiến trình con nhận `GH_TOKEN` = giá trị tệp và argv con bằng đúng đuôi argv của bọc (ca `--goc X --trang-thai Y
  --thu`), tiến trình bọc trả đúng mã thoát của con (0, 3, 4 lần lượt); chiều đỏ: bản chép bọc bỏ argv thì ca đỏ gọi «argv»; token vắng, quyền
  khác 0600 hay chủ khác → thoát 5, không chạy con, một dòng log có tên lỗi; sentinel không có trong stdout, stderr, log ở mọi ca.
- AC-4 (workflow xử lý đúng một issue mỗi khoá): Given `gh` giả có sẵn trạng thái issue, When `cai-xu-ly.mjs` nhận gói tin, Then
  ma trận việc × có/không issue mở (bảng ở thiết kế, 6 ô viết trước) cho đúng lời gọi `gh` từng ô; hai gói `mo` cùng khoá liền
  nhau cho đúng 1 issue; gói lệch khuôn → thoát 1, 0 lời gọi `gh`, ma trận mười luật của `docGoiTin` viết trước, mỗi luật một ca có tên
  (event_type khác `canh-bao` · thiếu `client_payload` · `v` khác 1 · khoá lệch khuôn · việc ngoài mo/nhac/dong · trạng thái ngoài
  do/hoi · nguồn khác null và khác `S\d{2}` · `tieu_de` không phải chuỗi · `than` không phải chuỗi · `than` không mở đầu bằng
  dòng `canh-bao-khoa: <khoá>`); cùng bộ gói tin qua `docGoiTin`
  của VH1 và qua bộ đọc của `cai-xu-ly.mjs` cho cùng kết quả từng ca.
- AC-5 (workflow quyền tối thiểu): Given `cai-workflow.yml`, When đọc như YAML, Then chỉ kích bởi `repository_dispatch` loại
  `canh-bao`; `permissions` đúng `issues: write`, `contents: read`; `concurrency` theo `client_payload.khoa`; không `secrets.*` nào
  ngoài `GITHUB_TOKEN`; không `pull_request_target`, không `workflow_dispatch` nhận chuỗi tự do; chiều đỏ: bản chép thêm
  `contents: write` thì ca đỏ gọi tên quyền. `xuat-workflow --dich` chép đúng hai tệp (băm bằng nguồn), không gọi `git`.
- AC-6 (diễn tập đầu-cuối trong giả lập): Given gốc kho tạm có bộ đẩy VH1 thật, bản chép log khuôn VH1, đồng hồ giả, `gh` giả nối
  dispatch vào `cai-xu-ly.mjs`, When `cai` → một lượt bọc khi mọi điều kiện xanh → cấy chuỗi DOWN `s03` → lượt theo nhịp bằng `StartInterval` ĐỌC từ plist mà `cai` vừa ghi trong HOME tạm → cấy
  `up` hai lượt → `go`, Then lượt xanh ghi log và 0 gói tin; đúng 1 issue mở, giờ mở − giờ cấy ≤ 35′; issue đóng sau hai lượt hồi;
  sau `go` sổ `launchctl` giả không còn nhãn; ca in nhịp đọc được và số phút đo. Chiều đỏ: bản chép plist `StartInterval` 3600 thì giờ mở − giờ cấy > 35′ và ca đỏ
  gọi «35′».
- AC-7 (hồ sơ áp và runbook) (judgment): Given `ho-so-ap.md` và `docs/ops/canh-bao-day.md`, Then hồ sơ có đủ năm thứ (lệnh áp, số
  chạy thử, trạng thái trước, cách lùi, lệnh kiểm sau gồm bốn bước diễn tập, và tạm dừng job thật trong lúc diễn tập để job ấy không đóng hay mở đôi
  issue diễn tập) và runbook nói người tạo token (kho duy nhất, ba
  quyền), cất ở đâu, quyền tệp, cách gỡ và thu hồi; không câu nào bảo agent đọc, in hay tạo token.

## Coverage

Trục: mảnh (lịch · bọc token · workflow · hồ sơ) × lúc (vẽ · cài · chạy lại · gỡ) × ca (đúng · từ chối · đỏ) × nơi (giả lập ·
máy thu thật sau ký).
- Lịch: vẽ → AC-1; cài, chạy lại, gỡ, từ chối → AC-2.
- Bọc token: chuyển mã, từ chối, không lộ → AC-3.
- Workflow: việc × trạng thái, khử trùng, bộ đọc ngang hàng → AC-4; quyền, kích, chép → AC-5.
- Đầu-cuối trong giả lập, biên 35′ → AC-6.
- Máy thu thật: diễn tập bốn bước nằm trong hồ sơ áp → AC-7 (máy chỉ chấm hồ sơ; chạy thật sau chữ ký, số đặt cạnh ngưỡng
  `bat_khi`).
- Bỏ quét hình thái đầy đủ: xem sổ quyết định (dòng «bỏ coverage-scan»).

## Đường đo

Ngưỡng ô cơ hội (`bat_khi`): lượt đầu ghi log, 0 issue khi xanh; một điều kiện thử mở đúng 1 issue ≤ 35′ và tự đóng; gỡ cài sạch.
Số đo trên máy thu từ diễn tập bốn bước của `ho-so-ap.md` (AC-7 bảo đảm có lệnh), cùng khuôn trong giả lập ở AC-6.

## Out of scope

- Sửa bộ đẩy VH1 (`scripts/canh-bao-day.mjs`, `scripts/lib/canh-bao/**`) — đọc, không sửa.
- Tạo token trên GitHub và cất token — việc của Mạnh.
- Dead-man ngoài máy (VH4), Ops cloud hiện S03 (D4), dọn báo động giả (VH5), dòng AUTH FAIL các bộ thu khác (VHZ4).

## Notes

- Cài trên máy thu, nạp launchd và đẩy workflow lên `phanlemanh/onehub-coord`: sau gộp, ZV làm qua tin GIAO của LL khi có lời riêng của Mạnh (Hỏi-2; GS phán 01/12). P4 không chạm launchd thật.
- Không sửa `scripts/lib/canh-bao/**` (P3 làm VH1c ở đó).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-3: Biên báo trong 35 phút chưa được đo ở pha xấu nhất và ban đêm (ngưỡng S03 ban đêm 60 phút).
  - Ngoài-4: Workflow bên nhận hỏng mà vẫn nhận dispatch thì bộ đẩy coi như đã mở issue, có thể im tới 6 giờ.
  - Ngoài-5: Token hết hạn hay bị thu hồi thì mỗi lượt thoát mã 4, chỉ log biết.
  - Ngoài-6: Mã thoát 5 dùng chung cho lỗi token và lỗi khoá lượt, runbook chỉ dẫn đi sửa token.
  - Ngoài-7: Bước 4 của diễn tập xoá trạng thái thật, nên issue thật đã hồi trong lúc job tạm dừng có thể mở mãi.
  - Ngoài-8: Lệnh cài gọi bootstrap ngay sau bootout; cài lại trên macOS có thể lỗi «Bootstrap failed: 5».
  - Ngoài-10: Diễn tập chỉ xác nhận issue có mở, không xác nhận người nhận được thông báo.
  - Ngoài-11: Cả tệp test cần pipeline/node_modules/yaml; worktree mới thiếu node_modules thì đỏ hết.
