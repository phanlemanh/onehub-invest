---
schema_version: 1
feature: Lượt đồng bộ cloud hỏng quá N lần mỗi giờ thì check-freshness đỏ và chủ kho được báo
slug: cloud-sync-hong-phai-bao
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by:
approved_at:
veto_state: mo
veto_opened_at: 2026-12-20T15:33:51Z
design_doc: docs/superpowers/specs/2026-12-20-cloud-sync-hong-phai-bao-design.md
---

# Acceptance Contract: cloud-sync-hong-phai-bao

## Context

Hàng HT27 (mốc MSD5, hạng T2). Từ 17/11 tới 21/12 bước `sync-cloud` của job cloud-sync hỏng 199 lần trên 1479 lượt (198 dòng kết mã
khác 0, một lượt bị giết; đo lại 21/12, bản đầu ghi 164 vì bỏ sót lượt chết trước dòng giờ); có 14 đợt hai lượt liền nhau trở lên cùng hỏng, dài
nhất 11 giờ 45 phút, mà không lệnh kiểm nào báo. Ô đổi trên đầu ra thật: lệnh `node scripts/check-freshness.mjs` từ 0 dòng
lên 1 dòng «Đồng bộ cloud»; `bash scripts/audit-all.sh` mục B2 từ 0 lên 1 dòng «Đồng bộ cloud». Hàng chỉ đọc nhật ký ở máy thu:
không DDL, không ghi dữ liệu, không chạm cloud. Thiết kế: `design_doc`.

«Chủ kho được báo» trong hàng này là: lệnh đỏ (thoát 1), dòng ⚠️ ra stderr, POST tới `WEBHOOK_URL` khi đặt, và dòng ❌ của audit-all —
mỗi khi lệnh được chạy. Hiện không job nào chạy `check-freshness` theo lịch; báo ĐẨY không cần ai gõ lệnh là hàng VH18 (nối thước này
vào bộ cảnh báo VH1, sau VH5). Tên thước «Đồng bộ cloud» và mã thoát của `--chi-cloud-sync` là giao diện VH18 đọc.

## Criteria

### AC-1 — Hai lượt gần nhất đều hỏng thì đỏ, tới khi có một lượt tốt
Given nhật ký có các lượt `sync-cloud` đã xong trước `now` (giờ kết thúc = giờ `sync bắt đầu` + số giây ở dòng `JOB STEP`),
When xét thước đồng bộ cloud với ngưỡng mặc định N = 2,
Then
- N lượt đã xong gần nhất đều hỏng (mã khác 0 bất kỳ: 1, 2, 137) → `hong`, bất kể chúng cách nhau hay cách `now` bao lâu; dòng
  `⚠️ Đồng bộ cloud: hỏng — 2 lượt sync-cloud gần nhất đều hỏng (ngưỡng 2 lượt liên tiếp), lượt cuối kết thúc <n> phút trước`;
- lượt đã xong gần nhất tốt → thôi đỏ; một lượt hỏng đơn lẻ dưới 60 phút, và hỏng–tốt–hỏng → `on`;
- sự cố thật 16/12 (hai lượt quá trần liền nhau, dài 1521 và 1518 giây) → `hong` từ 17:06:52Z (17:07, 17:15, 17:30) tới khi lượt tốt
  kết thúc 17:34:58Z, rồi `on` (17:35, 17:40).

### AC-2 — Lượt thiếu dòng không bị bỏ qua
Given nhật ký có lượt thiếu một trong hai dòng `sync bắt đầu` và `JOB STEP [cloud-sync] bước sync-cloud`,
When dựng danh sách lượt rồi xét,
Then
- thiếu dòng giờ (chết trước khi in giờ): lượt được đếm theo mã, giờ kết thúc là giờ `sync bắt đầu` kế tiếp, hết tệp thì giờ sửa tệp;
- thiếu dòng kết, hay thiếu cả hai dòng, mà job kế đã bắt đầu (bị giết, máy tắt): tính là HỎNG, giờ kết thúc lấy như trên, dòng in thêm
  `, 1 lượt mất dòng kết`; dòng kết của lượt chết sớm đứng sau không bị gán cho lượt bị giết (ca thật 23/11);
