# GT4 kiem-dinh-gop-trung — thước tuần: Haiku gom mù so với khoá gom

Hàng GT4, mốc MS4 (10/12), hạng T2. Hồ sơ `_acceptance/kiem-dinh-gop-trung/`. Đứng trên PL30 (đọc gộp bằng Haiku, đã ở main).

## Vấn đề

Khoá gom S03 (`repostKey`, `pipeline/transform-zalo.mjs:893`) gộp bài thành tin. Audit 09–10/11 đo bằng tay:
- Gộp nhầm: 20/80 tin nhiều bản chữ là hai căn trở lên, tức 25% [17–35%].
- Tách nhầm: 6/40 cặp cùng người, chữ giống nhau là cùng một căn bị tách, tức 15% [7–29%]; ước khoảng 2% số tin.

Haiku gom mù 200 bản chữ: 98% [88–100%] cặp Haiku gộp được Opus và Sonnet cùng đồng ý; Haiku bắt được 9/9 ca gộp nhầm thật
của luật. Mạnh chốt 10/11 (ROADMAP §3 mục 41): dùng Haiku gom mù mỗi tuần làm thước; Opus và Sonnet chỉ đo ngoài đường ống.
Đó là phép đo một lần trong phiên Claude Code; hiện chưa có thước chạy lại được, nên mỗi lần sửa khoá (GT5, GT6) không có
số trước và sau.

## Phương án

Một lượt tuần, chỉ đọc dữ liệu tin, ghi ba chỗ đã có sẵn: sổ gọi model, kết quả kiểm chất lượng và hàng duyệt.

1. **Lấy mẫu** (`agent/src/enrich/gom-mu-s03/mau.ts`). Cửa sổ là bảy ngày giờ VN của tuần ISO vừa xong. Bản chữ là chữ bài viết thường, bỏ
   URL, gộp khoảng trắng, theo cặp (người gửi, chữ). Chỉ lấy bản chữ có bài nằm trong tin S03 sống (tuần đếm được: 47% bài có tin); bài chưa có người gửi bị loại. Người gửi chia tầng theo số bản chữ
   trong tuần: nặng từ 30, vừa 10–29, nhẹ 3–9. Mỗi tầng chọn 4 người, mỗi người tối đa 30 bản chữ. Bộ sinh số ngẫu nhiên
   gieo bằng chuỗi tuần ISO, nên chạy lại cùng tuần ra cùng mẫu (khuôn `m1.py` của audit).
2. **Gom mù** (`gom.ts`). Mỗi người gửi một lời gọi. Model nhận danh sách bản chữ mang mã giả (`N03-07`), số lần đăng và
   ngày đầu, ngày cuối. Model KHÔNG nhận khoá luật, mã tin, tên nhóm hay mã người thật. Đầu ra là JSON gồm nhóm (mỗi nhóm là
   một căn) và loại mỗi bản (`mot_can`, `ro`, `tim`, `khac`). Model và đường gọi lấy từ bảng chọn của PL30 (`cau-hinh.ts`,
   chỉ ba model đã duyệt; mặc định Haiku). Mỗi lời gọi ghi một dòng `ai_calls` với `viec = 'gom-mu-s03'`. Trần tiền tính
   theo TUẦN (Hỏi-2), cộng cả lượt hỏng trước đó của cùng tuần: ước trước khi gọi, kiểm trước mỗi lời. Chạm trần thì dừng và không ghi kết quả tuần nửa vời.
3. **So với luật** (`so-sanh.ts`, hàm thuần). Trong mẫu, hai bản chữ cùng người là «luật gộp» khi chung `offer_id` sống,
   và «model gộp» khi chung nhóm. Bản `ro`, `tim` không tính vào cặp một căn.
   - Gộp nhầm (mức tin) = tin luật có từ 2 bản chữ trong mẫu mà model chia ra nhiều nhóm, chia cho số tin luật có từ 2 bản chữ.
   - Tách nhầm (mức cặp, quy về tin) = số tin luật bị model nối với một tin luật khác cùng người, chia cho số tin luật trong mẫu.
   - Cận 95% theo Wilson. Hàm `wilson` chép từ `pipeline/lib/do-hang-ngay.mjs:27` sang TS, có ca ghim chung để hai bản
     không lệch.
