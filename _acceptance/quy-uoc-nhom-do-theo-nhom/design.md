# GCQ1 — Quy ước viết của nhóm S03, đo theo nhóm (thiết kế)

Hàng GCQ1 `quy-uoc-nhom-do-theo-nhom`, mốc MS3 «S03 tới toà», đường găng PL18 → GCQ1 → GCQ2 → PL13 → S3D1. Vai `nen`: hàng
này không đổi con số nào trên màn — con số đổi ở GCQ2 (ghi suy ra từ quy ước). Viết mã sau khi PL18 (`e1-e2-theo-lop`) gộp.

## 1. Bài toán

Nhóm S03 có thói quen viết riêng: gọi toà bằng tên tắt («S1.05» thay vì mã danh bạ), viết giá số trơn («2.35» là 2,35 tỷ ở
nhóm bán, «12» là 12 triệu một tháng ở nhóm thuê), che tầng («tầng trung», «tầng đẹp»). Bộ đọc hiện không nhận tham số theo
nhóm (`transform-zalo.mjs` `docToaTruc`, `docTang`, `maToaCan`; che tầng chỉ thành dải chung `TANG_DAI`). Đo 02/11
(`docs/research/s03-audit-trich-xuat-0211.md` §6): thẻ nháp theo họ nhóm nâng toà 106→132/155, mã căn 21→29/38, loại
153→167/174, nhưng thêm 2 ca gán sai dự án; với bài chữ im, đo đó chỉ đo mức tuân theo thẻ, chưa có đáp án độc lập.

Phần dự án, phường, phân khu, bán/thuê đã sang thẻ địa chỉ nhóm (TG1 `group_address_cards`, migration 108–109; TG2 đóng
dấu lúc nạp). GCQ1 chỉ còn **quy ước viết**: bí danh toà, cách ghi giá, che tầng, ngoại lệ (lộ trình, đặt lại 15/11).

## 2. Bảng phủ ca (đếm từ DB máy thu, chỉ đọc, 01/12)

Câu SQL: `eval_label_items` (source_code S03) → `eval_labels` → `stg_zalo_posts.post_id` → `conversation_id` →
`group_address_cards.group_key` (thẻ chưa nghỉ). Không in khoá nhóm, tên nhóm.

| Chiều | Giá trị | Số trong ô | Ai đọc đầu ra phía sau |
|---|---|---|---|
| Nhóm | đơn vị S03 đang bật | 51 | lệnh nạp (AC-1, AC-2) |
| | thẻ địa chỉ đã duyệt / nháp / bác | 43 / 4 / 1 | lệnh nháp lấy dự án của thẻ để soát toà (AC-1, AC-7) |
| | nhóm có bài nhãn người | 31 (749 bài) | lệnh đo (AC-4) |
| | nhóm từ 30 / từ 73 bài nhãn | 7 / 4 | quyết ngưỡng (Hỏi-2) |
| Trường toà | bài nhãn có toà | 402/750 bài, 28 thẻ | đo + GCQ2 |
| | nhóm có ≥ 30 nhãn toà | 4 (TN-012 86 · TN-010 58 · TN-011 48 · TN-026 35) | bật được ở ngưỡng 0,80 |
| | nhóm có ≥ 73 nhãn toà | 1 (TN-012) | bật được ở ngưỡng 0,95 |
| | căn cứ nhãn toà: chữ bài / khác hay trống | 96 / 306 | không dùng làm «chữ nêu/im» — §3 D5 |
| Trường giá | bài nhãn có giá bán thấp | 297/420, 27 thẻ | đo + GCQ2 |
| | nhóm có ≥ 30 nhãn giá | 4 (TN-011 69 · TN-026 44 · TN-007 43 · TN-001 31) | |
| Trường tầng | bài nhãn có tầng | 20/420, 14 thẻ, nhóm nhiều nhất 2 | che tầng không đo được → luôn «thiếu mẫu» tới khi gắn thêm |
| Thẻ đã duyệt theo số dự án | 0 / 1 / 2 / 3 dự án | 5 / 32 / 4 / 2 | kiểm toà đích AC-1: thẻ 0 dự án không nhận bí danh toà |
| Mã căn | bài nhãn có mã căn | 8/370 | ngoài phạm vi, vì mã căn không có trong khuôn quy ước |
| Lý do người gắn (GC0) | `eval_label_cases.note` có chữ | 0 | nháp không lấy được từ lý do → §3 D7 |
| Phiên bản | nạp đầu · nạp y nguyên · sửa một nhóm · sửa nhiều nhóm | ma trận viết trước | AC-2, AC-6 |
| Ngưỡng | đạt · dưới ngưỡng · thiếu mẫu · làm sai bài chữ nêu | ma trận biên viết trước | AC-5 |
| Tệp sai | nhóm lạ · toà đích ngoài danh bạ dự án của thẻ · đơn vị giá lạ · mẫu ngoại lệ không biên dịch · khoá lạ · thiếu thẻ đã duyệt | ma trận viết trước | AC-1 |
| Môi trường | DB chưa áp migration · đã áp · chạy lại | ca test | AC-2, AC-4 |

