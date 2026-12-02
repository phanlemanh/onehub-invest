# Số chạy thử — áp 146 + 610 + tệp lùi trong một giao dịch lùi trên DB máy thu

Lệnh `node _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs --chay-thu` (E6).

Chờ máy yên 0.0 phút (tải lúc vào 4.6, lúc đo 4.6, ngưỡng 5, trần chờ 30 phút)
Đo lúc 2026-12-02T22:15:57.136Z · tải 1 phút 4.0 · giao dịch ROLLBACK, lock_timeout 5s, statement_timeout 10 phút

## Loại khu × tin đủ bốn vế còn lại (đếm độc lập)

| Nguồn | Loại khu | Tin |
|---|---|---|
| S03 | market | 53 |
| S03 | submarket | 3411 |
| S05 | submarket | 5 |
| S06 | submarket | 157851 |

## Tin đủ lõi theo nguồn

| Nguồn | Luật cũ | Luật 146 | Đếm độc lập (khu cấp phường) |
|---|---|---|---|
| S03 | 3464 | 3411 | 3411 |
| S05 | 5 | 5 | 5 |
| S06 | 157851 | 157851 | 157851 |

Đơn vị về B0: 53 (B0 9766 → 9819; B1 142421 → 142373; B2 18899 → 18894) · tin rơi khỏi đủ lõi: 53

## Thời gian (ms, trung vị ba lần xen kẽ)

| Câu | Thân 056 | Thân 146 | Đổi |
|---|---|---|---|
| 610 | 2153 | 3179 | 47.7% |
| data_level_units | 2028 | 3222 | 58.9% |
| câu đơn vị DO1 | 2094 | 3144 | 50.2% |

Băm định nghĩa trước áp 20f8ee5e8fa5b6ea3ea3b2bf2961bcb2 · sau tệp lùi 20f8ee5e8fa5b6ea3ea3b2bf2961bcb2
Sau ROLLBACK, offer_core_complete trên DB máy thu: provolatile 'i'

KẾT: KHỚP
