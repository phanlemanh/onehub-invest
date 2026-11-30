# VH1 — Bộ đẩy cảnh báo tới người (`canh-bao-day-toi-nguoi`)

Hàng VH1 của lộ trình (mốc MSV1 «S03 đứt thì có người được báo trong 35 phút»), T3. Cổng Đáng: Mạnh «Theo khuyến nghị»
30/11 08:21Z. Căn cứ: `docs/ops/de-xuat-van-hanh-on-dinh-1411.md` §3, §5 (D1, D7), ROADMAP §3 mục 49 và 52.

## Vấn đề

Sự cố 13–14/11: heartbeat ghi DOWN từ 01:09Z, L6(a)(b) bắn đúng giờ, nhưng đầu ra chỉ là tệp log và banner macOS trên máy
thu. 34 giờ không ai được báo. Toàn kho không có bộ gửi nào tới người.

## Thiết kế

Một script `scripts/canh-bao-day.mjs` chạy mỗi 5′ trên máy thu (lịch là bước triển khai riêng, cần lời Mạnh). Mỗi lượt:

1. **Đọc** (chỉ đọc, không sửa tệp làn thu) các nguồn tín hiệu đã có:
   - log heartbeat `~/.openclaw/logs/oneinvest-zalo-pipe.log` (dòng `heartbeat zalouser up|DOWN … reason=…`, giờ UTC) và tệp
     trạng thái `.zalo-heartbeat-down`;
   - `pipeline/logs/zalo-watchdog-alerts.log` (dòng `WARN S03-SỐNG [a|b|d]`, `WARN: Postgres :5433 KHÔNG NGHE`, giờ +07) và
     `pipeline/logs/zalo-watchdog.log` (đuôi `db:ok` / `db:DOWN(..)` của dòng `ok`) để biết DB đã hồi;
   - `pipeline/logs/cloud-sync.log` (mốc `sync bắt đầu <ISO>` đứng trước dòng `JOB STEP [cloud-sync] bước push-ops-facts mã 0`
     cuối cùng) cho điều kiện facts cũ;
   - log job (`JOB FAIL [<job>] …`) theo vạch nước byte trong tệp trạng thái — dòng không có giờ nên «mới» = sau vạch;
   - dòng chuẩn `AUTH FAIL [S0x] <ISO Z>` (hàng này định nghĩa khuôn; làn thu phát ở VHZ4). S02 đã phát vào log job hằng
     ngày của S02 trong `pipeline/logs/` (tên tệp mang tên nguồn — danh sách tệp quét gom ở MỘT chỗ trong
     `scripts/lib/canh-bao/`, tên tệp đọc từ plist của kho, không viết tên nguồn vào mã);
   - bảng `ai_calls` (chỉ đọc) cho «lời gọi model hỏng hàng loạt» — log đọc gộp không có giờ, bảng có `at`, `ok`, `loi`.
2. **Xét** một bảng điều kiện ĐÓNG, mỗi điều kiện một mã, một ngưỡng, một luật hồi (`scripts/lib/canh-bao/dieu-kien.mjs`).
3. **So** với tệp trạng thái cục bộ và với issue đang mở mang nhãn `canh-bao` (khoá điều kiện ghi trong thân issue), rồi ra
   một danh sách việc: `mo` · `nhac` (đủ 6 giờ từ lần báo trước) · `dong` · không làm gì.
4. **Soạn** nội dung từ khuôn đóng: mã điều kiện, tên điều kiện, mã `S0x`, giờ (VN và UTC), ngưỡng, một dòng chỉ runbook
   (`docs/ops/de-xuat-van-hanh-on-dinh-1411.md` §6). Không bao giờ chép dòng log thô (dòng KILL, drift mang mã nhóm).
5. **Soát tầng A** toàn bộ nội dung sắp gửi: `guardValues` của `pipeline/lib/tier-a-guard.mjs` với danh sách tên nguồn từ
   `docSourceNameEntries` (danh sách rỗng = chặn, như `factsChan`), cộng một bộ mẫu định danh tài khoản thu (`account=`,
   `group:<số>`, SĐT, email, mã tài khoản). Trúng → dừng TRƯỚC lời gọi gửi đầu tiên, ghi một dòng chặn cục bộ gọi đường + mã,
   thoát 3.
6. **Gửi** qua đúng một bộ gửi (`scripts/lib/canh-bao/gui.mjs`) gọi `gh` tới kho đã khai (mặc định `phanlemanh/onehub-coord`,
   kiểm `isPrivate` trước; công khai → từ chối). Gửi lỗi → không ghi «đã gửi» vào trạng thái, thoát 4, lượt sau thử lại.

Kênh duy nhất là GitHub. Bộ đẩy không import, không spawn gì của Zalo hay OpenClaw (luật 8).

### Bảng điều kiện