Lớp bài theo bộ đọc hiện tại (`CACH_DOC.parser` của `pipeline/lib/eval-classify.mjs` chạy trên chữ bài của mỗi nhãn, chỉ đọc,
01/12). «Rỗng, có trong chữ» = bộ đọc trả rỗng mà giá trị nhãn (bỏ dấu, chỉ chữ số) có mặt trong chữ bài — lớp bí danh. Cận
trên số bài quy ước có thể đổi = đọc sai + rỗng có trong chữ + rỗng im.

| Trường · thẻ | nhãn | đọc đúng | đọc sai | rỗng, có trong chữ | rỗng, im | cận trên bài đổi |
|---|---|---|---|---|---|---|
| toà · tổng | 402 | 196 | 42 | 76 | 88 | 206 |
| toà · TN-012 | 86 | 47 | 5 | 25 | 9 | 39 |
| toà · TN-011 | 48 | 15 | 9 | 11 | 13 | 33 |
| toà · TN-026 | 35 | 9 | 5 | 10 | 11 | 26 |
| toà · TN-008 | 25 | 10 | 5 | 4 | 6 | 15 |
| toà · TN-007 | 24 | 3 | 4 | 5 | 12 | 21 |
| toà · TN-001 | 21 | 4 | 3 | 4 | 10 | 17 |
| toà · TN-010 | 58 | 48 | 1 | 2 | 7 | 10 |
| giá · tổng | 297 | 200 | 13 | 0 | 84 | 97 |
| giá · TN-007 | 43 | 24 | 5 | 0 | 14 | 19 |
| giá · TN-001 | 31 | 14 | 0 | 0 | 17 | 17 |
| giá · TN-011 | 69 | 54 | 2 | 0 | 13 | 15 |

Hệ quả: cỡ mẫu 30 bài đổi chỉ TN-012 (toà) có thể chạm; không nhóm nào chạm ở trường giá. Ngưỡng ở D6 vì thế không đặt cỡ mẫu
riêng: cận dưới Wilson tự đòi tối thiểu 16/16 đúng ở mức 0,80.

Ô bỏ: mã căn (ngoài phạm vi, vì khuôn câu giao không có); dự án, phân khu, phường (thẻ địa chỉ nhóm đã lo); bài S05, S06 (không
có nhóm).

## 3. Quyết định thiết kế

- **D1 — Lưu quy ước ở đâu (Hỏi-1).** Khuyến nghị B: bảng mới `group_writing_conventions` + bảng lịch sử chỉ thêm, chép khuôn
  TG1 (108): khoá theo `card_code` của thẻ địa chỉ, `version`, `content` jsonb, `content_hash`, trạng thái từng trường. Một
  migration mới, số do giám sát cấp → hạng **T3** (lộ trình ghi T2; `db/migrations/**` thuộc `t3_paths`). Lối A: giữ quy ước
  trong tệp đã duyệt ở `research-local`, phiên bản = băm mục nhóm, kết quả đo ở `dq_check_results` — giữ T2, không migration,
  nhưng GCQ2 phải đọc tệp gitignored trong lượt đêm, lịch sử nội dung phiên bản cũ mất khi tệp bị ghi đè.
- **D2 — Khuôn một mục nhóm** (JSON, `quy_uoc[]`): `card_code`; `bi_danh_toa[] {viet, toa}` (`toa` = mã toà danh bạ thuộc
  dự án của thẻ địa chỉ); `gia {ban_so_tron, thue_so_tron}` ∈ {`ty`, `trieu`, null}; `che_tang[] {viet, dai}` với `dai` ∈
  {`thap`, `trung`, `cao`}; `ngoai_le[] {mau, ly_do}` (biểu thức chữ — bài khớp thì không áp quy ước). Khoá ngoài khuôn là lỗi.
- **D3 — Phiên bản.** Băm nội dung đã chuẩn hoá (khoá xếp, mảng xếp). Băm đổi → `version + 1`, lịch sử giữ bản cũ; băm y
  nguyên → không dòng mới. Nạp qua đường khai-so-nhom sẵn có (`pipeline/khai-so-nhom.mjs`, thêm `--quy-uoc <tệp>`), mặc định
  chỉ in số đếm, `--ghi` mới ghi, một giao dịch.
- **D4 — Bật theo (nhóm × trường).** Mỗi trường toà, giá, tầng có trạng thái riêng: `chua_do` → `dat` | `duoi_nguong` |
  `thieu_mau`. Chỉ phiên bản mới nhất của nhóm có hiệu lực; phiên bản mới thì mọi trường về `chua_do` (không bật) tới khi đo
  lại. Bật theo nhóm nguyên khối là lối chết: nhãn tầng 20/420 nên không nhóm nào bật được nếu đòi đủ ba trường.
