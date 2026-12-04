---
schema_version: 1
feature: Khi một điều kiện vận hành có tên đỏ, một issue mở trong kho riêng tư trên GitHub — mỗi điều kiện đúng một issue, nhắc mỗi 6 giờ, tự đóng khi hồi; nội dung chỉ mã S0x, giờ và tên điều kiện, qua bộ soát tầng A
slug: canh-bao-day-toi-nguoi
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-11-30
design_doc: docs/superpowers/specs/2026-11-30-canh-bao-day-toi-nguoi-design.md
---

# Acceptance Contract: canh-bao-day-toi-nguoi

## Context

Hàng VH1 (mốc MSV1). Sự cố 13–14/11: máy phát hiện đúng lúc (heartbeat DOWN 01:09Z, L6 a/b) nhưng đầu ra chỉ là tệp log và
banner macOS — 34 giờ không ai được báo. Mạnh chọn kênh 14/11: issue trong kho riêng tư, qua `tier-a-guard` (ROADMAP §3 mục
49). Hàng này giao MÃ + TEST của bộ đẩy `scripts/canh-bao-day.mjs` (+ `scripts/lib/canh-bao/`). Cài lịch 5′ (plist launchd),
workflow ở kho riêng tư (hàng triển khai VH1b) và lượt chạy thật đầu tiên là bước triển khai riêng sau gộp, cần lời riêng
của Mạnh.

## Criteria

### AC-1 — Bảng điều kiện đóng, đúng ngưỡng ở biên
Given bảng điều kiện `s03` (gộp L6 a/b/d và heartbeat DOWN), `l5b-db`, `facts-cu`, `auth-fail-S0x`, `model-hong`,
`job-fail:<job>` (ngưỡng ở design doc),
When bộ xét chạy trên fixture đặt ngay hai bên mỗi ngưỡng,
Then `s03` mở ngay ở dòng L6 `[a]`/`[b]`/`[d]` mới; chỉ với heartbeat thì mở ở DOWN liền 30′00″ lúc 10:00 +07 mà không mở ở
29′59″, mở ở 60′00″ lúc 23:00 +07 mà không mở ở 59′59″, khung đổi đúng ở 06:59/07:00 và 21:59/22:00 +07 (giờ heartbeat UTC đổi
sang +07 đúng); `s03` không hồi khi heartbeat up mà tệp cờ còn `a`; mọi điều kiện chỉ ĐÓNG khi luật hồi thoả ở hai lượt liền
(10′) — một dòng `up` lẻ giữa chuỗi DOWN không đóng issue; `facts-cu` mở ở 120′01″ mà không ở
120′00″ (sửa 30/11 sau khi thấy số — Mạnh «Câu 1: A», sổ quyết định; lời cũ 45′); `model-hong` mở ở 20 lời gọi 18 lỗi và không mở ở 19 lời gọi 19 lỗi hay 20 lời gọi 17 lỗi; `job-fail` của job ngoài
danh sách bật chỉ ghi WARN cục bộ, không ra việc `mo`; mỗi điều kiện có đúng một luật hồi được thử.

### AC-2 — Đúng một issue mỗi điều kiện
Given một điều kiện đang đỏ,
When bộ đẩy chạy lại nhiều lượt với cùng trạng thái, kể cả sau khi xoá tệp trạng thái cục bộ,
Then chỉ có ĐÚNG MỘT lời gọi mở issue cho khoá điều kiện đó (khoá ghi trong thân issue, tìm lại qua issue đang mở mang nhãn
`canh-bao`); hai điều kiện đỏ cùng lúc ra hai issue.

### AC-3 — Nhắc mỗi 6 giờ, tự đóng khi hồi, tái phát mở lại
Given một issue đang mở,
When đồng hồ qua 5:59 rồi 6:00 kể từ lần báo cuối, rồi điều kiện hồi, rồi đỏ lại,
Then 5:59 không nhắc, 6:00 có đúng một bình luận nhắc; lượt đầu sau khi hồi có một bình luận hồi + đóng issue; tái phát mở
issue MỚI.

