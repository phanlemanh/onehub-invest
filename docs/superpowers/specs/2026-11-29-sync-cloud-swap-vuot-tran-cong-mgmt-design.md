# HT47 sync-cloud-swap-vuot-tran-cong-mgmt — bước tráo của cloud-sync không còn chạm trần 100 s của cổng mgmt

Hàng HT47, dãy P2. GS cấp ngày 28/11 lúc 18:39Z, ưu tiên trên HT45. HT26 (#553) chờ hàng này làm sync xanh lại. Bậc T3, vì chạm
`pipeline/sync-cloud.mjs` (nằm trong `t3_paths`) và có ghi lên cloud.

## 1. Sự cố (đo 28/11, chỉ đọc)

- Ba lượt liền hỏng `SYNC FAIL [swap] … mgmt 524`: 17:16:58Z, 17:57:56Z, 18:36:19Z. Lượt xong cuối là 16:38:48Z.
- Bước tráo là MỘT lời gọi Management API (`buildSwapSql`, gọi ở `syncOnce` với `retry: false`) chứa trọn `BEGIN … COMMIT`:
  - advisory lock;
  - DO đếm stage từng bảng;
  - DELETE trọn các bảng thay-trọn;
  - INSERT … SELECT từ `jsonb_populate_record(sync_stage.rows)` cho 22 bảng (~1,06 triệu dòng);
  - DELETE bù ở bảng giữ chỗ;
  - ghi `sync_stage.swaps`;
  - DELETE `sync_stage.rows`.
- `SET LOCAL statement_timeout = '120s'`, nhưng cổng mgmt cắt HTTP ở khoảng 100 s. Cổng trả 524.
- Thời gian tráo 20 lượt gần nhất: 88,7–102,7 s. Một lượt 102,7 s vẫn xong, nên trần là của một lời gọi, không cứng đúng 100 s. Các lượt
  đứng sát mép, dữ liệu tăng nên giờ hỏng liền.
- **Phía DB không treo** (hai ảnh chụp 18:37Z):
  - không phiên nào idle in transaction, 0 khoá chờ;
  - `sync_stage.rows` = 0 dòng, không bảng đổi tên dở;
  - `max(swapped_at)` = 16:36:48Z, nên ba lượt hỏng đều lùi sạch;
  - cloud an toàn ở bản 16:36.
- **Tải đọc của app** (ghi nhận phụ, không sửa trong HT47):
  - câu `WITH nhieu_ten AS (… sale_offers …)` (`app/src/lib/offers-public.ts:102`) qua Supavisor: 5 câu song song lúc 18:41:53Z (già
    nhất 197 s), 10 câu lúc 18:42:56Z (già nhất 260 s);
  - không khoá xung đột với DELETE/INSERT của bước tráo, nhưng tranh CPU/IO đúng bảng `sale_offers` mà bước tráo nạp lại 148k dòng;
  - GS ghi nợ riêng.

## 2. Đường mạng (đo 28/11 từ Mac mini, chỉ mở cổng và bắt tay TLS, không xác thực)

| Đích | TCP | TLS (`openssl -starttls postgres`) |
|---|---|---|
| `aws-0-ap-northeast-1.pooler.supabase.com:5432` (session) | mở | được |
| `aws-0-ap-northeast-1.pooler.supabase.com:6543` (transaction) | mở | được |
| `aws-1-ap-northeast-1.pooler.supabase.com:5432` / `:6543` | mở | được |
| IPv6 ra ngoài; `db.<ref>` có AAAA | có | — |

Ghi chú đầu `sync-cloud.mjs` («không IPv6, middlebox cắt TLS tới pooler 5432/6543», 20/10) là của máy thu cũ, trước khi chuyển sang
Mac mini 23/11. Dự án ở ap-northeast-1, Postgres 17.

## 3. Cách sửa (GS phán 28/11 18:47Z)

**Lõi:** bước tráo chạy qua kết nối Postgres tới **session pooler (5432, IPv4)**.
- Giữ nguyên một giao dịch và nguyên văn `buildSwapSql`.
- Mọi pha khác (catalog, gate, stage, dọn) vẫn đi đường mgmt như hôm nay.
- Bước tráo không còn trần HTTP, nên chỉ còn `statement_timeout` của chính giao dịch.

**Role riêng, quyền tối thiểu**, thay cho mật khẩu `postgres` chung:
- Migration mới (số lấy ở sổ GS) tạo role `sync_swap` `LOGIN` chưa có mật khẩu và cấp đúng quyền ở §4.
- Mật khẩu đặt bằng một lệnh mgmt riêng (`ALTER ROLE … PASSWORD`).
  - Lệnh gửi bộ kiểm SCRAM-SHA-256 tính sẵn trên máy, không gửi chữ rõ. Mật khẩu vì thế không nằm lại trong log DDL hay log API phía
    Supabase.
  - Mật khẩu sinh trên máy thu, ghi vào `~/.oneinvest/cloud.env` (chmod 600, cạnh `SUPABASE_MGMT_TOKEN`), không vào kho, log hay kênh.
- Lập luận an toàn trên thẻ: token mgmt đang có trên máy thu vốn đã chạy được SQL tuỳ ý với quyền cao. Role hẹp không nới bề mặt mà
  hẹp hơn: rò mật khẩu role thì chỉ đụng được đúng các bảng bước tráo vốn ghi.
- Chuỗi kết nối có dạng chuẩn `postgresql://sync_swap.<ref>:<mật khẩu>@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres`. Chuỗi
  ráp lúc chạy từ ba khoá của `cloud.env`, không viết sẵn ở đâu.

**Dự phòng:**
- `cloud.env` chưa có khoá kết nối, hoặc nối, xác thực hỏng TRƯỚC khi mở giao dịch: rơi về đường mgmt như hôm nay. In đúng một dòng
  `WARN swap qua mgmt: <lý do>`, không im lặng.
- Hỏng SAU khi `BEGIN` trên đường mới (mất kết nối, timeout, thiếu quyền): giao dịch lùi phía DB. Lượt dừng `SYNC FAIL [swap]`, dọn
  stage như hôm nay. Không thử lại bằng mgmt trong cùng lượt, để không bao giờ có hai bước tráo chạy chồng.

**Thời hạn và báo sớm:**
- `statement_timeout` của giao dịch tráo đặt 300 s, gấp khoảng 3 lần mức hôm nay (95 s).
  - Sửa ngay trong `buildSwapSql`, nên một hàm dùng chung cho cả hai đường.
  - Đường mgmt vẫn bị cổng cắt ở khoảng 100 s, nên với nó con số này không đổi gì.
- Bước tráo mất hơn 75 s thì in `WARN swap chậm: N s (ngưỡng 75 s)`. Dòng này cũng vào `ops_heartbeat` để thấy trước khi hỏng.

**Không làm:**
- (B)(i) bỏ DO đếm stage: không làm. Phép đếm chặn ca stage nạp thiếu (nạp song song, lượt khác dọn chen), không thừa. Hết trần HTTP
  thì vài giây ấy không còn đáng đổi lấy một chốt an toàn.
- (B)(ii) dời `DELETE sync_stage.rows` ra sau COMMIT: không làm. Dời ra thì lượt xong mà dọn hỏng sẽ để lại dòng stage của một
  run_id đã tráo, cần thêm luật quét. Đổi ngữ nghĩa dọn, không chứng được là vô hại.
- (C) tách bước tráo theo nhóm bảng: loại. Mất tính nguyên tử toàn lượt, người đọc thấy bảng lệch nhịp.
- (D) bảng `_new` dựng sẵn rồi đổi tên: loại. Là DDL cloud, cần ACCESS EXCLUSIVE, sẽ bị chính các câu đọc của app (mục 1) chặn.

## 4. Quyền tối thiểu của role (rút từ `buildSwapSql` và `planTables`)

| Đối tượng | Quyền | Vì câu nào |
|---|---|---|
| 22 bảng `FILL` (tên cloud qua `RENAME`) | `SELECT, INSERT, DELETE` | DELETE trọn bảng thay-trọn; INSERT … SELECT; DELETE bù dùng `NOT EXISTS` |
| bảng giữ chỗ (`plan.keep`, vd `areas`) | thêm `UPDATE` | `ON CONFLICT … DO UPDATE` |
| `sync_stage.rows` | `SELECT, DELETE` | nguồn INSERT; dọn run_id |
| `sync_stage.swaps` | `SELECT, INSERT, DELETE` | DO kiểm lượt cũ; ghi lần tráo; xoá quá 7 ngày |
| schema `public`, `sync_stage` | `USAGE` | |
| RLS | `BYPASSRLS` | bảng cloud bật RLS (khoá anon); thiếu thì DELETE/INSERT dưới RLS âm thầm ra 0 dòng |
| `pg_advisory_xact_lock` | mặc định PUBLIC | |

- Trước S2, soát trên cloud, trong cửa sổ không chạm bước tráo:
  - trigger trên 22 bảng (chạy với quyền ai);
  - FK ON DELETE của bảng ngoài FILL tới bảng FILL;
  - chủ sở hữu bảng;
  - thử `CREATE ROLE … BYPASSRLS` trong một giao dịch rồi ROLLBACK, để biết `postgres` của Supabase có tạo được role ấy không. Bước
    này nằm trong lời Hỏi-1.
- Bộ đồ thử của DB thử rút RLS, policy, trigger, chủ bảng từ một tệp catalog đọc một lần từ cloud (ghim băm), không viết tay. Đường
  Postgres trong mọi eval nối bằng role `sync_swap` thật. Thiếu BYPASSRLS thì lượt phải đỏ, không được «xong» với 0 dòng.
- Danh sách quyền là vật của migration. Một ca kiểm đối chiếu nó với chính câu `buildSwapSql` sinh ra, nên thêm bảng vào FILL mà quên
  quyền thì đỏ trước khi lên máy.

## 5. Bảng phủ ca

| Chiều | Giá trị | Kỳ vọng | Ai đọc đầu ra phía sau |
|---|---|---|---|
| Đường | khoá kết nối có, nối được | tráo qua pooler, một giao dịch | app qua Supavisor, leak gate, `ops_heartbeat` |
| | khoá vắng | rơi về mgmt + `WARN swap qua mgmt` | như trên; `/ops` thấy dòng WARN |
| | nối hay xác thực hỏng trước BEGIN | rơi về mgmt + WARN nêu lý do | như trên |
| Thời gian tráo | < 75 s | xong, không WARN | — |
| | 75–300 s | xong + `WARN swap chậm` | `ops_heartbeat` |
| | > 300 s | `statement_timeout`, lùi, `SYNC FAIL [swap]` | cloud giữ bản cũ |
| Chết giữa giao dịch | mất kết nối sau BEGIN | lùi phía DB, stage dọn, lượt sau tráo được | — |
| Quyền | role thiếu quyền một bảng | `SYNC FAIL [swap]` nêu bảng, lùi trọn | — |
| Lượt trước | lượt trước dở (stage còn dòng run_id khác) | không đụng, như hôm nay; dọn chỉ theo run_id (AC-5) | — |
| Kết nối sau lỗi | lỗi quyền giữa giao dịch | ROLLBACK hay đóng kết nối, không để phiên idle in transaction giữ khoá (AC-3) | lượt kế |
| Khoá | đặt mật khẩu | gửi bộ kiểm SCRAM, không chữ rõ (AC-10) | log phía Supabase |
| Ngoài phạm vi | tải đọc `offers-public.ts` | không sửa ở đây, vì là hàng riêng | — |

## 6. Đường đo

- Số trên màn: dòng «sync xong» của `pipeline/logs/cloud-sync.log` và tuổi lần tráo cuối trên `/ops` (ô độ tươi cloud).
- Mốc đổi: từ «tráo cuối 16:36:48Z, ba lượt 524» lên «sync xong, swap qua pooler N s».
- Lệnh đo: `grep -E '^sync xong|^SYNC FAIL' pipeline/logs/cloud-sync.log | tail` cùng `max(swapped_at)` của `sync_stage.swaps`,
  đọc ngoài cửa sổ tráo.
