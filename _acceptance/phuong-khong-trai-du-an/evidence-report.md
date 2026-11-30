---
schema_version: 2
feature_slug: phuong-khong-trai-du-an
verdict: BLOCKED
failed_evals: []
reason: "Lệnh pipeline_that (node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that') bị chuyển sang nền sau 600 giây (task b4jv9gwbu, output tại /private/tmp/claude-503/-Users-manhphan-dev-onehub-invest/d0f6bef7-a0a9-4690-8e39-01a94d59b2a5/tasks/b4jv9gwbu.output). Tiến trình node suite-neu-doi vẫn sống (ps thấy 5 tiến trình) và đã chạy khoảng 31 phút tính từ 09:33 UTC, chưa có dòng kết thúc của lệnh. Output file vẫn rỗng vì lệnh pipe qua tail nên chỉ ghi khi xong. Không tìm được long_running khai riêng cho eval pipeline_that của lượt này (18 evals.yaml đều khai 90 phút, còn trần mặc định là 30 phút), nên không xác định được trần đúng. Đã chờ quá 30 phút mặc định. Không chạy lại, không sửa code, không đổi branch. Lệnh chưa có PASS hay FAIL, không kết luận gì về code. Tiến trình còn chạy nền và sẽ bị dừng khi phiên kết thúc. Nếu cần kết quả, khai long_running 90 cho eval pipeline_that trong evals.yaml rồi chạy lại."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 301ebf059391119f0631ad62414d1fca0d08696b
human_signoff:
---

# Evidence Report: phuong-khong-trai-du-an

Round 2. Verdict BLOCKED: E1–E7 xanh, E8 do hội đồng đề xuất PASS chờ người, nhưng lệnh suite pipeline_that chưa ra kết quả trong trần chờ. Lịch sử round cũ ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | judgment | đề xuất PASS, chờ người |

## Evidence

- eval: E1
  run_id: minted-phuong-khong-trai-du-an-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh
  verified_at: 2026-11-30T09:11:26Z
  output: |
    ℹ duration_ms 29405.030708

- eval: E2
  run_id: minted-phuong-khong-trai-du-an-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh
  verified_at: 2026-11-30T09:11:26Z
  output: |
    ℹ duration_ms 29405.030708

- eval: E3
  run_id: minted-phuong-khong-trai-du-an-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh
  verified_at: 2026-11-30T09:11:26Z
  output: |
    ℹ duration_ms 29405.030708

- eval: E4
  run_id: minted-phuong-khong-trai-du-an-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh
  verified_at: 2026-11-30T09:11:26Z
  output: |
    ℹ duration_ms 29405.030708

- eval: E5
  run_id: minted-phuong-khong-trai-du-an-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh
  verified_at: 2026-11-30T09:11:26Z
  output: |
    ℹ duration_ms 29405.030708

- eval: E6
  run_id: minted-phuong-khong-trai-du-an-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh
  verified_at: 2026-11-30T09:11:26Z
  output: |
    ℹ duration_ms 29405.030708

- eval: E7
  run_id: minted-phuong-khong-trai-du-an-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh
  verified_at: 2026-11-30T09:11:26Z
  output: |
    ℹ duration_ms 29405.030708

- eval: E8
  judged_by: judge panel đề xuất (domain-correctness, operational-feasibility, spec-alignment)
  proposal: PASS
  rationale: |
    - domain-correctness: PASS — README.md có đủ năm thứ: lệnh áp (143 rồi 145 kèm 450), sao lưu trước (sao-luu.sh), cách lùi (145-lui rồi 143-lui, ghi đã chạy trên DB thử ở ca PKT-AC-8 và trên bản chép), lệnh kiểm sau. chay-thu.md (lượt 2, chuỗi 143+145) cho trái tỉnh sau = 0, số tin có khu vực và ô Định vị trước/sau đều có (9.708 và 9.605), thời gian phân xử toàn S03 sau là 25.538 ms, không quá 28.338 ms (trước + 25%, tăng 12,7%).
    - operational-feasibility: PASS — README.md ghi đủ năm thứ: lệnh áp 143 rồi 145, sao lưu trước (bước 1), cách lùi đã chạy trên DB thử với kết quả (ca PKT-AC-8 và bước «sau lùi» về 28), và lệnh kiểm sau. chay-thu.md có bảng trước/sau cho trái tỉnh, tin có khu vực (9.708), ô Định vị (9.605) và thời gian phân xử. Trái tỉnh sau 143+145 bằng 0. Thời gian phân xử sau là 25.538 ms, không quá ngưỡng 28.338 ms (trước 22.670 ms cộng 25%, tăng 12,7%).
    - spec-alignment: PASS — README.md ghi đủ năm thứ: lệnh áp 143 rồi 145, sao lưu trước (`sao-luu.sh`, hai bản ra `~/onehub-backups/db/`), cách lùi (đã chạy trên DB thử qua ca PKT-AC-8 và bước «sau lùi» của chay-thu.md) và lệnh kiểm sau. chay-thu.md (lượt 2, chuỗi 143+145) có trái tỉnh 28 → 0, tin có khu vực 9.708 → 9.708, ô Định vị 9.605 → 9.605 và thời gian phân xử toàn S03 22.670 ms → 25.538 ms. 25.538 ≤ 28.338 (trước cộng 25%), tăng 12,7%.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-phuong-khong-trai-du-an-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-30T09:11:26Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-phuong-khong-trai-du-an-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-30T09:11:26Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-phuong-khong-trai-du-an-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-30T09:11:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-phuong-khong-trai-du-an-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-30T09:11:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-phuong-khong-trai-du-an-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-30T09:11:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-phuong-khong-trai-du-an-SUITE-test_that-r2
  trạng thái: BLOCKED, chưa có kết quả. Bị chuyển nền sau 600 giây, chạy khoảng 31 phút (09:33–10:04 UTC) vượt trần mặc định 30 phút, chưa có dòng kết thúc nên không có mã thoát để ghi. Xem reason ở frontmatter.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-phuong-khong-trai-du-an-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-30T09:11:26Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-phuong-khong-trai-du-an-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-30T09:11:26Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet). Ghi chú: baseline của E1–E7 không đo được (n-a), nên không có eval nào được chứng minh là phân biệt hay không phân biệt.