- lượt cuối chưa có dòng kết (đang chạy, hay chết mà job kế chưa bắt đầu; nhật ký không phân biệt được): không đếm, KHÔNG làm tắt đỏ,
  dòng in thêm `, 1 lượt bắt đầu <n> phút trước chưa có dòng kết`; đã đủ mức chờ (mặc định 60 phút, đi theo `CLOUD_SYNC_HONG_PHUT`) →
  `hong` ngay cả khi chưa đủ ngưỡng, dòng nêu cùng câu ấy kèm `(mức 60 phút)`; đỏ này cũng giữ tới khi
  có lượt tốt: lượt ấy khép bằng hỏng hay bị giết thì vẫn `hong`, dòng in thêm `, 1 lượt hỏng quá mức 60 phút`; khép bằng tốt thì thôi đỏ;
- dòng kết thiếu số giây: giữ mã, giờ kết thúc lấy như lượt chết sớm.

### AC-3 — Ngưỡng, mức chờ và cấu hình sai
Given lượt cuối kết thúc ở mép mức chờ và các giá trị biến môi trường,
When xét,
Then chưa đủ ngưỡng mà lượt cuối kết thúc đúng `now − 60′` hay sớm hơn → `khong-do-duoc` (không nói «ổn» bằng số cũ),
`now − 60′ + 1 giây` → `on`; lượt kết thúc sau `now` không tính; `CLOUD_SYNC_HONG_N=3` làm 2 lượt hỏng liền nhau thành `on`,
`CLOUD_SYNC_HONG_PHUT=120` nhận lượt cuối 90 phút trước; giá trị `0`, `-1`, `abc`, `2.5` của một trong hai biến → lệnh thoát 1 với
dòng nêu tên biến, không rơi về mặc định.

### AC-4 — Không đo được thì nói ra, không đổi mã thoát
Given tệp nhật ký vắng, rỗng, hay lượt cuối kết thúc đã quá mức chờ, mà không đủ điều kiện đỏ của AC-1 và AC-2,
When xét,
Then trạng thái `khong-do-duoc`, một dòng `Đồng bộ cloud: không đo được — <lý do>`, lý do không mang đường dẫn tuyệt đối; mã thoát của
check-freshness bằng mã khi không có thước này.

### AC-5 — check-freshness đỏ và in đúng luồng
Given `runCheck` nhận kết quả thước đồng bộ cloud,
When kết quả là `hong`, `on`, `khong-do-duoc`, ở chế độ chữ và `--json`, với nguồn tươi và nguồn quá hạn,
Then `hong` → `exitCode` 1 và dòng ra stderr; `on`, `khong-do-duoc` → mã thoát không đổi, dòng ra stdout ở chế độ chữ; `--json` → mọi
dòng ra stderr, stdout là đúng mảng hàng nguồn như khi không có thước; đúng một dòng «Đồng bộ cloud» mỗi lượt chạy; thân tin webhook
(các dòng stderr) chứa dòng hỏng khi và chỉ khi `hong`, kể cả khi mọi nguồn tươi.

### AC-6 — Chủ kho được báo qua đường báo có sẵn
Given `node scripts/check-freshness.mjs --chi-cloud-sync` với `WEBHOOK_URL` trỏ máy chủ giả,
When nhật ký có 2 lượt gần nhất đều hỏng, rồi nhật ký mà lượt hỏng cuối đứng sau một lượt tốt,
Then ca hỏng thoát 1 và máy chủ nhận đúng một POST mà `text` chứa dòng `⚠️ Đồng bộ cloud: hỏng`; ca ổn thoát 0, không POST; cả hai ca
không nối DB (`DATABASE_URL` trỏ cổng đóng vẫn chạy).