4. **Ghi**:
   - Hai dòng `dq_check_results` cho mỗi tuần: `check_name = 'gt4-gom-mu'`, `entity` là `gop-nham` hoặc `tach-nham`, `detail`
     gồm tuần, k, n, tỉ lệ, cận, model, số lời gọi và tiền. Tuần đã có dòng thì lượt bỏ qua, không gọi model. Cờ `--lap-tuan`
     để chạy lại có chủ ý.
   - Thẻ duyệt `review_queue` loại `data_quality`, mã `gom:<tuần>:<bài A>|<bài B>` (theo tiền lệ `nguoi:` của HD17). Mỗi cặp
     lệch một thẻ, mang hai bản chữ đã che SĐT và URL, kèm phía lệch (`luat-gop-model-tach` hoặc `model-gop-luat-tach`).
     Mỗi tuần tối đa 30 thẻ (Hỏi-3), ưu tiên cặp ở tin nhiều bài. Mã thẻ cố định nên chạy lại không thêm thẻ.
   - Không ghi gì vào `sale_offer_records`, `stg_*`, `silver_labels` (luật 7).
5. **Thước nền** (`nen.ts`, `agent/scripts/gt4-nhan-nen.ts`). Lời Mạnh 02/12 (Cổng Phạm vi, «sửa: Hỏi-1 = chỉ băm và số đếm vào
   kho, nhãn giữ ở kho riêng»): hai tệp nhãn audit (80 tin, 40 cặp) ở lại `research-local/s03-gom-tin-audit-20261109/` của
   checkout chính (gitignored, chỉ máy thu); kho chỉ có `agent/tests/fixtures/gt4-nhan-nen-bam.json` với băm sha256 và số đếm
   từng nhãn. Thước đọc tệp riêng, kiểm băm, kiểm số đếm, rồi hàm đếm phải ra lại 20/80 = 25% [17–35%] và 6/40 = 15% [7–29%].
   Tệp vắng (CI, M5) → BLOCKED có lý do, không đỏ. Phần chạy được ở CI: Wilson và hàm đếm trên bảng nhãn giả dựng từ số đếm.
   Thước nền chỉ chứng hàm đếm nhãn và Wilson; nó không hiệu chuẩn bộ so luật–model (đo Haiku trên 120 nhãn người là hàng
   riêng).
6. **Lịch**: thêm một bước vào `pipeline/doc-gop-hang-ngay.sh`, chạy sau hai bước PL34 mỗi đêm. Bước này bỏ qua nếu tuần ISO
   trước đã có dòng, nên thực tế chỉ gọi model một lần mỗi tuần. Bước gom chỉ chạy khi hai bước PL34 thoát 0, 1 hay 3; không chạy khi 4, 5, 75. Bước gom hỏng chỉ in JOB WARN, không đổi mã thoát. Không cần plist mới.
7. **Ops**:
   - Khối «Gom tin S03 — thước tuần» trên `/ops/quality`, đặt cạnh khối «Làm giàu». Bộ đọc là
     `app/src/lib/ops/quality-gom-mu.ts`, đọc `dq_check_results` `gt4-gom-mu`. Khối hiện tám tuần gần nhất: tỉ lệ kèm cận
     Wilson, số thẻ lệch, và số đã duyệt «cùng căn» trên tổng đã duyệt.
   - Thẻ cặp trên `/ops/review` hiện hai bản chữ cạnh nhau với ba nút «Cùng căn», «Khác căn», «Không biết». Quyết chỉ ghi
     vào thẻ (`decision` của `review_queue`).

## Đặc tả UX (rút gọn — hai mặt dùng khuôn có sẵn)

- **Mặt 1**: khối trên `/ops/quality`, dùng khuôn khối «Làm giàu» (`lam-giau.tsx`).
  - Bảng tám dòng tuần: Tuần · Gộp nhầm (k/n, %, [cận]) · Tách nhầm · Thẻ lệch · Đã duyệt cùng căn.
  - Trạng thái trống: «Chưa có lượt tuần nào», kèm lệnh chạy tay.
  - Trạng thái tải dùng `Skeleton`; lỗi hiện dòng lỗi kèm nút «Thử lại».
  - Không vẽ biểu đồ (tám dòng thì đọc bảng đủ).
- **Mặt 2**: thẻ `gom:` trên `/ops/review`, khuôn `NguoiCard`.
  - Hai cột chữ có nhãn «Bản A», «Bản B», mỗi cột ghi số lần đăng, ngày đầu–cuối và tin luật.
  - Dòng phía lệch bằng chữ thường: «Luật gộp, model tách» hoặc «Model gộp, luật tách».
  - Ba nút quyết.
  - Thẻ không có chữ (lỗi dữ liệu) hiện cảnh báo, không có nút.
