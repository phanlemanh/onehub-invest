# BT4 test hợp đồng thu hai phía — kế hoạch

Thiết kế: `docs/superpowers/specs/2026-12-25-test-hop-dong-hai-phia-design.md`. Chỉ bắt đầu sau khi Cổng Phạm vi được duyệt.

## Thứ tự

| # | Việc | Làn | Cần trước | Xong khi |
|---|---|---|---|---|
| 1 | Chốt khuôn tệp mẫu và cách gọi `dung.mjs` bằng một tệp mẫu của S10, viết vào lời giao | sản phẩm | Cổng Phạm vi | LL nhận lời giao có tệp ví dụ |
| 2 | Sửa bảng khuôn, lệnh kiểm, `cheTen`; `sua-khai-sai.json`; ghi chú và `DATA-CONTRACT.md` | thu, qua LL | 1 | E9, E11 xanh |
| 3 | `chi-them.mjs` và test | thu, qua LL | 2 | E8 xanh |
| 4 | Script rút mẫu, 21 tệp mẫu, `dung.mjs`, test bộ mẫu | thu, qua LL | 2 | E1 xanh trên commit chưa đẩy; E2 xanh ở máy thu rồi mới đẩy |
| 5 | Test mười hai bộ ghi; xuất hàm ghi S06; sửa `source` S16 và mã tin bộ bù số | thu, qua LL | 4 | E3, E16 xanh |
| 6 | `pipeline/lib/hop-dong-thu/` kèm `vang/`, test phía nạp | sản phẩm | 1 (khuôn), 4 (mẫu thật) | E6 xanh |
| 7 | Job CI `collector`, DB thử cho job pipeline, `suite-neu-doi`, `luat.json`, `ci-bo-qua.json` | sản phẩm | 3, 5, 6 | E14 xanh |
| 8 | Lệnh đo ở `_acceptance/test-hop-dong-hai-phia/rang/` | sản phẩm | 2–6 | E4, E5, E7, E15 xanh |
| 9 | Bốn lượt CI thử trên `ci-probe/**`, ghi `ci-luot.json`, xoá nhánh thử | sản phẩm | 7 | E13 xanh |
| 10 | Đo trên kho thật ở máy thu | sản phẩm | 2, 4 | E2, E10, E12 xanh |

Việc 2, 3 và nửa đầu việc 6 chạy song song được. Bước nạp lộ lỗi ở việc 6 thì `import-*` trả LL, bộ biến đổi S02 sửa ở đây.

## Lời giao cho làn thu

Một lời giao qua LL gồm việc 2–5, hai lần nộp: việc 2 và 3 trước, việc 4 và 5 sau. Phiên zk đã làm BT3 nên quen tệp; LL quyết phiên nào nhận. Lời giao nêu đích danh:

- Bộ mẫu nộp bằng commit trên máy, KHÔNG đẩy, kể cả nhánh `zcode/…` hay `ci-probe/…`. Phiên này chạy phép soát với bản thật (E2) ở máy thu, xanh thì báo LL và mới đẩy. Kho công khai, đẩy rồi là không rút lại được.
- Tệp `.mjs` mới đặt trong thư mục con, không đặt ngay ở `collector/contract/`. Test của BT3 giữ đúng 37 ca.
- Không gọi nguồn thật, không chạy bộ thu thật, không đổi plist.

## Máy và khoá

| Phép đo | Máy | Cần giữ khoá |
|---|---|---|
| E1, E3, E4, E5, E8, E9, E11, E14, E15, E16 | M5 hoặc Mac mini | không, không chạm DB |
| E6, E7 | M5 | xin lượt chấm M5; cụm DB dùng một lần |
| E2, E10, E12 | máy thu | có, đọc sổ nguồn của DB máy thu; khoảng 25 phút tổng |
| E13 | máy có `gh` | không |

## Sau khi gộp

- Không có gì để áp lên DB hay cloud.
- Bộ thu S16 đang tạm dừng nên ô `source` mới chỉ có hiệu lực khi mở lại. Collector cần dựng lại `dist/` để dùng mã mới: một lời giao triển khai cho ZV, không gấp.
- Hồ sơ BT3 và ZC34 đo trên bảng khuôn; lần ghim lại kế tiếp của chúng chạy trên bảng mới. Phép đo AC-2 và AC-3 của BT3 cần soát lại lúc ấy.
- Đường lùi: hoàn lại PR. Bảng khuôn cũ quay về, không dữ liệu nào phải sửa.
