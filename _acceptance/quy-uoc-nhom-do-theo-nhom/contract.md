---
schema_version: 1
feature: Mỗi nhóm S03 có một quy ước viết theo khuôn (bí danh toà, cách ghi giá số trơn, che tầng, ngoại lệ), có phiên bản, được chạy thử không ghi trên nhãn người tách bài chữ nêu và chữ im, và mỗi trường của nhóm chỉ bật khi đạt ngưỡng; sửa quy ước là phiên bản mới, phải đo lại mới bật
slug: quy-uoc-nhom-do-theo-nhom
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [db, pipeline]
status: implemented
approved_by: Mạnh
approved_at: 2026-12-01
design_doc: _acceptance/quy-uoc-nhom-do-theo-nhom/design.md
---

# Acceptance Contract: quy-uoc-nhom-do-theo-nhom

## Context

Hàng GCQ1 (`docs/plan/lo-trinh.json`), mốc MS3, vai nền — con số trên màn đổi ở GCQ2, hàng này miễn đích màn. Đứng trên GC0
(nhãn người) và PL18 (bộ đọc E2, hồ sơ `e1-e2-theo-lop` đã duyệt, chưa gộp): mã viết sau khi PL18 gộp. Phần dự án, phường,
phân khu thuộc thẻ địa chỉ nhóm (TG1, migration 108–109); hàng này chỉ giữ quy ước viết. Hạng theo câu trả lời Hỏi-1 (giám sát
phán 01/12): lối B (bảng mới, khuyến nghị) là T3 — thêm Cổng 1.5 duyệt kế hoạch, số migration `NNN` giám sát cấp ở S3; lối A
(tệp + băm) giữ T2 như lộ trình, AC-2 và AC-6 đổi sang phiên bản theo băm tệp. Hợp đồng ghi T3 theo lối khuyến nghị. Bảng phủ ca: design §2.

Từ ngữ, theo từng trường (design §3 D5): **chữ nêu** = bộ đọc hiện tại, không quy ước, đọc ra giá trị; **chữ viết riêng** =
bộ đọc rỗng nhưng giá trị nhãn có trong chữ bài; **chữ im** = bộ đọc rỗng, giá trị nhãn không có trong chữ. «Bài chữ nêu» của
điều kiện xong = chữ nêu + chữ viết riêng. **Bài quy ước đổi** = bài mà kết quả có quy ước khác kết quả không quy ước ở trường đó.

## Criteria

- AC-1: Given ma trận tệp viết trước, mỗi ô một tệp: hợp lệ; `card_code` không có thẻ đã duyệt; `bi_danh_toa.toa` không phải
  toà danh bạ thuộc dự án của thẻ; `gia.ban_so_tron` ngoài {`ty`, `trieu`, null}; `che_tang.dai` ngoài {`thap`, `trung`,
  `cao`}; `ngoai_le.mau` không biên dịch được; khoá ngoài khuôn; một `card_code` khai hai lần; thẻ đã duyệt có 0 dự án mà khai
  `bi_danh_toa` (thẻ 0 dự án chỉ khai giá thì hợp lệ); thẻ hai dự án với toà đích thuộc dự án thứ hai (hợp lệ),
  When chạy `node pipeline/khai-so-nhom.mjs --quy-uoc <tệp> --ghi`,
  Then tệp hợp lệ thoát 0; mỗi tệp sai thoát khác 0 với dòng lỗi gọi tên ô (mã thẻ + khoá) và số dòng bảng quy ước trước
  bằng sau. Stdout và dòng lỗi không chứa khoá nhóm, tên nhóm (đối chiếu chuỗi khoá nhóm của fixture). Đột biến bỏ kiểm toà
  đích → ô toà ngoài danh bạ chuyển xanh, ca đỏ với thông điệp ghim «toà đích ngoài danh bạ».
- AC-2: Given DB của riêng lượt áp chuỗi migration của nhánh và một tệp hai nhóm,
  When nạp lần một; nạp lại tệp y nguyên; sửa một bí danh của nhóm A rồi nạp,
  Then lần một mỗi nhóm có `version = 1`, mọi trường `chua_do`; lần hai 0 dòng mới ở bảng chính và bảng lịch sử; lần ba chỉ
  nhóm A lên `version = 2`, nhóm B giữ nguyên, lịch sử còn nội dung phiên bản 1 của A, băm phiên bản 2 bằng băm tính độc lập
  (khoá xếp, mảng xếp). Đổi thứ tự mục trong mảng không sinh phiên bản. DB chưa áp migration: không cờ `--ghi` thì in
  «chưa áp NNN», thoát 0; có `--ghi` thì thoát 2, không ghi.
