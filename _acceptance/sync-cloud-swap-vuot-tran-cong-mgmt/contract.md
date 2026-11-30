---
schema_version: 1
feature: Bước tráo của cloud-sync chạy qua kết nối Postgres bằng role riêng quyền tối thiểu, không còn chạm trần 100 s của cổng mgmt — cloud không còn đứng vì 524
slug: sync-cloud-swap-vuot-tran-cong-mgmt
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-11-29T00:04:59Z
design_doc: docs/superpowers/specs/2026-11-29-sync-cloud-swap-vuot-tran-cong-mgmt-design.md
---

# Acceptance Contract: sync-cloud-swap-vuot-tran-cong-mgmt

## Context

Ngày 28/11, ba lượt cloud-sync liền nhau hỏng `SYNC FAIL [swap] mgmt 524`: lúc 17:16Z, 17:57Z và 18:36Z. Từ 16:38:48Z cloud đứng ở bản
cũ.
- Bước tráo là một lời gọi Management API chứa trọn `BEGIN … COMMIT`, khoảng 1,06 triệu dòng, mất 88,7–102,7 s. Cổng mgmt cắt mỗi
  lời gọi ở khoảng 100 s.
- Phía DB không treo; ba lượt đều lùi sạch.
- Đường tới session pooler từ Mac mini nay sống: cổng 5432 và 6543 mở TCP và bắt tay TLS được.

