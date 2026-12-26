---
schema_version: 1
feature: Ô độ tươi của S10 đo trên bảng stg_s10_stock (lượt nạp gần nhất có dòng) thay vì mức bản thu, nên lượt thu hỏng ra 0 dòng không còn hiện «tươi»
slug: do-s10-tren-stg
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, api]
status: verified
approved_by: Mạnh
approved_at: 2026-12-21
design_doc: docs/superpowers/specs/2026-12-21-do-s10-tren-stg-design.md
---

# Acceptance Contract: do-s10-tren-stg

## Context

S10 là bảng hàng chủ đầu tư. Độ tươi của nó hiện tính theo bản thu mới nhất, kể cả bản thu không nạp được căn nào, nên lượt thu hỏng âm
thầm vẫn hiện «tươi 0 giờ» ở `check-freshness`, báo cáo ngày và `/ops`. Hàng này đổi câu đo của S10 sang bản thu gần nhất **có căn** trong
`stg_s10_stock`, cùng khuôn S08. Hai bản chép của định nghĩa (CLI và app) đổi cùng lúc.

«Có căn» nghĩa là bản thu có ít nhất một dòng ở `stg_s10_stock`. «Lượt 0 căn» là lượt mà không bản thu nào của nó có căn.

Vai nền: miễn «con số trên màn đổi». Source input: hàng FR1 của `docs/plan/lo-trinh.json`; phát hiện gốc ở
`_acceptance/khai-slo-s10-s11/review-findings.md`, Mạnh chọn «mở hợp đồng mới» 13/11.

## Criteria

### AC-1 — Lượt 0 căn không làm mới độ tươi
Given một bản thu S10 có căn ở `h` giờ trước và một bản thu S10 mới hơn (1 giờ trước) không có căn,
When đo độ tươi,
Then S10 có đúng một hàng, tuổi `h` giờ: `h` = 193 → «stale», dòng chữ `S10/vn: quá hạn — 193 giờ (SLO 192 giờ)`; `h` = 168 → «fresh» với
tuổi 168 giờ, không phải 1 giờ. Bản trước vòng ra «fresh» 1 giờ ở cả hai.

### AC-2 — Chưa lượt nào có căn thì là chưa có dữ liệu
Given S10 có bản thu 1 giờ trước và `stg_s10_stock` không có dòng nào,
When chạy lệnh `check-freshness`,
Then S10 ra đúng một hàng «none», dòng `S10: chưa có dữ liệu ở bảng nạp của nguồn`, lệnh thoát 1 dù mọi nguồn khác tươi. Bản trước vòng ra
«fresh» trên cùng dữ liệu.

### AC-3 — Tên dự án không tính là căn
Given một bản thu S10 1 giờ trước chỉ có dòng ở `stg_s10_project`, và sổ nguồn khai S10 có cả hai bảng `stg_s10_project`, `stg_s10_stock`,
When đo độ tươi,
Then bản thu ấy không được tính: chưa có bản thu nào khác có căn thì «none», có một bản thu có căn 193 giờ trước thì «stale» 193 giờ. Đúng cả
khi dòng dữ liệu do chính bộ nạp `pipeline/import-airbnb.mjs` ghi từ một bản thu S10 có tên dự án mà không căn nào.

### AC-4 — Lượt có căn thì như cũ
Given các bản thu S10 có căn,
When đo độ tươi,
Then tuổi 192 giờ «fresh», 193 giờ «stale»; một lượt có dự án 0 căn (1 giờ trước) và dự án có căn (2 giờ trước) → «fresh» 2 giờ; nạp lại bản
thu cũ 193 giờ hôm nay (`loaded_at` mới) vẫn «stale» 193 giờ, vì tính theo giờ thu.

### AC-5 — Nguồn khác không đổi
Given cùng một bộ dữ liệu có đủ mọi mã đang đo,
When so hàng độ tươi của bản mới với bản trước vòng (sha cố định `9b7f74402`),
Then mọi mã trừ S10 trùng từng hàng, từng trường, kể cả S11 khi bật lại (S11 vẫn đo ở mức bản thu); đúng cả trên dữ liệu thật chép từ máy
thu, và ở đó tuổi S10 bằng số tính độc lập từ hai bảng.

### AC-6 — CLI, /ops và khối ops-facts ra cùng một kết quả
Given S10 ở ba trạng thái (lượt có căn mới · lượt có căn quá hạn kèm lượt 0 căn mới · chưa từng có căn),
When đọc bằng bản CLI, bản app và khối `freshness` của `push-ops-facts` (khối này gọi thẳng bản CLI),
Then ba nơi ra cùng hàng S10; tóm tắt `/ops` đếm S10 vào tổng số nguồn, và chỉ đếm vào số đạt ở trạng thái đầu.

## Coverage

Quét tay theo bảng phủ ca của thiết kế mục 3 (một câu SQL, ba bảng):

- Trục A — bản thu mới nhất có gì: có căn · chỉ tên dự án · không gì · không có bản thu [thước CE: ba nhánh ghi của bộ nạp S10 trong `pipeline/import-airbnb.mjs`] → AC-1, AC-2, AC-3, AC-4; «không có bản thu» do ca KSL-AC-3 giữ
- Trục B — lần trước có căn: trong 192 giờ · quá 192 giờ · chưa từng [thước CE: hai phía của một ngưỡng, cộng rỗng] → AC-1, AC-2, AC-4
- Trục C — bản chép định nghĩa: CLI · app · khối ops-facts [thước CE: grep `readFreshness` trong kho, 21/12] → AC-6
- Trục D — mã nguồn: S10 · mọi mã khác [thước CE: sổ nguồn] → AC-5

## Đường đo

