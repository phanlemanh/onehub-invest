# px1-ac10-nhan-tin-trai-tinh — plan

Một task (T2, chỉ test):

1. `pipeline/scripts/nap-dvhc-cu.test.mjs` — `chuaAp084` đọc `goXa` trước khi xoá xã và nhận `truocXoa`; thêm `docTinTraiTinh`,
   `locTapSo` (trần `TRAN_GO_PHAN`); ca chính dùng `locTapSo` và in dòng số gỡ; thêm ca chiều đỏ cấy hai lớp + trần.
   - Files: `pipeline/scripts/nap-dvhc-cu.test.mjs`
   - Verify per-task: `node --check pipeline/scripts/nap-dvhc-cu.test.mjs`; ca cần bản chép thật nên chạy ở S4 dưới s4
     (`bash _acceptance/px1-ac10-nhan-tin-trai-tinh/probes/chay.sh`).
   - Phục vụ: E1, E2, E3, E4. `independent: false`.
