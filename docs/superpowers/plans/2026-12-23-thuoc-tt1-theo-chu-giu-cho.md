# HT86 thước TT1 theo kịp chữ giữ chỗ — kế hoạch thi công

**Goal:** Thước «đăng → hiện» đếm đúng tập tin mà cổng Invest cho hiện, và ca DB của thước không còn tự bỏ qua mà không ai thấy.

**Spec:** `docs/superpowers/specs/2026-12-23-thuoc-tt1-theo-chu-giu-cho-design.md` · hợp đồng và phép đo ở
`_acceptance/thuoc-tt1-theo-chu-giu-cho/`.

**Ràng buộc chung:** không đổi `app/`, không migration, không đổi `.github/workflows/ci-test.yml`, không sửa
`pipeline/lib/db-thu-chot.mjs`. Ca DB không bao giờ nối DB `oneinvest`. Đầu ra chỉ có mã nguồn, ngày, số đếm và phút.

| # | Việc | Tệp | Kiểm |
|---|---|---|---|
| 1 | Rút `VISIBLE` thành hàm thuần `rutVisible(goc)`, đọc vế thay của app, mã lạ thì ném lỗi nêu tên | `scripts/thuoc-dang-den-invest-visible.mjs` | `HT86-AC-3` |
| 2 | Câu đo nhận tin có dải; mốc `greatest(dữ kiện đầu, dải đầu tiên)` khi thiếu m² | `pipeline/sql/460_thuoc-do-tre.sql` | `HT86-AC-1`, `HT86-AC-2`, ba bản đột biến |
| 3 | Tệp ca tự dựng DB `oneinvest_suite_tt1_<pid>` ở ba nơi; nơi khác từng ca `skip` có lý do | `scripts/lib/thuoc-dang-den-db-rieng.mjs`, `scripts/thuoc-dang-den-invest.db.test.mjs` | `HT86-AC-5`, `rang/noi-chay.mjs` |
| 4 | Ca canh tệp `scripts/*.test.mjs` tự thoát, đọc cây cú pháp | `scripts/thuoc-dang-den-invest-noi-chay.test.mjs` | `HT86-AC-6` |
| 5 | Phép đo trên DB máy thu so với câu nền tính lại, cùng ảnh chụp | `scripts/thuoc-dang-den-invest-that.mjs` | E7, `--cay-sql-cu`, `--cay-moc-cu` |

Thứ tự: 1 → 2 → 3 (ca đỏ viết cùng đồ thử), 4 độc lập, 5 sau 2. Phần cần DB chạy trên M5; việc 5 chạy trên Mac mini, chỉ đọc, dưới khoá `s4`.
