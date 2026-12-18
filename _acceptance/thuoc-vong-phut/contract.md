---
schema_version: 1
feature: Lệnh đo chỉ đọc in độ trễ từ lúc bài S03 vào máy tới lúc tin đã làm giàu có trên API, chia bốn chặng (thu và nạp, thành tin, model đọc, lên cloud), p50 và p90 theo ngày
slug: thuoc-vong-phut
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Manh Phan
approved_at: 2026-12-16
design_doc: docs/superpowers/specs/2026-12-16-thuoc-vong-phut-design.md
---

# Acceptance Contract: thuoc-vong-phut

## Context

- Hàng BT22 của đợt `nen-ba-tang-1512`, mốc MSD2 vòng phút pha 1. Mạnh nêu 15/12: bài thu được thì «sau 5-10 phút đã có một tin
  hoàn chỉnh được phân loại làm giàu cung cấp đến người dùng». Thước TT1 đo tới Invest và không tính bước model đọc, nên chưa có
  số cho đích mới.
- Lệnh chỉ đọc, đo S03: mỗi tin có năm mốc (vào máy · ranh chặng 1/2 · thành tin · model đọc xong trên tin · có trên API), bốn
  chặng là hiệu của các mốc đã kẹp tăng dần. Định nghĩa từng mốc và nguồn giờ: `design_doc` §2.
- Dựng trên TT1: mốc vào máy và thành tin dùng đúng định nghĩa của `pipeline/sql/460_thuoc-do-tre.sql`, bộ đọc nhật ký sync nhập
  từ `scripts/thuoc-dang-den-invest.mjs`. TT1 không đổi.
- Đích đầu cuối đề nghị p50 ≤ 10′, p90 ≤ 30′ theo ngày — chốt ở Cổng Phạm vi (Hỏi-1). Ranh chặng 1/2 — Hỏi-2.

Source input: hàng BT22 của `docs/plan/lo-trinh.json`; `docs/plan/muc-tieu-tu-dong-hoa-1512.md` §4; ROADMAP §3 mục 78.

## Criteria

- AC-1: Given DB thử có tin S03 qua hai ngày vào máy, đủ năm mốc, kể cả tin gộp từ hai bài, và đoạn nhật ký sync có lượt
  `sync xong`, When chạy lệnh, Then:
  - mỗi ngày vào máy (giờ VN) được một dòng;
  - mỗi dòng có `n`, p50 và p90 (phút) của bốn chặng và của đầu cuối;
  - số khớp đáp án tính tay trên cùng bộ đồ thử; mốc vào máy của tin hai bài là bài sớm nhất.
- AC-2: Given một tin, When xác định mốc, Then:
  - vào máy và thành tin bằng đúng `dang` và `san_sang` mà 460 tính cho cùng tin (so từng tin trên tin đạt cả hai mẫu);
  - ranh chặng 1/2 theo Hỏi-2: vế khuyến nghị là giờ thu (`captured_at`) của bài sớm nhất, hai chặng đầu gọi «thu» và «nạp và thành
    tin»; vế lối khác là giờ nạp của một cột mới do hàng làn ZCode thêm — khi đó BT22 chờ hàng ấy và E1 đổi nguồn mốc;
  - model đọc xong là phát biểu do model sinh đầu tiên có giờ ≥ nhãn đọc gộp sớm nhất của tin; không có thì là giờ phát biểu đầu tiên
    của lượt transform kế sau nhãn; chưa có lượt nào sau nhãn thì tin ở nhóm `chưa đọc`; nhãn khác đọc gộp (prompt khác, JSON hỏng,
    nguồn khác) không bao giờ được tính;
  - có trên API là giờ `sync xong` của lượt đầu tiên có giờ bắt đầu ≥ mốc model đọc; `SYNC FAIL` và dòng đời cũ không tính.
