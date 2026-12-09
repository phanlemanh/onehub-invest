# Thiết kế — dead-man-ngoai-may (VH4)

Hàng VH4, mốc MSV1 «S03 đứt thì có người được báo trong 35 phút» (08/12). T3: route dưới `app/src/app/api/v1/ops/**` và
một quyền mới. Ô cơ hội: `_acceptance/dead-man-ngoai-may/opportunity.md` (Mạnh «VH4: build» 05/12).

## Vấn đề

Bộ đẩy VH1 (`scripts/canh-bao-day.mjs`) chạy trên máy thu, nên máy tắt, mất mạng hay launchd chết thì nó chết cùng và
không ai được báo (13–14/11: 34 giờ im). Cần một người canh chạy ngoài máy, chỉ dựa vào thứ cloud có sẵn: bản tin
`ops_heartbeat` mà `push-ops-facts` đẩy lên mỗi lượt `cloud-sync`.

## Số đo trước khi chọn (đo 05/12 trên máy thu, chỉ đọc log)

Nguồn: `pipeline/logs/cloud-sync.log` của checkout chính. Dòng `JOB STEP [cloud-sync] bước push-ops-facts mã 0` không
mang giờ, nên **mốc đẩy** = giờ `sync bắt đầu` của lượt + tổng `giây` của mọi bước tới hết bước push-ops-facts. Bảng
cũng ghi mốc bắt đầu lượt để so (khác nhau tối đa 2,3′).

| Cửa sổ (mốc đẩy) | Lần đẩy OK | p50 | p99 | max | khoảng > 60′ | > 90′ | > 120′ |
|---|---|---|---|---|---|---|---|
| 24/11 00:00Z → 01/12 00:00Z (tuần khoẻ của AC-7) | 253 | 38,6′ | 56,2′ | 65,0′ | 1 | 0 | 0 |
| 28/11 → 05/12 (tuần gần nhất) | 260 | 39,0′ | 48,9′ | 78,7′ | 2 | 0 | 0 |
| 17/11 → 05/12 (cả log) | 674 | 39,0′ | 56,2′ | 565,0′ | 4 | 1 | 1 |

Khoảng > 90′ duy nhất là 23/11 12:51Z (565′, ngày chuyển máy thu — sự cố thật). Các khoảng 60–79′ là lượt `sync-cloud`
chạy chậm, máy vẫn sống: báo ở 60′ là báo giả — 1 issue giả ngay trên tuần khoẻ của AC-7, 2 trên tuần gần nhất.

**S03 trên log heartbeat thật** (`~/.openclaw/logs/oneinvest-zalo-pipe.log`, giờ UTC có `Z`, từ 20/10): 6 chuỗi DOWN
≥ 61′ — 21/10 (317′), 22/10 (199′), 09/11 (1.416′), 13/11 (2.044′, sự cố 34 giờ), 23/11 (277′), 04/12 11:48Z (77′);
0 chuỗi trong tuần khoẻ 24/11–01/12. Đây là đối chứng dương của AC-7.

## Mảnh có sẵn (dùng lại, không dựng mới)

- **Bản tin trên cloud:** bảng `ops_heartbeat` (một dòng `id='primary'`), cột `pushed_at` + `payload` jsonb; ghi qua
  `app/src/app/api/v1/ops/ingest/route.ts`. Trạng thái S03 ở `payload.health.connected` (`pipeline/lib/ops-flow.mjs`),
  tính từ dòng `heartbeat zalouser up|DOWN` cuối của `~/.openclaw/logs/oneinvest-zalo-pipe.log` — cùng log VH1 đọc.
  Payload CHƯA có mốc bắt đầu chuỗi DOWN, nên «đứt quá 60′» không đọc được từ một lượt.
- **Token máy theo tên:** `app/src/lib/token-may.ts` (`kiemTokenMay(req, scope)`: 401 thiếu/sai/thu hồi, 403 thiếu scope
  hoặc là bearer chung `OPS_API_TOKEN`), bảng `machine_tokens` (băm sha256, `scopes text[]`, `revoked_at`), script cấp
  `scripts/cap-token-may.mjs`. Scope mới không cần migration.
- **Kênh issue của VH1:** kho riêng tư `phanlemanh/onehub-coord`, nhãn `canh-bao`, thân issue mở đầu
  `canh-bao-khoa: <khoá>` (`scripts/lib/canh-bao/gui.mjs`), kiểm kho riêng tư trước khi gửi (`kiemRiengTu`).
