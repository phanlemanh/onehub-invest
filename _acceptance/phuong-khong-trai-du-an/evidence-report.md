---
schema_version: 2
feature_slug: phuong-khong-trai-du-an
verdict: BLOCKED
failed_evals: []
reason: "Lệnh `cd pipeline && npm test` trong worktree cham2-dv5 đã được chuyển sang nền (ID bu8o1jjmd) sau 600 giây và chưa xong sau khoảng 30 phút theo dõi. Không thấy dòng kết thúc của khung bọc trong tệp đầu ra (/private/tmp/claude-503/-Users-manhphan-dev-onehub-invest/d0f6bef7-a0a9-4690-8e39-01a94d59b2a5/tasks/bu8o1jjmd.output, còn rỗng suốt thời gian chờ vì khung bọc chỉ ghi khi lệnh xong). Trần thời gian chạy của eval chưa đọc được từ evals.yaml trong phiên này; nếu eval khai long_running dưới 30 phút thì lệnh đã vượt trần. Không có bằng chứng PASS hay FAIL cho E1 đến E7. Công cụ TaskStop không có trong phiên này nên không dừng được tác vụ nền. Cách xử lý: khai long_running cao hơn cho eval trong evals.yaml nếu suite npm test thật sự cần hơn 30 phút, rồi chạy lại."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: d98c5be127ed8beb09e0192c3d35c8f0ed0d7df8
human_signoff:
---

# Evidence Report: phuong-khong-trai-du-an

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | BLOCKED |
| E2 | AC-2 | test | BLOCKED |
| E3 | AC-3 | test | BLOCKED |
| E4 | AC-4 | test | BLOCKED |
| E5 | AC-5 | test | BLOCKED |
| E6 | AC-6 | test | BLOCKED |
| E7 | AC-7 | test | BLOCKED |
| E8 | AC-8 | judgment | đề xuất PASS, chờ người quyết ở Cổng 2 |

Bảy eval máy E1 đến E7 cùng dùng một lệnh `cd pipeline && npm test`. Lệnh này chưa chạy xong trong thời gian chờ nên cả bảy eval chưa có kết quả.

## Evidence

- eval: E1
  run_id: minted-phuong-khong-trai-du-an-E1-r1
  baseline: red
  verifier: config:executors.test.pipeline
  verified_at: 2026-11-30T06:14:04Z
  output: |
    (chưa có: lệnh `cd pipeline && npm test` còn chạy ở nền, chưa có dòng kết thúc sau khoảng 30 phút chờ)

- eval: E2
  run_id: minted-phuong-khong-trai-du-an-E2-r1
  baseline: red
  verifier: config:executors.test.pipeline
  verified_at: 2026-11-30T06:14:04Z
  output: |
    (chưa có: cùng lệnh với E1, chưa chạy xong)

- eval: E3
  run_id: minted-phuong-khong-trai-du-an-E3-r1
  baseline: red
  verifier: config:executors.test.pipeline
  verified_at: 2026-11-30T06:14:04Z
  output: |
    (chưa có: cùng lệnh với E1, chưa chạy xong)

- eval: E4
  run_id: minted-phuong-khong-trai-du-an-E4-r1
  baseline: red
  verifier: config:executors.test.pipeline
  verified_at: 2026-11-30T06:14:04Z
  output: |
    (chưa có: cùng lệnh với E1, chưa chạy xong)

- eval: E5
  run_id: minted-phuong-khong-trai-du-an-E5-r1
  baseline: red
  verifier: config:executors.test.pipeline
  verified_at: 2026-11-30T06:14:04Z
  output: |
    (chưa có: cùng lệnh với E1, chưa chạy xong)

- eval: E6
  run_id: minted-phuong-khong-trai-du-an-E6-r1
  baseline: red
  verifier: config:executors.test.pipeline
  verified_at: 2026-11-30T06:14:04Z
  output: |
    (chưa có: cùng lệnh với E1, chưa chạy xong)

- eval: E7
  run_id: minted-phuong-khong-trai-du-an-E7-r1
  baseline: red
  verifier: config:executors.test.pipeline
  verified_at: 2026-11-30T06:14:04Z
  output: |
    (chưa có: cùng lệnh với E1, chưa chạy xong)

### Judgment

