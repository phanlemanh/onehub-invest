# Review findings — audit-p1-resilience (round 2)

## Trong hợp đồng

- **Thước import-daily thoát 3 ngay trên script của HEAD: hai lần $ROOT của bước backfill S03 không xếp được lớp, nên E5/E9/E10/E11 không chạy ca nào**
  file: `scripts/audit-p1-resilience/acceptance.mjs:345`
  severity: high
  AC: AC-9
  source: conventions
  detail: Chạy `node scripts/audit-p1-resilience/acceptance.mjs import-daily` trên HEAD ra `KHÔNG XẾP ĐƯỢC: dòng 295: "$ROOT/pipeline/backfill-s03-media-2511.mjs" không xếp được vào lớp nào` (dòng 296 cũng vậy), rồi `IMPORT-DAILY: thước không dựng được sandbox cho script hiện tại — thoát 3`. Hai dòng này do #561 (e88c6786d) thêm vào scripts/zalo-import-daily.sh; commit đó đã có trong base da0c4d2b1. Hai dạng gây lỗi là `[ -f "$ROOT/pipeline/backfill-…mjs" ]` và `REPLAY_MODULE="$ROOT/pipeline/…mjs"`; dạng thứ hai gán đường vào biến trung gian để gọi gián tiếp và phanLop không có lớp nào nhận nó. Bản thiết kế §2b (docs/superpowers/specs/2026-11-27-audit-p1-resilience-do-tren-main-design.md:61) ghi «16 lần, không có biến trung gian gán từ $ROOT», trong khi script hiện có 18 lần $ROOT. Hệ quả: E9, E10, E11 và E5 đã ký đều đỏ trên chính đích đo. Muốn hết lỗi phải đếm lại các dạng gọi trên script hiện tại và thêm lớp hoặc luật cho đường gọi qua biến/kiểm `-f` (bước backfill chỉ chạy khi LAST=00000000T000000).
  rationale: AC-9 đòi mọi đường $ROOT trong script thật đều được xếp lớp và thước tự theo script; thước thoát 3 trên script hiện hành nên AC-9 (và các ca AC-5/7/8 chạy sau nó) không đo được.

