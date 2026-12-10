---
schema_version: 2
feature_slug: dead-man-ngoai-may
verdict: PENDING-JUDGMENT
failed_evals: []
reason: "Vòng 4 ở 394bdbd1 (Mạnh «VH4: cho vòng 4» 01:47Z; GS giao 10/12). Delta so vòng 3 chỉ app/tests/so-lenh.test.tsx: SL-AC-4 cấp token ops:dead-man thay ops:read. Lượt kit wf_6709a347-366: sáu suite xanh; E1, E2, E3, E5 mang sang từ vòng 3 vì delta không chạm paths; E6 hội đồng mang đề xuất PASS từ vòng 3, chờ người chốt. app_ui trọn chạy tay: SL-AC-4 và VT-AC-8 xanh, chỉ ON12-AC-5 đỏ do DB M5 thiếu loại kiểm trong 7 ngày (y như vòng 1, 3; không do nhánh). pipeline_that trọn chạy tay xanh. E4 chạy ở máy thu (Mac mini, P3) 06:04:59Z: đạt."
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
| E4 | AC-7 | script | PASS (máy thu) |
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

- eval: E4
  run_id: tay-r4-E4-maythu-20261210T060459Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dead-man-ngoai-may/probes/phat-lai.mjs
  verified_at: 2026-12-10T06:04:59Z
  status: PASS — chạy ở máy thu (Mac mini, P3, chỉ đọc log, không ghi DB); cây mã bằng 394bdbd1 (worktree ở 08e8664f, chỉ khác _acceptance và LO-TRINH.html); 8 s; log Mac-mini:.claude/worktrees/dead-man-ngoai-may/.acceptance-runs/dead-man-ngoai-may/e4-may-thu/e4.log
  output: |
    Mốc đẩy: 909 lần push-ops-facts mã 0; khớp factsCuoi của VH1 ở 3 giờ mẫu
    Khoảng đẩy facts (max theo mốc bắt đầu lượt / theo mốc đẩy):
      24/11 → 01/12 (tuần khoẻ AC-7): 253 lần đẩy · max 64.1′ / 65.0′
      28/11 → 05/12: 255 lần đẩy · max 76.4′ / 78.7′
      cả log: 908 lần đẩy · max 562.9′ / 565.0′
    
    Phát lại facts thật (2026-11-17T02:17Z → 2026-12-10T02:17Z), ngưỡng 90′ — dm-facts mở/đóng:
      mở 2026-11-23T15:00Z (tuổi 112′) · đóng 2026-11-23T23:00Z
    dm-s03 trên facts thật: 2 lần mở (2026-11-23T12:30Z→2026-11-23T23:00Z, 2026-12-04T13:30Z→2026-12-04T14:00Z)
    
    S03 (facts ép tươi, 2026-10-20T04:15Z → 2026-12-10T06:02Z): 6 chuỗi DOWN ≥ 61′ theo VH1 · 6 dm-s03 mở
      mở 2026-10-21T06:00Z · đóng 2026-10-21T10:30Z · down_since 2026-10-21T04:44Z · chuỗi VH1 2026-10-21T04:44Z (316.9′)
      mở 2026-10-22T12:30Z · đóng 2026-10-22T14:30Z · down_since 2026-10-22T11:11Z · chuỗi VH1 2026-10-22T11:11Z (198.7′)
      mở 2026-11-09T04:00Z · đóng 2026-11-10T02:30Z · down_since 2026-11-09T02:41Z · chuỗi VH1 2026-11-09T02:41Z (1415.8′)
      mở 2026-11-13T02:30Z · đóng 2026-11-14T11:30Z · down_since 2026-11-13T01:09Z · chuỗi VH1 2026-11-13T01:09Z (2043.8′)
      mở 2026-11-23T12:30Z · đóng 2026-11-23T16:00Z · down_since 2026-11-23T11:22Z · chuỗi VH1 2026-11-23T11:22Z (276.9′)
      mở 2026-12-04T13:00Z · đóng 2026-12-04T13:30Z · down_since 2026-12-04T11:48Z · chuỗi VH1 2026-12-04T11:48Z (77.0′)
    chuỗi lưới không thấy: không có
    
    Tự kiểm ngưỡng 60′ trên 28/11–05/12: 1 dm-facts (2026-12-04T13:00Z)
    
    phat-lai: đạt — tuần khoẻ 0/0, 23/11 đúng 1 dm-facts, dm-s03 6 = 6 chuỗi, tự kiểm 1 ≥ 1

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
- E4 không chạy trên M5; chạy ở Mac mini (run_id tay-r4-E4-maythu-20261210T060459Z, mã 0). Không ghi vào `oneinvest_may_thu` hay `oneinvest`.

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
Round 4: PENDING-JUDGMENT trên M5 ở 394bdbd1 — SL-AC-4 xanh sau khi test cấy ops:dead-man; sáu suite kit, app_ui trọn (trừ ON12-AC-5 do dữ liệu M5) và pipeline_that trọn xanh; E1, E2, E3, E5 và E6 mang sang từ vòng 3; E6 chờ người chốt. E4 đạt trên Mac mini (P3, 06:04:59Z).
