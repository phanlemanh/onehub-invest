---
schema_version: 2
feature_slug: bang-noi-ma-du-an
verdict: REJECT
failed_evals: [E4, E5, E7, E8]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 44e8a024b6ae4ce36de8629de34610e0b614da97
human_signoff:
---

# Evidence Report: bang-noi-ma-du-an (round 4)

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | FAIL |
| E5 | AC-5 | script | FAIL |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | FAIL |
| E8 | AC-8 | test | FAIL |
| E9 | AC-9 | script | PASS |
| E10 | AC-3 | judgment | đề xuất FAIL (panel giữ nguyên từ round 3), chờ người quyết ở Cổng 2 |
| E11 | AC-9 | script | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-9 | script | PASS |

Verdict tổng REJECT vì bốn eval máy đỏ: E4, E5, E7, E8. Hai nguyên nhân gốc:
- Trigger `danh_ba_chi_them()` của `registry_aliases` chặn lệnh nghỉ bí danh lần hai («chỉ được nghỉ bí danh một lần (retired_at)») ở cả probe `ap.sh` (E4, E5) lẫn probe `ben-doc.sh` (E7).
- Ca `BN-AC-8` ở `app/tests/registry-nguon-chua-noi.test.tsx` báo «bản chép có mã S10 nối ở bảng tay mà project_links chưa có» (E8). Cùng ca này làm đỏ suite `app_ui`, lệnh suite không gắn eval.

## Evidence

- eval: E1
  run_id: minted-bang-noi-ma-du-an-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/bo-chuyen.sh
  verified_at: 2026-11-29T00:10:00Z
  output: |
    rỗng giả S16: {"ten":0,"dia_chi":0}

- eval: E2
  run_id: minted-bang-noi-ma-du-an-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/xep-nga.sh
  verified_at: 2026-11-29T00:10:00Z
  output: |
    ℹ duration_ms 88.708833

- eval: E3
  run_id: minted-bang-noi-ma-du-an-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/the.sh
  verified_at: 2026-11-29T00:10:00Z
  output: |
    ℹ duration_ms 75.846584

- eval: E4
  run_id: minted-bang-noi-ma-du-an-E4-r4
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ap.sh
  verified_at: 2026-11-29T00:10:00Z
  output: |
    ✔ BN-AC-4 BN-AC-5 dong noi san cua hang khac: ap khong doi rule_id, lui trọn khong cham, bi danh con hieu luc
    ✔ BN-AC-5 dao-luat-chi-dao-luat-DA3: luat cua DA55, DA42, DA32, phan khu S16 bi tu choi co ten, 0 dong doi
    ℹ tests 6 / pass 5 / fail 1
    ✖ BN-AC-4 ap-bam-sai-khong-ghi-bam-dung-ghi-du-lan-hai-khong-doi
      error: registry_aliases: chỉ thêm — chỉ được nghỉ bí danh một lần (retired_at), id 602645
      where: PL/pgSQL function danh_ba_chi_them() line 20 at RAISE
      at pipeline/tests/noi-du-an-nguon.itest.mjs:99

- eval: E5
  run_id: minted-bang-noi-ma-du-an-E5-r4
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ap.sh
  verified_at: 2026-11-29T00:10:00Z
  output: |
    Cùng lệnh probe ap.sh với E4 (một lần chạy phủ cả hai eval); ca đỏ là BN-AC-4 ở trên, lỗi trigger nghỉ bí danh lần hai.
    ✔ BN-AC-5 dao-luat-chi-dao-luat-DA3 xanh riêng lẻ, nhưng lệnh gộp E4+E5 không đạt.

- eval: E6
  run_id: minted-bang-noi-ma-du-an-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/noi-san.sh
  verified_at: 2026-11-29T00:10:00Z
  output: |
    ℹ duration_ms 70.611125

- eval: E7
  run_id: r4-l6-1-20261129001000
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/ben-doc.sh
  verified_at: 2026-11-29T00:10:00Z
  output: |
    chiều đỏ phần 1: cấy bí danh S09 dạng toà → phép so bản đồ bí danh toà S09 đỏ
    giá trị trước áp: {"biDanh":{"S09":"5e2cfc9f5c041ebaa61e2019d22bfe44","S08":"9568f1f96983246e3c9ab4f73b7765fa"},"dauRa":{}}
    bằng danh-ba-vat-the + s09-dung (giá trị đọc vào, giá trị ghi ra, tóm tắt) ở ba mốc
    error: registry_aliases: chỉ thêm — chỉ được nghỉ bí danh một lần (retired_at), id 591906
      at pipeline/scripts/noi-du-an-nguon-that.mjs:154 (benDocThat)
    ĐỎ: bên đọc thật lỗi ở mốc chiều đỏ

