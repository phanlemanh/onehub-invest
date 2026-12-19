# Kế hoạch — chm-api-sau-insights-410 (HT44)

Một task (đã làm ở commit f5f4364cb):

1. Sửa `app/tests/chuyen-huong-ma-thi-truong.itest.tsx`: ô insights của ma trận 9 ô đo 410 cho mã ngắn, thân mã dài bằng mã ngắn, ra
   khỏi đột biến bỏ-đổi-mã; thêm chiều đỏ bản chép route trả 200. Files: tệp itest. Verify: `tsc --noEmit` app, eslint tệp; chấm
   bằng `config:executors.script.chm_api` ở S4 (nặng — DB chép từ bản gốc, GS xếp lượt). Phục vụ E1, E2. independent: true.
2. Probe phạm vi `_acceptance/chm-api-sau-insights-410/probes/pham-vi.mjs` + khoá `ht44_pham_vi`. Verify: chạy probe (xanh, chiều
   đỏ đỏ). Phục vụ E3. independent: true.