### AC-7 — Lệnh đầy đủ mang dòng đồng bộ cloud và gửi webhook
Given lệnh thật `node scripts/check-freshness.mjs` trên DB của riêng lượt, `--schema` trỏ một lược đồ có sổ nguồn rỗng (không nguồn nào
đỏ), `CLOUD_SYNC_LOG` trỏ nhật ký cấy, `WEBHOOK_URL` trỏ máy chủ giả,
When nhật ký hỏng, ổn, vắng; chế độ chữ và `--json`,
Then ca hỏng thoát 1, stderr có dòng hỏng, máy chủ nhận đúng một POST chứa dòng hỏng; ca ổn và vắng thoát 0, dòng ở stdout (chữ), không
POST; `--json`: stdout parse được thành mảng rỗng, dòng ở stderr.

### AC-8 — audit-all hiện dòng đồng bộ cloud
Given `scripts/audit-all.sh` chạy trong hộp như bộ test audit-all, `node` là bản giả trả mã và dòng định trước,
When bản giả trả (0, «ổn»), (1, «hỏng»), (0, «không đo được»), (3, rỗng), hay không có `node` trên PATH,
Then mục B2 có đúng một dòng «Đồng bộ cloud»: ✅, ❌, ⚠️, ⚠️, ⚠️ theo thứ tự; bản giả nhận cờ `--chi-cloud-sync` và
`CLOUD_SYNC_LOG` trỏ `pipeline/logs/cloud-sync.log` dưới gốc log; dòng TỔNG KẾT đếm đúng.

### AC-9 — Đường nhật ký mặc định và khuôn dòng thật
Given một kho git tạm có worktree, và nhật ký cloud-sync thật ở checkout chính của máy thu (chỉ đọc),
When gọi `duongLogMacDinh` từ worktree tạm, và chạy `--chi-cloud-sync` KHÔNG đặt `CLOUD_SYNC_LOG` từ worktree của hàng,
Then đường mặc định là `<checkout chính>/pipeline/logs/cloud-sync.log` (không phải của worktree); trên máy thu lệnh đọc đúng tệp
`pipeline/logs/cloud-sync.log` của checkout chính (đường lấy qua git, không viết cứng), in đúng một dòng «Đồng bộ cloud» không phải
«không đo được — tệp vắng», chạy dưới 5 giây; bộ dựng lượt tìm thấy ít nhất 100 lượt có giờ trong đuôi đọc, mọi mã là số; số lượt
hỏng có dòng kết bằng số dòng `JOB FAIL [cloud-sync] bước sync-cloud` trong cùng đuôi; số lượt có giờ bắt đầu, có dòng kết và mất dòng
kết bằng ba số đếm độc lập trên cùng đuôi.

## Coverage

Quét không gian ca theo khuôn ma trận test (chiều × giá trị), trục:
- Chuỗi lượt đã xong, tính từ lượt cuối: không lượt nào · tốt · một hỏng · hỏng–tốt–hỏng · N hỏng · > N hỏng → AC-1.
- Vị trí thời gian (theo giờ kết thúc): lượt cách nhau hơn một giờ · lượt cuối đã lâu, đủ hay chưa đủ ngưỡng · đúng mép mức chờ · sau
  `now` → AC-1, AC-3.
- Loại lượt (dòng giờ × dòng kết): đủ hai, dưới và trên mức chờ, tốt và hỏng · thiếu cả hai · thiếu giờ giữa tệp · thiếu giờ cuối tệp · thiếu kết, job kế đã chạy · thiếu kết ở cuối tệp
  (đang chạy sau một hay hai lượt hỏng, đủ mức chờ) · dòng kết thiếu số giây → AC-1, AC-2. Trên nhật ký thật 17/11–21/12: 1479 lượt, 34
  thiếu giờ, 1 thiếu kết, dài nhất 57 phút.
- Nguồn: tệp vắng · có tệp không lượt · có lượt → AC-4, AC-1.
- Cấu hình: mặc định · hợp lệ · sai khuôn (0, âm, chữ, thập phân) → AC-3.
- Chế độ lệnh: chữ · `--json` · `--chi-cloud-sync` → AC-5, AC-6, AC-7.
- Người nhận: mã thoát · stderr/stdout · WEBHOOK · audit-all → AC-5, AC-6, AC-8.
- Đường nhật ký: đặt tường minh · mặc định từ worktree · khuôn thật → AC-9.
Ô bỏ: đếm các bước khác của cloud-sync (Out of scope); job không chạy (AC-4 nói ra, không đỏ).

