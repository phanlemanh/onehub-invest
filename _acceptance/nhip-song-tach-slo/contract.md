---
schema_version: 1
feature: Nhịp sống S03 là thước riêng — kênh còn gửi bản thu không, ngưỡng 30 phút ban ngày, 3 giờ ban đêm; đi cùng facts và một dòng của check-freshness; SLO 72 giờ giữ nguyên
slug: nhip-song-tach-slo
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-04
design_doc: docs/superpowers/specs/2026-12-04-nhip-song-tach-slo-design.md
---

# Acceptance Contract: nhip-song-tach-slo

## Context

Hàng VH2 (mốc MSV1). 13/11 kênh S03 đứt 34,1 giờ mà `check-freshness` vẫn báo «tươi», vì SLO 72 giờ hỏi «dữ liệu có cũ không». Hàng này
thêm thước «kênh còn chạy không». Ô đổi trên đầu ra thật: lệnh `node scripts/check-freshness.mjs` từ 0 dòng lên 1 dòng nhịp sống S03; khối
facts `liveness` từ không có lên có. Hàng nền: không màn nào đổi.

## Criteria

### AC-1 — Ngưỡng đúng ở biên
Given tuổi bản thu mới nhất đặt ngay hai bên ngưỡng,
When xét nhịp sống,
Then ban ngày 1.799 giây là `song`, 1.800 giây là `dut`; ban đêm (bản thu cuối trong đêm) 10.799 giây là `song`, 10.800 giây là `dut`;
khung đổi đúng ở 06:59:59/07:00:00 và 21:59:59/22:00:00 giờ VN dù máy chạy giờ UTC hay giờ khác; bản thu có giờ ở tương lai là `song`, tuổi 0.

### AC-2 — Đỏ ban ngày không tự xanh lúc 22:00
Given lúc 22:00 gần nhất tuổi đã từ 1.800 giây trở lên và từ đó chưa có bản thu mới,
When xét trong đêm, trước khi tuổi đủ 3 giờ, kể cả sau 0 giờ,
Then vẫn `dut`; có bản thu mới (dù sau 22:00) thì `song`; tuổi lúc 22:00 là 1.799 giây thì không giữ đỏ, 1.800 giây thì giữ; `status` là `dut` khi và chỉ khi tuổi ≥ `thresholdSeconds` của chính mục đó; lúc 07:00 luật ban ngày áp ngay.

### AC-3 — Cùng kết luận với L6(a) của làn thu
Given cùng một mốc giờ và cùng một cây thư mục,
When chạy hàm thật `song_a_snapshot` và lệnh tìm thư mục thật của scripts/zalo-watchdog.sh, rồi chạy bản mới,
Then giờ bản thu mới nhất bằng nhau (gồm thư mục ở tầng sâu, thư mục nguồn khác mới hơn bị bỏ, tệp cùng khuôn tên bị bỏ); kết luận ban ngày
bằng nhau ở mọi ô của ma trận; không sửa scripts/lib/s03-song.sh hay scripts/zalo-*.

### AC-4 — check-freshness in một dòng, SLO không đổi
Given một DB và một thư mục bản thu,
When chạy `check-freshness` ở ba trạng thái,
Then `dut` thoát 1 và có trong tin WEBHOOK (Hỏi-2). Ở cả ba trạng thái, mảng `--json` và kết luận 72 giờ của S03 giống hệt lượt không có nhịp sống. Chế độ chữ: `song` và `khong-do-duoc` ra stdout, `dut` ra stderr. Chế độ `--json`: cả ba ra stderr, stdout giống từng byte
lượt không có nhịp sống. Mã thoát: `dut` là 1; hai trạng thái kia theo hàng SLO. Mỗi ô đúng một dòng nhịp.

### AC-5 — Không đo được thì không bao giờ là «sống»
Given thư mục bản thu không có, không đọc được, hay không có bản thu S03 nào,
When xét, in dòng, dựng khối facts,
Then trạng thái là `khong-do-duoc` kèm lý do; khối facts có `error` và `measured_at`; các khối khác vẫn đo; không lượt nào rơi về «sống».

### AC-6 — Facts mang khối `liveness`, bên đọc nhận được
Given bản tin do bên ghi thật dựng (không gửi lên cloud),
When đọc bằng `readOpsFacts` của app,
Then khối `liveness` có `measured_at`, một mục `code` là `S03` với trạng thái, tuổi, ngưỡng, cờ giữ đỏ, khung giờ, giờ bản thu; bên đọc trả đúng từng giá trị;
khối cũ quá 45 phút thì trạng thái khối là `stale`.

### AC-7 — Không lộ tầng A
Given bản tin có khối `liveness`,
When qua bộ soát tầng A và so với danh sách tên nguồn,
Then 0 chỗ chặn; khối không có tên nguồn thật, tên thư mục, đường dẫn máy hay định danh tài khoản; cấy một tên nguồn vào khối thì lượt dừng trước khi gửi.