### AC-4 — Nội dung chỉ từ khuôn đóng
Given mọi việc `mo`/`nhac`/`dong`,
When bộ soạn dựng tiêu đề và thân,
Then chỉ gồm mã điều kiện, tên điều kiện, mã `S0x`, giờ VN và UTC, ngưỡng, lý do heartbeat (`session|stopped|unknown`) và
một dòng chỉ runbook; không chuỗi nào chép từ dòng log thô (fixture có dòng KILL mang `group:<số>` và dòng drift → không ký
tự nào của chúng vào nội dung).

### AC-5 — Bộ soát tầng A dừng trước khi gửi
Given nội dung sắp gửi bị cấy một tên nguồn thật (lấy từ sổ nguồn của kho, không viết tay) hoặc một định danh tài khoản thu
(`account=<id>`, `group:<số>`, SĐT, email),
When bộ đẩy chạy,
Then thoát 3 TRƯỚC lời gọi gửi đầu tiên (sổ `gh` giả: 0 lời gọi ghi), ghi một dòng chặn cục bộ gọi tên đường + mã (không
ghi tên); danh sách tên nguồn rỗng cũng chặn; đối chứng dương: cùng fixture không cấy → gửi bình thường.

### AC-6 — Khuôn dòng `AUTH FAIL [S0x]`
Given log job có dòng `AUTH FAIL [S02] 2026-11-27T12:05:08.196Z` (có tiền tố tên bộ thu đứng trước),
When bộ đẩy chạy,
Then đúng một issue `auth-fail-S02`; thêm dòng `AUTH FAIL [S05]` → issue thứ hai; dòng lệch khuôn (thiếu mã, mã không phải
`S\d\d`, thiếu giờ) không tính; khuôn được ghi một chỗ (`scripts/lib/canh-bao/`) cùng test để VHZ4 dùng lại.

### AC-7 — Tái hiện sự cố 13/11 trên bản chép log thật (cross-layer)
Given bản chép log heartbeat, alerts log và log watchdog thật của máy thu, cắt 13/11 00:00Z → 14/11 12:00Z, trong thư mục tạm,
`gh` giả ghi sổ,
When harness chạy bộ đẩy mỗi 5′ theo đồng hồ giả qua cả khoảng,
Then sổ `gh` có issue khoá `s03` mở không muộn hơn 35′ sau lúc rơi 00:54Z (≤ 01:29Z), đúng MỘT issue khoá `s03` trong cả
khoảng, bình luận nhắc ở mỗi mốc 6 giờ, bình luận hồi + đóng ở lượt đầu tiên mà luật hồi của `s03` (bảng điều kiện, hai lượt
liền) thoả trên bản chép, harness in dòng log khiến luật thoả và danh sách mọi dòng `up` trong khoảng; mọi issue khoá khác
(nếu có) được in kèm dòng log khiến nó mở; tệp log thật không đổi băm sau lượt chạy.

### AC-8 — Tuần khoẻ không ồn
Given bản chép log thật của khoảng 24/11 00:00Z → 30/11 — tuần không có sự cố thật đã ghi sổ (gồm log job S02 có dòng
`AUTH FAIL [S02]` mỗi đêm) (sửa 30/11 sau khi thấy số — Mạnh «Câu 2: A»; lời cũ «7 ngày gần nhất»),
When harness phát lại như AC-7, tìm tệp log bằng đúng danh sách nguồn của bộ đẩy,
Then số issue mở ≤ 5, harness in từng issue (khoá, giờ mở, giờ đóng) để người đọc, và có issue `auth-fail-S02` mở trong
10′ sau dòng `AUTH FAIL [S02]` đầu tiên của khoảng (S02 hỏng đăng nhập thật từ 13/11); harness in riêng số issue của ngày
23/11 (chuyển máy thu) làm bằng chứng báo đúng.

### AC-9 — Kênh duy nhất là kho riêng tư trên GitHub
Given bộ gửi,
When bộ đẩy gửi,
Then mọi lời gọi ra ngoài là `gh` tới đúng kho đã khai (mặc định `phanlemanh/onehub-coord`), kho được kiểm `isPrivate`
trước — kho công khai thì từ chối, thoát 4, 0 lời gọi ghi; bộ gửi đi đường `repository_dispatch` (GS phán 30/11) mang gói
tin `{khoa, trang_thai, nguon, viec: mo|nhac|dong, tieu_de, than}` — khoá idempotent nằm trong gói tin; gói tin dispatch có khuôn ghim ở
`scripts/lib/canh-bao/` và một bộ đọc mẫu chạy được tại máy (cùng khuôn workflow ở bước triển khai sẽ dùng) dựng lại đúng
việc từ gói tin bộ đẩy sinh ra; mã của bộ đẩy không import hay spawn gì ngoài `gh`, `node:*` và
thư viện của kho (kiểm tĩnh, gọi tên tệp + dòng vi phạm); không ghi vào tệp nào của làn thu.