Baseline khong do
- bash _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh: bo qua baseline: tep _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Notes

- Chấm 2 trên máy M5, kit acceptance-gate/feature-loop 2.37.0 (gọi tường minh), workflow `wf_1a1a4a1a-eef`, đỉnh chấm `301ebf059391119f0631ad62414d1fca0d08696b`, carry-anchor `d98c5be12` (vòng 1 BLOCKED: không eval nào mang sang; 4 finding vòng 1 mang sang). Tải lúc mở 2.64; đỉnh 14.13 lúc 10:01:40Z.
- Vòng BLOCKED vì môi trường chấm, không phải vì mã: E1–E7 PASS (lệnh hẹp `probes/test-hang.sh`, thoát 0), E8 hội đồng đề xuất PASS, 7/8 suite thoát 0; suite `pipeline_that` (`cd pipeline && npm run test:that`, dựng DB của lượt bằng pg_dump bản chép `oneinvest`) chưa xong sau khoảng 31 phút và bị dừng (`[killed]`), không có dòng kết quả. Cùng lúc, từ 09:43Z, một lượt chấm khác trên M5 (worktree `cham-pb13`) chạy chính suite `pipeline_that` trên cùng server :5433. Ở vòng 1 suite này thoát 0 trong trần. Suite không có eval trùng lệnh nên không khai `long_running` được trong evals.yaml của hàng.
- Lượt chạy thử ngoài vòng trước khi mở (GS giao): `time bash _acceptance/phuong-khong-trai-du-an/probes/test-hang.sh` tại `301ebf059` → 32/32 ca, 0 bỏ qua, thoát 0, 63 giây; đủ PKT-AC-1..8 mà expected gọi tên. Lượt ở `f06724c76` trước đó thoát 1 (PKT-AC-8 «đột biến lùi rỗng», chuỗi mốc lệch với dòng vá của 143-lui.sql) — đã sửa ở `301ebf059`.
- Kiểm độc lập ca «goc bị dọn khỏi areas» (DB thử `oneinvest_dbv_c2dv5_g1..g3`, đã xoá), 7/7 ĐẠT: xoá G rồi `145-lui.sql` + `143-lui.sql` thật không lỗi, cột = NULL (ghim dương, bổ sung cho assert âm của ca test — finding t4), nhãn gỡ; tệp lùi có đúng một dòng mốc mới; chiều đỏ (dòng cũ gán thẳng goc) vỡ thật `violates foreign key constraint "sale_offers_area_id_fkey"` và lần lùi lỗi không để lại thay đổi; đối chứng goc còn → cột về G.
- Phát hiện của chấm 2 (kiểm độc lập ngoài workflow, GS xếp NGOÀI hợp đồng → hàng riêng, không chặn vòng): **chiều tiến của 143 vẫn vỡ khoá ngoại khi goc của nhãn đã bị dọn khỏi `areas`**. Bản vá vòng 2 chỉ phủ đường lùi (`143-lui.sql`). Tái hiện trên DB thử dựng đủ migration (`oneinvest_dbv_c2dv5_g1`): khu vực P, Q (market), W1 ∈ P, G ∈ Q; tin S03 `T1` cột W1 mang nhãn `{method registry_inherit, tier inferred, nguon du-an-trai-tinh, goc G, v W1, ly_do trai-tinh-du-an}`; `DELETE FROM areas WHERE id = G`; `SELECT resolve_offer_fields(NULL)` (trong giao dịch, ROLLBACK) → `insert or update on table "sale_offer_records" violates foreign key constraint "sale_offers_area_id_fkey"`. Nguyên nhân: trong `resolve_offer_area_trai_tinh`, G không còn trong `areas` thì `trai` = false nhưng dòng vẫn vào `muc` vì `la_nhan`, `cot_moi` = goc đã xoá. Bên viết đã chứng minh trong kho không có đường tự xoá khu vực có admin_code (reassign-areas bước 4/5); việc vá thuộc hàng riêng (migration mới, 143 đã commit).

## Iterations

Round 1: S4 vòng 1 BLOCKED (E1–E7 vượt trần chờ trên M5), đã chuyển sang lệnh hẹp test-hang.sh.
Round 2: E1–E7 xanh trên lệnh hẹp; suite pipeline_that chưa ra kết quả sau khoảng 31 phút nên BLOCKED. Cần khai long_running 90 cho pipeline_that rồi chạy lại.