- **Khuôn IA**: không có lựa chọn mới. Hai mặt đều là khuôn đã có trong app (bảng số đo trong khối, thẻ duyệt hai cột).

## Bảng phủ ca (đếm từ DB máy thu)

Số sẽ được điền từ lượt đếm chỉ đọc trên bản chép DB máy thu ở M5 (SQL do GS chạy). Bảng dưới là khung, ô trống là chờ số.

| Chiều | Giá trị | Số (tuần gần nhất) | Ai đọc đầu ra phía sau |
|---|---|---|---|
| Người gửi theo tầng | nặng ≥30 · vừa 10–29 · nhẹ 3–9 · ít 1–2 | nặng 44 người · 3.916 bản chữ (tb 89, max 1.387) · vừa 164 · 2.684 · nhẹ 451 · 2.193 · ít 644 · 851 | mẫu tuần (tầng ít bị loại — ngoài phạm vi, vì không có cặp); 4 người/tầng đủ ở cả ba tầng |
| Bài thiếu người gửi | có / không | 0 / 72.847 bài trong tuần | bị loại khỏi mẫu; số in vào detail |
| Bài trong tin sống | có tin / không tin | 34.110 / 38.737 bài (47% có tin) | bài không tin (không giá, rổ, tìm, bài lặp đã nghỉ) không có phía luật — mẫu chỉ lấy bản chữ có tin sống; số bài loại in vào detail |
| Tin luật ≥2 bản chữ | có / không | 487 / 3.077 tin sống có bài trong tuần | mẫu số của gộp nhầm: mẫu 12 người phải gặp được tin này — ưu tiên người có tin ≥2 bản chữ khi chọn trong tầng là ngoài phạm vi (giữ ngẫu nhiên như audit để số so được) |
| Cùng người cùng chữ ở >1 tin | có / không | 6 bản chữ | nguồn tách nhầm do đọc lại cùng chữ gần như hết; tách nhầm còn lại là bản chữ KHÁC nhau của cùng căn — chính phần model đo |
| Độ dài bản chữ | p50 · p90 · max | 83 · 510 · 2.833 ký tự (n 9.644 bản chữ, 1.303 người) | ước token, trần tiền (Hỏi-2): ~360 bản × ~150 token ≈ 55k token vào mỗi lượt |
| Thẻ chờ duyệt hiện có | theo item_type | data_quality chờ 51 · agent_output chờ 979 · entity_match chờ 102 | trần 30 thẻ/tuần (Hỏi-3) |
| Lời gọi model 7 ngày | theo viec | doc-gop-s03 24.513 lời, 157,8 triệu token vào · enrich-text 6 | lượt gom tuần ≈ 12 lời — thêm dưới 0,1% vào sổ |

Số đếm: bản chép DB máy thu trên M5 (oneinvest_may_thu, phiên chỉ đọc), GS chạy 02/12 khoảng 03:30Z, SQL
`u1-gt4-bang-phu-ca.sql`. Hàng nặng có người tới 1.387 bản chữ/tuần, nên trần 30 bản chữ mỗi người là bắt buộc, không thì
một lời gọi vượt khung ngữ cảnh.

## Đã loại

- **Bảng nhãn mới (migration)**: migration đẩy hàng lên T3 mà không thêm phép đo nào.
- **Chép nhãn vào kho công khai**: Mạnh chọn 02/12 giữ nhãn ở kho riêng, kho chỉ băm và số đếm.
- **Gửi khoá luật cho model**: không còn mù, thước tự xác nhận luật.
- **Opus, Sonnet trên đường ống**: trái quyết 10/11.
- **Gom mù toàn bộ tuần**: mẫu 12 người đã đủ để có cận ±10 điểm; gom toàn bộ thì tiền tăng gấp chục lần.

## Rủi ro

- Model trả JSON hỏng hoặc thiếu mã bản chữ: lời gọi đó tính hỏng. Quá một nửa số lời hỏng thì lượt không ghi kết quả tuần
  (tỉ lệ trên mẫu méo).
- Mẫu tuần ít người ở một tầng: lấy hết người của tầng đó, `detail` ghi số thật.
- Thẻ mang chữ bài lên cloud cho vai ops: được phép theo sửa đổi ADR-0007 ngày 26/10. Tên nguồn thật đi qua leak gate của sync như mọi thẻ.
