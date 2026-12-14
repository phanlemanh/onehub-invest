---
schema_version: 1
feature: Khi máy thu chết, một job lịch ngoài máy đọc mốc facts và trạng thái S03 qua route ops chỉ-đọc bằng token chỉ-đọc và mở đúng một issue ở kho riêng tư, tự đóng khi hồi
slug: dead-man-ngoai-may
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api, cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-08
design_doc: docs/superpowers/specs/2026-12-05-dead-man-ngoai-may-design.md
---

# Acceptance Contract: dead-man-ngoai-may

## Context

Hàng VH4 (mốc MSV1, 08/12). Bộ đẩy VH1 chạy trên máy thu nên chết cùng máy. Job này chạy ở GitHub Actions, chỉ đọc
`ops_heartbeat` trên cloud qua một route mới bằng token máy scope `ops:dead-man`, và mở issue nhãn `canh-bao` ở
`phanlemanh/onehub-coord`. Ngưỡng facts đặt theo số đo chu kỳ đẩy (design doc «Số đo trước khi chọn»).

## Criteria

### AC-1 — Route chỉ mở cho đúng token
Given route `GET /api/v1/ops/dead-man` trên DB thử có ba token máy (scope `ops:dead-man`, scope `ops:pull`, một token đã
thu hồi) và bearer chung `OPS_API_TOKEN`,
When gọi không header, sai dạng, token lạ, token thu hồi, token `ops:pull`, bearer chung, và token đúng scope,
Then sáu ca đầu trả 401 (thiếu, sai dạng, lạ, thu hồi) hoặc 403 (`ops:pull`, bearer chung) đúng như bảng viết trước;
chỉ token `ops:dead-man` được 200. Token `ops:dead-man` gọi `/api/v1/ops/coverage` và `/api/v1/ops/ingest` bị từ chối.

### AC-2 — Route chỉ trả mốc và trạng thái tổng hợp (cross-layer)
Given dòng `ops_heartbeat` có payload đầy đủ, cấy thêm tên nguồn thật từ `source_registry` của DB thử vào nhiều khoá
của payload (khối `s03.groups`, `zaloGroups`, `sourceRuns`),
When gọi route bằng token đúng,
Then thân trả có đúng tập khoá `{pushed_at, s03:{connected, down_since}}`, kiểu đúng (ISO|null, bool|null, ISO|null);
`guardValues` của `pipeline/lib/tier-a-guard.mjs` trên thân trả ra 0 vi phạm; bỏ bộ chọn trường (trả nguyên payload)
thì cùng ca đỏ với thông điệp gọi tên khoá thừa. Đi trọn chuỗi: `health` do `ops-flow.mjs` thật tính trên một bản log có
chuỗi DOWN, đẩy qua handler `ingest` thật vào DB thử, rồi GET route — `s03.down_since` bằng `chuoiDownTu` của VH1 trên
cùng log và `s03.connected` là `false`; thân ấy được ghi thành fixture dùng chung cho route giả của AC-5, AC-6.

### AC-3 — Bản tin mang mốc bắt đầu chuỗi đứt của S03 (cross-layer)
Given các bản log heartbeat viết trước (toàn `up`; `up` rồi chuỗi `DOWN`; `DOWN` xen `up`; không dòng heartbeat; dòng
cuối `up` sau chuỗi `DOWN`),
When `pipeline/lib/ops-flow.mjs` tính `health` và `scripts/lib/canh-bao/doc-nguon.mjs` đọc cùng bản log,
Then `health.downSince` bằng `heartbeat.chuoiDownTu` của VH1 ở mọi ca (cùng giá trị, cùng `null`); `connected`
không đổi so với trước. Trên log heartbeat thật của máy thu: mỗi chuỗi DOWN ≥ 61′ cho `downSince` bằng giờ dòng DOWN đầu
chuỗi (UTC, lệch ≤ 1′).

