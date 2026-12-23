---
schema_version: 1
feature: "Thước «đăng tới Invest» đếm đủ tin S03 mà cổng đang hiện, và ca kiểm nó chạy thật ở CI"
slug: thuoc-tt1-theo-chu-giu-cho
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-23-thuoc-tt1-theo-chu-giu-cho-design.md
lo_trinh_ma: HT86
approved_by: Mạnh
approved_at: 2026-12-23
---

# Acceptance Contract: thuoc-tt1-theo-chu-giu-cho

## Context

Từ 02/12 cổng Invest hiện cả tin S03 thiếu m² khi có dải diện tích suy ra. Câu đo của thước TT1 vẫn đòi m², nên đếm 669 tin trong khi cổng
hiện 1.151 (S03 đăng 16–22/12, đo DB máy thu 23/12). Ca so thước với cổng đỏ sẵn trên main từ đó, mà CI báo xanh vì tệp ca tự thoát trước
khi khai ca nào. Vòng này chỉ sửa thước và ca kiểm; luật tin nào hiện trên cổng không đổi.

Source input: lời giao HT86 của giám sát đợt `msd-nam-vong`, 23/12.

## Criteria

- AC-1: Given DB có đủ sáu loại tin của bảng phủ ca (design §4), When chạy thước, Then tập tin thước coi là hiện được bằng đúng tập tin mà
  điều kiện hiện của cổng trả về trên cùng DB.
- AC-2: Given tin S03 thiếu m² hiện nhờ dải, When tính độ trễ, Then mốc đủ trường là mốc muộn hơn giữa dữ kiện đầu tiên và dữ kiện dải
  đầu tiên (tính cả dòng đã rút); và Given tin có m², kể cả tin còn mang dữ kiện dải, Then số ra y như trước vòng.
- AC-3: Given điều kiện hiện của cổng mang một mã giữ chỗ mà phép so chưa biết thay, When chạy bộ test không có DB, Then ca đỏ và nêu tên
  mã giữ chỗ ấy.
- AC-4: Given job `scripts` của CI GitHub, và bước `scripts` của lượt chấm trên M5, When chạy bộ test, Then mọi ca DB của thước chạy thật
  trên một DB riêng dựng từ migration, tên từng ca có trong nhật ký, và DB ấy bị xoá khi xong, kể cả khi có ca đỏ; và Given job ấy không dựng được DB, Then bộ test đỏ, không bỏ qua.
- AC-5: Given máy không có nơi dựng DB thử, When chạy bộ test, Then từng ca DB của thước được in tên kèm lý do và tính vào số bỏ qua; không
  kết nối nào mở tới DB `oneinvest`.
- AC-6: Given một tệp `scripts/*.test.mjs` gọi thoát tiến trình trước khi khai ca (gọi thẳng, qua hàm phụ trong tệp, hay qua chốt DB kiểu
  bỏ qua) mà không có trong danh sách khai, When chạy bộ test, Then ca canh đỏ và nêu tên tệp.
- AC-7: Given DB máy thu thật, When chạy thước, Then với mỗi nguồn ở mỗi ngày trọn: «đã hiện» + «chờ sync» + «thiếu mốc» bằng đúng số tin
  mà điều kiện hiện của cổng trả về trong cùng một ảnh chụp DB; p50 và p90 lệch không quá 10% so với câu nền tính lại độc lập; lệnh xong
  dưới 120 giây.

## Coverage

- Trục theo bảng phủ ca ở design §4, đếm từ DB máy thu: diện tích × dải (AC-1, AC-2) · nơi chạy ca: GitHub, lượt chấm, cụm dùng một lần,
  máy không có DB (AC-4, AC-5) · mã giữ chỗ: đã biết, lạ (AC-3) · dữ liệu: đồ thử, máy thu (AC-7).
- Không chạy quét hình thái: xem sổ quyết định.

## Đường đo