## Đường đo

- Ngưỡng SỐNG «Cấy N lượt hỏng liên tiếp thì check-freshness thoát 1»: số từ AC-6 (lệnh `--chi-cloud-sync`, nhật ký cấy, mã thoát) và AC-7
  (lệnh đầy đủ trên DB lượt) — AC-1, AC-6, AC-7 bảo đảm.

## Out of scope

- Báo đẩy tới chủ kho không cần ai chạy lệnh: hàng VH18 nối thước vào bộ cảnh báo VH1 (`scripts/lib/canh-bao/`), sau VH5.
- Lượt hỏng xen lượt tốt (hỏng–tốt–hỏng): không đỏ dù hai lượt hỏng nằm trong một giờ. Đếm thẳng trên nhật ký thật: một lần (07/12
  13:05Z). Câu giao nói «quá N lần mỗi giờ», phép đo của hàng nói «N lượt hỏng liên tiếp»; luật theo phép đo.
- Job cloud-sync chết GIỮA HAI lượt khi chưa đủ N lượt hỏng (chết giữa một lượt thì đỏ, AC-2; đã đủ N thì giữ đỏ, AC-1): dòng
  `khong-do-duoc`, không đỏ; điều kiện `facts-cu` của VH1.
- Lịch chạy `check-freshness` tự động (plist launchd mới cần lời riêng của Mạnh).
- Sửa `scripts/cloud-sync.sh` (t3_paths) hay `pipeline/sync-cloud.mjs`.
- Đếm bước `push-ops-facts` và các bước phụ (nhịp tim `/ops` có điều kiện `facts-cu` riêng).

## Notes

- Hàng chỉ đọc nhật ký ở máy thu: không DDL, không ghi dữ liệu, không lên cloud.
- LỜI CŨ VÀ LỜI MỚI CỦA AC-1..AC-3, Mạnh ký Cổng Bằng chứng 2026-12-21 trên thẻ nêu cả hai lời (lời cũ: bản 20/12, commit 5a0adff82):
  - AC-1. Cũ: từ 2 lượt hỏng bắt đầu trong 60 phút gần nhất thì đỏ; một hỏng một tốt là ổn. Mới: hai lượt đã xong gần nhất đều hỏng thì
    đỏ, giữ tới khi có một lượt tốt. Lý do: luật cũ nói «ổn» với sự cố 16/12 (hai lượt quá trần liền nhau), và luật cửa sổ 60 phút (kể cả
    khi tính theo giờ kết thúc) nói «ổn» 60 lần khi hai lượt gần nhất đều hỏng, đo trên nhật ký 17/11–21/12.
  - AC-2. Cũ: chỉ đếm thêm lượt chết trước khi in giờ. Mới: đếm cả lượt bị giết giữa chừng, và một lượt đủ 60 phút chưa xong thì đỏ ngay.
    Lý do: lượt mới không mở khi lượt cũ còn sống, nên sync treo nhiều giờ vẫn ra «ổn» hay «không đo được».
  - AC-3. Cũ: 60 phút là cửa sổ đếm lượt hỏng. Mới: 60 phút là mức chờ cho lượt chưa xong và cho số quá cũ. Lý do: theo AC-1 mới. Phần
    chặn cấu hình sai giữ nguyên.
- KHÔNG CÓ BƯỚC ÁP: không migration, không ghi dữ liệu, không plist, không khởi động lại dịch vụ. Gộp rồi kéo main ở checkout chính là đủ.
- HẠN CHẾ NÊU ĐẦU TIÊN TRÊN THẺ: khi DB máy thu không nối được, lệnh `check-freshness` đầy đủ không in dòng «Đồng bộ cloud: hỏng» và không
  gửi webhook, đúng lúc cần báo nhất (Ngoài-4, Ngoài-12). Lệnh `--chi-cloud-sync` không cần DB nên vẫn báo đúng. VH18 là hàng nên nhận sửa,
  sổ d-20261221T065833Z-19.
