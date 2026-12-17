# VH1b — triển khai bộ đẩy cảnh báo trên máy thu (`trien-khai-canh-bao-day`)

Ngày 2026-12-01 · dãy P4 · GS giao (đợt dot0-cam-mau) · mốc MSV1 «S03 đứt thì có người được báo trong 35 phút» · T3.
Cổng Đáng: Mạnh «Theo khuyến nghị» 30/11 16:43Z (ghi chú hàng VH1b, `docs/plan/lo-trinh.json`). Dựng trên mã VH1 ở nhánh
PR #636 (`canh-bao-day-toi-nguoi`) — vòng này chỉ đọc mã ấy, không sửa; S3 viết mã sau khi #636 gộp.

## Vì sao

VH1 viết bộ đẩy (`scripts/canh-bao-day.mjs`) và ghi rõ: lịch 5′ và workflow ở kho riêng tư là bước triển khai riêng, cần lời
Mạnh. Gộp ≠ đang chạy. Thiếu bước này thì sự cố như 13–14/11 (34 giờ không ai được báo) vẫn không tới người, và thước chính
của mốc MSV1 («issue mở ≤ 35′») không đo được trên máy thu.

## Ba mảnh

### 1. Lịch 5′ trên máy thu — `scripts/canh-bao-day/cai.mjs`

Bộ cài một tệp, bốn lệnh con, mọi lời gọi `launchctl`/`plutil` qua một bộ chạy tiêm được (test dùng bộ giả, `--home` tạm):

- `ve` — in plist ra stdout, không ghi gì. `Label com.oneinvest.canh-bao-day`, `StartInterval 300`, `RunAtLoad true`,
  `ProgramArguments` = [đường tuyệt đối tới node, `<ROOT>/scripts/canh-bao-day/cai-boc.mjs`], `WorkingDirectory <ROOT>`, log
  `<ROOT>/pipeline/logs/canh-bao-day.log`, `EnvironmentVariables` chỉ mang `PATH` và ĐƯỜNG tệp token — không bao giờ giá trị.
- `cai` — từ chối khi `<ROOT>` không phải checkout chính (đường chứa `.claude/worktrees/` hay nhánh khác `main`) và khi tệp token
  vắng hay quyền khác 0600; ghi plist 0600 vào `~/Library/LaunchAgents/`, `plutil -lint`, `launchctl bootout` rồi `bootstrap
  gui/<uid>` (cùng nếp `scripts/install-zalo-heartbeat.sh`). Chạy lại không đổi gì ngoài nạp lại job.
- `go` — `bootout`, xoá plist và tệp trạng thái của bộ đẩy; giữ log (lịch sử) và giữ tệp token ở chỗ đã chốt (Hỏi-3: khuyến
  nghị giữ, vì xoá là mất giá trị không lấy lại được); in một dòng nhắc thu hồi token trên GitHub. `go --xoa-token` xoá thêm
  tệp token.
- `kiem` — job có nạp không, dòng log cuối, lượt cuối cách bao lâu; chỉ đọc.

`ROOT` của máy thu là `~/dev/onehub-invest` (checkout chính, launchd chạy code từ đây — AGENTS «Git»).

### 2. Bọc token — `scripts/canh-bao-day/cai-boc.mjs`

launchd chạy bọc, bọc đọc tệp token, kiểm chủ sở hữu = người chạy và quyền 0600, đặt `GH_TOKEN` CHỈ cho tiến trình con
`node scripts/canh-bao-day.mjs`, chuyển nguyên đối số của mình (`--goc`, `--trang-thai`, `--thu` của diễn tập), rồi trả đúng mã
thoát của nó. Token vắng hay quyền sai → một dòng log có tên lỗi (không giá trị),
thoát 5, không gọi bộ đẩy. Bọc không in, không ghi log giá trị token ở bất kỳ nhánh nào.

### 3. Workflow ở kho riêng tư — `scripts/canh-bao-day/cai-workflow.yml` + `cai-xu-ly.mjs`

Nguồn nằm ở kho này; bản chạy là bản chép vào `phanlemanh/onehub-coord` (`.github/workflows/canh-bao.yml`,
`.github/canh-bao/xu-ly.mjs`). Workflow nhận `repository_dispatch` loại `canh-bao`, `permissions: issues: write, contents: read`,
`concurrency` theo khoá điều kiện (hai gói cùng khoá không chạy song song → không mở đôi), chạy `node xu-ly.mjs` với
`GITHUB_TOKEN` — tác giả issue là `github-actions[bot]` nên Mạnh được GitHub báo (đường GS phán 30/11 cho VH1).

