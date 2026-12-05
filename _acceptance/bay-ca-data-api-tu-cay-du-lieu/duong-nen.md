# HT62 — đường nền (05/12)

Dùng số đo của HT61, không chạy lại (dòng sổ «Đường nền dùng số đo của HT61»). Nhánh thử `ci-probe/ht61-nen` @
`449a847fad325a7b75b1744e57fb5466d4e9ea07` = main `0750adebc` + đúng khung CI của HT61; mã data-api, test, migration không đổi so
với main. Nhánh thử đã xoá sau khi ghi số; commit còn trong lịch sử lượt CI.

| Nơi chạy | Lượt | tests | pass | fail | skipped |
|---|---|---|---|---|---|
| Soát M5 (ci-test-local, docker) | `449a847fa-20261205T142405` | 65 | 58 | 7 | 0 |
| Runner GitHub | run 47493826275 | 65 | 58 | 7 | 0 |

## Bảy ca đỏ trên DB trống — đúng phạm vi HT62

| Tệp | Ca | Thông điệp |
|---|---|---|
| `test/anh-kho-rieng.test.ts` | PB4-AC-1, PB4-AC-2, PB4-AC-3, PB4-AC-4 | «PB4 không có tin để cấy: sale (200, 0 tin)» (cả rent_lt, rent_st); «bảng media không có dòng để cấy cặp lệch» |
| `test/dong-ba-route.test.ts` | DRL-PB6 | «DB thử không có toà nào có căn — ca rỗng nghĩa» |
| `test/listings-tham-so.test.ts` | PB20-AC-1, PB20-AC-2 | «tập rỗng, đối chứng dương hỏng» |

Không có đỏ nào khác trên nền: 58 ca còn lại xanh ở cả hai nơi.