- HT27 MỘT MÌNH CHƯA BÁO ĐƯỢC CHO AI: tới khi VH18 vào main, không lịch nào gọi thước này (không plist, không crontab). Chỉ người gõ
  `check-freshness` hay `audit-all` mới thấy. Phải nêu trên thẻ Cổng Bằng chứng.
- LỜI TIÊU CHÍ ĐÃ ĐỔI SAU CỔNG PHẠM VI (21/12, hai lần, giám sát đợt đồng ý; hợp đồng đi đường máy thông; Mạnh ký Cổng Bằng chứng 2026-12-21 trên thẻ nêu việc này). Lần một:
  tính theo giờ kết thúc và đếm lượt thiếu dòng kết, vì sự cố 16/12 ra «ổn». Lần hai: bỏ cửa sổ 60 phút, giữ đỏ tới khi có lượt tốt, vì
  cửa sổ nói «ổn» 60 lần khi hai lượt gần nhất đều hỏng. Chạm AC-1, AC-2, AC-3, AC-4 và một vế AC-6, AC-9. Phải nêu trên thẻ Cổng Bằng
  chứng. Sổ: các dòng `revisit` stage `gate1`.
- Hạn chế của mức «60 phút chưa có dòng kết thì đỏ» (AC-2): lượt dài nhất từng có là 57 phút (3412 giây, 04/12), nên biên chỉ 3 phút.
  Lượt đó có trước trần 1500 giây (05/12); một lượt lành dài hơn 60 phút sẽ đỏ giả.
- Nơi đọc có kịp thấy lúc đỏ không: ở nhịp 5 phút của job `canh-bao-day` (VH18 sẽ dùng) lọt 0 trên 14 đợt và 0 trên 127 cặp. Số đo:
  `do-nhip-doc.md`, `do-lai-nhat-ky.md`.
- SD-AC-6 của sellers-them-dong-lai chuyển sang pha tuần tự của npm test, vẫn chạy thật: Mạnh đã duyệt («Duyệt đổi pha», PR 812 đã vào
  main, sổ `audit-p1-resilience` dòng d-20261221T032858Z-32). HT27 lấy nó từ main, không mang thay đổi nào riêng. Nêu trên thẻ là «đã duyệt».
