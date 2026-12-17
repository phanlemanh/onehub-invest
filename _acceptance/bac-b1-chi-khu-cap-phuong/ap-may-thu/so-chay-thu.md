# Số chạy thử — áp 146 + 610 + tệp lùi trong một giao dịch lùi trên DB máy thu

Lệnh `node _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs --chay-thu` (E6).

Máy Mac-mini.local · vai may-thu · DB oneinvest
Đối tượng phụ thuộc hai hàm bậc trên DB này: chi_muc 0, view_ 0, view_vat 0, cot_sinh 0, ham_immutable_goi 0
Chờ máy yên 10.5 phút (tải lúc vào 7.1, lúc đo 4.7, ngưỡng 5, trần chờ 30 phút)
Đo lúc 2026-12-04T17:16:08.431Z · tải 1 phút 6.0 · giao dịch ROLLBACK, lock_timeout 5s, statement_timeout 10 phút

## Loại khu × tin đủ bốn vế còn lại (đếm độc lập)

| Nguồn | Loại khu | Tin |
|---|---|---|
| S03 | market | 71 |
| S03 | submarket | 3575 |
| S05 | submarket | 5 |
| S06 | submarket | 165590 |

## Tin đủ lõi theo nguồn

| Nguồn | Luật cũ | Luật 146 | Đếm độc lập (khu cấp phường) |
|---|---|---|---|
| S03 | 3646 | 3575 | 3575 |
| S05 | 5 | 5 | 5 |
| S06 | 165590 | 165590 | 165590 |

Đơn vị về B0: 71 (B0 10250 → 10321; B1 149663 → 149597; B2 19578 → 19573) · tin rơi khỏi đủ lõi: 71

## Thời gian (ms, trung vị ba lần xen kẽ)

| Câu | Thân 056 | Thân 146 | Đổi |
|---|---|---|---|
| 610 | 2367 | 3557 | 50.3% |
| data_level_units | 2252 | 3439 | 52.7% |
| câu đơn vị DO1 | 7120 | 9344 | 31.2% |

Băm định nghĩa trước áp 20f8ee5e8fa5b6ea3ea3b2bf2961bcb2 · sau tệp lùi 20f8ee5e8fa5b6ea3ea3b2bf2961bcb2
Sau ROLLBACK, offer_core_complete trên DB máy thu: provolatile 'i'

KẾT: KHỚP