- Thước: S10 không tươi khi lượt nạp 0 dòng · số từ: hàng S10 của `node scripts/check-freshness.mjs --json` · bảo đảm bởi: AC-1, AC-2
- Thước: nguồn khác không đổi kết quả · số từ: so hai bản trên bản chép dữ liệu thật · bảo đảm bởi: AC-5

## Out of scope

- Đỏ theo từng bản thu 0 căn: một dự án hết hàng ra 0 căn là lành, không được làm cả nguồn S10 đỏ.
- S11: đang tạm dừng, chưa có bảng nạp; vẫn đo ở mức bản thu.
- Bắt lượt thu thiếu một phần (vài dự án mất căn, phần còn lại vẫn có): chỉ cần một dự án có căn là S10 tươi. Đó là việc của thước số lượng.
- Sửa bộ thu, bộ nạp S10, `stg_tables` trong sổ nguồn, hay hạn 192 giờ.

## Notes

- **Hỏi-1, chờ người quyết ở Cổng Phạm vi.** `bat_khi` của hàng viết «lượt nạp 0 dòng thì S10 không fresh»; câu giao viết «lượt nạp gần
  nhất có dòng». Hai câu khác nhau khi lượt 0 căn chạy lúc lần có căn trước đó còn trong 192 giờ. AC-1 đang viết theo khuyến nghị (đỏ khi
  lần có căn quá 192 giờ): thu đều mỗi tuần thì lượt hỏng đỏ sau khoảng 24 giờ; thu tay lại ngay sau lượt tốt thì muộn nhất 192 giờ. Trên
  sáu ngày thu đã có, hai lối cho cùng kết quả. Chọn lối kia thì ô 168 giờ của AC-1 đổi thành «stale» và thêm một luật riêng cho S10.
- Số ở máy thu đếm trên bản chép ở M5 lúc 20/12 19:14Z (`rang/so-dem-2112.md`): 363 bản thu, 69 có căn, 173 chỉ có tên dự án, 121 không có gì. Lỗi đã
  xảy ra thật: ngày 24/11 một bản thu chỉ có tên dự án làm S10 tươi trong khi lần có căn đã 13 ngày. Trên bản chép ấy, gộp xong S10 không đổi màu.
- 21/12 12:15Z máy thu nạp thêm bản đủ của 14/12 và bản 21/12, đều có căn. Không tiêu chí nào ghi cứng số của máy thu nên hợp đồng không
  đổi; số kỳ vọng sau khi gộp phải đếm lại.
- Nêu để biết, ngoài phạm vi: trên bản chép ấy, hai lượt 10/12 và 14/12 mỗi lượt chỉ có một bản thu mà S10 vẫn tươi.
- Đường nền hạ tầng chưa chạy: bộ kiểm chạm DB, cần khoá.
- Cần thêm năm tệp vào vùng: `app/src/lib/freshness.ts`, `scripts/check-freshness.test.mjs`, `scripts/freshness-parity.test.mjs`,
  `pipeline/scripts/ops-facts-fixture.mjs`, `pipeline/scripts/ops-facts-so-tong-hop.test.mjs`. Lý do từng tệp ở thiết kế mục 4.
- Không có bước áp lên DB: không migration, không ghi dữ liệu. Sau gộp, kéo main ở checkout chính là CLI và khối ops-facts (cloud `/ops` đọc
  khối này) dùng câu đo mới. `/ops` ở máy thu chỉ đổi khi app chạy bản mới. Kiểm sau gộp: hàng S10 của `check-freshness --json` bằng cột
  `moi_nhat_ban_moi` của `rang/dem-may-thu.sql`.
- Ngoài-1 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Nếu lượt tự thử chốt chặn lộ tên nguồn bị ngắt giữa chừng, bản mã cố ý làm lộ tên nguồn thật có thể nằm lại trong bản làm việc và bị lưu nhầm vào kho. Người dùng cổng không bị ảnh hưởng nếu bản đó không được lưu và đưa lên. — `_acceptance/do-s10-tren-stg/rang/cay-tang-a.mjs`
- Ngoài-2 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Người dùng không thấy gì khác. Về sau nếu phép kiểm này bị sửa nhẹ đi, hồ sơ có thể không báo rằng bằng chứng cũ cần chấm lại. — `_acceptance/do-s10-tren-stg/evals.yaml`
- Ngoài-3 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Nếu công cụ tự thử bị ngắt giữa chừng, bản mã làm lộ tên nguồn thật có thể còn lại trong bản làm việc và bị lưu nhầm; lượt chạy sau cũng không nói rõ là tệp đang ở trạng thái đó. — `_acceptance/do-s10-tren-stg/rang/cay-tang-a.mjs`
- Ngoài-4 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Công cụ tự thử có thể báo là đã bắt được việc lộ tên nguồn thật trong khi thực ra phép thử đỏ vì một lý do khác. Người đọc hồ sơ có thể tin chốt chặn mạnh hơn mức đã được chứng minh. — `_acceptance/do-s10-tren-stg/rang/cay-tang-a.mjs`
- Ngoài-5 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Trên bộ dữ liệu mẫu, một nguồn đang đo không được so trước và sau thay đổi; nó chỉ được so khi phép kiểm chạy trên dữ liệu thật. Nếu độ tươi của nguồn đó đổi ngoài ý muốn, bộ mẫu một mình sẽ không báo. — `scripts/check-freshness.test.mjs`
- Ngoài-6 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Phép kiểm dùng một bản thu viết tay, khác với bản bộ thu thật tạo ra. Nếu bộ thu đổi cách ghi lượt không có căn, phép kiểm vẫn xanh và không cảnh báo trước. — `scripts/check-freshness.test.mjs`