- Ngoài-2 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Ghi chú trong mã và hồ sơ cũ của một bài kiểm tra khác nói lệch nhau về việc đã duyệt hay chưa và còn ghi con số cũ. Người dùng không bị ảnh hưởng, chỉ người đọc hồ sơ sau này có thể hiểu nhầm. — `pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs`
- Ngoài-4 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Khi cơ sở dữ liệu máy thu sập, lệnh kiểm đầy đủ chỉ báo không chạy được và không nhắc việc đồng bộ cloud đang hỏng, cũng không gửi cảnh báo. Người dùng vẫn thấy lệnh báo lỗi và có thể chạy riêng lệnh kiểm đồng bộ cloud. — `scripts/check-freshness.mjs`
- Ngoài-6 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Nếu bước kiểm tổng thể chạy từ một bản làm việc phụ và đọc nhầm nhật ký, bài kiểm tra sẽ không bắt được. Người dùng có thể thấy trạng thái đồng bộ cloud sai trong trường hợp hiếm đó. — `scripts/cloud-sync-hong.test.mjs`
- Ngoài-9 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Phép kiểm trên nhật ký thật chỉ xác nhận lệnh in ra một dòng hợp lệ, chưa chứng minh số lượt hỏng in ra đúng với nhật ký đang đọc. Người dùng có thể tin vào con số mà chưa được đối chiếu đầy đủ. — `_acceptance/cloud-sync-hong-phai-bao/rang/log-that.mjs`
- Ngoài-10 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Nếu công việc đồng bộ đổi cách ghi nhật ký, thước đo có thể bỏ sót lượt hỏng mà các bài kiểm tra vẫn xanh. Khi đó chủ kho có thể không được báo dù đồng bộ đang hỏng. — `scripts/cloud-sync-hong.test.mjs`
- Ngoài-12 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Khi cơ sở dữ liệu trên máy thu sập, lệnh kiểm đầy đủ chỉ báo không chạy được và không nhắc việc đồng bộ cloud đang hỏng, cũng không gửi báo động. Người dùng vẫn có thể chạy riêng lệnh kiểm đồng bộ cloud để thấy cảnh báo. — `scripts/check-freshness.mjs`
- Ngoài-14 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Bài kiểm tra chưa chứng minh được là lệnh soát toàn hệ thống không gửi báo động ra ngoài khi biến báo động đã được đặt sẵn. Nếu có người sửa nhầm, cảnh báo có thể bị gửi dư mỗi lần soát. — `scripts/cloud-sync-hong.test.mjs`
- Ngoài-15 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Bài kiểm tra chưa phân biệt được việc lệnh soát đọc nhật ký ở thư mục chính hay thư mục làm việc tạm. Nếu sai, lệnh soát chạy từ nhánh làm việc sẽ luôn báo không đo được. — `scripts/cloud-sync-hong.test.mjs`
- Ngoài-16 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Phép kiểm trên máy thu chỉ xác nhận lệnh có in một dòng đồng bộ cloud, chưa chứng minh số lượt in ra khớp với nhật ký thật. Người dùng có thể thấy số lượt sai mà phép kiểm vẫn xanh. — `_acceptance/cloud-sync-hong-phai-bao/rang/log-that.mjs`
- Ngoài-17 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Nếu sau này đổi chữ của dòng cảnh báo đồng bộ cloud, lệnh soát toàn hệ thống có thể xếp ca hỏng thành cảnh báo nhẹ mà bài kiểm tra vẫn xanh. Người dùng khi đó sẽ thấy mức báo thấp hơn thực tế. — `scripts/cloud-sync-hong.test.mjs`
- Ngoài-20 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Hiếm khi, nếu máy khởi động lại giữa lúc đồng bộ, một lượt hỏng có thể bị tính giờ cũ hoặc bỏ sót. Cảnh báo đồng bộ cloud hỏng khi đó đến muộn hoặc không đến. — `scripts/check-freshness.mjs`
- Ngoài-21 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Trên máy có sẵn node ở thư mục hệ thống, bài kiểm tra audit-all có thể báo đạt dù phần chính của nó bị bỏ qua. Người dùng không thấy gì, nhưng cổng nghiệm thu có thể tin nhầm. — `scripts/cloud-sync-hong.test.mjs`
- Ngoài-23 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Hai chỗ đọc cùng một nhật ký có thể hiểu khác nhau nếu sau này định dạng dòng nhật ký đổi, dẫn tới báo sai hoặc bỏ sót lỗi đồng bộ. — `scripts/check-freshness.mjs`
- Ngoài-24 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Nếu ai đó sửa phần đọc nhật ký dùng chung, bằng chứng nghiệm thu cũ vẫn được coi là còn hiệu lực dù chưa chạy lại. — `_acceptance/cloud-sync-hong-phai-bao/evals.yaml`
- Ngoài-25 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Trên một máy lạ có node cài sẵn ở thư mục hệ thống, bước kiểm audit có thể báo đạt dù thực tế chưa được kiểm. — `scripts/cloud-sync-hong.test.mjs`
- Ngoài-26 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Trong tình huống hiếm máy khởi động lại giữa lúc đồng bộ, một lượt hỏng có thể bị tính sai giờ và không được đếm, nên cảnh báo đỏ có thể đến muộn hoặc không đến. — `scripts/check-freshness.mjs`
- Ngoài-28 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Phép kiểm chưa chứng minh chặt rằng lệnh đọc đúng tệp nhật ký của kho chính, có thể đọc nhầm một tệp nhật ký khác mà vẫn qua. — `_acceptance/cloud-sync-hong-phai-bao/rang/log-that.mjs`