`xu-ly.mjs` tự chứa (kho kia không có mã của kho này): bộ đọc gói tin cùng khuôn `docGoiTin` của `scripts/lib/canh-bao/gui.mjs`
(test chạy cùng một bộ gói tin qua hai bộ đọc, kết quả phải bằng nhau từng ca), rồi:

| Việc | Có issue mở mang khoá | Không có |
|---|---|---|
| `mo` | bình luận (không mở lần hai) | tạo issue nhãn `canh-bao` (tạo nhãn khi thiếu) |
| `nhac` | bình luận | tạo issue (trạng thái mất) |
| `dong` | bình luận + đóng | không làm gì |

Gói tin lệch khuôn → thoát 1, không gọi `gh` nào.

Lệnh `cai.mjs xuat-workflow --dich <thư mục clone onehub-coord>` chép hai tệp vào clone, KHÔNG commit, KHÔNG đẩy — đẩy lên kho
riêng tư là bước người ký trong hồ sơ áp.

## Token — việc của người

Bộ đẩy gọi `gh` ba việc: `repo view` (kiểm riêng tư), `issue list` (khoá đang mở), `api …/dispatches`. Khuyến nghị (Hỏi-1): token
fine-grained RIÊNG, chỉ kho `onehub-coord`, quyền Contents đọc-ghi (dispatch đòi), Issues chỉ đọc, Metadata chỉ đọc; Mạnh tạo và
cất ở `~/.config/onehub/canh-bao-day.token` (0600). Căn cứ: trang tri thức đợt van-hanh-on-dinh-1411 «tạo và cất token là việc
của người, agent không cầm». Agent không bao giờ thấy giá trị.

## Hồ sơ áp (sau gộp, cần lời Mạnh; ZV thực thi qua tin GIAO của LL — GS phán 01/12)

`_acceptance/trien-khai-canh-bao-day/ho-so-ap.md` đủ năm thứ: lệnh áp (`cai.mjs cai`, đẩy workflow), số chạy thử (`ve`, lượt bọc
khô với `--thu`), trạng thái trước (danh sách LaunchAgents, issue `canh-bao` đang mở), cách lùi (`cai.mjs go`, xoá hai tệp
workflow ở kho riêng tư), lệnh kiểm sau (diễn tập dưới).

**Diễn tập trên máy thu (thước `bat_khi`)**: (1) sau `cai`, lượt đầu ghi log, 0 gói tin khi mọi điều kiện xanh; (2) chạy bọc
một lần với `--goc <bản chép log>` có cấy điều kiện `s03` theo khuôn VH1 và `--trang-thai <tệp tạm>` → đúng 1 issue mở trong
kho riêng tư, giờ mở − giờ cấy ≤ 35′; (3) cấy dòng `up` hai lượt → issue đóng; (4) `go` → `launchctl list` không còn nhãn, không
plist, tệp token còn ở chỗ đã chốt; rồi `cai` lại để job chạy tiếp. Trong bước (2)–(3) job thật TẠM DỪNG (`launchctl bootout`):
job thật cùng đọc issue mở theo khoá, thấy khoá `s03` mở trong khi điều kiện thật xanh thì sẽ đóng issue diễn tập sau hai lượt.
Diễn tập mở issue THẬT nên chỉ chạy sau chữ ký.

## Ngoài phạm vi

- Sửa bộ đẩy VH1 (`scripts/canh-bao-day.mjs`, `scripts/lib/canh-bao/**`): đọc, không sửa.
- Dead-man ngoài máy (VH4), Ops cloud hiện S03 (D4), dọn báo động giả (VH5), dòng AUTH FAIL các bộ thu khác (VHZ4).
- Tạo token trên GitHub: việc của Mạnh.

## Đặc tả UX

Bỏ — hàng không có màn (job nền; đầu ra là issue GitHub). Ghi `descope` trong sổ.

## Đo

Test `scripts/canh-bao-day/cai.test.mjs` (khối «VH1b-AC-n»): `launchctl`/`plutil`/`gh` giả ghi sổ lời gọi, `HOME` và gốc kho tạm,
đồng hồ giả; diễn tập đầu-cuối chạy bộ đẩy THẬT của VH1 trên bản chép log khuôn VH1, đưa gói tin ra vào `cai-xu-ly.mjs` với `gh`
giả. Không gọi GitHub, không chạm `~/Library/LaunchAgents` thật, không chạm Zalo/OpenClaw.
