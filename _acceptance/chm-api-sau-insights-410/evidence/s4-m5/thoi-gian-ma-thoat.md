# HT44 — giờ, mã thoát từng lệnh (M5, phiên M5.MSA)

Giờ lấy từ dòng `# sha … bắt đầu …` của từng log và từ tệp `ket` của lượt, không đặt tay. Chạy trên M5 bằng worktree tách
riêng, cây sạch, đúng sha ghi ở cột sha. DB nguồn: DB `oneinvest` của M5 (064 đã áp, 0 mã dài).

## Lượt tính (vòng 2)

| Lệnh | Eval | sha | Bắt đầu (UTC) | Thoát | Giây | Tải lúc bắt đầu | Số |
|---|---|---|---|---|---|---|---|
| chm_api (CHM_GOC_MOI=1) | E1, E2, E4 | cac6bc40c | 2026-12-04T13:56:19Z | 0 | 135 | 6.24 | truoc 2/2, sau 2/2 ca xanh; «dựng lại trước 064 … gỡ dòng con: areas.parent_id 3027»; chiều đỏ HT44 gọi phép đo ô |
| ht44_pham_vi | E3 | cac6bc40c | 2026-12-04T13:59:35Z | 0 | 0 | 8.85 | 15 tệp đổi, đều trong ranh giới; hai chiều đỏ bắt (tệp hồ sơ đã ký, dòng lạ trong config.yaml) |
| probes/ghim-lech.sh (thêm cho AC-4) | E4 | 9a0fab01f | 2026-12-04T14:01:52Z | 0 | 2 | 25.00 | ba ca lệch (mã không có, tiền tố lệch tên, mã trùng) dừng mã 2 gọi tên; đối chứng xanh `ma` thoát 0 |
| suite app (tsc + lint) | — | cac6bc40c | 2026-12-04T13:59:36Z | 0 | 15 | 8.85 | lint 0 lỗi, 5 cảnh báo |
| suite ui_lint_rules | — | cac6bc40c | 2026-12-04T13:59:52Z | 0 | 0 | 8.73 | 165 ca, đỏ 0 |
| suite portal_static | — | cac6bc40c | 2026-12-04T13:59:53Z | 0 | 1 | 8.73 | portal-compliance: ĐẠT |
| suite agent | — | 146ea9624 | 2026-12-04T12:39:24Z | 0 | 286 | 3.54 | 432 ca, đỏ 0, bỏ qua 1 |
| suite app_ui | — | 146ea9624 | 2026-12-04T12:44:30Z | 0 | 635 | 3.53 | 1406 ca, đỏ 0, bỏ qua 14 |
| suite pipeline_a | — | 146ea9624 | 2026-12-04T13:10:04Z | 0 | 380 | 6.67 | 495 ca, đỏ 0, bỏ qua 21 |
| suite pipeline_b | — | 146ea9624 | 2026-12-04T13:36:06Z | 0 | 131 | 3.84 | 962 ca, đỏ 0, bỏ qua 2 |
| suite pipeline_that | — | 146ea9624 | 2026-12-04T13:25:00Z | 0 | 0 | 3.43 | KHÔNG CHẠY — suite-neu-doi bỏ qua (không tệp nào trong vùng đổi). Không tính xanh. |

Từ 146ea9624 tới cac6bc40c chỉ đổi `app/tests/chuyen-huong-ma-thi-truong.itest.tsx`,
`scripts/chuyen-huong-ma-thi-truong/acceptance.mjs`, thước `_acceptance/chm-api-sau-insights-410/probes/pham-vi.mjs` và
sổ quyết định (9a0fab01f chỉ thêm `probes/ghim-lech.sh` dưới `_acceptance/`). Năm lệnh đọc các tệp đó (chm_api, ht44_pham_vi, app, ui_lint_rules, portal_static) chạy lại ở cac6bc40c;
agent, app_ui (`tests/*.test.tsx`), pipeline_a, pipeline_b không đọc chúng nên giữ số ở 146ea9624.

## Lượt không tính

| Lượt | sha | Kết cục | Vì sao không tính |
|---|---|---|---|
| 12:39–13:25Z | 146ea9624 | chm_api thoát 1 «Connection terminated unexpectedly»; pipeline_b thoát 1 «cụm thử không sẵn sàng sau 150s» | Hạ tầng: đĩa máy ảo Docker M5 đầy, Postgres sập 13:21:15Z (GS xác nhận). Không tính vòng. Ba suite agent, app_ui, pipeline_a (xong 13:16:24Z, trước lúc sập) và lượt bỏ qua pipeline_that của cùng lượt vẫn dùng ở bảng trên. |
| 13:34:22Z | 146ea9624 | chm_api thoát 1: ma trận 9 ô xanh, ca «mã không đích» đỏ `insights mã không đích khác gốc hàng (HTTP) 410 ≠ 200` | Lỗi thật của hàng → vòng 1 REJECT, sửa ở 3215e594a (log: `chm_api-vong1-do.log`). |
| 13:39:03Z | 3215e594a | chm_api thoát 0, E3 và app thoát 0 | Log không in dòng ô insights 410 và dòng chiều đỏ HT44 (bộ lọc in của script nuốt), bản gốc dùng lại nên không in dòng dựng lại → sửa bộ lọc ở 804e962de, chạy lại có CHM_GOC_MOI=1. |
| 13:40:44Z–13:44:32Z | 804e962de | chm_api, E3, app, ui_lint_rules, portal_static thoát 0 | Soát mã ngữ cảnh mới sau lượt này tìm năm lỗi trong hợp đồng (`review-findings.md`), sửa ở cac6bc40c → chạy lại cả năm lệnh. |
| 14:01:40Z | 73dd4c6a2 | ghim-lech thoát 1: ba ca lệch đạt, đối chứng xanh đỏ `ERR_MODULE_NOT_FOUND …/data-api/src/lib/ma-thi-truong.ts` | Lỗi của thăm dò: cây tạm thiếu symlink `data-api/`; sửa ở 9a0fab01f. |
| 13:53:04Z | cac6bc40c | không chạy xong | Colima M5 tắt 13:53:02–13:54:03Z để nâng đĩa lên 300 GB (GS báo); dừng tay theo lệnh GS, không tính. |

Lượt tính ở cac6bc40c chạy song song với bốn suite của VH1b trên cùng M5 (tải lúc bắt đầu chm_api 6.24, đĩa trống 207 GB).
DB thử của lượt (`oneinvest_n1_chm_goc`, hai DB trạng thái) đã xoá khi xong.