### AC-4 — Bảng điều kiện đúng ngưỡng ở hai phía mép
Given hàm thuần `xet` của `scripts/lib/dead-man.mjs` và một ma trận viết trước,
When tuổi facts 89′, 90′, 91′, vắng `pushed_at`; S03 `false` với `down_since` 59′ và 61′, `null`, `true`; facts cũ kèm
S03 `false`; issue VH1 `facts-cu` hoặc `s03` đang mở,
Then đúng tập khoá đỏ của từng ô (`dm-facts` từ 91′ và khi vắng; `dm-s03` chỉ khi facts tươi và đứt ≥ 61′; không
`dm-s03` khi facts cũ; không mở khoá dead-man khi issue VH1 cùng sự cố đang mở); ngưỡng nằm ở một hằng duy nhất.

### AC-5 — Ngừng đẩy thì đúng một issue, hồi thì tự đóng
Given script `scripts/dead-man.mjs` với route giả và `gh` giả, đồng hồ giả, chuỗi lượt 30′ từ lúc facts ngừng tươi,
When chạy các lượt qua ngưỡng, thêm ba lượt vẫn cũ, rồi facts tươi lại,
Then issue `dm-facts` mở ở lượt đầu tiên có tuổi > 90′ (≤ 120′ sau lần đẩy cuối theo đồng hồ giả), đúng một issue qua
mọi lượt kế, thân mở đầu `canh-bao-khoa: dm-facts` có nhãn `canh-bao`, và đóng ở lượt tươi đầu tiên; cùng chuỗi cho
`dm-s03`. Kho giả không riêng tư → từ chối gửi, thoát khác 0.

### AC-6 — Không đọc được route thì báo, không im
Given route giả trả 401, 403, 500, hết giờ, và thân sai khuôn,
When chạy một lượt mỗi ca rồi một lượt route lành,
Then mỗi ca mở (hoặc giữ) đúng một issue `dm-doc-hong` nêu mã lỗi, không xét `dm-facts`/`dm-s03` trên dữ liệu không
có; lượt lành đóng nó. Đầu ra lượt và thân issue không chứa token.

### AC-7 — Tuần khoẻ phát lại không mở issue nào, ngày chuyển máy mở đúng một
Given log thật của máy thu (`pipeline/logs/cloud-sync.log` cho mốc đẩy — giờ bắt đầu lượt cộng thời lượng các bước tới
hết bước push-ops-facts; log heartbeat VH1 cho S03), lịch 30′,
When phát lại 24/11 00:00Z → 01/12 00:00Z (tuần khoẻ Mạnh đã chốt cho VH1), riêng 23/11, và mọi chuỗi S03 đứt ≥ 61′
của log heartbeat với facts ép tươi,
Then tuần khoẻ ra 0 issue `dm-facts`, 0 issue `dm-s03`; 23/11 ra đúng 1 issue `dm-facts` mở trong khoảng ngừng đẩy
565′ và đóng sau khi đẩy lại; số issue `dm-s03` bằng số chuỗi đứt ≥ 61′ đếm độc lập bằng `chuoiDownTu` của VH1 (> 0);
bảng phát lại in giờ mở/đóng.

### AC-8 — Workflow không mở đường cho người ngoài
Given `.github/workflows/dead-man.yml`,
When đọc cấu trúc YAML,
Then chỉ có trigger `schedule` (`*/30 * * * *`) và `workflow_dispatch`; `permissions: {}`; job có điều kiện
`vars.DEAD_MAN_BAT == '1'`, `timeout-minutes` ≤ 10, `concurrency`; secret `DEAD_MAN_TOKEN` và `COORD_ISSUE_TOKEN` chỉ
xuất hiện trong `env:` của bước chạy `scripts/dead-man.mjs`, và mọi biểu thức `secrets` của tệp (kể cả `toJSON(secrets)`,
`secrets: inherit`, `secrets.<tên khác>`) chỉ nằm ở đó; thêm một trigger `pull_request`/`pull_request_target` hay một
tham chiếu secret ở bước khác thì ca đỏ gọi tên.

### AC-9 — Lời người chạy sau gộp đủ và lùi được
Given mục «Ai làm gì sau gộp» của design doc và `docs/ops/runtime-map.md`,
When người chưa đọc mã làm theo,
Then có đủ: lệnh cấp token đọc đi thẳng vào secret (token không hiện), cách tạo token Issues chỉ một kho, công tắc
bật, lệnh kiểm một lượt tay (`workflow_dispatch`), cách gỡ và thu hồi; không bước nào đòi agent cầm token. (judgment)