Hàng HT47 (GS cấp 28/11), T3 vì chạm `pipeline/sync-cloud.mjs` và ghi cloud. HT26 (#553) chờ hàng này. Thiết kế, số đo và bảng phủ ca:
xem `design_doc`.

## Criteria

- AC-1: Given `~/.oneinvest/cloud.env` có khoá kết nối của role `sync_swap`, When lượt sync tới bước tráo, Then bước tráo chạy trên MỘT
  kết nối Postgres tới session pooler, nối bằng chính role `sync_swap`. Thân giao dịch là nguyên văn `buildSwapSql`, một
  `BEGIN … COMMIT`, cùng một hàm cho cả hai đường. `buildSwapSql` đổi `statement_timeout` từ 120 s lên 300 s cho cả hai đường. Mọi pha
  khác vẫn đi đường mgmt. Trên DB thử, một bước tráo kéo dài quá 100 s (móc `pause` có sẵn) vẫn `sync xong`.
- AC-2: Given migration mới tạo role `sync_swap`, When so danh sách quyền với các câu mà `buildSwapSql` và `planTables` sinh cho FILL
  hiện tại, Then:
  - role có đúng quyền cần, không hơn: SELECT, INSERT, DELETE trên bảng FILL; UPDATE thêm trên bảng giữ chỗ; quyền trên
    `sync_stage.rows`, `sync_stage.swaps`; USAGE hai schema; BYPASSRLS;
  - thêm một bảng vào FILL mà không cấp quyền thì ca kiểm đỏ, nêu bảng;
  - migration không chứa mật khẩu.
- AC-3: Given role thiếu quyền trên một bảng, When bước tráo chạy, Then:
  - giao dịch lùi trọn: không bảng nào đổi, không có dòng `swaps` mới;
  - lượt dừng `SYNC FAIL [swap]` nêu bảng, stage của run_id được dọn;
  - kết nối đã ROLLBACK hoặc đóng: không còn phiên `sync_swap` nào ở trạng thái `idle in transaction`;
  - lượt kế `sync xong`.
- AC-4: Given khoá kết nối vắng, hoặc nối, xác thực hỏng TRƯỚC `BEGIN`, When bước tráo chạy, Then lượt rơi về đường mgmt như hôm nay và
  in đúng một dòng `WARN swap qua mgmt: <lý do>`. Lý do không chứa mật khẩu hay chuỗi kết nối.
- AC-5: Given kết nối mất SAU `BEGIN` (giả lập ngắt giữa giao dịch), When lượt dừng, Then:
  - phía DB lùi trọn, `max(swapped_at)` không đổi;
  - lượt không thử lại bằng mgmt trong cùng lượt; `SYNC FAIL [swap]`;
  - lượt kế tráo được bình thường;
  - dòng `sync_stage.rows` của một run_id khác (lượt trước dở) cấy sẵn giữ nguyên số dòng qua một lượt xong và một lượt hỏng, và lượt
    xong không báo `staging lệch` giả.
- AC-6: Given bước tráo trên kết nối Postgres, When nó mất hơn 75 s, Then:
  - in `WARN swap chậm: N s (ngưỡng 75 s)`, và dòng ấy có trong `ops_heartbeat`;
  - dưới 75 s thì không WARN;
  - câu `SET LOCAL statement_timeout = '300s'` có trong đúng câu mà đường Postgres đã gửi (ghi lại phía kết nối);
  - quá hạn thì lùi, `SYNC FAIL [swap]`.
- AC-7: Given mật khẩu role, When lượt chạy và khi hỏng ở mọi pha, Then:
  - mật khẩu và chuỗi kết nối không xuất hiện trong stdout, stderr, `cloud-sync.log`, `ops_heartbeat`, kho git;
  - bộ soát cấy mật khẩu giả vào thông điệp lỗi thì đỏ.
- AC-8: Given cùng payload stage trên DB thử, When tráo một lần qua đường Postgres và một lần qua đường mgmt (giả lập), Then dấu vân tay
  từng bảng sau tráo bằng nhau (số dòng và băm như `sao-luu.mjs`). Leak gate sau tráo PASS ở cả hai.
- AC-9: Given áp lên cloud xong (migration, mật khẩu, khoá trong `cloud.env`), When lượt launchd kế chạy, Then:
  - `cloud-sync.log` có `sync xong … leak gate PASS`, kèm dòng tráo qua pooler và thời gian tráo;
  - `max(swapped_at)` mới hơn lần tráo cuối, đọc ngay trước khi áp (Mạnh sửa ở Cổng 1.5 ngày 29/11: mốc cũ 16:36:48Z đã bị lượt
    01:29Z vượt nên không còn chứng gì);
  - đo sau áp, ngoài cửa sổ tráo.

- AC-10: Given lệnh đặt mật khẩu cho `sync_swap`, When nó gửi lên cloud qua mgmt, Then:
  - thân request mang bộ kiểm `SCRAM-SHA-256$…` tính sẵn trên máy, 0 lần chứa mật khẩu chữ rõ;
  - output và log của lệnh đặt mật khẩu: 0 lần chứa mật khẩu;
  - mật khẩu chỉ được ghi vào `~/.oneinvest/cloud.env` (chmod 600);
  - chiều đỏ: gửi chữ rõ thì ca đỏ.
- AC-11: Given bộ đồ thử của DB thử, When dựng 22 bảng FILL, Then:
  - RLS, policy, trigger và chủ bảng rút từ catalog cloud (một lượt đọc catalog chỉ đọc, ngoài cửa sổ tráo), không viết tay;
  - đường Postgres nối bằng role `sync_swap` thật, đường mgmt giả nối bằng chủ bảng;
  - chiều đỏ: `ALTER ROLE sync_swap NOBYPASSRLS` thì lượt ĐỎ, không được «xong» với 0 dòng đã xoá;
  - trước S2: trên cloud, thử `CREATE ROLE … BYPASSRLS` trong một giao dịch rồi ROLLBACK, và liệt kê trigger, FK của 22 bảng.
    - Thứ tự (GS 28/11): bước thử ấy là một câu DDL gửi lên cloud, dù lùi. Nó CHỈ chạy SAU khi Mạnh trả lời «có» ở Hỏi-1.
    - Trước lúc đó mọi lời gọi cloud chỉ là SELECT, READ ONLY, theo luật cửa sổ.
    - Liệt kê trigger, FK là SELECT, được làm trước.

## Coverage

- Trục và giá trị theo bảng phủ ca của design doc §5:
  - đường: nối được / khoá vắng / hỏng trước BEGIN / hỏng sau BEGIN;
  - thời gian tráo: < 75 s / 75–300 s / > 300 s;
  - quyền: đủ / thiếu một bảng;
  - lượt trước dở (AC-5);
  - lộ khoá lúc đặt mật khẩu (AC-10);
  - bộ đồ thử giống cloud: RLS, trigger, role thật (AC-11);
  - ai đọc phía sau: app, leak gate, `ops_heartbeat`.
- Không chạy quét hình thái: không gian liệt kê đã đủ ở bảng phủ ca (đo từ mã và log thật); xem sổ quyết định.

## Out of scope

- (C) tách bước tráo theo nhóm bảng: mất tính nguyên tử.
- (D) bảng `_new` rồi đổi tên: DDL cloud, cần ACCESS EXCLUSIVE, bị câu đọc của app chặn.
- (B) bỏ DO đếm stage, dời DELETE `sync_stage.rows` ra sau COMMIT: không làm. Lý do ở design §3.
- Tải đọc `offers-public.ts` (`nhieu_ten`) lúc khuya: hàng riêng của GS.
- Chuyển các pha khác (catalog, stage, gate) sang kết nối Postgres.

## Notes

- **Vì sao role cần BYPASSRLS thay cho policy riêng:**
  - 22 bảng FILL trên cloud đều bật RLS để khoá anon.
  - Muốn dùng policy thì phải thêm khoảng 22 × 3 policy (SELECT, INSERT, DELETE) cho role. Đó là nhiều DDL hơn, và mỗi policy sót hay
    sai điều kiện làm DELETE, INSERT âm thầm ra 0 dòng, tức nửa-tráo không báo lỗi.
  - BYPASSRLS chỉ bỏ lọc theo dòng. Quyền theo bảng (GRANT) vẫn giới hạn đúng 22 bảng FILL cùng `sync_stage`.
- **Role hẹp hơn token mgmt ở đâu:**
  - Token mgmt đang ở máy thu chạy được mọi câu SQL với quyền cao: DDL, tạo role, đọc và ghi mọi schema, gồm `auth` và hồ sơ người dùng
    app (tầng A).
  - `sync_swap` chỉ có DML trên 22 bảng FILL cùng `sync_stage.rows`, `sync_stage.swaps`.
  - Không DDL, không schema khác, không tạo role, không đọc `auth` hay `user_events`/`user_profile`.
- **Mật khẩu:**
  - ở `~/.oneinvest/cloud.env`, quyền tệp 600;
  - không vào kho, log hay kênh;
  - không rời máy ngoài bản sao lưu đã mã hoá (luật 6, mục bản sao lưu mã hoá).
- **Số migration:** 139 (GS giữ chỗ 28/11). Tệp chỉ tạo ở S2, sau Cổng 1.5.

- Áp lên cloud gồm migration tạo role và cấp quyền, lệnh đặt mật khẩu, và khoá trong `cloud.env`. Đây là DDL cloud, cần lời riêng của
  Mạnh (Hỏi-1 trên thẻ), ngoài chữ ký cổng.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-29:
  - Ngoài-1: phép kiểm quyền không bắt được một quyền đọc thừa trên bảng đồng bộ mà bước tráo không dùng.
  - Ngoài-2: lệnh của hồ sơ áp chạy qua đường tắt `~/dev/one-invest` thì im lặng thoát như đã xong; phải chạy từ đường gốc và thấy dòng «cửa sổ: …».
  - Ngoài-4: hạn 300 s áp cho từng câu, không cho cả bước tráo, nên một bước tráo rất chậm có thể kéo quá 5 phút và làm trễ lượt kế.
  - Ngoài-5: máy không ghi được tệp trạng thái tráo thì cảnh báo tráo chậm có thể không hiện trên bảng theo dõi.
