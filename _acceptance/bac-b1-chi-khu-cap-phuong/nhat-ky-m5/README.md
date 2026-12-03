# DA14b E6/E7 chạy lẻ trên M5 (M5.CG7, 03/12)

Sha chấm: d7f9b6a640e149bf07fed2331d52e68883c9c2e9. DB là bản chép máy thu `oneinvest_may_thu` (chụp 02/12 12:41Z). Chạy lẻ: không Workflow, không run-log, không tác tử. Số M5 không thay số Mac mini.

Trước khi chạy đã kiểm: `offer_core_complete` và `offer_data_level` vẫn `provolatile 'i'`, thân hàm chưa có `submarket` (bản chép chưa có 146), và không phiên nào khác nối vào `oneinvest_may_thu`.

- **E6:** `DATABASE_URL=…/oneinvest_may_thu node _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs --chay-thu`. Một giao dịch, ROLLBACK. 04:14:33Z → 04:15:44Z (71 giây), tải lúc đo 3,9. **Exit 1 (LỆCH):** câu đơn vị DO1 chậm 31,6%, +1.790 ms, vượt trần 1.500 ms (trần 60% chưa vượt). Phần đếm khớp: S03 3.921 → 3.865 tin đủ lõi, bằng đếm độc lập; S05 5 và S06 157.851 không đổi; 56 đơn vị về B0. Băm định nghĩa sau tệp lùi = trước (20f8ee5e…), sau ROLLBACK hàm vẫn 'i'. Bảng đủ: `e6-so-chay-thu-m5.md`.
- **E7:** khác lệnh gốc — `ba-ben.sh` chép DB qua `db-thu.sh` từ `oneinvest` của M5, mà DB đó không phải bản chép máy thu. Nên chạy `ba-ben.mjs` với `DATABASE_URL=…/oneinvest_suite_b1_bb_m5`, DB tạm `CREATE DATABASE … TEMPLATE oneinvest_may_thu`, xoá ngay sau đó. 04:15:44Z → 04:16:02Z. **Exit 0:** 172.051 tin so, lệch 0; đối chứng thân 056 lệch 56.
