# PB36 đổi tên VNRE Data API — ghi chú chấm S4 vòng 1 (M5 chấm-1, 14/12)

- Sha chấm: f35c141c06c2349885cebd554b8b237c235728b7 (GS đổi từ 657caa86; lượt khởi trên 657caa86 đã dừng trước khi
  sinh kết quả, đã dọn).
- Lượt chấm chạy 12/14 ô (E1–E12) và đủ 9 suite. Hai ô KHÔNG chạy trên M5, theo lời giao của GS:
  - **E13** (đếm khoá họ cũ, AC-5): GS chạy trên Mac mini lúc 03:21 giờ VN 14/12 — probe dem-khoa-cu.mjs exit 0, máy thu
    0 khoá, cloud 0 khoá (số do GS báo, M5 không chứng lại). GS dặn không chạy lại phần cloud.
  - **E14** (lịch sử kho công khai, AC-10): probe lich-su.mjs gọi `tools/sync-public.sh --chay-kho --lan-dau` và một lần chế
    độ đẩy thật trỏ địa chỉ chết; GS dặn không chạy sync-public hay --lan-dau. Ô này chưa có bằng chứng.
- Cách loại: bỏ hai ô khỏi tham số lượt chấm (args-gon), KHÔNG sửa evals.yaml. Vì vậy verdict PASS của evidence-report
  chỉ phủ E1–E12 + suite; E13 và E14 cần bằng chứng riêng trước Cổng Bằng chứng.
- Bốn finding TRONG hợp đồng được xác nhận nhưng lượt chấm vẫn ra PASS (xem review-findings.md): AC-6 probe phạm vi chỉ soát
  dòng thêm; AC-5 «api_usage_daily không tăng» thiếu đối chứng dương; AC-5 câu SQL đếm khoá cũ thiếu đối chứng dương;
  AC-1 rào khuôn khoá thiếu chiều đỏ.