### AC-10 — Hỏng thì không im lặng
Given `gh` thoát khác 0, quá giờ, chưa đăng nhập, hoặc một nguồn log vắng/không đọc được,
When bộ đẩy chạy,
Then gửi hỏng → thoát 4, một dòng lỗi cục bộ, trạng thái KHÔNG ghi «đã gửi» nên lượt sau gửi lại (sổ `gh` giả: lượt sau có
đúng một lời gọi mở); nguồn vắng → dòng WARN cục bộ gọi tên nguồn, không mở issue giả, các điều kiện khác vẫn xét; DB :5433
không nghe → WARN gọi tên nguồn `ai_calls`, không issue `model-hong` giả, issue `l5b-db` vẫn mở khi có dòng L5b mới.

## Coverage

Quét tay theo khuôn entity-feature (morphological-scan), bốn trục:

- Trục A — điều kiện: `s03` theo từng tín hiệu (L6 a, b, d, DOWN ngày, DOWN đêm) [AC-1, AC-7] · `l5b-db` [AC-1] · `facts-cu` [AC-1] · `auth-fail-S0x`
  [AC-6] · `model-hong` [AC-1] · `job-fail` (bật/không bật) [AC-1] · Kev → Out of scope
- Trục B — vòng đời một điều kiện: mới mở [AC-2] · lặp cùng trạng thái [AC-2] · mất tệp trạng thái [AC-2] · nhắc 6 giờ
  [AC-3] · hồi [AC-3] · tái phát [AC-3]
- Trục C — đường ra: gửi được [AC-2] · chặn tầng A [AC-5] · kho công khai [AC-9] · `gh` hỏng/quá giờ [AC-10] · nội dung
  khuôn đóng [AC-4]
- Trục D — dữ liệu và giờ: fixture biên [AC-1] · log thật sự cố 13/11 [AC-7] · log thật tuần khoẻ [AC-8] · nguồn vắng
  [AC-10] · UTC (heartbeat) vs +07 (watchdog) [AC-1]
- Thước CE: mỗi ô trục A–C có ≥ 1 AC; ô ngoài phạm vi có dòng ở Out of scope. `[CE chưa kiểm chứng]` trục D ô «log thật»:
  phụ thuộc log 13/11 còn trên máy thu lúc chấm (đo 30/11: 92 dòng DOWN ngày 13/11 còn trong log heartbeat).

## Đường đo

- «Issue mở ≤ 35′ sau lúc rơi, đúng 1 issue, nhắc sau 6 giờ, tự đóng khi heartbeat up»: sổ `gh` giả của harness trên bản
  chép log thật ← AC-7.
- «Cấy tên nguồn thật hay định danh tài khoản thu → dừng trước khi gửi, không issue nào mở»: sổ `gh` giả 0 lời gọi ghi ← AC-5.
- «Fixture một dòng AUTH FAIL [S02] → 1 issue»: ← AC-6.
- «Chạy lại cùng trạng thái không mở issue thứ hai»: ← AC-2.
- «Tuần khoẻ phát lại từ log ≤ 5 cảnh báo»: ← AC-8.
- Số trên màn đổi trên dữ liệu thật (mốc MSV1): chỉ đo được sau bước triển khai (lời riêng của Mạnh) — đếm issue nhãn
  `canh-bao` trong kho riêng tư ở lần S03 rơi kế tiếp.

## Out of scope

- Cài lịch 5′ (plist launchd), workflow ở kho riêng tư, lượt gửi thật đầu tiên: bước triển khai sau gộp, cần lời riêng của
  Mạnh (plist launchd mới, cam kết ra ngoài kho).
