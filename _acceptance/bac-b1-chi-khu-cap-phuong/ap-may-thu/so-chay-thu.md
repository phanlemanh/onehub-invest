# Số chạy thử — áp 146 + 610 + tệp lùi trong một giao dịch lùi trên DB máy thu

Lệnh `node _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs --chay-thu` (E6).

Đo lúc 2026-12-01T12:09:03.636Z · tải 1 phút 7.3 · giao dịch ROLLBACK, lock_timeout 5s, statement_timeout 10 phút

## Loại khu × tin đủ bốn vế còn lại (đếm độc lập)

| Nguồn | Loại khu | Tin |
|---|---|---|
| S03 | market | 56 |
| S03 | submarket | 3752 |
| S05 | submarket | 5 |
| S06 | submarket | 154739 |

## Tin đủ lõi theo nguồn

| Nguồn | Luật cũ | Luật 146 | Đếm độc lập (khu cấp phường) |
|---|---|---|---|
| S03 | 3808 | 3752 | 3752 |
| S05 | 5 | 5 | 5 |
| S06 | 154739 | 154739 | 154739 |

Đơn vị về B0: 56 (B0 9995 → 10051; B1 139547 → 139496; B2 19005 → 19000) · tin rơi khỏi đủ lõi: 56

## Thời gian (ms, trung vị ba lần xen kẽ)

| Câu | Thân 056 | Thân 146 | Đổi |
|---|---|---|---|
| 610 | 2346 | 3563 | 51.9% |
| data_level_units | 2350 | 3513 | 49.5% |
| câu đơn vị DO1 | 2343 | 3447 | 47.1% |

Băm định nghĩa trước áp 20f8ee5e8fa5b6ea3ea3b2bf2961bcb2 · sau tệp lùi 20f8ee5e8fa5b6ea3ea3b2bf2961bcb2
Sau ROLLBACK, offer_core_complete trên DB máy thu: provolatile 'i'

KẾT: LỆCH — 610 chậm 51.9% (> 20%) · data_level_units chậm 49.5% (> 20%) · câu đơn vị DO1 chậm 47.1% (> 20%)
