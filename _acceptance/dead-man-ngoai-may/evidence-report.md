---
schema_version: 2
feature_slug: dead-man-ngoai-may
verdict: PENDING-JUDGMENT
failed_evals: []
reason: "Vòng 5 ở 1fa36de2 (chồng tàu HT45 ec8c13d3 + DA15 c265dfea; GS giao 10/12), làn tay ghép hai máy theo cách LNK E7. Làn ghim M5 repin-20261210T152936Z-73375: 9/9 suite thoát 0; E1, E2, E3, E5 thoát 0; E4 đỏ chỉ vì M5 không có log máy thu nên làn không ghi pin. E4 chạy lại ở Mac mini cùng sha (tay-r5b, 16:48:43Z): đạt. app_ui trọn có pha tuần tự DTD chạy ở Mac mini cùng sha (tay-r8): 1529 qua, 0 đỏ; 3/3 DTD qua. E6 hội đồng đề xuất PASS, chờ người chốt ở Cổng 2; design doc không đổi từ 394bdbd1, runtime-map đổi ngoài mục dead-man."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1fa36de248da12c2b05bca31fa51f4fe8748fc4e
human_signoff:
---

# Evidence Report: dead-man-ngoai-may

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1, AC-2 | test | PASS |
| E2 | AC-3 | test | PASS |
| E3 | AC-4, AC-5, AC-6 | test | PASS |
| E4 | AC-7 | script | PASS (máy thu, Mac mini, ghép vào vòng này) |
| E5 | AC-8 | test | PASS |
| E6 | AC-9 | judgment | PASS (đề xuất của hội đồng, chờ người chốt) |

## Evidence

Vòng 5, HEAD `1fa36de2` (nhánh `feat/dead-man-ngoai-may`). Từ vòng 4 (`394bdbd1`) tới HEAD nhánh chỉ nhận gộp chuỗi
HT45 (gồm main, DA15, bản sửa DTD của GC3); mã của chính hồ sơ (route, bộ chạy, probe, evals) không đổi. Vòng này thay
lượt ghim lại vì làn ghim lại của kit không nhận kết quả eval chạy ở máy khác: E4 chỉ chạy được trên Mac mini.

Run_id của lượt M5 `repin-20261210T152936Z-73375` (M5.VH4, bắt đầu 15:29:35Z, xong 16:45:15Z, 75,7 phút, 14 lệnh, tải
1′ lúc xong 1.47). Bộ ghim chỉ ghi thời lượng từng lệnh, không ghi giờ bắt đầu từng lệnh, và không giữ stdout của lệnh
xanh: `verified_at` của E1, E2, E3, E5 là mốc xong làn (16:45:15Z), output là dòng stderr của làn. Nhật ký trên M5:
`~/.local/share/onehub/cham/ghim-vh4.stderr`, `.acceptance-runs/dead-man-ngoai-may/repin-20261210T152936Z-73375/`.
Mỗi eval có dòng riêng trong `run-log.jsonl`; dòng `repin-do` của làn M5 chép nguyên.

- eval: E1
  run_id: repin-20261210T152936Z-73375
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.app_ui
  verified_at: 2026-12-10T16:45:15Z
  output: |
    [lane] dead-man-ngoai-may E1: cd app && bash ../db/db-thu.sh oneinvest_suite_dm --chay node --import tsx --test --test-concurrency=1 tests/dead-man-route.test.tsx → exit 0 (7.7s)

- eval: E2
  run_id: repin-20261210T152936Z-73375
  exit_code: 0
  baseline: n-a
  verifier: pipeline/lib/ops-flow-down-since.test.mjs
  verified_at: 2026-12-10T16:45:15Z
  output: |
    [lane] dead-man-ngoai-may E2: node --test pipeline/lib/ops-flow-down-since.test.mjs → exit 0 (0.1s)

