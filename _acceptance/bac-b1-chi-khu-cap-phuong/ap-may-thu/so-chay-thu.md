# Số chạy thử — áp 146 + 610 + tệp lùi trong một giao dịch lùi trên DB máy thu

Lệnh `node _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs --chay-thu` (E6).

Đo lúc 2026-12-02T16:26:39.837Z · tải 1 phút 3.3 · giao dịch ROLLBACK, lock_timeout 5s, statement_timeout 10 phút

## Loại khu × tin đủ bốn vế còn lại (đếm độc lập)

| Nguồn | Loại khu | Tin |
|---|---|---|
| S03 | market | 57 |
| S03 | submarket | 3875 |
| S05 | submarket | 5 |
| S06 | submarket | 157851 |

## Tin đủ lõi theo nguồn

| Nguồn | Luật cũ | Luật 146 | Đếm độc lập (khu cấp phường) |
|---|---|---|---|
| S03 | 3932 | 3875 | 3875 |
| S05 | 5 | 5 | 5 |
| S06 | 157851 | 157851 | 157851 |

Đơn vị về B0: 57 (B0 10286 → 10343; B1 142431 → 142379; B2 19357 → 19352) · tin rơi khỏi đủ lõi: 57

## Thời gian (ms, trung vị ba lần xen kẽ)

| Câu | Thân 056 | Thân 146 | Đổi |
|---|---|---|---|
| 610 | 2274 | 3421 | 50.4% |
| data_level_units | 2236 | 3333 | 49.1% |
| câu đơn vị DO1 | 2237 | 3348 | 49.7% |

Băm định nghĩa trước áp 20f8ee5e8fa5b6ea3ea3b2bf2961bcb2 · sau tệp lùi 20f8ee5e8fa5b6ea3ea3b2bf2961bcb2
Sau ROLLBACK, offer_core_complete trên DB máy thu: provolatile 'i'

KẾT: KHỚP