| Mã | Mở khi | Hồi khi |
|---|---|---|
| `s03` | tín hiệu S03 đầu tiên: dòng `WARN S03-SỐNG [a]`/`[b]`/`[d]` mới, hoặc heartbeat DOWN liền > 30′ khi giờ VN 07–22, > 60′ ngoài khung (đo từ dòng DOWN đầu của chuỗi) | có dòng heartbeat `up` mới hơn mọi dòng DOWN và mọi dòng `[a]`/`[b]`, VÀ (khi tệp `zalo-watchdog-song-state` có mặt) không còn cờ `a`/`b` |
| `l5b-db` | dòng `Postgres :5433 KHÔNG NGHE` trong 10′ gần nhất | dòng `ok … db:ok` mới hơn |
| `facts-cu` | lần đẩy facts thành công cuối > 120′ (hai chu kỳ đẩy thật ~53′; Mạnh 30/11 «Câu 1: A», lời cũ 45′) | có lần đẩy mới |
| `auth-fail-S0x` | dòng `AUTH FAIL [S0x]` mới (một issue mỗi mã nguồn) | 26 giờ không dòng mới |
| `model-hong` | trong 60′: ≥ 20 lời gọi và ≥ 90% `ok = false` | tỉ lệ lỗi < 50% trên ≥ 20 lời gọi, hoặc 60′ không lời gọi nào |
| `job-fail:<job>` | `JOB FAIL [<job>]` mới, CHỈ với job trong danh sách bật (rỗng tới VH5) | lượt job kế thoát 0 |

Job ngoài danh sách bật: chỉ một dòng WARN cục bộ, không issue (báo động giả kinh niên §3.1 sẽ tắt tiếng kênh).

L6 a/b/d và heartbeat DOWN là bốn tín hiệu của CÙNG một sự cố «kênh S03 đứt» → một điều kiện `s03`, một issue. Tách
thành bốn thì sự cố 13/11 ra ba issue (L6(b) 01:00Z, L6(a) 01:26Z, DOWN > 30′ 01:39Z) — trái «đúng 1 issue»; và chỉ L6(b)
cho kịp «≤ 35′ sau lúc rơi» (rơi 00:54Z, DOWN đầu 01:09Z, ngưỡng DOWN 30′ chỉ tới 01:39Z). Thân issue liệt các tín hiệu đã
thấy và lý do heartbeat `reason=session|stopped|unknown`.

Giới hạn khi phát lại từ log (harness): tệp cờ của quá khứ không còn, nên luật hồi chỉ dùng vế log. Chạy thật đọc cả tệp
cờ — ca «kênh nối mà không có bài» (L6(a) với heartbeat vẫn up) giữ issue mở tới khi cờ `a` mất.

### Khử trùng, nhắc, đóng

Mọi điều kiện chỉ đóng khi luật hồi thoả ở hai lượt liền (10′): một dòng `up` lẻ giữa chuỗi DOWN không đóng rồi mở lại.
Khoá điều kiện (`s03`, `auth-fail-S02`…) ghi trong thân issue dạng `canh-bao-khoa: <khoá>`. Trước khi mở, bộ đẩy liệt
issue mở mang nhãn `canh-bao` của kho đích; đã có khoá → không mở lần hai, kể cả khi tệp trạng thái mất. Nhắc = một bình
luận khi đủ 6 giờ từ lần báo cuối. Hồi = một bình luận + đóng issue. Tái phát sau khi đóng = issue mới.

### Đường gửi

Bộ xét + bộ soạn ra một SỔ VIỆC (`{khoa, viec: mo|nhac|dong, tieu_de, than}`); bộ gửi là lớp mỏng gửi `repository_dispatch`. Đường
dispatch: mỗi gói tin là đúng một việc, khuôn ghim ở `scripts/lib/canh-bao/`, kèm một bộ đọc mẫu chạy tại máy dựng lại việc —
workflow ở kho riêng tư (hàng triển khai VH1b) dùng đúng bộ đọc ấy. Mọi AC đo sổ việc, nên đổi đường gửi không đổi phép đo.

## Đặc tả UX

Bỏ — hàng không có màn (bộ đẩy chạy nền, đầu ra là issue GitHub). Ghi `descope` trong sổ.

## Ngoài phạm vi

- Cài lịch 5′ (plist launchd) và bật chạy thật: bước triển khai sau gộp, cần lời riêng của Mạnh.
- Điều kiện Kev: Kev đã bỏ 15/11 (ROADMAP §3 mục 52); thay bằng `model-hong`.
- Dead-man ngoài máy (VH4/D2), Ops cloud hiện đúng S03 (D4), dọn báo động giả (VH5/D6), phát dòng AUTH FAIL ở các bộ thu
  khác S02 (VHZ4).

## Đường gửi đã chốt (GS phán 30/11)

`gh` trên máy thu đăng nhập bằng tài khoản Mạnh; GitHub không gửi thông báo cho chính người tạo hoạt động. GS phán (câu về cách
làm): bộ đẩy gửi `repository_dispatch` tới kho riêng tư; workflow ở đó mở/nhắc/đóng issue bằng `github-actions[bot]` — tác
giả là bot nên Mạnh và người theo dõi kho nhận thông báo. Gói tin mang khoá idempotent (khoá điều kiện + trạng thái + nguồn)
để workflow không mở issue thứ hai; soát tầng A chạy trên máy thu trước khi gửi. Workflow + plist là hàng triển khai VH1b.

## Đo

- Harness `scripts/canh-bao-day/acceptance.mjs` phát lại log trên bản chép với đồng hồ giả, `gh` giả ghi sổ lời gọi.
- Tái hiện 13/11 trên bản chép log thật của máy thu (92 dòng DOWN ngày 13/11 còn trong log heartbeat).
- Tuần khoẻ: phát lại 24/11 00:00Z → 30/11 của log thật (Mạnh 30/11 «Câu 2: A»), đếm issue; ngày 23/11 đếm riêng.
