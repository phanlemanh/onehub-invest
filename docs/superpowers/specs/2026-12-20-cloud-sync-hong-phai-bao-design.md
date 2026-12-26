# HT27 cloud sync hỏng phải báo — thiết kế

Hàng HT27 (lộ trình, hạng T2, mốc MSD5). Câu giao: «Lượt đồng bộ cloud hỏng quá N lần mỗi giờ thì check-freshness đỏ và chủ
kho được báo». Phép đo của hàng: «Cấy N lượt hỏng liên tiếp thì check-freshness thoát 1».

## 1. Hiện trạng (đo trên nhật ký thật, 20/12)

- Job launchd `com.oneinvest.cloud-sync` chạy `scripts/cloud-sync.sh`, đổ stdout và stderr vào `pipeline/logs/cloud-sync.log`
  ở checkout chính. Mỗi lượt bước `sync-cloud` in `sync bắt đầu <ISO UTC>` (stdout của `pipeline/sync-cloud.mjs`) rồi bộ chạy bước
  in `JOB STEP [cloud-sync] bước sync-cloud mã <n> giây <s> nhanh <0|1>` (stderr, không có giờ) và, khi mã ≠ 0,
  `JOB FAIL [cloud-sync] bước sync-cloud mã <n>`.
- Từ 17/11 tới 20/12: 1.458 dòng `JOB STEP … sync-cloud`, 164 lượt hỏng (đính chính 21/12: số này bỏ sót lượt chết trước dòng giờ; đo lại tới
  21/12 là 1.479 lượt, 199 hỏng — `_acceptance/cloud-sync-hong-phai-bao/do-lai-nhat-ky.md`). 33 dòng `JOB STEP … sync-cloud` KHÔNG có dòng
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
danh sách lượt, xem các lượt `sync-cloud` gần nhất có hỏng liền nhau không.

**Dựng lượt** (đổi 21/12, sau lượt chấm). Duyệt dòng theo thứ tự. `sync bắt đầu <ISO>` mở một lượt; `JOB STEP [cloud-sync] bước
sync-cloud mã <n> giây <s>` khép lượt đang mở với giờ kết thúc = giờ bắt đầu + `<s>`. Bản đầu xét theo giờ bắt đầu: lượt hỏng vì quá
trần 1500 s dài 25 phút, nên hai lượt liền nhau ngày 16/12 không bao giờ cùng nằm trong cửa sổ và thước nói «ổn».

Lượt thiếu dòng, không loại nào bị bỏ qua:

| Loại | Nhận ra bằng | Giờ kết thúc | Tính là |
|---|---|---|---|
| Chết sớm (không có dòng giờ) | dòng kết khi không lượt nào đang mở | dòng `sync bắt đầu` kế tiếp; hết tệp: giờ sửa tệp | theo mã |
| Bị giết, máy tắt (không có dòng kết) | dòng `sync bắt đầu` kế, hay dòng job in trước bước sync-cloud (`ha-bung-het-han` · «bước phụ: chạy lúc») | như trên | hỏng, dòng in nêu số lượt mất dòng kết |
| Chết trước cả dòng giờ, không có dòng kết | hai dấu mở job liền nhau (mỗi job in đúng một dấu; chưa gặp trên nhật ký thật) | như trên | hỏng, như lượt bị giết |
| Chưa kết thúc (đang chạy, hay chết mà job kế chưa bắt đầu) | lượt mở cuối tệp | chưa có | không đếm, không làm tắt đỏ, dòng in nêu số phút |
| Đã khép bằng hỏng hay bị giết sau từ W phút | giờ kết − giờ bắt đầu ≥ W | như trên | `hong` một mình, tới khi có lượt tốt |
| Chưa kết thúc sau mức chờ W | lượt mở cuối tệp, bắt đầu ≤ now − W | chưa có | thước `hong` ngay, không cần đủ N |

Dấu mở job cần có vì ca thật 23/11: lượt bị giết, lượt kế chết trước dòng giờ, và dòng kết của lượt kế bị gán cho lượt đã chết. Lượt
treo phải đỏ một mình vì launchd không mở lượt mới khi lượt cũ còn sống, nên lượt hỏng thứ hai không bao giờ tới; 1479 lượt thật dài nhất
57 phút nên mức 60 phút chưa từng đỏ giả, nhưng biên chỉ 3 phút. Đặt `CLOUD_SYNC_HONG_PHUT` dưới 30 thì một lượt lành chạm trần 25 phút
cũng có thể đỏ.