### AC-8 — Phát lại 30 ngày thật (cross-layer)
Given danh sách giờ bản thu S03 thật của 30 ngày tới 04/12 (chỉ số giờ, không nội dung),
When phát lại từng phút,
Then đúng ba sự cố (09/11, 13/11, 23/11), mỗi sự cố bắt đầu đỏ khi tuổi không quá 31 phút, không lần đỏ nào khác; trên máy thu, lệnh thật in đúng
một dòng nhịp sống, xong phần đọc thư mục trong 5 giây, không ghi gì vào thư mục bản thu.

## Coverage

Số trong ngoặc đếm từ thư mục bản thu thật 30 ngày trên máy thu (thước đọc thư mục, không đọc DB); ai đọc phía sau: dòng lệnh → ops-check, WEBHOOK; khối → `readOpsFacts`.

| Trục | Giá trị (số thật) | Phủ ở | Ai đọc |
|---|---|---|---|
| Khung × tuổi | ngày < 30′ (23.507) · ngày ≥ 30′ (2) · đêm < 30′ (5.583) · đêm 30′–3 giờ (45) · đêm ≥ 3 giờ (1) | AC-1, AC-8 | cả hai |
| Vắt qua mốc giờ | đang ≥ 30′ lúc 22:00 (3 tối) · đang ≥ 30′ lúc 07:00 (2 sáng trên 30) | AC-2, AC-8 | cả hai |
| Nguồn tuổi | có bản thu · tầng sâu · nguồn khác · tệp trùng tên · trống · không có thư mục · không đọc được | AC-3, AC-5 | cả hai |
| Đường ra | chữ · --json · WEBHOOK · facts | AC-4, AC-6, AC-7 | từng đường |
| Múi giờ máy | +07 · UTC | AC-1 | cả hai |

Ô bỏ: nhịp sống của nguồn khác S03 — ngoài phạm vi, vì chỉ S03 chảy liên tục. Trễ khối facts tới 15 phút — ngoài phạm vi, vì theo lịch cloud-sync.

## Đường đo

- «Ma trận biên»: E1, E2. «Parity với L6(a)»: E3. «check-freshness in dòng mà SLO không đổi»: E4. «facts có liveness kèm measured_at»: E5, E6. «tier-a-guard xanh»: E7. Dữ liệu thật: E8, E9.

## Out of scope

- ON17 (cách tính độ tươi S03, S05) và TV18 (màn lịch): hàng riêng (GS phán 03/12).
- Đổi SLO 72 giờ; nhịp sống nguồn khác; vẽ khối lên màn (VH8, D4); đẩy cảnh báo tới người (VH1).
- Sửa scripts/lib/s03-song.sh, scripts/zalo-*, launchd: làn thu; nếu muốn dùng chung một định nghĩa thì là việc triển khai riêng.
- Đồng bộ với ngưỡng 60 phút đêm của VH1: hai tín hiệu khác nhau, giữ lệch (GS phán 03/12).

## Notes

- **Hỏi-1** (ngoài câu giao) — kênh đã đỏ ban ngày có giữ đỏ qua 22:00 không? Khuyên: giữ. Bỏ: kênh đứt 20:00 đỏ 20:30, tự xanh 22:00–23:00, đỏ lại; AC-2 rút.
- **Hỏi-2** (ngoài câu giao) — kênh đứt có làm `check-freshness` thoát 1 và vào WEBHOOK không? Khuyên: có. Bỏ: chỉ in dòng, mã thoát như cũ; AC-4 và E4 sửa.
  Bên gọi hiện có trong kho: người và skill ops-check chạy tay; không lịch launchd nào gọi; `bao-cao-ngay` dùng `readFreshness`, không dùng mã thoát.
- «Một định nghĩa» ở ngưỡng đọc là: hai bản được máy đo là bằng nhau (AC-3), vì s03-song.sh thuộc làn thu, câu giao cấm sửa. Dùng chung một tệp là việc sau.
- Chung push-ops-facts.mjs với VH8: không chạy song song.
- HT48-AC-4 «chiều đỏ: S06 slo_hours = 1 thì lệch» đỏ trên M5 ở d0fa57d7a (PB, 04/12). Ca này chỉ so scripts/lib/freshness.mjs,
  tệp VH2 không sửa. Ở main 98ffa91bb ca treo, không xong; chưa biết kết quả thật (GS dừng PID 38468 lúc 05:35:50Z sau 26 phút).
  Thuộc lớp treo db-thu-khong-treo đang chữa; đo lại sau khi hàng đó gộp (GS phán 04/12).
- db.sh VH2-AC-4/5/7 không chạy được trên M5: DB thử ở đó chưa áp migration 140 (slo_hours). Chạy trên Mac mini cùng lượt s4 với
  probes/may-thu.sh (GS chọn 04/12; áp migration lên DB M5 cần lời riêng của Mạnh).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-2: bài kiểm mốc biên AC-1, AC-2 không báo đỏ nếu sau này ai đó bỏ bớt một ô kiểm; từng ô hiện có vẫn được kiểm đúng.
  - Ngoài-3: lỗi qua nửa đêm (ca 00:10) bị bài kiểm báo đỏ ở ô khác, nên khó biết hỏng ở ca nào; cảnh báo kênh đứt vẫn chạy đúng.