- eval: E3
  run_id: repin-20261210T152936Z-73375
  exit_code: 0
  baseline: n-a
  verifier: scripts/dead-man.test.mjs
  verified_at: 2026-12-10T16:45:15Z
  output: |
    [lane] dead-man-ngoai-may E3: node --test scripts/dead-man.test.mjs → exit 0 (5.1s)

- eval: E4
  run_id: tay-r5b-E4-maythu-20261210T164843Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dead-man-ngoai-may/probes/phat-lai.mjs
  verified_at: 2026-12-10T16:48:43Z
  status: PASS — chạy ở máy thu (Mac mini, P3, chỉ đọc log cloud-sync và heartbeat, không chạm DB) ở đúng sha 1fa36de2; 16:48:43Z → 16:48:51Z; log Mac-mini:.acceptance-runs/dead-man-ngoai-may/app-ui-may-thu/tay-r5b-E4-maythu-20261210T164843Z.log. Trên M5 cùng lệnh đỏ hai lần «log vắng: DM_LOG_SYNC=…/pipeline/logs/cloud-sync.log» (M5 không có log máy thu).
  output: |
    Mốc đẩy: 931 lần push-ops-facts mã 0; khớp factsCuoi của VH1 ở 3 giờ mẫu
    Khoảng đẩy facts (max theo mốc bắt đầu lượt / theo mốc đẩy):
      24/11 → 01/12 (tuần khoẻ AC-7): 253 lần đẩy · max 64.1′ / 65.0′
      28/11 → 05/12: 255 lần đẩy · max 76.4′ / 78.7′
      cả log: 930 lần đẩy · max 562.9′ / 565.0′
    
    Phát lại facts thật (2026-11-17T02:17Z → 2026-12-10T16:31Z), ngưỡng 90′ — dm-facts mở/đóng:
      mở 2026-11-23T15:00Z (tuổi 112′) · đóng 2026-11-23T23:00Z
      mở 2026-12-10T04:00Z (tuổi 102′) · đóng 2026-12-10T07:00Z
    dm-s03 trên facts thật: 2 lần mở (2026-11-23T12:30Z→2026-11-23T23:00Z, 2026-12-04T13:30Z→2026-12-04T14:00Z)
    
    S03 (facts ép tươi, 2026-10-20T04:15Z → 2026-12-10T16:45Z): 6 chuỗi DOWN ≥ 61′ theo VH1 · 6 dm-s03 mở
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
  run_id: repin-20261210T152936Z-73375
  exit_code: 0
  baseline: n-a
  verifier: scripts/dead-man-workflow.test.mjs
  verified_at: 2026-12-10T16:45:15Z
  output: |
    [lane] dead-man-ngoai-may E5: node --test scripts/dead-man-workflow.test.mjs → exit 0 (0.1s)

### Lệnh suite (hồi quy)

Chín suite của lượt M5 `repin-20261210T152936Z-73375`, đều thoát 0. Trong suite app_ui trên M5, DTD-2 và DTD-3 của GC3
tự bỏ qua vì DB M5 không có `offer_area_band`; phần chạy thật của bộ app nằm ở khối app_ui Mac mini bên dưới.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: repin-20261210T152936Z-73375
  exit_code: 0
  verified_at: 2026-12-10T16:45:15Z
  output: |
    [lane] suite 1/9 → exit 0 (289.6s)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: repin-20261210T152936Z-73375
  exit_code: 0
  verified_at: 2026-12-10T16:45:15Z
  output: |
    [lane] suite 2/9 → exit 0 (17.8s)

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: repin-20261210T152936Z-73375
  exit_code: 0
  verified_at: 2026-12-10T16:45:15Z
  output: |
    [lane] suite 3/9 → exit 0 (485.9s)

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: repin-20261210T152936Z-73375
  exit_code: 0
  verified_at: 2026-12-10T16:45:15Z
  output: |
    [lane] suite 4/9 → exit 0 (535.8s)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: repin-20261210T152936Z-73375
  exit_code: 0
  verified_at: 2026-12-10T16:45:15Z
  output: |
    [lane] suite 5/9 → exit 0 (130.5s)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: repin-20261210T152936Z-73375
  exit_code: 0
  verified_at: 2026-12-10T16:45:15Z
  output: |
    [lane] suite 6/9 → exit 0 (3031.8s)

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: repin-20261210T152936Z-73375
  exit_code: 0
  verified_at: 2026-12-10T16:45:15Z
  output: |
    [lane] suite 7/9 → exit 0 (0.5s)

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: repin-20261210T152936Z-73375
  exit_code: 0
  verified_at: 2026-12-10T16:45:15Z
  output: |
    [lane] suite 8/9 → exit 0 (0.4s)

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: repin-20261210T152936Z-73375
  exit_code: 0
  verified_at: 2026-12-10T16:45:15Z
  output: |
    [lane] suite 9/9 → exit 0 (32.4s)

