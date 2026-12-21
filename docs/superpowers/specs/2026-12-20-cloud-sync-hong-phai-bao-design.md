# HT27 cloud sync hỏng phải báo — thiết kế

Hàng HT27 (lộ trình, hạng T2, mốc MSD5). Câu giao: «Lượt đồng bộ cloud hỏng quá N lần mỗi giờ thì check-freshness đỏ và chủ
kho được báo». Phép đo của hàng: «Cấy N lượt hỏng liên tiếp thì check-freshness thoát 1».

## 1. Hiện trạng (đo trên nhật ký thật, 20/12)

- Job launchd `com.oneinvest.cloud-sync` chạy `scripts/cloud-sync.sh`, đổ stdout và stderr vào `pipeline/logs/cloud-sync.log`
  ở checkout chính. Mỗi lượt bước `sync-cloud` in `sync bắt đầu <ISO UTC>` (stdout của `pipeline/sync-cloud.mjs`) rồi bộ chạy bước
  in `JOB STEP [cloud-sync] bước sync-cloud mã <n> giây <s> nhanh <0|1>` (stderr, không có giờ) và, khi mã ≠ 0,
  `JOB FAIL [cloud-sync] bước sync-cloud mã <n>`.
- Từ 17/11 tới 20/12: 1.458 dòng `JOB STEP … sync-cloud`, 164 lượt hỏng (đính chính 21/12: số này bỏ sót lượt chết trước dòng giờ; đo lại tới
  21/12 là 1.478 lượt, 199 hỏng — `_acceptance/cloud-sync-hong-phai-bao/do-lai-nhat-ky.md`). 33 dòng `JOB STEP … sync-cloud` KHÔNG có dòng
  `sync bắt đầu` đứng trước (lượt chết trước khi in giờ — lỗi kết nối, khoá).
- Nhịp thật: lượt cách nhau ~31 phút (lượt dài ~13 phút, launchd 15′ không chồng lượt) → một giờ chứa 1–2 lượt.
- Với ngưỡng 2 lượt hỏng trong 60 phút, quét lại lịch sử: 97 điểm đỏ, rơi vào 12 ngày khác nhau trong 33 ngày.
- Không ai thấy những lần đó: `check-freshness` chỉ đo độ tươi của nguồn thu, không đọc lượt đồng bộ; `audit-all` chỉ so số
  dòng một bảng cloud.
- Không job nào gọi `check-freshness` hay `audit-all` theo lịch: soát 20/12 `grep -rn check-freshness` trên mọi `*.sh`, `*.plist`,
  `*.mjs` của kho và `~/Library/LaunchAgents/com.oneinvest.*.plist` — không plist, không cron. Hai lệnh chạy khi người (hay một lượt
  kiểm) gõ. Đường báo ĐẨY tới chủ kho là bộ cảnh báo VH1 (`scripts/canh-bao-day.mjs`, chạy 5′), đang tắt gửi tới VH5; nối thước
  này vào VH1 là hàng VH18 (Mạnh «Đưa nó vào vòng», 20/12, dãy U1, sau VH5 và sau HT27).

## 2. Cách làm

Một thước mới trong `scripts/check-freshness.mjs` (cùng khuôn dòng «Nhịp sống S03», hàng VH2): đọc đuôi nhật ký cloud-sync, dựng
danh sách lượt, đếm lượt `sync-cloud` hỏng trong cửa sổ.

**Dựng lượt** (đổi 21/12, sau lượt chấm). Duyệt dòng theo thứ tự. `sync bắt đầu <ISO>` mở một lượt; `JOB STEP [cloud-sync] bước
sync-cloud mã <n> giây <s>` khép lượt đang mở với giờ kết thúc = giờ bắt đầu + `<s>`. Bản đầu xét theo giờ bắt đầu: lượt hỏng vì quá
trần 1500 s dài 25 phút, nên hai lượt liền nhau ngày 16/12 không bao giờ cùng nằm trong cửa sổ và thước nói «ổn».