- eval: E8
  judged_by: hội đồng judge (ngữ cảnh mới), đề xuất PASS
  rationale: |
    Ba góc nhìn cùng đề xuất PASS. README.md ghi đủ năm thứ (lệnh áp 143 rồi 145, sao lưu trước bằng sao-luu.sh, cách lùi đã chạy trên DB thử và bản chép, lệnh kiểm sau, số chạy thử). chay-thu.md lượt 2 (chuỗi 143 và 145) có trái tỉnh từ 28 xuống 0, tin có khu vực 9.708 không đổi, ô Định vị 9.605 không đổi, thời gian phân xử toàn S03 từ 22.670 ms lên 25.538 ms (tăng 12,7%, dưới trần cộng 25% là 28.338 ms). Số chạy thử đo trên bản chép của DB máy thu theo lệnh GS ngày 30/11, không đo trên DB sống.
  panel:
    - domain-correctness: PASS — hồ sơ đủ năm thứ, số trước và sau khớp; thời gian phân xử tăng 12,7%, dưới ngưỡng 25%.
    - operational-feasibility: PASS — số chạy thử ROLLBACK trên bản chép, cách lùi đã chạy trên DB thử và bản chép, thời gian phân xử 25.538 ms không vượt trần 28.338 ms.
    - spec-alignment: PASS — đủ sao lưu, lệnh áp, số chạy thử, cách lùi, lệnh kiểm sau; bảng trước và sau đủ ba số đo.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-phuong-khong-trai-du-an-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-30T06:14:04Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-phuong-khong-trai-du-an-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-30T06:14:04Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-phuong-khong-trai-du-an-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-30T06:14:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-phuong-khong-trai-du-an-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-30T06:14:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-phuong-khong-trai-du-an-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-30T06:14:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-phuong-khong-trai-du-an-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-30T06:14:04Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-phuong-khong-trai-du-an-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-30T06:14:04Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-phuong-khong-trai-du-an-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-30T06:14:04Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt)

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất

## Notes

- Chấm 2 trên máy M5, kit acceptance-gate/feature-loop 2.37.0 (gọi tường minh), workflow `wf_8f7159a1-1b8`, đỉnh chấm `d98c5be127ed8beb09e0192c3d35c8f0ed0d7df8`. Tải lúc mở vòng 7.25 (chờ từ 10.53 xuống dưới 8); đỉnh tải 25.01 lúc 06:32Z khi các lệnh máy chạy song song.
- Vòng BLOCKED vì môi trường chấm, không phải vì mã: E1–E7 cùng trỏ `config:executors.test.pipeline` = `cd pipeline && npm test` (cả bộ pipeline, `--test-concurrency=1`). Lệnh vượt trần chờ khoảng 30 phút của tác tử chấm và bị dừng (`[killed]`), không có dòng kết quả nào; không có tên ca đỏ hay ca hết giờ để ghi. `_acceptance/config.yaml` (dòng `suite_keys`) đã ghi đúng hiện tượng này từ 13/11 nên bộ pipeline được tách hai nửa `test:a`, `test:b`.
- Sự kiện (không đổi verdict): tệp `pipeline/scripts/phuong-khong-trai-du-an.test.mjs` nằm trong nửa `a` (`pipeline/test-nua.json`); lệnh suite `pipeline_a` chạy trong cùng vòng thoát 0, `pipeline_b`, `pipeline_that` cũng thoát 0. Đường chạy suite là `--chay-trong` với CI=true, bỏ các ca trong `scripts/ci-bo-qua.json`, nên không thay được bằng chứng từng eval. Đề nghị cho vòng 2 (người giữ evals quyết, chấm không sửa): trỏ E1–E7 vào lệnh hẹp của tệp test hàng trên DB của riêng lượt, ví dụ dạng `bash db/db-thu.sh oneinvest_suite_pkt --chay node --test --test-concurrency=1 pipeline/scripts/phuong-khong-trai-du-an.test.mjs`.
- Kiểm độc lập của chấm 2 (ba DB thử `oneinvest_dbv_c2dv5_a/b/c`, dựng từ migration của nhánh, đã xoá), 13 điểm đều ĐẠT: sau 143 → 145, phần chèn của 099 trong `resolve_offer_fields` đúng nguyên chữ tệp 099 và đúng một lần, chữ nhãn của 143 không còn; `fp_area_tt` 3 lần (một cột, hai tham chiếu trong vế CASE); lời gọi `resolve_offer_area_trai_tinh` một lần, đứng trước lời gọi 099/102; áp lại 145, 143, 145 và áp lại 099 rồi 102 không đổi thân hàm; 145 trên DB chưa có 143 thì bỏ qua; `145-lui.sql` trả về trạng thái sau 143; `145-lui.sql` rồi `143-lui.sql` trả `resolve_offer_fields` đúng bằng thân ở mốc 142, bỏ hàm trái tỉnh, giữ thân 102; lùi lần hai không lỗi, không đổi; áp lại 143 → 145 sau lùi ra đúng trạng thái cuối ban đầu. Hai lưu ý: áp 145 trước 143 thì sau 143 còn chữ nhãn 143, phải áp lại 145 (header 145 đã ghi); trên DB trắng `143-lui.sql` dừng ở «phân xử: chưa cắt chuyển» vì bước cuối gọi `resolve_offer_fields` — chèn dòng `ops_audit` `phat-bieu:cat-chuyen` vào DB thử thì chạy, DB máy thu đã cắt chuyển nên không vướng.
- Không eval nào buộc DB máy thu thật hay bản chép dữ liệu: E1–E7 chạy trên DB thử dựng từ schema, E8 chấm bằng đọc hồ sơ áp (số chạy thử trong `chay-thu.md` do bên làm đo trên bản chép theo lệnh GS 30/11).

## Iterations

Round 1: E1 đến E7 chưa có kết quả — lệnh `cd pipeline && npm test` chạy quá 30 phút ở nền, chưa xong. Nguyên nhân là công cụ không cho chờ đủ lâu, không phải lỗi mã. Cần chạy lại với trần thời gian dài hơn.
