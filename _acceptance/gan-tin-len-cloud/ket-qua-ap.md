# Kết quả áp — VT1 gan-tin-len-cloud (02/12)

Chạy theo `ap.md`, từ checkout chính ở `main` `eede2d776` (PR #651 gộp), phiên P2. Lời riêng của Mạnh: «Cho lời DDL cloud VT1» và
«VT1: đồng ý tách khỏi GT9; cho cả (a) và (b).» (sổ quyết định dòng 18, 19). Không bước nào dừng; không lệch quá ngưỡng.

## Trình tự

| Bước | Giờ (VN) | Kết quả |
|---|---|---|
| Kéo main | sau 15:13 | Không còn job thu (chờ `chotot-daily.sh`, `zalo-import-daily.sh` xong). Ba commit kéo về không đổi script shell nào. |
| 1a. 148 lên máy thu | — | `CREATE VIEW` × 2. `pg_dump` trước áp rỗng (hai view chưa có), đúng dự kiến. |
| Lượt khô `--kho-doi-chieu` | — | Khớp: payload = đếm thẳng; 0 mồ côi; 0 tên nguồn; pha đọc + che + soát 24,3 s (trần 30 s). |
| Chụp cloud trước áp (trước kéo main) | — | 47 bảng `public`, chưa có hai bảng mới; `sync_swap` 72 dòng quyền, 0 trên hai bảng mới. |
| 1b. DDL cloud | — | «đã áp». |
| 1c. GRANT `sync_swap` (ngay sau 1b) | — | «đã cấp»; `role_table_grants` đúng 6 dòng (SELECT, INSERT, DELETE × 2 bảng, không UPDATE); anon, authenticated 0 quyền. |
| 1d. Lượt sync kế | 15:48 → 16:09 | run `20261202084803-2c3e11`, code mới, tổng 1.275,7 s, leak gate PASS. |

## Số thật cạnh số chạy thử

| Ô | Chạy thử (01/12) | Lượt khô (02/12) | Lượt sync (02/12) | Lệch so chạy thử |
|---|---:|---:|---:|---:|
| Dòng `offer_registry_link` | 25.459 | 26.010 | 26.023 | +2,2 % |
| Dòng `registry_buildings` | 937 | 937 | 937 | 0 % |
| Mồ côi UPI / nút | 0 / 0 | 0 / 0 | 0 / 0 (hai phía) | — |

Lệch +2,2 % là tin mới trượt vào trong một ngày, dưới ngưỡng dừng 5 % của `ap.md`.

## Lệnh kiểm sau

`node pipeline/scripts/do-gan-tin-cloud.mjs --hai-phia` — khớp:

| Mức (cộng dồn) | Máy thu | Cloud |
|---|---:|---:|
| Dự án | 26.032 | 26.023 |
| Phân khu | 1.714 | 1.714 |
| Toà | 3.684 | 3.679 |
| Trục | 668 | 668 |
| Căn | 66 | 66 |
| Xung đột (cờ) | 53 | 53 |

Tin sống máy thu 172.002, cloud 171.989 — dung sai 13 (tin trượt giữa giờ lượt sync đọc và giờ đo); năm bảng cấm vắng hay 0 dòng.

`node pipeline/sync-cloud.mjs --kiem-anon` — sạch: anon, authenticated không đọc được quan hệ nào trong `public` (chừa ba bảng
PostGIS).