Lượt thiếu dòng, không loại nào bị bỏ qua:

| Loại | Nhận ra bằng | Giờ kết thúc | Tính là |
|---|---|---|---|
| Chết sớm (không có dòng giờ) | dòng kết khi không lượt nào đang mở | dòng `sync bắt đầu` kế tiếp; hết tệp: giờ sửa tệp | theo mã |
| Bị giết, máy tắt (không có dòng kết) | dòng `sync bắt đầu` kế, hay dòng job in trước bước sync-cloud (`ha-bung-het-han` · «bước phụ: chạy lúc») | như trên | hỏng, dòng in nêu số lượt mất dòng kết |
| Chưa kết thúc (đang chạy, hay chết mà job kế chưa bắt đầu) | lượt mở cuối tệp | chưa có | không đếm, dòng in nêu số phút |
| Chưa kết thúc sau trọn cửa sổ | lượt mở cuối tệp, bắt đầu ≤ now − W | chưa có | thước `hong` ngay, không cần đủ N |

Gán giờ về phía muộn là cố ý: lượt không bao giờ ra khỏi cửa sổ sớm hơn thật. Dấu mở job cần có vì ca thật 23/11: lượt bị giết, lượt kế
chết trước dòng giờ, và dòng kết của lượt kế bị gán cho lượt đã chết. Lượt treo phải đỏ một mình vì launchd không mở lượt mới khi lượt cũ
còn sống, nên lượt hỏng thứ hai không bao giờ tới; 1478 lượt thật dài nhất 57 phút nên mức 60 phút chưa từng đỏ giả. Đặt
`CLOUD_SYNC_HONG_PHUT` dưới 30 thì một lượt lành chạm trần 25 phút cũng có thể đỏ.

Giới hạn còn lại: hai lượt hỏng liền nhau có giờ kết cách nhau từ 60 phút không vượt ngưỡng. Khoảng cách = nghỉ giữa hai lượt + độ dài
lượt sau. Từ khi có trần 1500 giây (HT10, 05/12): nghỉ 95% dưới 20,7 phút, cộng 25 phút là khoảng 46 phút. Nghỉ dài hơn (đã thấy tới 151
phút, máy ngủ hay job dừng) thì hai lượt không còn là «quá N lần mỗi giờ».

**Xét.** Lượt có giờ kết thúc trong `(now − W, now]`. `hong` khi số lượt mã ≠ 0 từ N trở lên. Mặc định N = 2, W = 60 phút; biến môi
trường `CLOUD_SYNC_HONG_N`, `CLOUD_SYNC_HONG_PHUT` (số nguyên ≥ 1) đổi được; giá trị sai thì lệnh không chạy được (thoát 1 nêu tên
biến) — không im lặng rơi về mặc định. Đường nhật ký: `CLOUD_SYNC_LOG`, vắng thì `<checkout chính>/pipeline/logs/cloud-sync.log`
(suy từ `git rev-parse --git-common-dir` của thư mục chứa lệnh, như `audit-all.sh` ON16 — chạy từ worktree vẫn đọc nhật ký của
checkout chính, nơi launchd ghi), không suy được thì cây đang chạy. Hàm `duongLogMacDinh(thuMuc)` xuất ra để đo.

**Không đo được.** Tệp vắng hay không đọc được, hay không lượt nào trong cửa sổ → `khong-do-duoc` kèm lý do: một dòng thông tin,
không đổi mã thoát. Job cloud-sync chết hẳn là lỗi khác với «lượt hỏng»: đỏ vì vắng lượt sẽ đỏ giả mỗi khi một lượt sync dài hơn
cửa sổ hay máy ngủ; job chết đã có điều kiện `facts-cu` (lần đẩy facts cuối quá 45′) trong `scripts/lib/canh-bao/dieu-kien.mjs` của
bộ cảnh báo VH1.