- AC-3: Given ma trận bài viết trước cho hàm thuần `apQuyUoc`, mỗi ô một bài:
  - bí danh toà xuất hiện, bộ đọc rỗng → toà danh bạ, lý do `bi-danh`;
  - chữ bài nêu toà khác bí danh → theo lối chốt ở Hỏi-3 (khuyến nghị: giữ toà của chữ bài, lý do `chu-bai-thang`);
  - bộ đọc đọc ra cùng toà dạng viết khác → chuẩn hoá về mã danh bạ;
  - giá số trơn ở bài bán với `ban_so_tron = ty`;
  - giá số trơn ở bài thuê với `thue_so_tron = trieu`;
  - giá có đơn vị → giữ;
  - che tầng khớp → dải tầng, không có số tầng;
  - bài khớp `ngoai_le` → không áp gì, lý do `ngoai-le`;
  - quy ước rỗng → kết quả bằng bộ đọc,
  When gọi `apQuyUoc`,
  Then mỗi ô một assert về giá trị và lý do. Ba đột biến đỏ, thông điệp nêu tên ô: bí danh đè chữ bài; bỏ kiểm ngoại lệ; áp
  đơn vị số trơn cho giá đã có đơn vị.
- AC-4: Given DB của riêng lượt có nhãn người cho hai nhóm (fixture: bài chữ nêu đúng, chữ nêu mà quy ước làm sai, chữ im quy
  ước đúng, chữ im quy ước sai, bài không nhãn trường) và quy ước đã nạp,
  When chạy `node pipeline/scripts/do-quy-uoc-nhom.mjs`,
  Then in một dòng mỗi (nhóm × trường × chữ nêu|chữ viết riêng|chữ im): số bài nhãn, bài quy ước đổi, đúng, sai, cận dưới Wilson; số khớp
  đếm độc lập của test. Băm nội dung `sale_offer_records`, `field_assertions`, `eval_labels`, `eval_label_items`,
  `group_address_cards` trước bằng sau; bảng được ghi chỉ là `dq_check_results` và trạng thái quy ước. Chạy hai lần cho cùng
  số. Đột biến ghi một phát biểu vào `field_assertions` → ca đỏ với thông điệp ghim «chạy thử đã ghi dữ liệu».
- AC-5: Given ma trận biên viết trước trên một (nhóm × trường), mỗi ô một số bài quy ước đổi / đúng: 29/30; 28/30; 16/16;
  15/15; 30/30 nhưng làm sai một bài chữ nêu bộ đọc đã đúng; 0 bài đổi —
  When đo với ngưỡng cận dưới Wilson 0,80 (lối khuyến nghị Hỏi-2),
  Then trạng thái lần lượt `dat`, `duoi_nguong`, `dat`, `thieu_mau` (kèm «cần thêm 1 bài đúng»), `duoi_nguong` (lý do
  `lam-sai-chu-neu`), `thieu_mau`; chỉ ô `dat` là bật. Nếu Cổng Phạm vi chọn 0,95: ma trận đổi thành 73/73 `dat`, 72/72
  `thieu_mau`, 75/76 `duoi_nguong`, 74/74 làm sai một bài chữ nêu `duoi_nguong`, 0 bài `thieu_mau`. Trạng thái `thieu_mau`
  nghĩa là đúng hết cũng chưa qua ngưỡng; `duoi_nguong` là đã đủ bài mà chưa đạt. Ngưỡng và cỡ mẫu đọc từ một hằng duy nhất trong `pipeline/lib/quy-uoc-nhom.mjs` mang giá
  trị chốt ở Cổng Phạm vi (Hỏi-2). Đột biến bỏ rào làm-sai-chữ-nêu đỏ với thông điệp nêu ô.
- AC-6: Given nhóm A phiên bản 1 đã đo, trường toà `dat`,
  When nạp phiên bản 2 rồi đọc trạng thái trước khi đo; rồi đo phiên bản 2,
  Then trước khi đo mọi trường của A là `chua_do`, không trường nào bật (kể cả toà); dòng kết quả đo của phiên bản 1 không được
  tính cho phiên bản 2 (khoá theo băm); sau khi đo, trạng thái theo kết quả của phiên bản 2. Đột biến «giữ trạng thái khi lên
  phiên bản» đỏ với thông điệp ghim «phiên bản mới chưa đo mà đã bật».
- AC-7: Given DB của riêng lượt có hai nhóm có thẻ địa chỉ đã duyệt, bài của nhóm chứa mã toà danh bạ viết tắt và giá số trơn,
  When chạy `do-quy-uoc-nhom.mjs --nhap --out <tệp>` và `label-sample.mjs --lat quy-uoc-nhom --the <mã thẻ> --thu`,
  Then tệp nháp qua kiểm của AC-1, chứa bí danh toà khớp danh bạ đếm độc lập trên fixture, đánh dấu `nhap: true`; thẻ 0 dự án
  có mặt trong tệp không mang bí danh toà, lệnh in số thẻ bị bỏ bí danh toà; `--out` trỏ
  vào trong cây kho ngoài `research-local/` thì thoát 2; lệnh nháp không ghi DB (băm như AC-4). Lệnh rút mẫu in số bài theo
  tầng ba lớp của trường toà và giá, không ghi khi có `--thu`; không `--thu` thì ghi đúng số dòng đã in qua câu chèn sẵn có
  của `label-sample.mjs` (design §3 D12).