- eval: E8
  run_id: minted-bang-noi-ma-du-an-E8-r4
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/o-man.sh
  verified_at: 2026-11-29T00:10:00Z
  output: |
    ✖ BN-AC-8 du an noi o hai noi dem mot lan: ma S10 noi o ca s10_project_links lan project_links
      AssertionError: bản chép có mã S10 nối ở bảng tay mà project_links chưa có
      at app/tests/registry-nguon-chua-noi.test.tsx:72:12
    ℹ tests 8 / pass 7 / fail 1

- eval: E9
  run_id: minted-bang-noi-ma-du-an-E9-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh
  verified_at: 2026-11-29T00:10:00Z
  output: |
    ℹ duration_ms 21832.782042

- eval: E11
  run_id: minted-bang-noi-ma-du-an-E11-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-11-29T00:10:00Z
  output: |
    ℹ duration_ms 411834.679958

- eval: E12
  run_id: minted-bang-noi-ma-du-an-E12-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-11-29T00:10:00Z
  output: |
    ℹ duration_ms 163876.985375

- eval: E13
  run_id: r4-l11-1-20261129001000
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-29T00:10:00Z
  output: |
    ℹ duration_ms 3302194.054166

### Judgment

- eval: E10
  judged_by: hội đồng ba lăng kính, giữ nguyên từ round 3 (inputs không đổi, không chấm lại; rationale xem round 3)
  panel_proposal: FAIL
  votes:
    - domain-correctness: FAIL (r3)
    - operational-feasibility: FAIL (r3)
    - spec-alignment: FAIL (r3)
  required_evidence:
    - Cặp #58 (S07 Ocean Park, chủ đầu tư Tổng Công ty Hàng hải Việt Nam, Đống Đa) nối vào «Vinhomes Ocean Park 1» phải bị gỡ hoặc chuyển chờ duyệt; sinh lại evidence/e10-cap-noi-S07.md và the-S07.md.
    - Luật hoặc cổng mới cho căn cứ T gặp nút đã xác minh: so địa chỉ hoặc chủ đầu tư hai phía khi tên chung chung.
    - Ghi chú xác minh cho #107 The Heritage Láng Hạ và #293 Sunshine River Park, hoặc gỡ chúng khỏi thẻ.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bang-noi-ma-du-an-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-11-29T00:10:00Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bang-noi-ma-du-an-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-11-29T00:10:00Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bang-noi-ma-du-an-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 1
  verified_at: 2026-11-29T00:10:00Z
  note: 1317 ca, 1307 đạt, 1 đỏ (BN-AC-8 ở app/tests/registry-nguon-chua-noi.test.tsx, cùng ca với E8), 9 bỏ qua. Lệnh này không gắn eval nào.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bang-noi-ma-du-an-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-11-29T00:10:00Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bang-noi-ma-du-an-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-11-29T00:10:00Z

Ghi chú phiên chấm M5 (sau lượt, không đổi verdict của kit): vòng 4 (vượt trần, lời Mạnh «Chấm thêm một lượt» 00:09Z 29/11) trên 44e8a024b6ae4ce36de8629de34610e0b614da97 bằng kit 2.37.0; soát ac4f3fe2b-20261128T233116 (app chỉ QV-AC-5), đầu nhánh chỉ thêm một dòng decisions.jsonl. Kit REJECT: E4, E5, E7, E8 đỏ thật trên bản chép 08:58Z — E4/E5 và E7 vấp trigger danh_ba_chi_them «chỉ được nghỉ bí danh một lần», E8 vấp tiền điều kiện «bản chép có mã S10 nối ở bảng tay mà project_links chưa có» (cùng ca làm đỏ suite app_ui). Không phải chập chờn hạ tầng: lỗi xác định của mã/test. Vòng cuối — dừng, không vá tiếp. E10 giữ phán của người (carried từ vòng 3). Kit báo runLogWriteFailed — run-log do phiên chấm ghi.

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay.

Baseline khong do: evals.yaml không đổi từ lần đo baseline cuối (round 2), nên mọi eval ghi baseline n-a ở round này.

Eval không phân biệt (xanh cả hai phía): không có.

## Variance

none — mọi eval đều chạy một lần (xác định), không eval nào có pass_rate lẫn.

## Iterations

Round 1 đến 3: chi tiết ở run-log.jsonl và các bản review trước; panel E10 từ round 3 được giữ nguyên.
Round 4: E4, E5, E7, E8 đỏ. Nguyên nhân là trigger `danh_ba_chi_them()` chặn nghỉ bí danh lần hai (E4, E5, E7) và ca BN-AC-8 bắt mã S10 nối ở bảng tay mà project_links chưa có (E8). Trả về làm lại.
