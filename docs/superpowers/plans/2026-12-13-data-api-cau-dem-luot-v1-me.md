# PB35 câu đếm lượt /v1/me — kế hoạch

Hồ sơ `_acceptance/data-api-cau-dem-luot-v1-me/` (T2, Cổng Phạm vi Mạnh duyệt 13/12). Mã đã viết ở S1, các task dưới ghi lại để
đối chiếu với evals; không task nào chạy song song.

| Task | Tệp | Kiểm | Phục vụ | independent |
|---|---|---|---|---|
| 1. Câu chuẩn ở openapi.ts | data-api/src/contract/openapi.ts | `npm run typecheck` (data-api) | E1, E6 | false |
| 2. Câu chuẩn ở README | data-api/README.md | ca PB28-AC-7 | E2 | false |
| 3. Khẳng định chữ + chiều đỏ trong ca PB28-AC-7 | data-api/test/v1-me.test.ts | `config:executors.test.pb28_me`; phá thử: câu cũ, câu rơi vế, câu đảo | E1, E2 | false |
| 4. Ca hành vi PB35-AC-3 + chiều đỏ, ma trận nối bảng lớp | data-api/test/v1-me.test.ts | `config:executors.test.pb28_me`; phá thử: quota chỉ đếm đường mang lớp, bảng thêm đường none | E3 | false |
| 5. Script soát phạm vi | _acceptance/data-api-cau-dem-luot-v1-me/probes/pham-vi.mjs | chạy với gốc PB28 (xanh), `--tep-them` (đỏ mã 1), gốc chưa PB28 (mã 2) | E6 | false |
| 6. Cắt lại nhánh từ main sau khi PB28 gộp, cherry-pick | — | `config:executors.test.dapi_khoa_toan`, `config:executors.test.data_api`, `config:executors.script.pb35_pham_vi` | E4, E5, E6 | false |