**Đầu ra.** Một dòng:
- `⚠️ Đồng bộ cloud: hỏng — 2/2 lượt sync-cloud hỏng trong 60 phút (ngưỡng 2)` → stderr, thoát 1, vào tin `WEBHOOK_URL`.
- `Đồng bộ cloud: ổn — 0/2 lượt sync-cloud hỏng trong 60 phút (ngưỡng 2)` → stdout.
- `Đồng bộ cloud: không đo được — <lý do>` → stdout.
- `--json`: cả ba ra stderr, stdout giữ nguyên mảng hàng nguồn.

**Cờ `--chi-cloud-sync`.** Chỉ chạy thước này, không nối DB: in đúng một dòng, thoát 1 khi `hong`, 0 khi khác; `WEBHOOK_URL`
như chế độ đầy đủ. Đây là lệnh `audit-all.sh` gọi.

**audit-all.** Mục B2 thêm dòng «Đồng bộ cloud» từ `node scripts/check-freshness.mjs --chi-cloud-sync` với
`CLOUD_SYNC_LOG=$LOG_ROOT/pipeline/logs/cloud-sync.log`: thoát 0 + «ổn» → ✅, thoát 1 → ❌, «không đo được», mã khác hay không có
`node` → ⚠️.

## 3. Lựa chọn và lối đã bỏ

| Lựa chọn | Lối bỏ | Vì sao |
|---|---|---|
| Đọc dòng có sẵn trong nhật ký | Thêm dòng dấu có giờ vào `cloud-sync.sh` | `scripts/cloud-sync.sh` thuộc `risk_tiers.t3_paths`; sửa nó nâng hàng T2 thành T3. Lượt chết sớm (2%) được gán giờ phía muộn thay cho dấu. |
| Chỉ đếm bước `sync-cloud` | Đếm mọi bước (`push-ops-facts`…) | Câu giao nói «lượt đồng bộ cloud»; nhịp tim `/ops` đã có điều kiện `facts-cu` riêng của bộ cảnh báo VH1. |
| N = 2 trong 60 phút | N = 1; N ≥ 3 | Nhịp ~31′: cửa sổ 60′ chứa tối đa 2 lượt nên N ≥ 3 không bao giờ đỏ; N = 1 là một lần chập chờn, trái chữ «N lượt hỏng liên tiếp» của phép đo. |
| Cửa sổ theo giờ kết thúc | Theo giờ bắt đầu; nới W lên 90 phút | Giờ bắt đầu bỏ lọt hai lượt quá trần liền nhau (16/12, 29/11). Nới W cũng bắt được hai ca ấy nhưng đỏ 3379 phút trên nhật ký thật, luật chọn 2549, luật cũ 1481. |
| Hàng này: thước + mã thoát + `WEBHOOK_URL` khi chạy + dòng audit-all; báo đẩy là VH18 | Thêm điều kiện vào bộ đẩy VH1 ngay trong hàng; xin plist launchd chạy check-freshness theo lịch | VH1 ngoài vùng và đang tắt gửi (`JOB_BAT` rỗng tới VH5); plist launchd mới cần lời riêng của Mạnh, và Mạnh đã chọn đường VH18 (việc phụ P1-1 thành hàng VH18). |

## 4. Ngoài phạm vi

- Lịch chạy `check-freshness` tự động (plist launchd mới cần lời riêng của Mạnh).
- Báo đẩy tới chủ kho: hàng VH18 nối thước «Đồng bộ cloud» vào bộ đẩy VH1 (sau VH5). Tới lúc ấy hàng này chỉ báo khi lệnh được chạy.
- Lượt cloud-sync không chạy (job chết) — khác «lượt hỏng»; dòng `khong-do-duoc` nói ra, không đổi mã thoát; điều kiện `facts-cu` của VH1.
- Sửa `scripts/cloud-sync.sh`, `pipeline/sync-cloud.mjs`.

## Đặc tả UX

Bỏ: hàng không chạm giao diện (sổ quyết định, dòng `bỏ đặc-tả-UX`).
