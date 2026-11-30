---
schema_version: 1
feature: ZC3 — watchdog Zalo không sót log đầu ngày, cảnh báo drop bất thường và DB chết; nạp Zalo đêm phục hồi sau khi DB sập
slug: audit-p1-resilience
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, config]
status: signed-off
approved_by: Mạnh
approved_at: 2026-11-27T07:44:10Z
gate1_skipped: true
design_doc: docs/superpowers/specs/2026-11-27-audit-p1-resilience-do-tren-main-design.md
---

# Acceptance Contract: audit-p1-resilience

## Context

Sau sự cố DB 22/10, container Postgres :5433 chết lúc 22:49 và không lớp giám sát nào thấy trong 7 tiếng. Hậu quả: nạp Zalo 00:00 hỏng, snapshot hỏng bị state nhảy qua, và log chỉ có dòng «❌» trống. Watchdog L4b còn sót agent-turn ở đầu ngày mới, vì marker chỉ đếm số dòng (marker thật trên máy đang là `4211`, trong khi log hôm nay có 307 dòng).

ZCode sửa bốn tệp:
- `scripts/zalo-watchdog.sh`: marker `đường_dẫn:inode:số_dòng`; quét thêm `gateway.log`; thêm L4a (drop no mention) và L5b (:5433).
- `scripts/zalo-import-daily.sh`: giữ state, dừng chuỗi, exit ≠ 0, retry khi ECONNREFUSED.
- `pipeline/collect-chotot.mjs`, `pipeline/import-chotot.mjs`: `errDetail`.

Hàng ZC3 của lộ trình (`docs/plan/lo-trinh.json`, hạng T3).

Source input: prompt (brief phiên điều phối liên làn local_5d0e32a0…, 23/10/2026). Nhánh `zcode/audit-p1-resilience` @ 9882dc2, review claudedp-2310-5 mở lại.

## Criteria

- AC-1: Given marker L4b và log runtime, When watchdog quét phần mới, Then không sót agent-turn ở mọi ca:
  - file ngày mới dài hơn ngày cũ (2 → 5 dòng, turn ở dòng 1) thì quét toàn bộ;
  - cùng đường dẫn nhưng file thay mới thì quét toàn bộ;
  - truncate (cùng inode, ít dòng hơn) thì quét toàn bộ;
  - file không đổi thì không in gì;
  - chỉ thêm dòng thì chỉ in phần mới, turn đã quét không bị báo lại;
  - marker cũ định dạng số (vd `4211`) thì lần đầu quét toàn file, không lỗi, rồi viết lại marker sang định dạng mới.
- AC-2: Given `~/Library/Logs/openclaw/gateway.log` có lịch sử sự cố cũ (agent-turn, drop) và chưa có marker, When watchdog chạy lần đầu, Then chỉ khởi tạo marker, không quét lịch sử, không alert/kill; tới lượt sau có một agent-turn MỚI trong gateway.log thì alert KILL đúng lý do.
- AC-3: Given gateway.log đã có marker, When số dòng «drop no mention» mới trong một lượt ≥ 20, Then ghi đúng một dòng WARN L4a kèm số đếm và gửi thông báo, không kill OpenClaw; dưới 20 thì không WARN.
- AC-4: Given Postgres không nghe ở cổng DB, When watchdog chạy, Then ghi WARN L5b, dòng nhịp ghi `db:DOWN(HH:MM)`, gửi thông báo, không kill và vẫn exit 0; DB nghe thì ghi `db:ok`, không WARN.
- AC-5: Given các snapshot zalo-agent mới hơn state, When `zalo-import-daily.sh` chạy, Then:
  - một snapshot nạp lỗi thì state giữ ở snapshot cuối đã nạp, chuỗi dừng tại đó, transform/refresh không chạy, exit ≠ 0;
  - lỗi ECONNREFUSED thì thử lại tối đa 5 lần cách 20s, DB lên lại thì đi tiếp;
  - lỗi khác thì không retry;
  - snapshot cũ hơn state thì không nạp lại.
