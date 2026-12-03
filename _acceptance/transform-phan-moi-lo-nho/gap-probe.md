---
slug: transform-phan-moi-lo-nho
at: 2026-12-03T14:42:03Z
verdict: findings
p0: 0
p1: 5
p2: 1
---

## Findings

Vòng 2 soát lối A, chỉ phần đổi. Vòng 1 (lối B: 1 P0, 7 P1) ở commit c6ecaaa62; lối B đã bỏ nên P0 và bốn P1 hết, ba P1 còn lại đổi dạng thành các dòng dưới.

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | AC-3, AC-4 | Không phân biệt lô «xong» với «bị bận» | Lô lưu mốc dù transform bị bỏ, bài chờ tới lượt 15 phút | Mã thoát riêng; ca bận và từng bước hỏng giữ mốc cũ | fixed: AC-3 (e), (f) |
| P1 | AC-4, design §4 | Khoá không bao bước phường và ảnh; lượt nhanh bỏ transform vẫn chạy bước sau | Bước phường chạy chồng lô, tăng sổ 8 lượt | Một khoá bọc cả ba bước; ca chồng thật | fixed: AC-4, design §4 |
| P1 | AC-7 | Mô phỏng chưa đối chiếu thực tế | Lịch cũ luôn đỏ nên không chứng minh mô hình | Lịch cũ phải ra gần 19 và 32 phút ±20% | fixed: AC-7; đo transform lúc đang nạp còn để sau áp |
| P1 | contract, design | Giờ s4 bị giữ chưa đo; tệp hỏng coi là trống | Lượt chấm dài làm p90 vượt, gỡ nhầm dịch vụ; hay chạy chồng lượt chấm | Tách phần không bị s4 chặn; tệp hỏng thì nhường | fixed: AC-1, AC-6, Notes; tỉ lệ không đo được |
| P1 | AC-3, AC-8 | Đếm thay đổi gồm ghi lại, S05; lỗi lặp ăn hết trần rồi im | Chạy thừa; im tới 00:00 | Lỗi 3 lần liền thì giãn nhịp và báo lỗi | fixed: AC-8; chạy thừa chấp nhận, sổ đếm |
| P2 | AC-6 | «Không ngắn hơn thật» sai khi bài bị sửa | Số chờ ngắn hay âm | Loại bài sửa, đếm riêng | fixed: AC-6 |