- cmd: cd app && npm test
  run_id: tay-r8-APPUI-maythu-20261210T150721Z
  exit_code: 0
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-10T15:07:21Z
  status: PASS — chạy tay trên Mac mini dưới s4 ở đúng sha 1fa36de2, trên DB lượt chép từ máy thu, 15:07:21Z → 15:18:21Z; pha song song 636 s, pha tuần tự doi-chieu-dem-dai 5,8 s (DTD-2 4,3 s, DTD-3 1,4 s); log Mac-mini:.acceptance-runs/dead-man-ngoai-may/app-ui-may-thu/tay-r8-APPUI-maythu-20261210T150721Z.log. Hai lượt trước ở sha cũ (tay-r6, tay-r7) đỏ đúng hai ca DTD của GC3 do tranh khoá, không thuộc VH4, không dùng làm bằng chứng.
  output: |
    pha song song:
    ℹ tests 1553
    ℹ pass 1529
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 24
    pha tuần tự (tests/doi-chieu-dem-dai.test.tsx):
    ℹ tests 3
    ℹ pass 3
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0

### Judgment

- eval: E6
  judged_by: hội đồng ba lăng kính (giữ nguyên từ round 3)
  verdict: PASS
  rationale: panel giu nguyen tu round 3 — inputs khong doi, khong cham lai; rationale xem round do. Đề xuất chỉ mang tính tham khảo, người quyết ở Cổng 2. Vòng 5 soát lại đầu vào: design doc không đổi từ 394bdbd1; docs/ops/runtime-map.md đổi 90 dòng thêm, 4 dòng sửa, đều ngoài mục «Job dead-man ngoài máy» (dòng 229–245 ở HEAD).
  human_override:  # chi nguoi ghi

## Bàn đo trên M5 và Mac mini

- M5 (M5.VH4): làn ghim `repin-20261210T152936Z-73375` ở 1fa36de2, 15:29:35Z → 16:45:15Z. Làn đỏ chỉ vì E4 (hai lần, cùng lý do log vắng), nên không ghi pin; dòng `repin-do` của làn chép nguyên vào run-log.jsonl. Chụp 503 hồ sơ đã thông Cổng Bằng chứng trước suite và sau eval: 0 tệp bị chạm.
- Mac mini (P3): E4 ở 1fa36de2, 16:48:43Z (không cần s4: probe chỉ đọc log). app_ui trọn hai pha ở 1fa36de2 dưới s4, 15:07:21Z → 15:18:21Z.
- E4 không chạy được trên M5 vì cần log cloud-sync và heartbeat thật của máy thu. Không ghi vào `oneinvest_may_thu` hay `oneinvest`.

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
Round 5: PENDING-JUDGMENT ở 1fa36de2 (chồng tàu HT45 + DA15 + bản sửa DTD) — làn ghim M5 9/9 suite, E1, E2, E3, E5 xanh, E4 đỏ vì thiếu log máy thu nên không ghi pin; E4 chạy lại ở Mac mini cùng sha: đạt; app_ui trọn hai pha ở Mac mini cùng sha: 0 đỏ. E6 hội đồng đề xuất PASS, chờ người chốt.