- AC-3: Given tin đã xong, When tính chặng, Then:
  - với mỗi tin, tổng bốn chặng bằng đầu cuối tính độc lập từ mốc thô; dòng in số tin lệch, và số ấy là 0;
  - dòng in trung bình đầu cuối và tổng trung bình bốn chặng trên tin đã xong, hai số bằng nhau tới 0,1′;
  - tin có một mốc sớm hơn mốc trước được kẹp, chặng ấy bằng 0, và dòng in số tin bị kẹp ở từng chặng.
- AC-4: Given tin thiếu mốc thành tin, tin chưa có nhãn đọc gộp, và tin đã đọc mà chưa có lượt sync sau đó, When tính, Then:
  - mỗi tin thuộc đúng một nhóm `chưa thành tin` · `chưa đọc` · `chờ lên cloud` · `xong`, tổng bốn nhóm bằng `n`;
  - không tin nào rời mẫu: phân vị đầu cuối và của chặng chưa tới tính trên cả mẫu, tin chưa tới đứng sau mọi tin đã tới;
  - phân vị rơi vào phần chưa tới thì in `> <tuổi nhỏ nhất của tin chưa tới>′ (chưa tới)`, không in số tính trên phần đã tới; tuổi
    = giờ chạy trừ mốc đã kẹp liền trước của chặng (đầu cuối: trừ vào máy; thiếu mốc liền trước thì mốc gần nhất đã có).
- AC-5: Given tập tin đo, When so với đường lên API, Then:
  - mẫu là tin S03 sống loại `sale` hoặc `rent_lt` qua đúng vị từ lọc `sale_offers` của `pipeline/sync-cloud.mjs` (nhập, không
    chép) — so tập mã tin với chính vị từ ấy chạy trên cùng DB thử;
  - tin chỉ đọc từ ảnh không vào mẫu và in riêng thành số `không lên API`;
  - vị từ của `sync-cloud.mjs` đổi mà lệnh không theo thì phép kiểm ngang hàng đỏ.
- AC-6: Given cửa sổ ngày và đích đã chốt ở Cổng Phạm vi, When phán, Then:
  - ngày trọn có p50 hoặc p90 đầu cuối vượt đích, hoặc in «chưa tới», ra `đỏ`; ngày trọn không có tin ra `không có số`; biên bằng
    đích là xanh; hôm nay in `dở ngày` và không tính vào mã thoát;
  - thoát 1 khi có ô đỏ hoặc không có số, thoát 0 khi mọi ô xanh; `--json` in mảng JSON hợp lệ cùng trường, cùng mã thoát;
  - DB không nối được, nhật ký sync vắng hay không có lượt `sync xong`, bảng nhãn thiếu, hoặc cờ sai → thoát 2, một dòng lý do,
    stdout rỗng.
- AC-7: Given mọi đầu ra (bảng, JSON, stderr), When chạy, Then:
  - chỉ có mã `S03`, không mã tin, mã bài, tên hay số người bán, chữ bài, tên nhóm;
  - lệnh chạy trong giao dịch `READ ONLY` với `statement_timeout`, và ghi vào DB qua cùng đường thì thất bại;
  - nạp lệnh (kể cả vị từ nhập từ `pipeline/sync-cloud.mjs`) không mở kết nối cloud nào và không ghi vào nhật ký sync.
- AC-8: Given DB máy thu thật và nhật ký sync thật, When chạy lệnh mặc định, Then:
  - lệnh in đủ bốn chặng cho 7 ngày trọn của S03, trong dưới 120 s;
  - số tin lệch tổng là 0 ở mọi ngày; tổng bốn nhóm bằng `n` ở mọi ngày;
  - chặng model đọc hiện đúng như lượt đêm đang chạy: mọi ngày trọn in p50 chặng 3 là số từ 60′ trở lên hoặc «chưa tới»;
  - đầu ra chỉ mang mã `S03`;
  - mọi ngày trọn từ D-3 trở về trước có nhóm `xong` lớn hơn 0, và số nhãn khớp vị từ của lệnh bằng số nhãn đọc gộp bộ ghi đã ghi
    (đếm theo `PROMPT_VERSION` nhập từ bộ ghi).

