---
slug: bat-doi-gia-cung-can
at: 2026-12-22T19:29:23Z
verdict: findings
p0: 3
p1: 7
p2: 0
claims_input: ok
---

# Phản biện context sạch — GT17 bật đổi giá cùng căn

Một tác tử mới, chỉ đọc thiết kế, hợp đồng, evals, sổ quyết định và tệp bài học từ hồ sơ trước.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | «Đã ký ở cây đang chạy» không nói chữ ký cổng nào, và không kiểm cây mà lượt nạp theo lịch chạy | Bật từ worktree khi chưa gộp; lượt nạp vẫn chạy mã PR 842, 228 tin sai giá/m² | Ca thoát 3 cho từng ô | Sửa: AC-7 đòi signed-off, và ở DB oneinvest đòi checkout chính, mã trong origin/main; E7, E8 thêm ô |
| P0 | design | Trả khoá cho dòng trigger 059 rồi xoá khi tắt | Dòng quan sát gốc mất, không dựng lại được | Cấy dòng 059, bật rồi tắt, dòng phải còn nguyên | Không xảy ra: trigger ghi giờ nạp, bộ đối soát đòi trùng cả giờ đăng bài. Vẫn thêm ca cấy vào AC-4, E4 và nói rõ ở thiết kế |
| P0 | contract | Đường lùi chặng một và ca tắt hai tầng khi đổi giá còn bật không có phép đo | Lùi mà tin không về như cũ, không ai biết | So theo tập bài với lúc chưa bật | Sửa: AC-9, E11 đo ba đường lùi. Đo thử thấy giá, giá/m², diện tích về đúng; vài tin khác phường, số phòng ngủ — khai ở Out of scope |
| P1 | contract | Chưa đo lượt nạp ngay sau khi gộp, lúc chưa có 176 | Lượt nạp theo lịch đổ hay đổi số trước lời áp | Mã mới so mã cũ, 0 khác | Sửa: AC-9, E11 đo trạng thái ấy trước tiên |
| P1 | design | Chặn trigger 059 khi tắt: một lượt hay mọi lượt | Lần đổi giá thật mất dòng lịch sử | Ca đổi giá khi tắt | Chỉ lượt có vết để dọn; phần còn mất của đúng lượt ấy khai ở Out of scope |
| P1 | contract | AC-1 và AC-2 chồng nhau ở tin 1 m² | Hai tin thật thoả tiêu chí này thì trượt tiêu chí kia | Hai ô riêng | Sửa: trần áp lên số cuối cùng; E2 tách ô có và không có số bài ghi |
| P1 | contract | Số tin AC-5 tách ra chưa đếm, không rõ nằm trong 329 cặp hay không | Người ký trả lời Hỏi-2 mà không biết số căn còn hai dòng | Cặp gộp, cặp tách, cặp còn sót | Sửa: lượt nạp in số tin; E9 in ba số; số ghi vào Hỏi-2 |
| P1 | evals | So số dòng thay vì so tập dòng; chiều đỏ E3 có thể đỏ vì lỗi nhập mã | Khoá gắn nhầm bài mà vẫn xanh | So tập dòng hai chiều | Sửa: E1, E4, E6, E11 so tập dòng; E3 đỏ bằng trọn cây cũ |
| P1 | evals | Lệnh bật đòi GT17 đã ký, mà GT17 chỉ ký sau khi E9, E11 xanh | Không chấm được, hoặc lách bằng dòng gõ tay | Hồ sơ dựng trong cây riêng | Sửa: E9, E11 ghi rõ như E8, đòi dòng công tắc do lệnh ghi |
| P1 | contract | «Lệch thì dừng» không có ngưỡng; lượt đẩy cloud có thể mang số chưa kiểm lên cổng | Dừng oan, hoặc cổng giữ số sai sau khi đã lùi | Bất biến và số trôi tách riêng | Sửa: hai loại số, ngưỡng 2%; hồ sơ áp phải có bước giữ lượt đẩy cloud |

## Lượt hai: AC-10 (23/12)

Một tác tử mới, chỉ đọc hợp đồng, evals, thiết kế và bản mã thử của AC-10.

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | mã thử | Khoá theo mã nhãn gộp hai bộ ảnh chung một tệp | Hai căn chung ảnh logo thành một tin, mất diện tích một căn | Ô trùng một phần, lồng nhau | Sửa: khoá theo trọn tập băm cộng nhãn; E12 thêm ô |
| P1 | evals | E13 đếm bằng chính khoá gom | Cùng ảnh ra hai tin mà vẫn báo 0 | Đếm theo tập băm tệp | Sửa: E13 đếm độc lập, in số bộ còn hai tin |
| P1 | evals | E1 đòi tập bài bằng nhau trên mọi tin, trái AC-1 | E1 đỏ đúng chữ | So riêng tin có chữ | Sửa E1 |
| P1 | mã thử | Hai đột biến của `ham-gom.sh` (GT5) hết bắt được | Thước GT5 báo lệch mã | Chạy lại `ham-gom.sh` | Sửa mã để dòng khoá cũ còn nguyên; thêm E14; đã xanh 11 đột biến |
| P1 | contract | Bảng «Số đổi trên màn» là số trước AC-10 | Người ký đọc 30.091 | Đo lại bằng mã có AC-10 | Đã đo lại trọn hai chặng: 16.451 → 20.432 → 20.216 |
| P2 | GT9 | Mã nhãn nhỏ nhất so theo chuỗi | Nhãn đại diện đổi khi mã thêm chữ số | Ca 999 và 1000 | Không sửa ở đây: GT9 đã ghi là giới hạn; `offer_id` thừa kế theo bài nên không đổi |