**Xét** (đổi lần hai 21/12). N lượt đã xong gần nhất đều hỏng → `hong`, giữ tới khi có một lượt tốt, không xét khoảng cách thời gian. Bản
trước đếm lượt hỏng trong 60 phút: đo nhật ký thật thấy nó nói «ổn» 60 lần khi hai lượt gần nhất đều hỏng, và cắt 14 sự cố thành 70 đợt,
đủ để VH18 đóng rồi mở lại issue 38 tới 43 lần (`_acceptance/cloud-sync-hong-phai-bao/do-nhip-doc.md`). Mặc định N = 2; W = 60 phút là
mức chờ, dùng cho hai việc: lượt chưa có dòng kết sau W phút thì `hong`; chưa đủ ngưỡng mà lượt cuối kết thúc quá W phút thì
`khong-do-duoc`. Biến môi trường `CLOUD_SYNC_HONG_N`, `CLOUD_SYNC_HONG_PHUT` (số nguyên ≥ 1) đổi được; giá trị sai thì lệnh không chạy
được (thoát 1 nêu tên biến) — không im lặng rơi về mặc định. Đường nhật ký: `CLOUD_SYNC_LOG`, vắng thì `<checkout
chính>/pipeline/logs/cloud-sync.log` (suy từ `git rev-parse --git-common-dir` của thư mục chứa lệnh, như `audit-all.sh` ON16 — chạy từ
worktree vẫn đọc nhật ký của checkout chính, nơi launchd ghi), không suy được thì cây đang chạy. Hàm `duongLogMacDinh(thuMuc)` xuất ra để đo.

Giới hạn: hỏng–tốt–hỏng trong một giờ không đỏ. Đếm thẳng trên nhật ký thật có một lần (07/12 13:05Z, bản cửa sổ đỏ 10 phút).

**Không đo được.** Tệp vắng hay không đọc được, hay chưa đủ ngưỡng mà không lượt nào kết thúc trong W phút → `khong-do-duoc` kèm lý do: một dòng thông tin,
không đổi mã thoát. Job cloud-sync chết hẳn là lỗi khác với «lượt hỏng»: đỏ vì vắng lượt sẽ đỏ giả mỗi khi một lượt sync dài hơn
mức chờ hay máy ngủ; job chết đã có điều kiện `facts-cu` (lần đẩy facts cuối quá 45′) trong `scripts/lib/canh-bao/dieu-kien.mjs` của
bộ cảnh báo VH1.

**Đầu ra.** Một dòng:
- `⚠️ Đồng bộ cloud: hỏng — 2 lượt sync-cloud gần nhất đều hỏng (ngưỡng 2 lượt liên tiếp), lượt cuối kết thúc 10 phút trước` → stderr, thoát 1, vào tin `WEBHOOK_URL`.
- `Đồng bộ cloud: ổn — lượt sync-cloud gần nhất tốt, lượt cuối kết thúc 5 phút trước` → stdout.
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
| N = 2 lượt liền nhau | N = 1; N ≥ 3 | N = 1 là một lần chập chờn, trái chữ «N lượt hỏng liên tiếp» của phép đo. N = 3 báo muộn thêm một nhịp (khoảng 31 phút). |
| Giữ đỏ tới khi có lượt tốt | Cửa sổ 60 phút (theo giờ bắt đầu, rồi theo giờ kết thúc) | Theo giờ bắt đầu bỏ lọt 2 trên 127 cặp lượt hỏng liền nhau (16/12, 29/11). Theo giờ kết thúc không lọt cặp nào nhưng tắt đỏ giữa sự cố 60 lần. Giữ đỏ: 14 đợt, 0 lần đóng mở, đổi lại không bắt hỏng–tốt–hỏng. |
| Hàng này: thước + mã thoát + `WEBHOOK_URL` khi chạy + dòng audit-all; báo đẩy là VH18 | Thêm điều kiện vào bộ đẩy VH1 ngay trong hàng; xin plist launchd chạy check-freshness theo lịch | VH1 ngoài vùng và đang tắt gửi (`JOB_BAT` rỗng tới VH5); plist launchd mới cần lời riêng của Mạnh, và Mạnh đã chọn đường VH18 (việc phụ P1-1 thành hàng VH18). |

## 4. Ngoài phạm vi

- Lịch chạy `check-freshness` tự động (plist launchd mới cần lời riêng của Mạnh).
- Báo đẩy tới chủ kho: hàng VH18 nối thước «Đồng bộ cloud» vào bộ đẩy VH1 (sau VH5). Tới lúc ấy hàng này chỉ báo khi lệnh được chạy.
- Lượt cloud-sync không chạy (job chết) — khác «lượt hỏng»; dòng `khong-do-duoc` nói ra, không đổi mã thoát; điều kiện `facts-cu` của VH1.
- Sửa `scripts/cloud-sync.sh`, `pipeline/sync-cloud.mjs`.

## Đặc tả UX

Bỏ: hàng không chạm giao diện (sổ quyết định, dòng `bỏ đặc-tả-UX`).
