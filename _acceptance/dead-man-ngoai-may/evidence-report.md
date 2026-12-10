---
schema_version: 2
feature_slug: dead-man-ngoai-may
verdict: PENDING-JUDGMENT
failed_evals: []
reason: "Vòng 4 ở 394bdbd1 (Mạnh «VH4: cho vòng 4» 01:47Z; GS giao 10/12). Delta so vòng 3 chỉ app/tests/so-lenh.test.tsx: SL-AC-4 cấp token ops:dead-man thay ops:read. Lượt kit wf_6709a347-366: sáu suite xanh; E1, E2, E3, E5 mang sang từ vòng 3 vì delta không chạm paths; E6 hội đồng mang đề xuất PASS từ vòng 3, chờ người chốt. app_ui trọn chạy tay: SL-AC-4 và VT-AC-8 xanh, chỉ ON12-AC-5 đỏ do DB M5 thiếu loại kiểm trong 7 ngày (y như vòng 1, 3; không do nhánh). pipeline_that trọn chạy tay xanh. E4 chưa chạy: chạy chính thức trên Mac mini."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 394bdbd1a04cb9375a81a814108f6e6f390a0c3a
human_signoff:
---

# Evidence Report: dead-man-ngoai-may

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1, AC-2 | test | PASS |
| E2 | AC-3 | test | PASS |
| E3 | AC-4, AC-5, AC-6 | test | PASS |
| E5 | AC-8 | test | PASS |
| E6 | AC-9 | judgment | PASS (đề xuất của hội đồng, chờ người chốt) |

## Evidence

- eval: E1
  run_id: minted-dead-man-ngoai-may-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: app/tests/dead-man-route.test.tsx
  verified_at: 2026-12-09T10:13:06Z
  carried_from_round: 3
  output: |
    carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-dead-man-ngoai-may-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: pipeline/lib/ops-flow-down-since.test.mjs
  verified_at: 2026-12-09T10:13:06Z
  carried_from_round: 3
  output: |
    carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-dead-man-ngoai-may-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/dead-man.test.mjs
  verified_at: 2026-12-09T10:13:06Z
  carried_from_round: 3
  output: |
    carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E5
  run_id: minted-dead-man-ngoai-may-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/dead-man-workflow.test.mjs
  verified_at: 2026-12-09T10:13:06Z
  carried_from_round: 3
  output: |
    carry-forward tu round 3 — delta khong cham paths cua eval

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-dead-man-ngoai-may-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-10T01:50:03Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-dead-man-ngoai-may-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-10T01:50:03Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-dead-man-ngoai-may-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-10T01:50:03Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-dead-man-ngoai-may-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-10T01:50:03Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-dead-man-ngoai-may-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-10T01:50:03Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-dead-man-ngoai-may-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-10T01:50:03Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: tay-r4-APPUI-20261210T051339Z
  exit_code: 1
  verifier: suite app_ui trọn (cd app && npm test)
  verified_at: 2026-12-10T05:22:50Z
  status: PASS trừ một ca đỏ do dữ liệu DB M5 — 1411 ca, 1396 qua, 14 bỏ qua, 1 đỏ: ON12-AC-5 «DB local cần ≥ 2 loại kiểm trong 7 ngày» (đỏ y như vòng 1 và vòng 3, không do nhánh, không tính). SL-AC-4 (ca đỏ vòng 3) và VT-AC-8 xanh. Làn cha bị dừng giữa lượt để nhường HT45 nên mã thoát ghi từ tổng kết node --test — chạy tay trên M5 ngoài lượt kit, 547 s, tải trước 2.73 2.76 2.61, tải sau ?; log .acceptance-runs/dead-man-ngoai-may/s4-lenh-dai/tay-r4-APPUI-20261210T051339Z.log
  output: |
    ✖ ON12-AC-5 bảng kiểm chất lượng trên DB local diễn giải đủ (161.694416ms)
    ✔ SL-AC-4 kéo bằng token máy: đúng lệnh, đúng thứ tự; sáu lời gọi xấu không đổi gì (380.098708ms)
    ✔ VT-AC-8 kiểm kê route (113.526375ms)
    ℹ tests 1411
    ℹ pass 1396
    ℹ fail 1
    ℹ skipped 14
    ✖ ON12-AC-5 bảng kiểm chất lượng trên DB local diễn giải đủ (161.694416ms)
      AssertionError [ERR_ASSERTION]: DB local cần ≥ 2 loại kiểm trong 7 ngày để phép đo có nghĩa

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: tay-r4-THAT-20261210T052350Z
  exit_code: 0
  verifier: suite pipeline_that trọn (cd pipeline && npm run test:that)
  verified_at: 2026-12-10T05:57:53Z
  status: PASS — chạy một mình trên M5 — chạy tay trên M5 ngoài lượt kit, 2043 s, tải trước 4.26 6.87 5.16, tải sau 1.84 1.59 1.93; log .acceptance-runs/dead-man-ngoai-may/s4-lenh-dai/tay-r4-THAT-20261210T052350Z.log
  output: |
    ℹ tests 37
    ℹ pass 37
    ℹ fail 0