## Coverage

- Trục theo bảng phủ ca ở design §5. Ô số đếm **chờ đo trên máy thu** (câu đếm chỉ đọc `bang-phu-ca.sql`); không ô nào điền bằng
  fixture.

  | Trục | Giá trị | AC |
  |---|---|---|
  | số bài của tin | 1 · ≥ 2 | AC-1 · AC-2 |
  | mốc thành tin | có · vắng | AC-4 |
  | nhãn đọc gộp | có · vắng (đường apify · chưa tới lượt · bỏ sót) · nhãn khác đọc gộp | AC-2 · AC-4 |
  | phát biểu model sau nhãn | có · không | AC-2 |
  | lượt sync sau mốc model | có · chưa · chỉ SYNC FAIL | AC-2 · AC-4 |
  | thứ tự mốc | đúng · đảo ở chặng k | AC-3 |
  | đường lên API | tin thường · tin chỉ-ảnh · loại khác | AC-5 |
  | ngày | trọn · hôm nay · rỗng | AC-6 |
  | đầu ra | bảng · JSON · lỗi | AC-6 |
  | an toàn | chỉ mã nguồn · chỉ đọc | AC-7 |
  | dữ liệu thật | 7 ngày máy thu | AC-8 |
- Không chạy quét hình thái: các trục rút thẳng từ năm mốc và khoá nối của từng bảng (xem sổ quyết định, dòng bỏ quét).

## Đường đo

- «Trên máy thu: lệnh in đủ bốn chặng cho 7 ngày»: AC-8.
- «Tổng bốn chặng khớp độ trễ đầu cuối của cùng tập tin»: AC-3 (đồ thử) và AC-8 (máy thu).
- «Tin chưa qua bước model đọc được đếm riêng, không rơi khỏi mẫu»: AC-4.
- «Đầu ra chỉ mang mã S0x»: AC-7, AC-8.

## Out of scope

- Lịch chạy hằng ngày, đẩy số lên `ops_heartbeat` hay `/ops`: job nền mới cần lời Mạnh (ROADMAP §3 mục 78).
- Thêm cột giờ nạp vào `stg_zalo_posts` (migration + bộ nạp làn ZCode): lối khác của Hỏi-2, việc riêng nếu Mạnh chọn.
- S06 và các nguồn khác.
- Làm nhanh bất kỳ chặng nào (BT7, BT8, BT15, TT2, BT9).
- Lớp ô chờ người duyệt tới sau (bản mục tiêu §3 điều 2).
- Sửa TT1 (`scripts/thuoc-dang-den-invest*`, `pipeline/sql/460_thuoc-do-tre.sql`).

## Notes

