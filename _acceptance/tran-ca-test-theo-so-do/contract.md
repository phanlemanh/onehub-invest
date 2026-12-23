---
schema_version: 1
feature: Ca test đọc lại cả kho bài S03 không còn đỏ vì hết giờ khi máy bận mà mã đúng; ca treo thật vẫn đỏ và nói rõ là quá trần
slug: tran-ca-test-theo-so-do
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-23
design_doc: docs/superpowers/specs/2026-12-22-tran-ca-test-theo-so-do-design.md
---

# Acceptance Contract: tran-ca-test-theo-so-do

## Context

Hàng HT78 (giám sát giao 22/12). Một số ca test đọc lại hơn 500 nghìn bài S03 mỗi lần chạy. Máy bận thì ca vượt trần giờ dù mã đúng, và cả lượt
chấm phải chạy lại. Ngày 22/12 một ca hết 900 giây làm mất lượt 88 phút của GT6; KDM-AC-3 chạm trần ở 3 trong 4 lần chạy từ 18/12.

HT72 đã nới hai ca (SLT-DC-7/9, AC-8), và SLT-DC-10 đã nới trước đó. Hàng này nới nốt phần còn thiếu, không sửa điều ca kiểm.

Source input: lời giao của phiên giám sát 22/12 và `docs/plan/lo-trinh.json` hàng HT78. Hàng nền, miễn số trên màn.

«Trần» là số giây tối đa một ca được chạy. «Lượt con» là một lần chạy lệnh kiểm trong ca KDM; mỗi lượt con có trần riêng.

## Criteria

- **AC-1** (bốn ca của test-posts) Given tệp `pipeline/scripts/test-posts.test.mjs`, Then trần của AC-2, AC-4, AC-5, AC-6 là 1.350 giây (đang 900), bằng trần AC-8 mà
  HT72 đã đặt; AC-3 và AC-9 giữ 900 giây; cạnh trần có dòng ghi số đo, máy và ngày.
- **AC-2** (tệp KDM) Given tệp `scripts/kiem-tin-rao-gan-khu-vuc.test.mjs`, Then trần mỗi lượt con là 2.700 giây (đang 1.800), và trần mỗi ca có gọi lượt con bằng số lượt
  con nhân 2.700: KDM-AC-3 và HT5-AC-2 là 8.100 giây, HT5-AC-3 là 2.700 giây; cạnh trần có dòng ghi số đo, máy và ngày.
- **AC-3** (máy bận thì xanh, treo thật thì đỏ) Given ca hay lượt con chạy lâu hơn trần cũ nhưng dưới trần mới, Then ca xanh. Given câu truy vấn hay lượt con không bao giờ
  xong, When hết trần, Then ca đỏ; ca của tệp KDM nêu số trần và tên lượt con bị cắt, thay vì «phải exit 1» như hiện nay; tiến trình con và tiến trình nó sinh ra không còn
  sống sau khi ca đỏ.
- **AC-4** (không đổi điều ca kiểm) Then so với commit gốc, hai tệp test chỉ đổi số trần, chú thích và câu báo quá trần ở hàm gọi lượt con; mọi dòng khác giống từng chữ; không
  tệp mã nào khác đổi, kể cả `_acceptance/config.yaml`.
- **AC-5** (chạy thật trên M5) When chạy một lượt `pipeline_that` và một lượt tệp KDM trên DB của lượt, Then cả hai xanh đủ ca, không ca nào bị bỏ qua, và không ca hay lượt con
  nào của hai tệp dùng quá 80% trần mới (đúng mức của luật cộng 25%).

## Out of scope

- Làm ca chạy nhanh hơn: bỏ bớt lần đọc lại cả kho, hay cho ba lượt con của KDM dùng chung lượt nền. Đây mới là cách chữa gốc, nhưng đổi cách đo đã ký nên cần hàng riêng.
- Nới trần các ca khác. Trong 51 ca có số đo từ 5 giây trở lên, không ca nào khác còn trên 70% trần sau lần sửa gần nhất. 211 ca không có nhật ký trên hai máy nên chưa biết.
- Cắt giao dịch phía máy chủ khi ca của test-posts hết trần (SLT-DC đã có). Truy vấn treo thật thì ca sau trong cùng tệp phải chờ khoá, và lượt chỉ dừng ở trần 180 phút của bộ test.
- Phép canh tự động báo ca sắp chạm trần.