- AC-6: Given `collect-chotot.mjs` / `import-chotot.mjs` chết vì AggregateError message rỗng (ECONNREFUSED), When `main()` bắt lỗi, Then dòng «❌» in code kèm mọi lỗi con (địa chỉ:cổng); lỗi thường giữ nguyên message; lỗi không có code/message vẫn in được.
- AC-7: Given một snapshot mới hơn state thiếu `manifest.json`, When `zalo-import-daily.sh` chạy, Then:
  - thư mục sửa dưới 30′ trước → dòng «snapshot chưa xong», state giữ, snapshot ấy và các snapshot sau không nạp, transform không
    chạy, exit ≠ 0;
  - thư mục sửa từ 30′ trở lên → dòng «snapshot mồ côi», snapshot ấy không nạp, state vượt qua nó, snapshot sau vẫn nạp, chuỗi
    đi tiếp tới transform, exit 0.
    - Vế này là Hỏi-2 ở Cổng Phạm vi: nó nghiệm thu việc state nhảy qua snapshot thiếu manifest, đúng lớp hậu quả của sự cố 22/10.
    - Lối khác: chỉ đo rồi ghi Known limits, báo LL.
- AC-8: Given thước ZC3 dựng sandbox cho lượt nạp, When nó sắp chạy `zalo-import-daily.sh`, Then:
  - HOME và TMPDIR của lượt là thư mục con của sandbox; môi trường không kế thừa `DATABASE_URL`, `PG*` hay khoá model;
  - HOME bằng HOME thật → từ chối «HOME của lượt là HOME thật»;
  - HOME ngoài thư mục tạm → từ chối «HOME ngoài thư mục tạm của lượt»;
  - cả hai từ chối: thoát 2, script không được spawn (tệp đánh dấu dòng đầu vắng);
  - sau mỗi ca: cây kho thật không đổi, `calls.log` không có đường ngoài sandbox hay `.openclaw`;
  - `psql`, `launchctl`, `pkill`, `osascript` là stub thắng PATH.