- **Thước import-daily thoát 3 trên chính zalo-import-daily.sh của HEAD: E5/E9/E10/E11 không chạy được**
  file: `scripts/audit-p1-resilience/acceptance.mjs:364`
  severity: high
  AC: AC-9
  source: bugs
  detail: Chạy `node scripts/audit-p1-resilience/acceptance.mjs import-daily` ở HEAD (09682b7a3, sau merge c5023c954 kéo ZC20 #561 từ main vào) in «KHÔNG XẾP ĐƯỢC: dòng 295/296: "$ROOT/pipeline/backfill-s03-media-2511.mjs" không xếp được vào lớp nào» rồi thoát 3, chưa ca nào được chạy. Nguyên nhân: phanLop chỉ nhận bốn lớp (thư viện `. "$ROOT/x.sh"`, bước `node|bash "$ROOT/…"`, cd `cd … && node --import tsx`, dữ liệu khớp DU_LIEU = /^(pipeline\/logs\/|collector\/|\.env$)/). Hai dạng mới không khớp lớp nào: `[ -f "$ROOT/pipeline/backfill-s03-media-2511.mjs" ]` và `REPLAY_MODULE="$ROOT/pipeline/backfill-s03-media-2511.mjs"` (module được nạp động bằng `import(process.env.REPLAY_MODULE)`). Commit thước 18482460b được đo trên bản script chưa có ZC20 (`git show 18482460b:scripts/zalo-import-daily.sh | grep -c backfill-s03` cho 0). Merge main sau đó làm thước đỏ nhưng không lượt chạy lại nào bắt được; run-log.jsonl không có lượt vòng 2 nào trước lượt này. Hệ quả: AC-5, AC-7, AC-8, AC-9 không có bằng chứng xanh trên cây sẽ gộp; lời hứa «tự theo script» của AC-9 vỡ ngay lần đầu script thêm một dạng tham chiếu module. Cần thêm lớp cho dạng kiểm tồn tại hoặc gán module (giả lập backfill-s03-media-2511.mjs, hoặc để vắng có chủ ý), rồi chạy lại trên HEAD.
  rationale: Cùng nguyên nhân với mục trên: dạng tham chiếu module mới không xếp được lớp nên thước không dựng được sandbox, trái lời hứa tự theo script của AC-9.

- **Hình dạng 5 (tuyên quét LỚP nhưng luật lớp chỉ dựng từ điểm-case): thước thoát 3 ngay trên HEAD đang chấm**
  file: `scripts/audit-p1-resilience/acceptance.mjs:343`
  severity: high
  AC: AC-9
  source: measurement
  detail: phanLop() nói xếp MỌI lần "$ROOT/…" vào lớp bằng luật, nhưng chỉ có các dạng tác giả đã gặp trong lần đếm tay ở design §2b («16 lần $ROOT»): `. "…"`, `node|bash "…"`, `cd "…" && node --import tsx`, và đường khớp DU_LIEU. Không có ma trận dạng gọi viết trước, nên dạng gán biến hay dạng kiểm tệp chỉ qua được khi khớp DU_LIEU. Sau khi gộp main (c5023c954 kéo theo #561), zalo-import-daily.sh có thêm dòng 295 `[ -f "$ROOT/pipeline/backfill-s03-media-2511.mjs" ]` và dòng 296 `REPLAY_MODULE="$ROOT/pipeline/backfill-s03-media-2511.mjs"`. Chạy `node scripts/audit-p1-resilience/acceptance.mjs import-daily` trên cây này: thoát 3, in «KHÔNG XẾP ĐƯỢC: dòng 295 … dòng 296 …», không ca nào chạy. Vậy E5, E9, E10, E11 (cùng cmd zc3_import_daily) không ra được 'IMPORT-DAILY PASS' trên HEAD. Bằng chứng xanh có trước lúc gộp là đo cây cũ, không phải cây đang chấm.
  rationale: Cùng triệu chứng thoát 3 trên HEAD do dòng 295/296 không xếp lớp được; AC-9 đòi tổng $ROOT bằng tổng các lớp đã xếp.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 3 (assert «chuỗi có mặt» thay cho QUAN HỆ): dòng 'an toàn: HOME và TMPDIR dưới sandbox' in ra vô điều kiện**
  Người dùng thấy gì: Công cụ kiểm tra có một dòng báo an toàn luôn hiện ra dù điều kiện thật có đúng hay không, nên dòng đó có thể làm người đọc tưởng đã được kiểm.
  Căn cứ: Chỉ làm giảm độ tin của báo cáo kiểm tra, không làm mất hay lộ dữ liệu của người dùng; ghi lại là đủ, sửa sau không tốn kém.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình, không đối chứng dương): gác DATABASE_URL/PG*/khoá model không bao giờ nổ được**
  Người dùng thấy gì: Phép soát rằng lượt thử không dùng nhầm cơ sở dữ liệu hay khoá thật không bao giờ báo lỗi được, nên nó chưa chứng minh được điều nó hứa.
  Căn cứ: Rủi ro chỉ ở chỗ kiểm tra có thể bỏ sót khi có người sửa thước sai, không ảnh hưởng người dùng cuối; có thể ghi nhận và sửa khi tiện.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, không ghim thông điệp): hai ca «chiều đỏ» AC-5 và AC-7 chỉ phủ định điều kiện xanh**
  Người dùng thấy gì: Hai ca thử trường hợp lỗi chỉ xác nhận là không thành công mà không nói rõ vì sao, nên có thể xanh vì một lỗi khác.
  Căn cứ: Chỉ làm giảm độ tin của phép kiểm tra, không gây mất dữ liệu cho người dùng; sửa sau rẻ và an toàn.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính không thể sai): «script không spawn» ở đối chứng HOME đúng theo cấu trúc**
  Người dùng thấy gì: Một phép kiểm trong công cụ thử luôn đúng theo cách dựng nên không phát hiện được lỗi, nhưng nó không ảnh hưởng đến người dùng.
  Căn cứ: Giá trị bắt lỗi thấp, không gây hại cho người dùng, chi phí sửa lớn hơn lợi ích nên chấp nhận và ghi vết.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