- **Ngoài máy:** `.github/workflows/` chưa có lịch nào, chưa dùng secret nào.

## Chuẩn ngành

Healthchecks.io, Cronitor, Dead Man's Snitch: người canh đo «tuổi lần báo sống cuối» so với **chu kỳ + khoảng ân hạn**,
mở một cảnh báo khi vượt, tự đóng khi có lần báo sống mới. Ngưỡng ở đây theo đúng khuôn đó: chu kỳ thật ~40′ (p50),
p99 56′, max lành 79′.

## Phương án

```
GitHub Actions (kho công khai, schedule */30 + workflow_dispatch, chỉ chạy khi vars.DEAD_MAN_BAT == '1')
  └─ node scripts/dead-man.mjs
       ├─ GET https://onehub-invest.vercel.app/api/v1/ops/dead-man   (Bearer DEAD_MAN_TOKEN, scope ops:dead-man)
       │     → { pushed_at, s03: { connected, down_since } }
       ├─ xét bảng điều kiện (scripts/lib/dead-man.mjs, thuần)
       └─ gh issue list/create/close -R phanlemanh/onehub-coord  (GH_TOKEN = COORD_ISSUE_TOKEN, chỉ quyền Issues)
```

### Route `GET /api/v1/ops/dead-man` (mới)

- Xác thực bằng `kiemTokenMay(req, "ops:dead-man")`. Không dùng `kiemQuyen`: bearer chung `OPS_API_TOKEN` đã có quyền
  `ingest.push` (ghi), nên không được đọc ở đây (403).
- Trả đúng ba giá trị: `pushed_at` (ISO hay `null`), `s03.connected` (`true|false|null`), `s03.down_since` (ISO hay `null`).
  Không chép thêm khoá nào của `payload` — chọn từng trường, không lọc bớt. Không tên nguồn, không nội dung, không số đếm.
- Không dùng lại `/api/v1/ops/coverage` như hàng gợi ý: route ấy nhận bearer chung và trả bảng phủ đầy đủ, nên token
  của nó không «chỉ đọc mốc và trạng thái tổng hợp».

### Payload thêm `health.downSince`

`pipeline/lib/ops-flow.mjs` thêm `health.downSince`: giờ của dòng DOWN đầu tiên trong chuỗi DOWN liền cuối log, `null`
khi dòng heartbeat cuối là `up` hay không có heartbeat. Định nghĩa trùng `heartbeat.chuoiDownTu` của
`scripts/lib/canh-bao/doc-nguon.mjs` (VH1); một ca test chạy cả hai trên cùng bản log và đòi bằng nhau.
`pipeline/push-ops-facts.mjs` (t3_paths) không đổi: nó chở `health` nguyên khối.

### Bảng điều kiện (thuần, một bản ngưỡng)

| Khoá | Mở khi | Đóng khi |
|---|---|---|
| `dm-facts` | `pushed_at` vắng, hoặc tuổi > **90′** (Hỏi-3) | lượt kế có tuổi ≤ ngưỡng |
| `dm-s03` | facts tươi ∧ `connected === false` ∧ `down_since` cũ hơn **60′** | lượt kế không còn đỏ |
| `dm-doc-hong` | route không đọc được: 401/403/5xx/hết giờ/sai khuôn | lượt kế đọc được |

- Facts cũ thì không xét `dm-s03` (trạng thái S03 trong bản tin cũ không còn nghĩa).
- **Một sự cố một issue:** issue VH1 đang mở cùng sự cố thì không mở khoá dead-man tương ứng (`facts-cu` mở → bỏ
  `dm-facts`; `s03` mở → bỏ `dm-s03`). Đọc bằng danh sách issue mở nhãn `canh-bao` — cùng cách VH1 khử trùng.
- Khử trùng không cần tệp trạng thái: khoá đã có issue mở thì không mở nữa. Đóng ở lượt xanh đầu (khoảng ân hạn đã nằm
  trong ngưỡng; workflow không giữ trạng thái giữa các lượt).
- Từ chối gửi khi kho không riêng tư (như VH1).

### Thời gian tới người

