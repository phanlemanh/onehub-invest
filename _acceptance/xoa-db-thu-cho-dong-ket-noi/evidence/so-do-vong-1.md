# Số đo thật của vòng 1

Báo cáo bằng chứng chỉ giữ dòng xuất xứ và mã thoát của E1–E4. Các dòng dưới chép từ đầu ra gốc mà tác tử chấm nhận được trong lượt
`wf_34c20ecd-786`, bản `b0508d36d`, máy M5-3. Chúng trả lời mục «thoát 0 mà chưa đo gì»: ở lượt này mọi phép đều đã chạy.

```
E1  ĐẠT  bản mới: 10 vòng pool đóng trễ, không lỗi rơi ngoài — 0/10 vòng đỏ
    ĐẠT  bản mới: không sót DB, không phải cắt phiên — sót 0 · dòng báo 0
    ĐẠT  chiều đỏ, bản cũ: cùng 10 vòng đều rơi 57P01 — 10/10 vòng đỏ 57P01
    that tre: 3/3 phép đạt
E2  ĐẠT  pool không ai đóng: DB vẫn mất — 5574 ms
    ĐẠT  chờ đủ hạn 5 giây của Postgres, không quá 7 giây — 5574 ms
    ĐẠT  in đúng một dòng, có tên DB và đúng 5 phiên — 1 dòng
    ĐẠT  chiều đỏ, bản cũ: cắt ngay, không chờ — 127 ms
    that quen: 4/4 phép đạt
E3  ĐẠT  phiên đã đóng hết: trung vị 15 lần xoá hơn bản cũ không quá 100 ms — hơn 1.2 ms (mới 17, cũ 15)
    ĐẠT  chiều đỏ: bản chờ cố định 300 ms thì vượt 100 ms — hơn 303.9 ms
    that nhanh: 2/2 phép đạt
E4  ĐẠT thuoc-tinh-can-giu-cho 2 0 · thuoc-tinh-can-rut 1 0 · thuoc-tinh-can 11 0 · danh-ba-ops-dot1 7 0, khớp mốc, cắt phiên 0
    ĐẠT không sót DB thử
E6  4 ca xanh, 0 đỏ
```

Bộ hồi quy: `agent` 589 đạt, 0 đỏ, 1 bỏ qua · `pipeline_a` 1462 đạt, 0 đỏ, 21 bỏ qua · `pipeline_b` 1427 đạt, 0 đỏ, 2 bỏ qua · `app`
0 lỗi, 8 cảnh báo lint ở tệp nhánh không chạm · `app_ui` mã 0 (đầu ra giữ lại chỉ còn phần cuối, 4 đạt) · phép thời gian DC-AC-1 đạt.

Ba bộ mã 0 vì được bỏ qua, không phải vì đã chạy: `pipeline_that`, `ui_lint_rules`, `portal_static` (nhánh không đổi vùng của chúng).