## Coverage

- Trục A — tín hiệu: tuổi facts [AC-4, AC-5, AC-7] · S03 đứt [AC-3, AC-4, AC-5, AC-7] · route đọc được hay không [AC-1, AC-6]
- Trục B — trạng thái theo lượt: khoẻ [AC-4, AC-7] · vượt lần đầu [AC-5] · vẫn vượt [AC-5] · hồi [AC-5, AC-6] · không xác định (facts cũ → S03 không xét) [AC-4]
- Trục C — kênh: chưa có issue [AC-5] · issue dead-man đang mở [AC-5] · issue VH1 cùng sự cố đang mở [AC-4] · kho không riêng tư [AC-5]
- Trục D — nơi đo: fixture và đồ giả [AC-1..AC-6, AC-8] · log thật máy thu [AC-7] · văn bản cho người [AC-9]
- Cắt ngang: không lộ token [AC-6, AC-8] · không tên nguồn thật [AC-2] · quyền hẹp (đọc ba giá trị, Issues một kho) [AC-1, AC-8]
- Thước CE: [CE: ngành Healthchecks.io / Cronitor / Dead Man's Snitch — tuổi lần báo sống cuối so chu kỳ + ân hạn] · số đo chu kỳ đẩy 7 và 18 ngày (design doc).
- Later: lượt chạy thật trên GitHub sau khi Mạnh cất secret (việc triển khai, ngoài hàng); nhắc lại issue sau 6 giờ như VH1.
- Never: route ghi bất cứ thứ gì; gửi qua Zalo hay OpenClaw (luật 8).

## Đường đo

- «Dừng đẩy facts → issue mở ≤ 90′, đúng 1, tự đóng» ← AC-5 (fixture). Chọn ngưỡng 90′ (Hỏi-3) là SỬA vế này thành
  «≤ 120′ trên đồng hồ giả»; ký xong thì `opportunity.md` được sửa cho khớp. Ngưỡng 60′ giữ «≤ 90′» nhưng tuần khoẻ của
  AC-7 có 1 khoảng đẩy 65′, nên «khoẻ 7 ngày → 0 issue» không giữ được.
- «S03 connected=false 61′ → issue» ← AC-3, AC-4, AC-5.
- «Khoẻ 7 ngày phát lại → 0 issue» ← AC-7.
- «Route 401 khi thiếu hay sai token; token chỉ đọc mốc và trạng thái tổng hợp» ← AC-1, AC-2.
- «tier-a-guard xanh trên payload route» ← AC-2.

## Out of scope

- Cấp token, cất secret, bật công tắc và lượt chạy thật trên GitHub: việc của Mạnh sau gộp (design doc).
- Workflow nhận `repository_dispatch` ở kho riêng tư (VH1b) và plist 5′ của VH1.
- Nhắc lại issue đang mở theo giờ; dead-man chỉ mở và đóng.
- Sửa `pipeline/push-ops-facts.mjs` hay khuôn `ingest`.

## Notes

- `pipeline/lib/ops-flow.mjs` thêm một trường; bản tin cũ trên cloud chưa có `downSince` tới lượt đẩy đầu sau gộp — route
  trả `down_since: null`, `dm-s03` không mở.
- Lịch GitHub có thể trễ 5–15′ hoặc bỏ lượt; AC-5 đo trên đồng hồ giả.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-10:
  - Ngoài-1: Ca «thiếu scope» của SL-AC-4 nhận cả 401 lẫn 403, nên không bắt được khi route pull đổi lý do từ chối; cửa vẫn đóng với token thiếu quyền.
  - Ngoài-2: Bản thử bổ sung cho dm-s03 chỉ phủ sáu tình huống trạng thái S03, chưa phủ hết tổ hợp hiếm.
  - Ngoài-4: Runtime-map và bảng luật trong design doc vẫn ghi dm-s03 đóng ở lượt lành đầu tiên, trong khi nó chỉ đóng khi S03 nối lại thật.
