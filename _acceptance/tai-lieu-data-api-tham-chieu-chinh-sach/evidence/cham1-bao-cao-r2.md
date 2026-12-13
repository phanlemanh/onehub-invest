# Báo cáo M5 chấm-1 → U1, GS — PB30 vòng 2 (gửi qua SendMessage 2026-12-13, công cụ báo «delivery: unconfirmed»)

PB30 tài liệu tham chiếu chính sách, S4 vòng 2 tại 654974124f88543298971f98b39899eb40c561e3 = **BLOCKED** (suite agent quá trần
30′, chưa có mã thoát — không phải đỏ).

**Eval:** E1–E13 xanh (E1–E8, E10 test docs-tham-chieu; E9 ui-check; E11 script; E12 toàn bộ test data-api; E13 phạm vi).
E14 hội đồng đề xuất FAIL, người chốt ở Cổng 2: tham-chieu.ts:75 viết X-Contact-Limit «có ở mọi lời gọi tin rao của khoá»,
nhưng chỉ ganLienHe (lien-he.ts:102) đặt đầu — lối trả rỗng sớm (listings.ts:309, 311, 324), 404 (:369), nhánh 400 (:262–276)
không có đầu này; kèm chỗ nói quá về nhóm 503 không đếm.

**Suite:** app, app_ui, pipeline_a, pipeline_b, pipeline_that, ui_lint_rules, portal_static, dc1 xanh; agent BLOCKED.

**E11 sau sửa** (chạy tay bằng đúng executor, thoát 0): «tự kiểm đầu ra lớn: 614408 byte đọc trọn», «chiều đỏ: tệp cụt bị bắt»,
«quét 9 trang + /openapi.json», «ĐẠT tên nguồn: 0/41 tên»; 0 tên nguồn trong đầu ra.

**Sáu điểm GS dặn** (chi tiết ở cham1-soat-tay.md): (1) E11 xanh, tệp tạm ngoài kho, git sạch, nhưng mỗi lượt sót một thư mục
`docs-ten-nguon-*` ở tmpdir (process.exit trong try bỏ finally); (2) 19 mã grep độc lập = 19 dòng trang, chiều đỏ MERGED đỏ thật;
(3) bốn dòng việc nên làm khớp route; (4) X-Contact-Remaining khớp lien-he.ts:73–103; (5) câu đếm: «503 kể cả USAGE_UNAVAILABLE»
đọc thành mọi 503 không đếm, nhưng 503 do route phát sau bước hạn mức vẫn đếm; (6) đổi chữ E3, E4, E6, E11 đều chặt hơn, sổ đủ
ba dòng revisit d-20261212T230013Z-21, d-20261213T000341Z-22, d-20261213T000341Z-23.

**Trong hợp đồng:** 1 mục — câu 503 không đếm (AC-11, vừa).
**Ngoài hợp đồng (3, thấp):** (1) thư mục tạm không dọn khi lỗi — đề xuất wont-fix; (2) bộ soát «cụm hứa» trang Điều khoản không
có chiều đỏ — known-limits; (3) năm đầu hạn mức lấy từ hằng của chính mô-đun đang kiểm — known-limits.

**Nguồn giờ/người chấm:** verified_at 2026-12-13T00:04:50Z (generated_at của args s4-args), verified_by «fresh-context
verification subagent» (frontmatter evidence-report.md), Workflow wf_ddd35740-805 trên M5.