- Điều kiện Kev: Kev đã bỏ 15/11 (ROADMAP §3 mục 52); `model-hong` thay chỗ.
- Bật `job-fail` thành issue cho job cụ thể: sau khi dọn báo động giả (VH5); hàng này để danh sách bật rỗng.
- Phát dòng `AUTH FAIL [S0x]` ở các bộ thu ngoài S02 (VHZ4, làn thu); dead-man ngoài máy (VH4); Ops cloud hiện đúng S03 (D4).
- Gửi qua Zalo, OpenClaw hay kênh chat nào (luật 8) — cấm, không phải hoãn.

## Notes

- Đường gửi (GS phán 30/11, sổ dòng supersedes Hỏi-1): `repository_dispatch` tới `phanlemanh/onehub-coord`; workflow ở đó
  mở/nhắc/đóng issue nhãn `canh-bao` bằng `github-actions[bot]` để Mạnh và người theo dõi kho nhận thông báo. Soát tầng A chạy
  trên máy thu trước khi gửi. Workflow + plist 5′ là hàng triển khai VH1b, cần lời riêng của Mạnh; mốc MSV1 chỉ đo được sau
  hàng ấy.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-01:
  - Ngoài-1: Nếu tệp nhớ trạng thái trên máy bị mất đúng lúc có cảnh báo đang mở, khi sự cố hết cảnh báo đó vẫn treo mở trên GitHub cho đến khi có người tự đóng.
  - Ngoài-2: Nếu hai lượt kiểm tra khởi động gần như cùng một khoảnh khắc, có thể cùng gửi một cảnh báo hai lần và tạo ra hai issue giống nhau.
  - Ngoài-4: Khi máy mất bộ nhớ trạng thái mà sự cố đã hết, cảnh báo cũ trên GitHub không tự đóng và nằm đó như thể sự cố còn.
  - Ngoài-5: Khi sau này bật cảnh báo cho lỗi job, nếu lần gửi đầu hỏng thì cảnh báo đó có thể mất hẳn, không được gửi lại.
  - Ngoài-6: Hai lượt kiểm tra chạy sát nhau có thể cùng gửi và tạo cảnh báo trùng; hiếm gặp, đôi khi lượt kiểm tra thoát với lỗi.
  - Ngoài-7: Bài kiểm tra chưa chứng minh trọn vẹn rằng khi máy thiếu cấu hình kết nối dữ liệu thì cảnh báo mô hình hỏng vẫn chạy; sau này sửa mã nhầm có thể không bị bắt.
  - Ngoài-9: Nếu tệp trạng thái cục bộ bị mất đúng lúc sự cố đã qua, một thẻ cảnh báo có thể nằm mở mãi trên GitHub cho tới khi ai đó đóng tay.
  - Ngoài-10: Bộ kiểm tên nguồn thật trước khi gửi ra ngoài yếu hơn bộ kiểm chuẩn của hệ thống, có thể bỏ sót một số tên nguồn chỉ có trong sổ nguồn trên máy.
  - Ngoài-11: Thẻ trình ký còn ghi con số cũ nên người ký có thể đọc nhầm ngưỡng cảnh báo, và khi log quá dài thì lỗi đẩy số liệu có thể tự coi như đã ổn.
  - Ngoài-12: Nếu việc đẩy số liệu hỏng liên tục rất lâu hoặc log vừa bị cắt, cảnh báo số liệu cũ có thể không báo hoặc tự đóng.
  - Ngoài-14: Mất tệp trạng thái đúng lúc sự cố qua thì thẻ cảnh báo nằm mở mãi cho tới khi đóng tay.
  - Ngoài-15: Khi sau này bật báo lỗi cho từng job, thẻ cảnh báo có thể tự đóng quá sớm dù job chưa chạy lại được.
  - Ngoài-16: Nếu bộ thu đổi cách ghi dòng lỗi đăng nhập, bài kiểm vẫn xanh trong khi báo động thật không còn nhận ra dòng đó.
  - Ngoài-17: Bài kiểm chặn việc gọi công cụ ngoài còn lỗ hổng, nên về sau có thể có người nạp thêm thứ không được phép mà bài kiểm không báo.
- Mọi AC đo SỔ VIỆC của bộ gửi giả (khoá, trạng thái, nguồn, việc `mo|nhac|dong`, tiêu đề, thân) và gói tin dispatch — không
  gọi GitHub thật.
