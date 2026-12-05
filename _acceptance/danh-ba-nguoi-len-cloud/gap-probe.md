---
slug: danh-ba-nguoi-len-cloud
at: 2026-12-05T04:55:54Z
verdict: findings
p0: 3
p1: 7
p2: 2
---

Bản phản biện chưa tự kiểm ba điều; máy kiểm lại trước khi xử:
- S03 `tai_khoan_nguon` là mã Zalo: đếm chỉ đọc 05/12 cho 1.119 dòng, toàn dãy số dài 16–19 chữ số.
- Lượt tăng dần HT10 có gửi dòng đổi: chú thích trong `pipeline/sync-cloud.mjs` ghi có, E7 đo bằng ca đổi và ca xoá.
- Phạm vi VT1 AC-6: chú thích `leakGate` ghi «bí danh danh bạ … chỉ ở máy thu».

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | decisions | d-…-2 trích câu AGENTS về leak gate làm căn cứ để đưa bí danh Người lên dưới tên khác. Câu ấy không quyết việc này; đây là đổi ranh giới đã ký (VT1 AC-6). | Máy tự đổi ranh giới tầng bằng một tên bảng mới, leak gate vẫn xanh, người ký không biết mình đã cho. | Thành câu hỏi người, có lối khác. | fixed: thành Hỏi-5 (`chi-nguoi`, khó đảo) trong thiết kế và Notes hợp đồng; sổ d-20261205T045409Z-13 thay d-…-2 |
| P0 | decisions | d-…-5 dùng mẫu rộng `zalo` cho cột cấm. Lời 28/11 cho L3 nhận hồ sơ Zalo (có Zalo, tên hiển thị, ảnh). | NG4 thêm `has_zalo`, bộ soát đỏ, đường mở mà Mạnh đã cho bị chặn. | Mẫu theo đúng chữ luật; có ca đối chứng `has_zalo`. | fixed: mẫu hẹp theo chữ luật (ngày sinh, giới tính, bốn dạng tên cột mã tài khoản Zalo; mẫu đầy đủ ở thiết kế mục 3); AC-4 và E4 (h) có đối chứng `has_zalo`, `post_ids` không ra vi phạm; sổ d-…-14 thay d-…-5 |
| P0 | decisions | d-…-6 để máy quyết thứ tự NG5 so với NG0–NG3. Đây là việc của giám sát. | Máy xếp S3 sớm, sửa tệp NG2, NG3 đang viết lại, hai dãy đụng nhau; hoặc đếm lượt đẩy đầu trước NG0. | Gửi giám sát phán. | fixed: GS phán 05/12 lối a (S3 sau NG0–NG3 vào main, một lời DDL; mốc kiểm 09/12 chuyển lối b); Notes hợp đồng và thiết kế ghi lời này; sổ d-20261205T045753Z-18 thay d-…-6 |
| P1 | evals | Không đo lượt tăng dần gửi dòng đổi và khoá xoá. | Đổi `status` sang `merged` hay đặt `retracted_at` không lên cloud; hồ sơ trên cloud sai mà lượt vẫn xanh. | Ca đổi hai dòng, xoá một khoá, đếm đúng số gửi. | fixed: AC-7 và E7 thêm ca đổi `status`, đặt `retracted_at`, xoá một vai; lượt kế gửi đúng hai dòng đổi và một khoá xoá |
| P1 | contract | Bộ soát không đọc khoá trong `evidence` json. | Một khoá `ngay_sinh` nằm trong `evidence` của `party_roles` lên cloud; soát theo cột vẫn xanh. | Ca cấy khoá json. | fixed: AC-4 và E4 (g) quét khoá json của `evidence` ở `party_roles`, `party_contacts`; thiết kế mục 3 vế ba |
| P1 | design | Chưa biết `tai_khoan_nguon` của S03 là gì. | Mã tài khoản Zalo lên cloud rồi ra API qua NG6, trái lời 28/11. | Đếm theo nguồn, độ dài, dạng số. | fixed: đếm chỉ đọc 05/12 cho 1.119 dòng S03 là mã Zalo; Hỏi-6 cho Mạnh (khuyên không lên); view lọc ra; AC-1 trừ đúng các dòng ấy; AC-7 in số theo nguồn; sổ d-…-16 |
| P1 | design | Tên người bán chứa tên nguồn thật: thiết kế ghi thay bằng mã `S0x`, bảng phủ ca ghi `NULL`. | Hai bên làm khác nhau; một dạng viết khác của tên nguồn lọt qua bộ che. | Theo luật 6, có ca biến thể. | fixed: `value` của bí danh `ten` về `NULL` theo luật 6 (lời 02/11); ô json khác qua bộ che HT26 thành `S0x`; AC-3 và E3 có ca tên miền đầy đủ và một biến thể, kèm đối chứng tắt bước che; sổ d-…-15 |
| P1 | contract | Không nói cỡ bảng và chỗ trống gói Supabase. | Lượt đẩy đầu lấp đầy gói, cloud ngừng ghi mọi bảng. | Đo cỡ kể cả chỉ mục; ngưỡng dừng. | fixed: E7 in `pg_total_relation_size`; AC-5 bắt `ap.md` ghi cỡ bảng, chỗ trống gói, dừng khi cỡ vượt nửa chỗ trống |
| P1 | contract | Sau khi gộp, máy thu chưa áp migration thì không có view `party_aliases`. | Lượt sync đêm lỗi giữa chừng, mọi bảng khác cũng không lên. | Ca máy thu thiếu view. | fixed: AC-2 và E2 thêm ca: bỏ qua đúng bảng ấy với một dòng nêu migration, vẫn chép bảng khác; AC-5 bắt `ap.md` có cả bản áp máy thu, chạy ngay sau gộp |
| P1 | evals | E9 tạo tài khoản thử trên cloud để đo. | Tài khoản thử nằm lại trên Supabase thật; đó là ghi dữ liệu cloud không có lời. | Người thật của đội đăng nhập. | fixed: AC-8 và E9 dùng một người thật của đội, ghi tên người quan sát, không tạo tài khoản thử trên cloud |
| P2 | evals | E10 không nói vai tài khoản thử. | Chụp bằng `admin`, ca Người xem không ai thấy. | Chạy theo từng vai. | fixed: E10 dùng `scripts/dev-ops-account.mjs --vai ops` và `--vai viewer` trên DB thử; vai đọc lại từ DB |
| P2 | contract | AC-8 không có con số trên màn. | «Mở được trang» xanh mà ô số người vẫn «Chỉ ở máy thu». | Ô số người đổi lên N bằng đếm máy thu cùng giờ. | fixed: AC-8 ghi ô số người trên `/ops/people` của bản cloud đổi từ «Chỉ ở máy thu» lên N |