- Số đổi: tin S03 của bảy ngày trọn do thước in, 669 → 1.151, bằng số tin cổng hiện. Lúc đo 23/12: 1.134 «đã hiện» và 17 «chờ sync» (dải
  vừa có, chưa tới lượt đồng bộ). Lệnh: `node scripts/thuoc-dang-den-invest.mjs`. AC-7 bảo đảm.

## Out of scope

- Đổi điều kiện hiện của cổng Invest hay ngưỡng thước Mạnh chốt 24/11.
- Làm dải diện tích đến sớm hơn.
- Cho hai tệp `check-freshness.test.mjs`, `nhip-song-db.test.mjs` chạy trên GitHub: chúng vẫn chạy thật ở lượt chấm.

## Notes

- Vòng không ghi DB máy thu, không chạm cloud, không migration. Gộp là xong, không có bước áp.
- E9 của hồ sơ `thuoc-dang-den-invest-theo-nguon` dùng chung tệp đo ở AC-7; số nền gõ tay của nó hết hạn từ 07/12.
- **Điều kiện gộp**: E4 dựng lại môi trường của job trên máy chấm, không phải lượt GitHub thật. Trước khi gộp, đọc nhật ký lượt CI của PR: đủ
  tên từng ca DB của thước, 0 ca bỏ qua ở tệp này. Thiếu thì không gộp.
- Ca canh AC-6 không bắt tệp bọc ca trong `if` rồi im lặng khi thiếu DB; chỉ bắt tệp gọi thoát.
- PR mang kèm bản ghi việc đã làm ở bước 4 của HT69 (giám sát giao 23/12). Chữ ký HT86 không phủ việc nào của HT69.
- Ngoài-1 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Sau này nếu cổng đổi luật tin nào được hiện, hồ sơ nghiệm thu của thước có thể không tự báo cần đo lại, nên con số «đăng tới Invest» có thể lệch cổng một thời gian mà không ai hay. — `_acceptance/thuoc-tt1-theo-chu-giu-cho/evals.yaml`
- Ngoài-2 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Người so hai thước đo độ trễ có thể tưởng chúng tính cùng một mốc, trong khi với tin thiếu diện tích hai số có thể chênh nhau rất nhiều. — `pipeline/sql/461_thuoc-vong-phut.sql`
- Ngoài-3 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Nếu sau này cơ sở dữ liệu thử không còn được dọn sau mỗi lượt chạy, phép kiểm vẫn có thể báo đạt và rác tích dần trên máy chạy kiểm. — `_acceptance/thuoc-tt1-theo-chu-giu-cho/rang/noi-chay.mjs`
- Ngoài-4 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Ở kỳ dữ liệu ít khác biệt, phép đối chiếu vẫn báo đạt dù chưa chứng minh được nó sẽ phát hiện khi thời điểm tính độ trễ bị sai. — `scripts/thuoc-dang-den-invest-that.mjs`
- Ngoài-5 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Nếu sau này cách ghi khoảng diện tích thay đổi, phép kiểm vẫn có thể báo đạt trong khi số độ trễ của thước đã sai trên dữ liệu thật. — `scripts/thuoc-dang-den-invest.db.test.mjs`
- Known limits — chọn ở Cổng Bằng chứng 2026-12-23:
  - Ngoài-1: Cổng đổi luật tin nào được hiện thì hồ sơ này có thể không tự báo cần đo lại; ai đổi luật ấy phải chạy lại thước.
  - Ngoài-2: Thước này và thước vòng phút (BT22) lấy mốc khác nhau ở tin S03 chỉ có dải diện tích; không so thẳng hai số.
  - Ngoài-3: DB thử thôi được dọn sau mỗi lượt thì phép kiểm vẫn có thể báo đạt.
  - Ngoài-4: Ở kỳ dữ liệu ít khác biệt, phép đối chiếu báo đạt mà chưa chứng minh nó bắt được mốc độ trễ sai.
  - Ngoài-5: Cách ghi dải diện tích đổi sau này thì phép kiểm vẫn có thể báo đạt dù độ trễ trên dữ liệu thật đã sai.