- AC-8: Sẽ KHÔNG ghi tin, phát biểu, nhãn, thẻ địa chỉ, và transform không đọc quy ước ở vòng này. Given diff của nhánh so với
  `origin/main`, When chạy bộ rà ranh giới `pipeline/scripts/quy-uoc-nhom-ranh-gioi.mjs`, Then đỏ khi diff của vòng thêm câu ghi
  (INSERT, UPDATE, DELETE) nhắm `sale_offer_records`, `field_assertions`, `eval_labels`, `eval_label_items`,
  `group_address_cards` — không có ngoại lệ: lát mới đi qua câu chèn `eval_label_items` đã có trên `origin/main`, khi `transform-zalo.mjs` hay `sync-cloud.mjs` đổi, hoặc khi tệp kho của vòng chứa tên nguồn thật; có
  đối chứng: mỗi luật một bản phá trong cây tạm phải đỏ đúng tên luật.
- AC-9: Given bản chép DB máy thu (DB thử `oneinvest_<…>` trên M5) và tệp quy ước do lệnh nháp dựng cho mọi nhóm có thẻ đã
  duyệt,
  When chạy `bash pipeline/scripts/quy-uoc-nhom-db.sh do` (áp migration, nạp nháp, đo hai lần),
  Then in bảng mỗi (thẻ × trường × chữ nêu|chữ im) có số bài nhãn, bài quy ước đổi, đúng, sai, cận dưới, trạng thái; số nhóm
  có thẻ đã duyệt trong bảng bằng đếm độc lập, số thẻ 0 dự án bị bỏ bí danh toà bằng đếm độc lập; hai lượt đo cùng số; băm năm bảng của AC-4 trước bằng sau; dòng cuối in số
  (nhóm × trường) `dat`, `duoi_nguong`, `thieu_mau`. Số ấy là kết quả đo, không có ngưỡng đạt cho hàng này.

## Coverage

Không gian quét bằng morphological-scan (preset entity-feature + test-matrix), số trong ô đếm từ DB máy thu (design §2):

| Trục | Giá trị | AC |
|---|---|---|
| Khuôn tệp | hợp lệ · 7 lớp sai | AC-1 |
| Phiên bản | nạp đầu · y nguyên · đổi thứ tự · sửa một nhóm · lịch sử | AC-2, AC-6 |
| Trường × cách bộ đọc thấy | toà · giá · tầng × chữ nêu · chữ viết riêng · chữ im · ngoại lệ · quy ước rỗng | AC-3, AC-4 |
| Thẻ theo số dự án | 0 · 1 · nhiều (5 · 32 · 6 thẻ đã duyệt) | AC-1, AC-7, AC-9 |
| Ngưỡng | đạt · dưới · biên tối thiểu (16/16 · 15/15) · làm sai chữ nêu · 0 bài đổi · lối 0,95 | AC-5 |
| Ghi dữ liệu | năm bảng không đổi · chỉ ghi đo + trạng thái · chạy lại | AC-4, AC-7, AC-8 |
| Nguồn nháp | bài của nhóm + danh bạ toà của dự án thẻ · thiếu mẫu → lát mới | AC-7 |
| Môi trường | chưa áp migration · đã áp · dữ liệu thật | AC-2, AC-9 |
| Tầng A | khoá nhóm, tên nhóm, tên nguồn thật không ra stdout và tệp kho | AC-1, AC-8 |
| Ô bỏ | mã căn (8/370 nhãn, khuôn không có); dự án, phường, phân khu (thẻ địa chỉ); che tầng không đo được với 20 nhãn tầng → luôn `thieu_mau` tới khi gắn thêm | Out of scope, AC-5 |

## Đường đo

Hồ sơ chưa ghi ngưỡng sống/chết riêng ngoài điều kiện xong của hàng. Thước: AC-9 (`quy-uoc-nhom-db.sh do`) in số (nhóm × trường)
bật trên dữ liệu thật; GCQ2 dùng nó làm đầu vào. Hàng nền: miễn đích con số trên màn.

## Out of scope

- Ghi giá trị suy ra từ quy ước vào tin (phát biểu `inferred`, phân xử) — GCQ2.
- Màn xem và sửa quy ước trên Ops — ON20; vòng này chỉ dòng lệnh và `dq_check_results`.
- Dự án, phường, phân khu, bán/thuê theo nhóm — thẻ địa chỉ nhóm (TG1, TG2).
- Model gợi ý gom bí danh — nháp vòng này chỉ đếm từ bài và danh bạ.
- Mã căn theo nhóm; tầng số từ mã căn (PL36).
- Áp migration và nạp quy ước đã duyệt lên DB máy thu — sau khi gộp, theo lời áp ở Cổng Bằng chứng.

## Notes

- Lối lưu (Hỏi-1), ngưỡng (Hỏi-2), thứ tự chữ bài và quy ước (Hỏi-3) chốt ở Cổng Phạm vi. Mã chờ PL18 gộp.
- Cận trên số bài quy ước có thể đổi (design §2): toà TN-012 39, TN-011 33, TN-026 26; giá TN-007 19, TN-001 17 — ngưỡng 0,95
  không nhóm nào chạm.
