# Kế hoạch thi công: HT72 bộ test dài chia phần song song (pipeline-that-chia-phan)

Hồ sơ: `_acceptance/pipeline-that-chia-phan/` (Cổng Phạm vi duyệt 22/12). Thiết kế: `docs/superpowers/specs/2026-12-21-pipeline-that-chia-phan-design.md`.
Làm tuần tự trong phiên chính: các việc chạm chung `pipeline/chay-that.mjs` nên không chia tác tử.

## Việc

1. **`db/db-thu.sh`**: đường `--chay` xuất thêm `DB_THU_DB=<tên DB lượt>` cho lệnh, một dòng. Không đổi gì khác.
2. **`pipeline/chay-that.mjs`** (giữ `--liet`, `--danh-sach`, `--goc`, khuôn lỗi danh sách):
   - `soTho()`: 1 thợ khi vai không phải `may-phat-trien`, hoặc `DATABASE_URL` không trỏ cụm :5433 tới đúng DB `DB_THU_DB`
     dạng `oneinvest_suite_pipeline_that_<pid>`; còn lại tối đa 3 (`CHAY_THAT_SO_THO` chỉ để test, 1–4).
   - Một thợ: đúng lời gọi `node --test --test-concurrency=1 <mẫu> <tệp>` như trước, đầu ra chép qua, rồi đối chiếu tên ca.
   - Nhiều thợ: đơn vị = mỗi ca nặng (chín tên, xếp theo giờ đo) một đơn vị, ca còn lại gộp theo tệp; tên ca nặng không có trong
     danh sách thì thoát 2. Thợ 1 chạy ngay trên DB sẵn có. Thợ phụ mở lần lượt dưới một khoá: đếm DB `pipeline_that` sống
     (trần 4), đĩa máy ảo trừ cỡ một bản phải còn ≥ 25 GB, rồi gọi `db-thu.sh oneinvest_suite_pipeline_that_p<i> --chay node
     chay-that.mjs --giu-db <pid mẹ>`; không mở được thì in một dòng lý do, lượt chạy tiếp với số thợ có.
   - `--giu-db <pid>`: in URL rồi đứng giữ DB, thoát khi mẹ chết hay nhận SIGTERM.
   - `--canh <pid> -- <lệnh>`: chạy đơn vị trong nhóm tiến trình riêng, giết cả nhóm khi mẹ chết.
   - Đầu ra: mỗi đơn vị một khối có tiêu đề, dòng `ℹ …` của đơn vị đổi tiền tố; cuối lượt liệt ca đỏ theo khuôn `✖ <tên> (<ms>)` rồi
     một bộ dòng tổng `ℹ …`. Đỏ khi: mã khác 0, ca không có dòng kết quả, ca tự bỏ qua, đơn vị bị giết.
   - SIGTERM/SIGINT chuyển tới mọi con; hết hàng thì tắt thợ phụ, chờ chúng xoá DB.
3. **Hai tệp test**: trần SLT-DC-7/9 lên 2.700 giây, AC-8 lên 1.350 giây (AC-7). Chỉ số và chú thích.
4. **`scripts/pipeline-that-chia.test.mjs`**: ca E1–E5 trên kho giả và docker giả trong `PATH`.
5. **`_acceptance/pipeline-that-chia-phan/rang/`**: `chay.sh` (cửa vào E1–E9), `moc.json` (commit gốc, commit chốt), `e6.mjs`
   (soát tệp đầu ra lượt M5), `e7-e8.mjs` (diff từ mốc), `e9.sh` (container thật, chạy trên M5).
6. **S4 trên M5**: xin khe, chạy E9 và lượt thật AC-6 (ghi tải máy và giờ từng ca của cả hai khe), ghi `evidence/m5-ba-tho.txt`.

## Kiểm từng bước

- Sau 2: `node --test scripts/pipeline-that.test.mjs scripts/vai-may.test.mjs scripts/pipeline-that-hang-ngay.test.mjs` xanh.
- Sau 4: `bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E1` … `E5` xanh, mỗi chiều đỏ ghim đúng thông điệp.
- Không chạy test chạm DB :5433 trên Mac mini.