- AC-9: Given văn bản `zalo-import-daily.sh` lúc chạy, When thước dựng sandbox, Then:
  - mọi đường `$ROOT/…` script dùng được rút từ chính văn bản ấy: thư viện source thì chép bản thật, bước thì sinh bản giả ghi lời
    gọi;
  - không danh sách bước viết tay;
  - tổng số lần `$ROOT` trong văn bản bằng tổng các lớp đã xếp (thư viện, bước, thư mục cd, dữ liệu, module tuỳ chọn: tệp `.mjs`
    có kiểm tồn tại `-f` và phép gán biến trỏ đúng tệp đã kiểm; gán mà không có kiểm tồn tại thì thước thoát 3, gọi tên) — Mạnh duyệt
    lớp thứ năm 29/11 (dạng nạp động của bước bù ảnh S03, #561);
  - ca đường xanh của AC-5 có đúng một lời gọi cho mỗi bước sau nạp đếm từ script;
  - script thêm một bước mới → thước tự giả lập nó, và ca đường xanh thấy lời gọi;
  - đường `$ROOT/…` không xếp được, hay dạng gọi thước không nhận (ví dụ `cd "$ROOT/pipeline" && node x.mjs`) → thước thoát 3,
    gọi tên đường ấy.

## Coverage

- Bỏ coverage-scan: phạm vi theo 5 AC gợi ý của brief, tách L4a thành AC riêng cho khớp `tieu_chi: 6` và câu «tăng drop giả: watchdog cảnh báo» của lộ trình. Các trục đã phủ bằng tay:
  - danh tính file: cùng file / file mới khác đường dẫn / file thay mới cùng đường dẫn / truncate;
  - marker: rỗng / số cũ / định dạng mới;
  - drop: dưới ngưỡng / đúng ngưỡng / trên ngưỡng;
  - DB: nghe / không nghe;
  - kết quả nạp: ok / lỗi thường / ECONNREFUSED tạm / ECONNREFUSED mãi.

- Vòng 2 (27/11): thêm hai trục:
  - manifest: có / thiếu dưới 30′ / thiếu từ 30′;
  - sandbox: HOME giả / HOME thật / chuỗi có bước mới / đường không xếp được.
  - Chép tay, không quét hình thái: thước một tệp, trục do hành vi đang chạy trên main quyết.

## Out of scope

- Chạy watchdog thật lên OpenClaw, đụng `~/.openclaw`, `launchctl`: alert() kill gateway (luật 8). Mọi eval chạy bản chép trong thư mục tạm với HOME giả và stub.
- Triển khai: lượt watchdog thật đầu tiên sau merge sẽ viết lại marker `4211` và khởi tạo gw-marker trên máy. Việc này do ZCode làm qua kênh tin.
- Phía job pipeline (AU3), Kev gate :8009, restart policy của container DB.
- Chỉnh ngưỡng L4a (20/5′): giữ số ZCode chọn, không đo phân bố thật.
- (vòng 2) Sửa `scripts/zalo-import-daily.sh` hay bất kỳ tệp làn ZCode nào: thước đo hành vi đang chạy. Lộ hành vi sai thật thì
  báo GS để chuyển LL, ghi Known limits.
- (vòng 2) Thêm khoá executor mới vào `_acceptance/config.yaml`: các ca mới chạy trong mode `import-daily` có sẵn
  (`zc3_import_daily`). `config.yaml` nằm ngoài ranh giới của hàng.

## Notes

- Vòng 2 (27/11, hàng `audit-p1-resilience-do-tren-main`): mở lại hồ sơ đã ký để đưa thước `zc3_import_daily` về đo được main
  (đỏ từ 25/10).
  - Bậc theo `_acceptance/config.yaml`: tệp đổi là `scripts/audit-p1-resilience/acceptance.mjs` và vật hồ sơ. 0/16 mẫu `t3_paths`
    trúng, nên máy xếp T2.
  - Hồ sơ gốc ký T3 ngày 23/10. Hạ bậc là câu hỏi ở Cổng Phạm vi.

- (vòng 1) T3 vì `scripts/zalo-watchdog.sh` ∈ `t3_paths` (an toàn Zalo); lộ trình cũng ghi `"hang": "T3"`. Chữ ký Mạnh bắt buộc dù xanh.
- Hợp đồng dựng SAU khi code xong (ZCode, 3 commit) nên `gate1_skipped: true`.
- Bản chép watchdog chỉ đổi đúng 2 dòng (đường log /tmp theo ngày và cổng :5433, trỏ vào tệp/cổng giả). Harness kiểm diff đúng 2 dòng và kiểm stub thắng PATH trước mỗi lần chạy, sai thì bỏ chạy (exit 2).
- Known limits — chọn ở Cổng Bằng chứng 2026-11-30:
  - Ngoài-1: Ca đối chứng «gán module chỉ có cp -f» vẫn xanh nếu lỗi nhận nhầm dạng gán quay lại, vì lỗi nó bắt đến từ dòng cp -f chứ không từ nhánh gán.
  - Ngoài-2: Bằng chứng «script không được chạy» và «môi trường không có khoá DB» ở ca từ chối xanh theo cách dựng, không do quan sát thật.
  - Ngoài-3: Bộ kiểm chỉ xác nhận lớp module tuỳ chọn có phần tử, chưa ghim đúng hai đường của bước bù ảnh S03.
  - Ngoài-4: Dòng «an toàn: HOME và TMPDIR dưới sandbox» luôn in ra, chỉ ở ca 1, không gắn phép kiểm theo từng ca.
  - Ngoài-5: Phép soát DATABASE_URL, PG*, khoá model chạy trên môi trường tự dựng nên không thể đỏ và chưa có đối chứng dương.