Ngừng đẩy lúc T → tuổi vượt 90′ lúc T+90′ → lượt lịch kế tiếp ≤ 30′ sau, GitHub trễ thêm 5–15′: issue mở muộn nhất
khoảng T+135′, thường T+105–120′. Chọn 90′ nghĩa là vế SỐNG của ô cơ hội («issue mở ≤ 90′») đổi thành «≤ 120′ trên
đồng hồ giả» — Hỏi-3; ký xong thì ô cơ hội được sửa cho khớp. Ngưỡng 60′ giữ được «≤ 90′» nhưng mất «khoẻ 7 ngày → 0 issue». Hàng VH1 (35′) vẫn là đường báo nhanh khi máy sống; dead-man chỉ bọc ca máy chết.

### Workflow `.github/workflows/dead-man.yml`

- `on: schedule (*/30 * * * *) + workflow_dispatch` — không `pull_request`, không `pull_request_target` (kho công khai:
  fork không chạm secret).
- `permissions: {}` (GITHUB_TOKEN không quyền gì), `timeout-minutes: 5`, `concurrency` một lượt.
- Job chỉ chạy khi `vars.DEAD_MAN_BAT == '1'` — công tắc Mạnh bật sau khi cất hai secret.
- Secret chỉ đi qua `env:` của đúng bước chạy script; script không in token, log lượt chỉ in khoá, tuổi (phút), việc.

### Ai làm gì sau gộp (không thuộc mã)

Năm việc, Mạnh làm trên Mac mini, theo thứ tự. Không bước nào để token đi qua agent, log hay chat: token máy chảy thẳng
từ `cap-token-may.mjs` vào `gh secret set` qua ống (script in token đúng một dòng ra stdout, lời nhắn ra stderr), token
Issues dán vào lời nhắc ẩn của `gh`.

1. **Cấp token đọc** (ghi một dòng `machine_tokens` trên cloud — lời Mạnh chính là việc Mạnh gõ lệnh):
   `node scripts/cap-token-may.mjs --name dead-man-gha --scope ops:dead-man --qua-mgmt | gh secret set DEAD_MAN_TOKEN -R phanlemanh/onehub-invest`
2. **Tạo token Issues chỉ một kho:** GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens →
   Generate new token; Repository access: *Only select repositories* → `phanlemanh/onehub-coord`; Permissions → Repository
   permissions → *Issues: Read and write* (không quyền nào khác). Sao chép token, rồi:
   `gh secret set COORD_ISSUE_TOKEN -R phanlemanh/onehub-invest` và dán vào lời nhắc (không hiện ra màn).
3. **Bật công tắc:** `gh variable set DEAD_MAN_BAT -b 1 -R phanlemanh/onehub-invest`
4. **Chạy một lượt tay để kiểm:** `gh workflow run dead-man.yml -R phanlemanh/onehub-invest`, đợi khoảng một phút, rồi
   `gh run list --workflow dead-man.yml -R phanlemanh/onehub-invest -L 1` → `completed success`; log của lượt
   (`gh run view --log -R phanlemanh/onehub-invest <số lượt>`) có hai dòng `dead-man: dm-facts …` và `dead-man: dm-s03 …`, cùng kết
   thúc `giu` khi máy thu đang khoẻ. Thấy dòng `dead-man: dm-doc-hong · mã 401` hay `403` (và một issue `dm-doc-hong` ở
   `onehub-coord`) nghĩa là secret token đọc sai — làm lại bước 1. Lượt đỏ (mã 1) nghĩa là `gh` không ghi được issue — kiểm
   token bước 2.
5. **Gỡ và thu hồi** (khi cần tắt hẳn):
   - `gh variable set DEAD_MAN_BAT -b 0 -R phanlemanh/onehub-invest` (job ngừng ngay lượt kế);
   - `node scripts/cap-token-may.mjs --thu-hoi dead-man-gha --qua-mgmt` (token đọc hết hiệu lực trên cloud);
   - GitHub → Fine-grained tokens → token của bước 2 → *Delete*;
   - `gh secret delete DEAD_MAN_TOKEN -R phanlemanh/onehub-invest` và `gh secret delete COORD_ISSUE_TOKEN -R phanlemanh/onehub-invest`.

## Đặc tả UX

Bỏ — hàng không có mặt người nhìn (route máy và job lịch); sổ ghi dòng `bỏ đặc-tả-UX`.

## Rủi ro đã biết

- Lịch GitHub có thể trễ hay bỏ lượt khi tải cao; dead-man không bảo đảm đúng 30′.
- GitHub tắt lịch của kho công khai sau 60 ngày không có hoạt động — kho này hoạt động hằng ngày.
- Token đọc nằm trong secret kho công khai: lộ thì người ngoài đọc được ba giá trị tổng hợp, không ghi được gì.