## Coverage

- Trục ca: 437 ca khai trần ở 168 tệp, gồm 51 ca có số đo từ 5 giây trở lên, 175 ca dưới 5 giây, 211 ca không có nhật ký [thước CE: bảng quét ở design doc] — AC-1, AC-2.
- Trục loại trần: trần của ca · trần của lượt con · trần của lệnh bọc ngoài [thước CE: mục «Trần bọc ngoài» của design doc] — AC-1, AC-2.
- Trục kết cục: xanh dưới trần cũ · xanh giữa trần cũ và trần mới · treo thật · lượt con lỗi thật [CE chưa kiểm chứng] — AC-3, AC-4, AC-5.

## Notes

- Luật đặt trần: số đo thật cao nhất cộng 25%. Số bằng đúng trần cũ là số bị cắt, chưa biết ca cần bao lâu, nên nhân 1,5.
- Ca giám sát ghi là «AC-6 của GT6» là AC-6 của `test-posts.test.mjs`, đã có trên `main`. GT6 không phải sửa gì, chỉ lấy `main` sau khi hàng này vào.
- Hai tệp thuộc `paths` của 38 và 29 hồ sơ đã ký trên `main`; các hồ sơ ấy đã gộp nên không chặn hàng này. Mười bảy hồ sơ đang ở nhánh chưa gộp: không hồ sơ nào khai hai tệp này.
- AC-5 chạy trên M5 nên không chứng minh cảnh Mac mini bận; cảnh ấy chỉ được kiểm trên bản sao rút ngắn ở AC-3.
- AC-1 và AC-2 đổi trần của phép đo đã ký nên cần Mạnh duyệt; tiền lệ là HT72 (22/12) và SLT-DC-10 (21/12).
- Ngoài-1 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Ghi chú cạnh giới hạn giờ vẫn nêu số đo cũ, thấp hơn nhiều so với lần chạy mới nhất, nên người đọc sẽ tưởng còn dư nhiều thời gian. Có chỗ thực tế chỉ còn dư khoảng một phút. — `pipeline/scripts/test-posts.test.mjs`
- Ngoài-2 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Nếu sau này ai đó sửa công cụ chạy kiểm hoặc danh sách ca bắt buộc, hệ thống không nhắc rằng bằng chứng của hai phép đo đã cũ. — `_acceptance/tran-ca-test-theo-so-do/evals.yaml`
- Ngoài-3 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Số đo ghi cạnh giới hạn giờ của một ca thấp hơn hai lần so với lần chạy mới nhất, nên người đọc tưởng ca mới dùng khoảng 30% giới hạn trong khi thực tế là 72%. — `pipeline/scripts/test-posts.test.mjs`
- Ngoài-4 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Bằng chứng cũ có thể vẫn được coi là còn hiệu lực dù phần công cụ mà nó dựa vào đã đổi, ví dụ việc dọn tiến trình còn sót. — `_acceptance/tran-ca-test-theo-so-do/evals.yaml`
- Ngoài-5 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Phép kiểm tự động không phát hiện được nếu số đo trong ghi chú bị gán nhầm sang ca khác. — `_acceptance/tran-ca-test-theo-so-do/rang/chung.mjs`
- Ngoài-6 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Phần thử cảnh máy bận cho một trong hai nhóm ca chỉ giả lập thời gian chờ, nên không phát hiện được nếu bên trong ca có giới hạn khác cắt sớm hơn. — `_acceptance/tran-ca-test-theo-so-do/rang/e3.mjs`
- Ngoài-7 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Phép kiểm nói đã soát đủ năm ca nhưng thật ra chỉ soát số đo của bốn ca, ca thứ năm không có số đo ghi kèm. — `_acceptance/tran-ca-test-theo-so-do/rang/chung.mjs`
- Ngoài-8 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Một phần của phép kiểm thay đổi ngoài phạm vi chưa được chứng minh là sẽ báo đỏ khi có thay đổi thật. — `_acceptance/tran-ca-test-theo-so-do/rang/e4.mjs`
