# Số chạy thử — áp 146 + 610 + tệp lùi trong một giao dịch lùi trên DB máy thu

Lệnh `node _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs --chay-thu` (E6).

Chờ máy yên 0.0 phút (tải lúc vào 2.9, lúc đo 2.9, ngưỡng 5, trần chờ 30 phút)
Đo lúc 2026-12-03T04:15:44.731Z · tải 1 phút 3.9 · giao dịch ROLLBACK, lock_timeout 5s, statement_timeout 10 phút

## Loại khu × tin đủ bốn vế còn lại (đếm độc lập)

| Nguồn | Loại khu | Tin |
|---|---|---|
| S03 | market | 56 |
| S03 | submarket | 3865 |
| S05 | submarket | 5 |
| S06 | submarket | 157851 |

## Tin đủ lõi theo nguồn

| Nguồn | Luật cũ | Luật 146 | Đếm độc lập (khu cấp phường) |
|---|---|---|---|
| S03 | 3921 | 3865 | 3865 |
| S05 | 5 | 5 | 5 |
| S06 | 157851 | 157851 | 157851 |

Đơn vị về B0: 56 (B0 10274 → 10330; B1 142430 → 142379; B2 19347 → 19342) · tin rơi khỏi đủ lõi: 56

## Thời gian (ms, trung vị ba lần xen kẽ)

| Câu | Thân 056 | Thân 146 | Đổi |
|---|---|---|---|
| 610 | 1756 | 2678 | 52.5% |
| data_level_units | 1707 | 2632 | 54.2% |
| câu đơn vị DO1 | 5659 | 7449 | 31.6% |

Băm định nghĩa trước áp 20f8ee5e8fa5b6ea3ea3b2bf2961bcb2 · sau tệp lùi 20f8ee5e8fa5b6ea3ea3b2bf2961bcb2
Sau ROLLBACK, offer_core_complete trên DB máy thu: provolatile 'i'

KẾT: LỆCH — câu đơn vị DO1 chậm 31.6%, +1790 ms (trần 60% và 1500 ms)
