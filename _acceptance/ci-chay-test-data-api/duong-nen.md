# HT61 — đường nền (05/12)

Nhánh thử `ci-probe/ht61-nen` @ `449a847fad325a7b75b1744e57fb5466d4e9ea07` = main `0750adebc` + đúng khung CI của hàng (script
`test` của data-api, job `data-api` có service PostGIS `oneinvest_suite_dapi`, `ci-db-init`, bước test, timeout 25; khoá
`data-api: []` trong `scripts/ci-bo-qua.json`). Mã data-api, test, migration không đổi so với main.

## Kết quả

| Nơi chạy | Lượt | Thời lượng job data-api | tests | pass | fail | skipped |
|---|---|---|---|---|---|---|
| Soát M5 (ci-test-local, docker) | `449a847fa-20261205T142405` | 162 s | 65 | 58 | 7 | 0 |
| Runner GitHub | run 47493826275 | 2′21″ (07:23:46Z → 07:26:07Z) | 65 | 58 | 7 | 0 |

Cùng lượt runner, các job khác: pipeline 18′53″ · app 7′57″ · scripts 7′43″ · agent 4′10″. Job data-api **không vượt** ngưỡng 11,5′.

Số ca thật hôm nay là **65** (đếm `ℹ tests`), không phải 49 (số đếm cũ trong bảng lối S1).

## Bảy ca đỏ sẵn trên nền — cùng một gốc

DB của job dựng trống từ migration; bảy ca này dựa vào dòng dữ liệu có sẵn trong DB thử (db-thu.sh chép DB máy thu), không tự cấy
đủ dòng. Lỗi không do khung CI.

| Tệp | Ca | Thông điệp |
|---|---|---|
| `test/anh-kho-rieng.test.ts` | PB4-AC-1, PB4-AC-2, PB4-AC-3, PB4-AC-4 | «PB4 không có tin để cấy: sale (200, 0 tin)» (cả rent_lt, rent_st); «bảng media không có dòng để cấy cặp lệch» |
| `test/dong-ba-route.test.ts` | DRL-PB6 | «DB thử không có toà nào có căn — ca rỗng nghĩa» |
| `test/listings-tham-so.test.ts` | PB20-AC-1, PB20-AC-2 | «tập rỗng, đối chứng dương hỏng» |

Không ca nào của bảy ca này được đưa lặng lẽ vào `ci-bo-qua.json`; hướng xử lý chờ GS phán.