### Judgment

- eval: E6
  judged_by: hội đồng ba lăng kính (giữ nguyên từ round 3)
  verdict: PASS
  rationale: panel giu nguyen tu round 3 — inputs khong doi, khong cham lai; rationale xem round do. Đề xuất chỉ mang tính tham khảo, người quyết ở Cổng 2.
  human_override:  # chi nguoi ghi

## Bàn đo trên M5

- Chấm ở mã 394bdbd1a04cb9375a81a814108f6e6f390a0c3a (nhánh feat/dead-man-ngoai-may, chứa hồ sơ vòng 3 c08dc194). Lượt kit `wf_6709a347-366` (vòng 4, carry neo fe126b0c; args cắt bỏ E4, app_ui, pipeline_that — `s4-args-r4.json`).
- Hai điều kiện M5 (tải 1′ < 9, dưới 3 làn đếm theo cây tiến trình) kiểm trước lượt kit lúc 01:50Z (tải 5,9, hai làn).
- app_ui khởi 05:13:39Z khi cờ app_ui vừa nhả và không app_ui/pipeline_that nào khác chạy; pipeline_that khởi 2026-12-10T05:23:50Z một mình (tải 1′ dưới 6).
- ON12-AC-5 đỏ do DB M5 thiếu loại kiểm trong 7 ngày — đỏ y như vòng 1 và vòng 3, không do nhánh, không tính vào kết luận.
- E4 không chạy trên M5. Không ghi vào `oneinvest_may_thu` hay `oneinvest`.

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay

none — không có eval nào được liệt kê là không-phân-biệt.

## Variance

none — every multi-run eval is uniform

## Judge

Đề xuất panel cho E6 (panel giu nguyen tu round 3 — inputs khong doi, khong cham lai; rationale xem round do):

- domain-correctness: PASS (r3)
- operational-feasibility: PASS (r3)
- spec-alignment: PASS (r3)

Đề xuất tổng: PASS. human_override của E6 để trống cho người quyết ở Cổng 2.

## Iterations

Round 1: REJECT trên M5 ở 94dac1ae — eval xanh, nhưng pipeline_a (entrypoint-symlink bắt scripts/dead-man.test.mjs) và app_ui (VT-AC-8 thiếu route trong bảng kiểm kê) đỏ do nhánh; người chấm tái hiện dm-s03 đóng «Đã hồi» khi facts cũ.
Round 2: REJECT trên M5 ở c9b465b0 — pipeline_a và dm-s03 facts cũ đã sửa, mọi eval máy và sáu suite kit xanh, cap-token-may từ chối mọi scope cấy; còn VT-AC-8 đỏ 37 !== 36 (số điểm vào chưa nâng). E6 hội đồng chưa chắc. E4 chờ Mac mini.
Round 3: REJECT trên M5 ở fe126b0c — VT-AC-8 xanh, dm-s03 chỉ đóng khi S03 nối lại thật (6/6 biến thể đúng), mọi eval máy, sáu suite kit và pipeline_that xanh, E6 hội đồng đề xuất PASS; còn app_ui SL-AC-4 đỏ do danh sách scope cho phép (vòng 2) từ chối scope ops:read mà test Sổ Lệnh cấy. E4 chờ Mac mini.
Round 4: PENDING-JUDGMENT trên M5 ở 394bdbd1 — SL-AC-4 xanh sau khi test cấy ops:dead-man; sáu suite kit, app_ui trọn (trừ ON12-AC-5 do dữ liệu M5) và pipeline_that trọn xanh; E1, E2, E3, E5 và E6 mang sang từ vòng 3; E6 chờ người chốt. E4 chờ Mac mini.