- **D5 — Ba lớp bài theo bộ đọc, báo cả ba.** Với một trường: **chữ nêu** = bộ đọc hiện tại (không quy ước) đọc ra giá trị;
  **chữ viết riêng** = bộ đọc rỗng nhưng giá trị nhãn có trong chữ bài (lớp bí danh); **chữ im** = bộ đọc rỗng và giá trị nhãn
  không có trong chữ. «Bài chữ nêu» của điều kiện xong = chữ nêu + chữ viết riêng; «bài chữ im» = chữ im. Báo ba lớp nên cả hai
  cách hiểu đều đọc được từ cùng bảng. Căn cứ nhãn không dùng: 306/402 nhãn toà có căn cứ khác chữ bài hoặc để trống. Ở bài chữ
  nêu, thứ tự giữa chữ bài và quy ước là câu hỏi cho người (Hỏi-3, D10).
- **D6 — Ngưỡng (Hỏi-2).** Khuyến nghị: mỗi (nhóm × trường) bật khi cận dưới Wilson 95% của tỉ lệ đúng trên bài quy ước đổi
  ≥ 0,80, không đặt cỡ mẫu riêng (tối thiểu ngầm 16/16; 29/30 đạt, 28/30 không), VÀ quy ước không làm sai bài chữ nêu nào bộ đọc
  đã đúng. Trên số §2, toà có thể bật ở TN-012, TN-011, TN-026 nếu gần như đúng hết; giá ở TN-007, TN-001 nếu 16+ bài đổi đúng
  hết. Lối khác: ≥ 0,95 (tối thiểu 73/73) — không nhóm nào đủ bài đổi, GCQ2 không có đầu vào tới khi gắn thêm vài trăm nhãn.
- **D7 — Nháp do máy dựng, không gọi model.** Lý do người gắn ở GC0 trống (0 dòng), nên nháp dựng từ bài của nhóm: chuỗi giống
  mã toà khớp được (sau chuẩn hoá) với toà danh bạ của dự án thẻ, tần suất số trơn trong vùng giá. Tệp ghi `research-local/`,
  người duyệt rồi nạp. Model gợi ý gom để sau (lộ trình cho phép model gợi ý, không bắt buộc).
- **D8 — Thiếu mẫu thì rút thêm bài.** `label-sample.mjs --lat quy-uoc-nhom --the <card_code>` rút bài của một nhóm vào lát
  gắn nhãn, phân tầng chữ nêu / chữ im theo trường toà và giá; người gắn trên màn gắn nhãn sẵn có.
- **D9 — Không màn.** Kết quả đo in ra dòng lệnh và ghi `dq_check_results` (mã `gcq1-quy-uoc`); màn sửa quy ước là ON20.

- **D10 — Chữ bài hay quy ước thắng ở bài chữ nêu (Hỏi-3).** Khuyến nghị: chữ bài thắng — quy ước chỉ chuẩn hoá cách viết
  (bí danh → mã danh bạ, số trơn → đơn vị), không đè giá trị bộ đọc đọc ra; cùng tinh thần ROADMAP §3 mục 51 (câu đó nói về dự
  án, không quyết cho toà, giá). Lối khác: quy ước thắng khi khớp — sửa được 42 bài toà bộ đọc đọc sai (§2), nhưng một bí danh
  trùng chữ của toà khác sẽ đè giá trị đúng; rào làm-sai-chữ-nêu (D6) khi ấy là chốt duy nhất.
- **D11 — Thẻ 0 hay nhiều dự án.** Toà đích phải thuộc hợp các dự án của thẻ; thẻ 0 dự án (5 thẻ) không nhận bí danh toà — lỗi
  gọi tên ô ở lệnh nạp, lệnh nháp bỏ bí danh toà của thẻ ấy và in số thẻ bị bỏ; giá, tầng, ngoại lệ vẫn nhận.
- **D12 — Lát gắn nhãn đi qua câu chèn sẵn có.** `label-sample.mjs` đã ghi `eval_label_items` cho mọi lát; lát `quy-uoc-nhom`
  chỉ thêm bộ chọn bài, không thêm câu ghi mới. «Không ghi nhãn» nghĩa là `eval_labels` và các dòng `eval_label_items` đã có.

## 4. Thành phần

| Tệp | Việc |
|---|---|
| `db/migrations/NNN_group_writing_conventions.sql` | bảng + lịch sử (lối B) |
| `pipeline/lib/quy-uoc-nhom.mjs` | khuôn + kiểm tệp, băm, hàm thuần `apQuyUoc(bai, docBoDoc, quyUoc)` → giá trị + lý do từng trường |
| `pipeline/khai-so-nhom.mjs` | `--quy-uoc <tệp> [--ghi]`: kiểm, nạp có phiên bản |
| `pipeline/scripts/do-quy-uoc-nhom.mjs` | chạy thử trên nhãn người, ghi kết quả + trạng thái; `--nhap` dựng nháp |
| `pipeline/lib/eval-labels.mjs`, `pipeline/label-sample.mjs` | lát `quy-uoc-nhom` |
| `pipeline/tests/quy-uoc-nhom*.test.mjs`, `*.itest.mjs` | thước |

Không chạm: `transform-zalo.mjs` (đọc quy ước khi ghi là GCQ2), `sale_offer_records`, `field_assertions`, `eval_labels`,
`group_address_cards`, đường cloud.

## Đặc tả UX

Không có — hàng không chạm giao diện (entry `bỏ đặc-tả-UX` trong sổ).
