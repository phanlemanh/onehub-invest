---
schema_version: 1
feature: Mỗi tuần Haiku gom mù một mẫu bản chữ S03, kết quả so với khoá gom đang chạy; tỉ lệ gộp nhầm, tách nhầm kèm cận Wilson hiện trên Ops, cặp lệch lên thẻ duyệt
slug: kiem-dinh-gop-trung
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [data, ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-02
design_doc: docs/superpowers/specs/2026-12-02-kiem-dinh-gop-trung-design.md
---

# Acceptance Contract: kiem-dinh-gop-trung

## Context

Hàng GT4 (mốc MS4), đứng trên PL30. Audit 09–10/11 đo bằng tay một lần: gộp nhầm 25% [17–35%] ở tin nhiều bản chữ, tách
nhầm 15% [7–29%] trong khung cặp cùng người chữ giống; Haiku gom mù 200 bản chữ gộp đúng 98% [88–100%]. Mạnh chốt 10/11
(ROADMAP §3 mục 41): Haiku gom mù mỗi tuần làm thước cho khoá gom; người duyệt chỗ lệch. Hàng không đổi khoá gom (đó là GT5)
và không ghi gì vào tin (luật 7). Phương án: design doc.

## Criteria

### AC-1 — Thước nền tái lập số audit, nhãn ở kho riêng
Given hai tệp nhãn audit 09–10/11 (80 nhãn tin, 40 nhãn cặp) nằm NGOÀI kho, ở
`research-local/s03-gom-tin-audit-20261109/` của checkout chính (gitignored, chỉ máy thu), và trong kho CHỈ có tệp
`agent/tests/fixtures/gt4-nhan-nen-bam.json` ghi băm sha256 và số đếm từng nhãn của hai tệp (không chữ, không lý do),
When chạy thước nền,
Then băm khớp; số đếm từng nhãn khớp tệp băm; hàm đếm ra gộp nhầm 20/80 = 25% cận [17, 35] và tách nhầm 6/40 = 15% cận
[7, 29] (làm tròn phần trăm như audit). Tệp nhãn vắng → thoát 2, dòng «BLOCKED thiếu nhãn riêng <đường>» (không phải đỏ);
băm lệch → thoát 1 «BAM LECH <tệp>»; đếm lệch → thoát 1 gọi tên nhãn. Hàm đếm và `wilson` bản TS khớp bản
`pipeline/lib/do-hang-ngay.mjs` trên ma trận viết trước (k, n) gồm (0, 0), (0, 5), (5, 5), (20, 80), (6, 40), (1, 200), chạy
được ở CI không cần tệp riêng. AC-1 chỉ chứng hàm đếm nhãn và Wilson; nó không hiệu chuẩn bộ so luật–model của lượt tuần
(mẫu số khác) — bộ so được ghim bằng ma trận của AC-5.

### AC-2 — Mẫu tuần phân tầng, tái lập
Given bài S03 giả của một tuần ISO gồm người gửi ở ba tầng (nặng ≥30, vừa 10–29, nhẹ 3–9 bản chữ), bài thiếu người gửi, bài
thử (`testMarker`), bài không thuộc tin sống nào, và một tầng chỉ có 2 người,
When lấy mẫu tuần,
Then mỗi tầng tối đa 4 người, mỗi người tối đa 30 bản chữ (bản chữ = chữ viết thường, bỏ URL, gộp khoảng trắng, theo cặp
người–chữ, chỉ bản chữ có bài nằm trong tin S03 sống); bài thiếu người gửi, bài thử và bài không thuộc tin sống không vào mẫu, số
bài bị loại ghi vào `detail`; tầng thiếu người lấy hết và `detail` ghi số thật; gọi hai lần cùng
tuần ra cùng mẫu, khác tuần ra mẫu khác.

### AC-3 — Gom mù: model chỉ thấy chữ, mọi lời gọi vào sổ
Given mẫu tuần và một model giả ghi lại yêu cầu,
When chạy bước gom,
Then mỗi người gửi một lời gọi; yêu cầu chỉ mang mã giả bản chữ (`N<tt>-<ss>`), chữ, số lần đăng, ngày đầu–cuối — không có
`offer_id`, khoá luật, tên nhóm hay mã người gửi thật; model và đường gọi lấy từ bảng chọn PL30 (model ngoài ba model đã
duyệt → từ chối trước khi gọi); mỗi lời gọi ghi đúng một dòng `ai_calls` với `viec = 'gom-mu-s03'`; JSON hỏng hay thiếu mã
bản chữ thì lời đó tính hỏng; quá một nửa số lời hỏng thì lượt không ghi kết quả tuần, thoát 1.

### AC-4 — Trần tiền theo tuần, kể cả lượt thử lại
Given trần tiền TUẦN (mặc định theo Hỏi-2) tính bằng token của các dòng `ai_calls` `viec = 'gom-mu-s03'` mang tuần ISO đang
chạy nhân giá đô-la của chính model ấy trong bảng chọn model
(`agent/config/doc-gop-s03.json`), và model giả có giá mỗi lời,
When (a) ước trước khi gọi cộng tiền đã chi của tuần vượt trần; (b) tiền đã chi cộng ước lời kế vượt trần giữa lượt; (c) một
lượt thoát 1 rồi lượt đêm sau chạy lại cùng tuần,
Then (a) không gọi model; (b) dừng trước lời vượt; (a), (b) không ghi dòng `dq_check_results` hay thẻ nào của tuần, in dòng
«CHAM TRAN GOM MU» và thoát 3; (c) lượt chạy lại tính cả tiền lượt hỏng, nên tổng tiền của tuần không bao giờ vượt trần dù
thử lại bao nhiêu đêm.

### AC-5 — So sánh, ghi số tuần và thẻ lệch
Given ma trận viết trước của cặp bản chữ cùng người: luật gộp – model gộp; luật gộp – model tách; luật tách – model gộp;
luật tách – model tách; bản `ro` hay `tim` trong tin luật,
When so sánh và ghi (DB thử),
Then gộp nhầm = tin luật ≥2 bản chữ bị model chia / tin luật ≥2 bản chữ, tách nhầm = tin luật bị model nối với tin luật khác
cùng người / tin luật trong mẫu, đúng k/n ghim cho từng ca, bản `ro`/`tim` không vào cặp; ghi đúng hai dòng
`dq_check_results` (`check_name = 'gt4-gom-mu'`, `entity` `gop-nham` và `tach-nham`, `detail` có tuần, k, n, tỉ lệ, cận,
model, số lời, tiền); mỗi cặp lệch một thẻ `review_queue` loại `data_quality` mã `gom:<tuần>:<bài A>|<bài B>`, mang hai bản
chữ đã che SĐT và URL cùng phía lệch, tối đa 30 thẻ mỗi tuần ưu tiên tin nhiều bài. Chạy lại cùng tuần: không gọi model,
không thêm dòng hay thẻ; cờ `--lap-tuan` thay hai dòng của tuần, không nhân đôi thẻ.

### AC-6 — Không ghi gì vào tin
Given DB thử có tin, bài, nhãn đọc gộp,
When chạy trọn một lượt tuần thật (model giả) có cặp lệch,
Then băm nội dung `sale_offer_records`, `stg_zalo_posts`, `silver_labels` trước và sau bằng nhau; chỉ `ai_calls`,
`dq_check_results`, `review_queue` đổi; quyết một thẻ `gom:` qua route duyệt (Cùng căn = approved, Khác căn = rejected,
Không biết = deferred) chỉ đổi dòng thẻ và dòng audit, không đổi tin.

### AC-7 — Lịch đêm, bỏ qua khi tuần đã có
Given `pipeline/doc-gop-hang-ngay.sh` với lệnh node giả,
When chạy tệp,
Then bước `gom-mu-tuan` chạy SAU hai bước PL34 với tuần ISO vừa xong; theo ma trận viết trước mã thoát của bước hôm qua và hôm
kia (0, 1, 3, 4, 5, 75): bước gom chạy khi cả hai bước PL34 thoát 0, 1 hay 3; KHÔNG chạy khi một bước thoát 4 (hết tiền),
5 (thiếu khoá) hay 75 (hết giờ — đêm đã chạm trần giờ); bước gom hỏng in `JOB WARN [doc-gop-hang-ngay] gom-mu-tuan` và không
đổi mã thoát của tệp (mã vẫn theo hai bước PL34).

### AC-8 — Khối «Gom tin S03 — thước tuần» trên /ops/quality
Given `dq_check_results` có dòng `gt4-gom-mu` của ba tuần và thẻ `gom:` đã quyết một phần,
When người vận hành mở `/ops/quality`,
Then khối hiện mỗi tuần một dòng: tuần, gộp nhầm (k/n, %, [cận]), tách nhầm, số thẻ lệch, đã duyệt «cùng căn» trên tổng đã
duyệt; tối đa tám tuần, mới nhất trên đầu; không dòng nào → trạng thái trống có lệnh chạy tay; đọc lỗi → dòng lỗi với nút
«Thử lại»; đọc được ở cả nền sáng và tối.

### AC-9 — Thẻ cặp trên /ops/review
Given một thẻ `gom:` chờ duyệt,
When người vận hành mở `/ops/review`,
Then thẻ hiện hai cột «Bản A», «Bản B» (chữ đã che SĐT, số lần đăng, ngày đầu–cuối, tin luật), dòng phía lệch bằng chữ thường
(«Luật gộp, máy tách» hay «Máy gộp, luật tách»), ba nút «Cùng căn», «Khác căn», «Không biết»; thẻ thiếu chữ hiện cảnh
báo và không có nút; không chữ nào trong thẻ chứa dãy số dạng SĐT.

## Coverage

Trục (quét không gian trong lúc thiết kế; số trong bảng phủ ca của design doc đếm từ DB máy thu):
- Đầu vào mẫu: tầng người (nặng/vừa/nhẹ/ít) × có/không người gửi × bài thử × tin luật một/nhiều bản chữ → AC-2, AC-5.
- Đường model: thành công · JSON hỏng · thiếu mã · model ngoài bảng chọn · chạm trần trước/giữa lượt → AC-3, AC-4.
- Phía lệch: luật gộp–model tách · luật tách–model gộp · đồng ý · rổ/tìm → AC-5.
- Chạy lại: tuần đã có · `--lap-tuan` · tuần mới → AC-5, AC-7.
- Ghi: chỉ ba bảng được phép; tin không đổi; quyết thẻ không đổi tin → AC-6.
- Mặt người: khối Ops (có số · trống · lỗi · sáng/tối) · thẻ (đủ chữ · thiếu chữ) → AC-8, AC-9.
- Thước nền: tái lập số audit · Wilson hai bản khớp → AC-1.
- Số thật của từng trục (tầng người, bài không tin 53%, 487 tin ≥2 bản chữ, độ dài chữ) đếm trên bản chép DB máy thu ở M5 —
  bảng phủ ca của design doc.

## Out of scope

- Đổi khoá gom hay gộp, tách tin theo kết quả model — đó là GT5 (T3) và GT6.
- Đo Haiku trên chính 120 nhãn người của audit (một lượt hiệu chuẩn có tiền) — làm sau khi thước tuần chạy, hàng riêng.
- Gom mù toàn bộ bài trong tuần, hay gom chéo người gửi (hai môi giới cùng căn là việc của Gắn căn).
- Opus, Sonnet trên đường ống.
- Đưa số thước lên cổng Invest.

## Đường đo

- Ngưỡng «thước nền cho ra lại số audit»: AC-1 (hàm đếm nhãn + Wilson trên tệp nhãn riêng, kho chỉ giữ băm và số đếm —
  lời Mạnh 02/12). Giới hạn: không hiệu chuẩn
  bộ so tuần trên nhãn người — đo Haiku trên 120 nhãn là hàng riêng (Out of scope).
- «Lượt tuần chạy trong trần tiền và ghi sổ cuộc gọi»: AC-3, AC-4 (dòng `ai_calls` `gom-mu-s03`). Lộ trình ghi «trong trần
  tiền PL34»; thiết kế đề xuất trần tuần riêng (Hỏi-2) — người chọn ở Cổng Phạm vi.
- «Cặp lệch thành thẻ mang hai bản chữ»: AC-5, AC-9.
- «Không ghi gì vào tin»: AC-6.

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-12-14:
  - Ngoài-1: Trên cloud, khi bảng thẻ duyệt có mà chưa có thẻ nào, khối thước tuần hiện số thẻ lệch là 0 thay vì dấu gạch.
  - Ngoài-2: Lượt ghi tuần không bọc giao dịch; hỏng giữa sổ tuần và thẻ duyệt thì tuần đó coi là xong mà thiếu thẻ, phải dọn tay rồi chạy lại.
  - Ngoài-3: Thẻ Gom tin vẫn xếp vào «Loại khác» trên bảng nhịp và trong sổ ops_audit.
  - Ngoài-4: Cùng gốc Ngoài-2 — lỗi giữa hai lần ghi có thể làm mất thẻ của tuần đó vĩnh viễn nếu không dọn tay.
  - Ngoài-5: Tuần nào lùi đường sang model dự phòng thì dòng kiểm vẫn ghi tên model chính.
  - Ngoài-6: Phép kiểm che SĐT trên thẻ Gom tin dùng dữ liệu đã che sẵn, nên không bắt được nếu bước che bị bỏ.
  - Ngoài-7: Phép kiểm khối thước tuần dùng dòng kiểm chép tay theo khuôn bên ghi, không đi vòng ghi rồi đọc.
  - Ngoài-8: Phép kiểm thư mục nhãn riêng chỉ soát đuôi đường dẫn, không soát nó nằm ngoài checkout chính.
  - Ngoài-9: Phép kiểm bộ lọc bảng kiểm chung chỉ soát có chứa mã gom mù, không soát quan hệ loại trừ.
  - Ngoài-10: Hai phép kiểm nút và trang đọc mã nguồn thay vì đầu ra đã dựng.
  - Ngoài-11: Chạy tay các itest cần DB mà thiếu DATABASE_URL thì rơi về DB chung :5433 của máy.
