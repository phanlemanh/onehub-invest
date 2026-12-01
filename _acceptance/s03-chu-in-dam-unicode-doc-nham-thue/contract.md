---
schema_version: 1
feature: Bài S03 viết chữ kiểu Unicode (in đậm «𝐇𝐀̀𝐍𝐆 𝐁𝐀́𝐍 … 𝐭𝐲̉», «𝐂𝐇𝐎 𝐓𝐇𝐔𝐄̂», chữ số đậm) được transform S03 đọc NFKC — tin bán thôi thành tin thuê, tin thuê rơi được thu lại, câu tìm in đậm là Yêu cầu
slug: s03-chu-in-dam-unicode-doc-nham-thue
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [data, cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-11-29
design_doc: docs/superpowers/specs/2026-11-29-s03-chu-in-dam-unicode-doc-nham-thue-design.md
---

# Acceptance Contract: s03-chu-in-dam-unicode-doc-nham-thue

## Context

PL46, GS giao dãy P3 29/11, nguồn từ Treo-9 của PL44 (`d-20261128T172059Z-19`, Mạnh phê ở Cổng Bằng chứng PL44): bài bán
in đậm Unicode bị đọc thành tin thuê, làm bài thuê thật ORIGAMI 5,5 tr/tháng chung một tin với 6 bài bán Rainbow. Đo DB máy
thu 29/11 (chỉ đọc, luật main ab58833a6): 1.565 / 277.784 bài S03 có chữ kiểu; 7 tin thuê sống mà mọi bài là bài bán in đậm;
473 bài thuê in đậm và 72 bài bán in đậm đang rơi (ước 89 khoá gom); câu tìm in đậm nhận được 31 → 307 bài. Đối chứng: NFKC
đổi kết quả đọc của 5 / 276.219 bài thường. Bảng phủ ca: design doc.

**Phụ thuộc:** PL43, PL44 cùng sửa `pipeline/transform-zalo.mjs` và đứng trước trong hàng gộp. S3 bắt đầu trên main đã có
PL44 (chưa có thì gộp main vào nhánh trước S3) và đo lại bảng phủ ca bằng luật PL43 + PL44; ngưỡng AC-7 lấy luật ấy làm gốc.

## Criteria

### AC-1 — Ma trận kiểu chữ đọc như chữ thường
Given ma trận viết trước: mười câu thường (bán giá tỷ, thuê «Xtr» và «XtrY», «2PN2WC», «Studio», SĐT, câu tìm «KHÁCH CẦN …
8TR») × năm kiểu sinh bằng hàm đổi ký tự của test (đậm có chân, đậm không chân, nghiêng, chữ số đậm, toàn khổ), câu tiếng
Việt có dấu tổ hợp («𝐁𝐀́𝐍», «𝐓𝐇𝐔𝐄̂»); mỗi bản kiểu qua bước khứ hồi `NFKC(kiểu) === câu thường` trước khi dùng,
When đường đọc của transform S03 (chữ đọc NFKC) đọc từng bản kiểu,
Then loại, giá, PN, SĐT và nhánh Yêu cầu của mỗi bản kiểu bằng đúng kết quả của câu thường (50 assert = 50 ô); đột biến bỏ
bước NFKC thì ca đỏ gọi tên ô «<kiểu> × <câu>».

### AC-2 — Bài bán in đậm không thành tin thuê
Given «🏠 𝐇𝐀̀𝐍𝐆 𝐁𝐀́𝐍 #RAINBOW 1PN+ 💰 𝐆𝐈𝐀́ 𝐁𝐀́𝐍: 2,15 𝐭𝐲̉ BTP» và «𝐁𝐀́𝐍 𝐒𝐓𝐔𝐃𝐈𝐎 … 𝐆𝐢𝐚́ 2 𝐭𝐲̉ 150» trong nhóm «ca-hai»,
When `suyLoai` đọc qua đường transform S03,
Then cả hai là tin bán với giá 2,15 và 2,15 tỷ; cùng câu ấy đọc bằng chữ gốc (đối chứng, ghim) là thuê hoặc không giá —
chiều đỏ của chính lỗi.

### AC-3 — Bài thuê in đậm được thu lại
Given «𝐂𝐇𝐎 𝐓𝐇𝐔𝐄̂ - ORI - Căn 2PN 2WC - 𝐆𝐢𝐚́ 𝟴𝘁𝗿» và «𝐂𝐇𝐎 𝐓𝐇𝐔𝐄̂ - Căn Studio - 𝐆𝐢𝐚́ 5tr8»,
When đọc qua đường transform S03,
Then là tin thuê 8 triệu và 5,8 triệu, PN 2 và 0; đọc bằng chữ gốc thì không ra loại (đối chứng ghim).

### AC-4 — Câu tìm in đậm là Yêu cầu
Given «𝐊𝐇𝐀́𝐂𝐇 𝐂𝐀̂̀𝐍 1PN+ / FULL / 8TR / KHU BS ORI», «𝐊𝐇𝐀́𝐂𝐇 𝐄𝐌 / 𝐂𝐀̂̀𝐍 2PN+ / ORI / 7TR5 -8TR» và đối chứng tin
rao in đậm «𝐂𝐇𝐎 𝐓𝐇𝐔𝐄̂ … nhận khách 1 nữ»,
When `suyLoai` đọc qua đường transform S03,
Then hai câu đầu ra nguồn `yeu-cau`, không thành tin; đối chứng là `rent_lt`.

### AC-5 — Bài thường và chữ lưu không đổi (cross-layer)
Given DB thử (ROLLBACK) với bài S03 tổng hợp: một bài bán in đậm, một bài thuê in đậm, một câu tìm in đậm, và ba bài thường có
«65m²», «‼», «…» cùng một tin thuê thường đã có từ lượt luật cũ,
When chạy `runTransformZalo` luật cũ rồi luật PL46 hai lần,
Then pha PL46: bài bán in đậm là tin bán giá tỷ, bài thuê in đậm thành tin thuê, câu tìm không thành tin; ba bài thường giữ đúng
`offer_id`, loại, giá của pha luật cũ, trong đó ít nhất một bài thường đi nhánh khoá gom theo chữ (`text:`, test in tên nhánh);
`stg_zalo_posts.text` không đổi byte nào; lần chạy hai không đổi dòng nào; đột biến «khoá gom băm chữ NFKC» thì ca đỏ gọi tên
bài thường bị đổi `offer_id`.

### AC-6 — Khoanh về transform S03
Given cùng bộ câu kiểu chữ của AC-1,
When gọi `parsePost` mặc định, `transform-fb` (S05), đường ảnh `vlm-anh`, `eval-classify`, `yeu-cau.mjs` như hiện nay,
Then kết quả giống hệt trước PL46 (ghim): luật NFKC chỉ có hiệu lực ở `runTransformZalo` (và `nhanh-bai-s03` nếu Hỏi-1 duyệt).

### AC-7 — Thước trên bản chép dữ liệu thật (cross-layer)
Given bản chép DB máy thu (db-thu, ROLLBACK),
When `pipeline/scripts/do-chu-in-dam.mjs --kiem` chạy hai lượt transform-zalo rồi 420 trên cùng bản chép (luật gốc, rồi PL46),
Then ở lượt PL46: tin thuê S03 sống có ÍT NHẤT MỘT bài bán chữ kiểu (giá NFKC ≥ 1 tỷ, đếm bằng phép đếm riêng của thước) = 0 —
phủ cả 7 tin mọi bài là bài bán (ô D) lẫn tin trộn của ô E; tin thuê ORIGAMI 5,5 tr/tháng của Treo-9 (bài thuê `68758fbd…`) chỉ
còn bài thuê; tin S03 sống tăng trong khoảng 40–140 so với lượt gốc (ước 89); bài S03 chữ kiểu là Yêu cầu đếm bằng hai
đường độc lập (đầu ra transform và parser NFKC) lệch nhau không quá 2% và cả hai > 250; mọi bài ô G tại lúc đo (kể cả 0) không còn
trong tin nào, ô G rỗng thì ghi số và căn cứ (hai vế này sửa SAU KHI đã thấy số đo 347 — Mạnh chọn B ngày 30/11, sổ
`d-20261130T095821Z-21`, thẻ `the-sua-ac7.md`; lời cũ: khoảng 250–330, ước 307, «ba bài của ô G»); số `offer_id` của tin chỉ gồm bài thường đổi ≤ 5; tin rò của thước PL42 không
tăng; tin thuê «giá tốt» rò không tăng; in 20 tin mới chọn ngẫu nhiên (hạt giống cố định, SĐT đã che) để người đọc; vượt ngưỡng
nào thì thoát 1 gọi tên ngưỡng.

### AC-8 — Không hồi quy
Given cây sau sửa,
When chạy test luật loại tin hiện có, test PL42, PL43, PL44, test diện tích NFKC của `doc-so-m2-bi-sot`, và hai nửa suite pipeline,
Then xanh, và các tệp test cũ không đổi kỳ vọng nào so với merge-base (chỉ được thêm ca).

### AC-9 — Nhánh bài trên Ops theo Hỏi-1
Given bộ câu kiểu chữ của AC-1,
When (lối «Thêm» của Hỏi-1) `nhanhBaiS03` của `pipeline/lib/nhanh-bai-s03.mjs` xếp nhánh từng câu,
Then nhánh bằng đúng nhánh transform S03 đọc NFKC ở cả 50 câu, và dòng quyết nhánh của tệp giống nguyên văn merge-base (ghim
DF6-AC-1); lối «Giữ» của Hỏi-1 thì AC này thay bằng: mục Notes của hợp đồng có dòng Known limits nêu số 1.565 bài lệch nhánh.

## Coverage

- Trục A — họ kiểu chữ (đếm DB): đậm có chân 1.533 · chữ số đậm 1.174 · đậm không chân 127 · nghiêng 93 · chữ viết/fraktur 8 ·
  toàn khổ 3 [AC-1]
- Trục B — trường đọc: loại 558 bài đổi · giá 890 · PN 951 · SĐT 565 · DT 1 (đã NFKC từ 05/11) [AC-1, AC-2, AC-3]
- Trục C — nhánh kết quả: bán bị thành thuê (ô D, 7 tin) [AC-2, AC-7] · thuê rơi (ô A, 473 bài) [AC-3, AC-7] · bán rơi (ô B,
  72 bài) [AC-7] · câu tìm (ô C, G) [AC-4, AC-7] · không đổi (ô E, F, H) [AC-7] · nhánh trên Ops [AC-9]
- Trục D — đối chứng: bài thường (5 / 276.219 đổi) [AC-5, AC-7] · chữ lưu [AC-5] · đường gọi khác của `parsePost` [AC-6] ·
  hồi quy [AC-8]
- Bảng phủ ca đếm từ DB máy thu, cột «ai đọc phía sau»: design doc. Không chạy skill quét hình thái: sổ `descope`.

## Out of scope

- Tiêu chí của Yêu cầu (`pipeline/lib/yeu-cau.mjs` đọc ngân sách, loại hình trên chữ gốc) — Hỏi-2.
- NFKC cho transform S05, đường ảnh, `eval-classify` — chưa đo, giữ khoanh như PL43.
- Đổi chữ lưu hay chữ hiển thị — chữ bài bất biến.
- PL45 (đổi mặc định luật của transform-zalo) — hàng riêng.

## Đường đo

- Ô DB một: tin thuê S03 sống mà mọi bài là bài bán chữ kiểu, giá NFKC ≥ 1 tỷ: 7 → 0 ← AC-7 (tập con của ô bốn).
- Ô DB hai: tin S03 sống tăng khoảng 89 (khoảng nhận 40–140) — tăng ĐÚNG, là tin rơi thu lại ← AC-7.
- Ô DB ba: bài S03 chữ kiểu là Yêu cầu 31 → ~307 (lời cũ nhận 250–330; từ 30/11 nhận khi transform và parser NFKC lệch ≤ 2%, cả hai > 250) ← AC-7.
- Ô DB bốn: tin thuê S03 sống có ít nhất một bài bán chữ kiểu → 0, kể cả tin ORIGAMI của Treo-9 ← AC-7.
- Rào: tin rò PL42 và tin thuê «giá tốt» rò không tăng; `offer_id` của tin bài thường đổi ≤ 5 ← AC-7.

## Notes

- Không có lượt áp riêng: lượt `zalo-import-daily.sh` kế tiếp sau gộp đưa luật vào hiệu lực, như PL42, PL43, PL44.
- Số S1 đo trên luật main; đo lại sau khi nhánh có PL43 + PL44, cập nhật bảng phủ ca trước S3.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-30:
  - Ngoài-1: phép kiểm thường trực AC-6 so bốn tệp đọc tin khác với một mốc cố định, nên sửa hợp lệ các tệp ấy sau này sẽ báo đỏ giả.
  - Ngoài-2: tài liệu pipeline/CLAUDE.md chưa ghi thước do-chu-in-dam.mjs và luật đọc NFKC của transform S03.
  - Ngoài-3: ca AC-9 lấy giá trị mong đợi từ công thức chép lại của nhanhCuaBai; lệch thật giữa hai đường chỉ thước dữ liệu thật bắt.
  - Ngoài-4: test AC-6 khoá bốn tệp ngoài vùng vào một mốc cố định và nằm trong npm test (cùng lỗ với Ngoài-1).
  - Ngoài-5: dòng thông tin «tangLoai lệch transform» của thước đếm mọi bài «moi-nhan» là lệch — số tham khảo đọc dễ sai.
  - AC-8: phép kiểm «test cũ không đổi kỳ vọng» chỉ dò dòng bị xoá trong diff; hai dòng cố ý thêm ở vòng 2 đổi đầu vào SLT-DC-7 sang NFKC mà cổng không nhận ra — hàng đề xuất: phép kiểm hồi quy đo quan hệ kỳ vọng.
