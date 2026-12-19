---
slug: so-thuc-the
at: 2026-12-16T00:51:00Z
verdict: findings
p0: 0
p1: 3
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | Ma trận cấy sai chưa phủ mọi trường bắt buộc, kiểu ngoài danh sách, chuỗi rỗng; trục «tài liệu tệp» và «cột mảng» không có ca đỏ | Mục thiếu adr thì vòng kiểm ADR lặp trên danh sách rỗng nên xanh; snapshot trỏ tài liệu đã đổi tên cũng xanh | Ma trận viết trước trường × {vắng, rỗng} trên bản sao sổ thật; ca tài liệu không có, khoá không có trong tài liệu; ca mảng trên cột không mảng | fixed: AC-2, AC-3, AC-4 mở rộng; E2 ma trận hằng TRUONG_BAT_BUOC đếm ca; E3 hai ca snapshot; E4 ca mang_khoa |
| P1 | evals | Lời «không nhắm DB chung» chỉ đo bằng chuỗi có mặt; vắng DATABASE_URL không có ca | Người chạy thẳng lệnh với DATABASE_URL của DB chung, lệnh so lược đồ lệch migration và in 0 lệch | Ca URL vắng mã 2; lệnh đọc current_database() và từ chối DB chung | fixed: AC-6 thêm rào tên DB (chỉ oneinvest_suite_* hay CI=true) và URL vắng; E6 ba ca đỏ + đối chứng; vế chuỗi bỏ khỏi E7b; sổ d-11 |
| P1 | evals | Câu hỏi E9 đòi điều ngoài inputs: không sinh tệp, không tên nguồn thật, «thiết kế» | Bản cài thêm tệp kiểu sinh từ sổ mà E9 vẫn PASS; tên thật lọt mà hội đồng không biết | Eval script cho tập tệp đổi; bỏ hai vế khỏi E9 | fixed: AC-10 mới + E10 (--pham-vi, ca đỏ migration và tệp sinh); E9 chỉ còn khớp nghĩa trên đúng inputs; tên nguồn thật vào Known limits |
| P2 | evals | E8 chỉ đo diff chỉ-thêm và một dòng nhãn; nội dung khối Tổ chức không đo; dòng thêm vào khối khác lọt | Khối thiếu _Avoid_ hay chèn dòng vào Danh bạ người mà E8 xanh | Dòng thêm liền một khúc bắt đầu Tổ chức, đủ trường | fixed: AC-8 viết lại; E8 trỏ kiem-khoi-to-chuc.mjs --context với bốn ca đỏ |
| P2 | design | Đích có lọc cùng bảng asset_nodes không phân biệt; RESO so chuỗi con | toa.thuoc_vung đổi sang du_an vẫn xanh; reso Property khớp UniversalPropertySubId | Ca ghim hành vi hoặc đỏ | fixed: RESO so nguyên từ + ca Property (E5); đích có lọc nhận giới hạn, đếm «chỉ kiểm tới bảng», ca ghim hành vi (E4), Known limits, sổ d-12 |

Ghi chú phụ của phản biện: chiều đỏ «thiếu thực thể lõi» buộc lệnh giữ tập 12 id — giải bằng hằng LOI trong kiem.mjs (thêm thực thể ngoài 12 không sửa lệnh), ghi ở thiết kế.