- Mốc có trên API lấy giờ bắt đầu lượt sync như TT1; tin sẵn vài giây sau lúc lượt bắt đầu chờ thêm một nhịp.
- `cloud_sync_ledger` của HT10 ghi lượt ghi cuối, không phải lượt đầu, nên không dùng làm mốc.
- Giờ phân xử áp vào cột tin nằm trong cùng lượt transform với phát biểu model, không tách được.
- Ngoài-1 (máy định tuyến 2026-12-16, đề xuất S4 known-limits): Sau khi ship, nếu ai đó đổi cách chọn lượt đồng bộ hay cách nhận biết tin chỉ có ảnh, lệnh đo độ trễ có thể sai mà không có cảnh báo tự động nào. — `scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs`
- Ngoài-2 (máy định tuyến 2026-12-16, đề xuất S4 known-limits): Khi phép thử trên máy thật không đọc được một tệp cấu hình, nó báo nhầm là kết quả đỏ thay vì báo không đo được, có thể làm người chấm hiểu sai nguyên nhân. — `scripts/thuoc-vong-phut/that.mjs`
- Ngoài-3 (máy định tuyến 2026-12-16, đề xuất S4 known-limits): Khi phép thử trên máy thật gặp lỗi chưa đo được, nó có thể báo là đỏ thay vì chờ máy, làm người chấm tưởng điều kiện dữ liệu hỏng. — `scripts/thuoc-vong-phut/that.mjs`
- Ngoài-4 (máy định tuyến 2026-12-16, đề xuất S4 known-limits): Một số con số trong bảng phủ ca có thể lệch nhẹ so với số lệnh đo thật in ra, nên người đọc bảng có thể hiểu sai độ phủ. — `_acceptance/thuoc-vong-phut/bang-phu-ca.sql`
- Ngoài-5 (máy định tuyến 2026-12-16, đề xuất S4 known-limits): Nếu sau này phần kiểm nhật ký đồng bộ bị hỏng, bài thử có thể vẫn báo xanh vì lỗi do nguyên nhân khác che mất. — `scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs`
- Ngoài-6 (máy định tuyến 2026-12-16, đề xuất S4 known-limits): Hai tình huống hiếm về thứ tự bài đọc và lượt xử lý chưa có bài thử riêng, nên nếu lệnh phân nhóm sai ở đó thì chưa bị phát hiện. — `scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs`
- Ngoài-7 (máy định tuyến 2026-12-16, đề xuất S4 known-limits): Con số tuổi của tin chưa tới có thể sai nếu chọn nhầm mốc, và bài thử hiện tại sẽ không bắt được lỗi đó. — `scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs`
- Ngoài-8 (giám sát 2026-12-16, known-limits): E9 (chạy suite `pipeline_that`) không khai `paths`, nên bộ soát trước gộp coi hồ sơ là cũ mỗi khi bất kỳ tệp nào ngoài `_acceptance/` đổi, kể cả tệp không liên quan. Đây là gốc của lượt ghim lại sau khi lấy main dbe5f0a18 (khoảng 130′ trên Mac mini). Muốn bỏ thì khai `paths` cho E9 ở một vòng sau; đổi eval đã ký cần duyệt ở Cổng Bằng chứng.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-18:
  - Ngoài-1: Đổi cách chọn lượt đồng bộ hay cách nhận biết tin chỉ có ảnh có thể làm lệnh đo sai mà không có cảnh báo tự động, vì test BT22 nằm ngoài glob CI và `paths` của eval không phủ mô-đun lõi nhập.
  - Ngoài-2: Phép thử trên máy thật không đọc được tệp cấu hình thì báo đỏ thay vì «không đo được».
  - Ngoài-3: Lỗi «không đo được» nằm ngoài khối try của phép thử máy thật thoát mã đỏ thay vì mã chờ máy.
  - Ngoài-4: Bảng phủ ca đếm mốc model đọc bằng vị từ khác lệnh đo, nên vài số trong bảng có thể lệch nhẹ.
  - Ngoài-5: Bốn ca lỗi dòng lệnh của E6 không ghim lý do, nên phần kiểm nhật ký đồng bộ hỏng thì bài thử vẫn có thể xanh.
  - Ngoài-6: Hai tình huống hiếm về thứ tự bài đọc và lượt xử lý chưa có bài thử riêng trong ma trận của E2.
  - Ngoài-7: Đồ thử E4 không phân biệt mốc kẹp liền trước với mốc khác, nên tuổi tin chưa tới sai mốc thì không bị bắt.
  - Ngoài-8: E9 không khai `paths`, nên mỗi lần main đổi hồ sơ lại cũ và phải ghim lại trên Mac mini trước khi gộp.
  - E8: phép thử máy thật xét thiếu chặng cả dòng ngày dở có n 0 (`scripts/thuoc-vong-phut/that.mjs`), nên lượt ghim chạy sau 00:00 giờ VN khi ngày mới chưa có tin sẽ đỏ dù mã đúng; Mạnh chọn sửa ở vòng sau (sổ d-20261217T085550Z-26).
