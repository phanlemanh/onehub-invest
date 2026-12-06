# Kế hoạch: cg7-dot-bien-ngoai-src (CG7b)

Hồ sơ: `_acceptance/cg7-dot-bien-ngoai-src/`. Một task, tuần tự.

## Task 1 — bản đột biến ra ngoài app/src

- Files: `app/tests/can-gia-tot-invest.test.tsx`, `.gitignore`, `_acceptance/cg7-dot-bien-ngoai-src/probes/khong-ghi-src.mjs`,
  `_acceptance/config.yaml` (khoá `executors.script.cg7b_khong_ghi_src`).
- Việc: hàm `banSao` ghi bản sao vào `app/tests/_cg7-mut/`, viết lại import tương đối thành đường tuyệt đối về tệp gốc; hai chỗ ghi
  cũ (vùng + lib, và ca AC-7) đi qua hàm này; `.gitignore` thêm `app/tests/_cg7-mut/`.
- Verify per-task: `node _acceptance/cg7-dot-bien-ngoai-src/probes/khong-ghi-src.mjs` (gồm lượt phá thử: bản d8cd6079d phải bị
  bắt) và `cd app && bash ../db/db-thu.sh oneinvest_suite_cg7b --chay node --import tsx --test tests/can-gia-tot-invest.test.tsx`.
- Phục vụ E1, E2, E3. `independent: false`.
