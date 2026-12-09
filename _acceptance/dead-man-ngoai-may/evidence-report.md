---
schema_version: 2
feature_slug: dead-man-ngoai-may
verdict: REJECT
failed_evals: []
reason: "Vòng 3 ở fe126b0c. Hai chỗ vòng 2 đã sửa: VT-AC-8 xanh (37 khớp đĩa), dm-s03 chỉ đóng khi connected === true — người chấm cấy sáu kịch bản (null, false chưa tới 60′, thiếu down_since, thiếu khối s03, true giữa chuỗi rồi đứt lại, null mãi), cả sáu đúng: không đóng sớm, không mở trùng. Mọi eval máy xanh (E1, E2, E3, E5), sáu suite kit xanh, pipeline_that xanh 37/37; E6 hội đồng đề xuất PASS. Còn một lỗi do nhánh: app_ui ca SL-AC-4 (app/tests/so-lenh.test.tsx:236, hồ sơ so-lenh-bo-ap) đỏ — test cấp token scope ops:read để thử ca thiếu scope, danh sách scope cho phép của cap-token-may (vòng 2) từ chối ops:read, thoát 2. Thay đúng tệp cap-token-may.mjs bằng bản main thì xanh. E4 chưa chạy: chạy chính thức trên Mac mini."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: fe126b0cd8921918a9447b1cb84aece6115555dd
human_signoff:
---

# Evidence Report: dead-man-ngoai-may

Round 3 (vòng cuối GS giao). Lượt kit (`wf_5f31b029-ecd`, chạy lại trọn — carry-plan không neo được vì run-log cũ thiếu sha) chạy E1, E2, E3, E5, E6 và sáu lệnh suite (agent, app, pipeline_a, pipeline_b, ui_lint_rules, portal_static) — đều xanh. app_ui và pipeline_that chạy trọn ngoài kit, mỗi bộ một mình theo cổng tải M5, mỗi lượt một dòng `suite-tay`. Kết luận REJECT vì app_ui có một ca đỏ do nhánh (SL-AC-4).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1, AC-2 | test | PASS |
| E2 | AC-3 | test | PASS |
| E3 | AC-4, AC-5, AC-6 | test | PASS |
| E5 | AC-8 | test | PASS |
| E6 | AC-9 | judgment | PASS (đề xuất của hội đồng, chờ human_override) |
| E4 | AC-7 | script | chưa chạy ở lượt M5 — chạy chính thức trên Mac mini (log máy thu không chép sang M5) |

## Evidence

- eval: E1
  run_id: minted-dead-man-ngoai-may-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test
  verified_at: 2026-12-09T10:13:06Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_dm --chay node --import tsx --test --test-concurrency=1 tests/dead-man-route.test.tsx
    ℹ duration_ms 990.746875

- eval: E2
  run_id: minted-dead-man-ngoai-may-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test
  verified_at: 2026-12-09T10:13:06Z
  output: |
    node --test pipeline/lib/ops-flow-down-since.test.mjs
    ℹ duration_ms 63.983667

- eval: E3
  run_id: minted-dead-man-ngoai-may-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test
  verified_at: 2026-12-09T10:13:06Z
  output: |
    node --test scripts/dead-man.test.mjs
    ℹ duration_ms 5691.203375

- eval: E5
  run_id: minted-dead-man-ngoai-may-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test
  verified_at: 2026-12-09T10:13:06Z
  output: |
    node --test scripts/dead-man-workflow.test.mjs
    ℹ duration_ms 81.793542

- eval: E6
  judged_by: hội đồng ba góc nhìn (domain-correctness, operational-feasibility, spec-alignment), đề xuất PASS
  verdict: PASS
  rationale: Năm việc ở mục «Ai làm gì sau gộp» đều có lệnh hoặc đường bấm cụ thể, đúng thứ tự, token đọc đi qua ống vào gh secret set và token Issues dán vào lời nhắc ẩn của gh, không bước nào để token đi qua agent hay log. Còn mờ một chỗ nhỏ, tài liệu không nói thông tin xác thực Supabase Management cho --qua-mgmt lấy từ đâu.
  human_override:  # chi nguoi ghi

- eval: E6 (phiếu từng góc nhìn)
  votes: |
    - domain-correctness: PASS — năm việc là lệnh hoặc đường bấm cụ thể theo đúng thứ tự (cấp token đọc, tạo token Issues, bật công tắc, chạy một lượt tay, gỡ và thu hồi); token đọc đi qua ống từ cap-token-may.mjs vào gh secret set, token Issues dán vào lời nhắc ẩn; mục dead-man của runtime-map khớp design doc. Còn mờ: nguồn thông tin xác thực Supabase Management cho --qua-mgmt.
    - operational-feasibility: PASS — năm bước chạy được, token Issues dặn rõ «Only select repositories» và quyền Issues Read and write, gỡ và thu hồi đủ biến, token cloud, PAT, hai secret. Thiếu nhỏ: không nói --qua-mgmt cần thông tin xác thực Management API nào, nhưng Mạnh đã quen đường này.
    - spec-alignment: PASS — đủ năm việc bằng lệnh cụ thể, runtime-map trỏ đúng tới mục đó, bước kiểm có dấu hiệu thành công và chẩn đoán lỗi, bước gỡ đủ năm ý.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-dead-man-ngoai-may-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-09T10:13:06Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-dead-man-ngoai-may-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-09T10:13:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-dead-man-ngoai-may-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-09T10:13:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-dead-man-ngoai-may-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-09T10:13:06Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-dead-man-ngoai-may-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-09T10:13:06Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-dead-man-ngoai-may-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-09T10:13:06Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: tay-r3-APPUI-20261209T104600Z
  exit_code: 1
  verifier: suite app_ui trọn (cd app && npm test)
  verified_at: 2026-12-09T10:56:12Z
  status: FAIL do nhánh — 1411 ca, 1395 qua, 2 đỏ: SL-AC-4 (app/tests/so-lenh.test.tsx) do nhánh; ON12-AC-5 do dữ liệu DB M5 (không tính, đỏ y như vòng 1) — chạy tay trên M5 ngoài lượt kit, 611 s, tải trước 3.98 4.87 4.82, tải sau 10.65 10.48 7.75; log .acceptance-runs/dead-man-ngoai-may/s4-lenh-dai/tay-r3-APPUI-20261209T104600Z.log
  output: |
    ✖ ON12-AC-5 bảng kiểm chất lượng trên DB local diễn giải đủ (212.866625ms)
    ✖ SL-AC-4 kéo bằng token máy: đúng lệnh, đúng thứ tự; sáu lời gọi xấu không đổi gì (321.54675ms)
    ℹ tests 1411
    ℹ pass 1395
    ℹ fail 2
    ✖ ON12-AC-5 bảng kiểm chất lượng trên DB local diễn giải đủ (212.866625ms)
      AssertionError [ERR_ASSERTION]: DB local cần ≥ 2 loại kiểm trong 7 ngày để phép đo có nghĩa
    ✖ SL-AC-4 kéo bằng token máy: đúng lệnh, đúng thứ tự; sáu lời gọi xấu không đổi gì (321.54675ms)
      AssertionError [ERR_ASSERTION]: cap-token-may: thiếu hoặc sai --scope (chỉ nhận: ops:pull, ops:dead-man)
      2 !== 0

- cmd: cd app && node --import tsx --test --test-name-pattern=SL-AC-4 tests/so-lenh.test.tsx
  run_id: tay-r3-SLAC4-20261209T113712Z
  exit_code: 1
  verifier: ca SL-AC-4 chạy nhắm, kèm đối chứng bản main của scripts/cap-token-may.mjs (evidence/cham-r3-sl-ac4-doi-chung.txt)
  verified_at: 2026-12-09T11:37:13Z
  status: FAIL do nhánh — test cấp token scope ops:read để thử ca thiếu scope ops:pull; danh sách cho phép vòng 2 từ chối ops:read (thoát 2). Thay đúng tệp cap-token-may.mjs bằng bản main thì ca xanh — chạy tay trên M5 ngoài lượt kit, 1 s, tải trước 3.43 4.97 4.92, tải sau 3.40 4.93 4.91; log .acceptance-runs/dead-man-ngoai-may/s4-lenh-dai/tay-r3-SLAC4-20261209T113712Z.log
  output: |
    ℹ pass 0
    ℹ fail 1
      AssertionError [ERR_ASSERTION]: cap-token-may: thiếu hoặc sai --scope (chỉ nhận: ops:pull, ops:dead-man)
      2 !== 0

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: tay-r3-THAT-20261209T105812Z
  exit_code: 0
  verifier: suite pipeline_that trọn (cd pipeline && npm run test:that)
  verified_at: 2026-12-09T11:36:37Z
  status: PASS — 37/37, chạy một mình trên M5 — chạy tay trên M5 ngoài lượt kit, 2305 s, tải trước 3.52 7.84 7.06, tải sau 4.66 5.35 5.05; log .acceptance-runs/dead-man-ngoai-may/s4-lenh-dai/tay-r3-THAT-20261209T105812Z.log
  output: |
    ℹ tests 37
    ℹ pass 37
    ℹ fail 0

- cmd: cd app && node --import tsx --test --test-name-pattern=VT-AC-8 tests/viewer-the-duyet.test.tsx
  run_id: tay-r3-VTAC8-20261209T101508Z
  exit_code: 0
  verifier: ca VT-AC-8 của app_ui (app/tests/viewer-the-duyet.test.tsx)
  verified_at: 2026-12-09T10:15:10Z
  status: PASS — số điểm vào nâng 36 → 37 khớp đĩa — chạy tay trên M5 ngoài lượt kit, 2 s, tải trước 6.74 4.88 4.63, tải sau 6.74 4.88 4.63; log .acceptance-runs/dead-man-ngoai-may/s4-lenh-dai/tay-r3-VTAC8-20261209T101508Z.log
  output: |
    ✔ VT-AC-8 kiểm kê route (215.314708ms)
    ℹ tests 1
    ℹ pass 1
    ℹ fail 0

- cmd: node --test scripts/cap-token-may.test.mjs scripts/dead-man.test.mjs
  run_id: tay-r3-SCRIPTS-DOI-20261209T101510Z
  exit_code: 0
  verifier: hai tệp test scripts mà vòng 3 sửa (scripts/dead-man.test.mjs, scripts/cap-token-may.test.mjs)
  verified_at: 2026-12-09T10:15:16Z
  status: PASS — gồm ma trận khongXet và ca 11 lượt connected null — chạy tay trên M5 ngoài lượt kit, 6 s, tải trước 6.74 4.88 4.63, tải sau 7.16 4.99 4.67; log .acceptance-runs/dead-man-ngoai-may/s4-lenh-dai/tay-r3-SCRIPTS-DOI-20261209T101510Z.log
  output: |
    ℹ tests 23
    ℹ pass 23
    ℹ fail 0

## Soát của người chấm (GS giao vòng 3, 09/12)

### dm-s03 chỉ đóng khi connected === true

`evidence/cham-r3-dm-s03-bien-the.txt` (tệp thử `…bien-the.mjs.txt`, chạy trên `chayLuot` thật, issue giả trong bộ nhớ, đồng hồ cấy; facts luôn tươi). S03 đứt từ lượt 1, mỗi lượt 30′:

1. connected null ở lượt 4–7, rồi false, true ở lượt 10 → 1 issue dm-s03, đóng đúng ở lượt 10.
2. connected false, down_since mới (< 60′) ở lượt 4–7 → 1 issue, đóng ở lượt 10.
3. connected false, thiếu down_since → 1 issue, đóng ở lượt 10.
4. Thiếu hẳn khối s03 ở lượt 4–7 → dm-doc-hong mở, dm-s03 giữ, đóng ở lượt 10.
5. true ở lượt 5 rồi đứt lại từ T+180′ → 2 issue (đúng: hai chuỗi đứt thật), issue đầu đóng ở lượt 5.
6. null mãi từ lượt 4 → 1 issue, không bao giờ đóng.

6/6 đúng: issue chỉ đóng ở true, không mở trùng trong cùng một chuỗi đứt. Lỗ biến thể null người chấm tái hiện ở vòng 2 đã kín.

### Hồ sơ viewer-the-duyet có thành cũ vì số 37 không

`evidence/cham-r3-ho-so-viewer-cu.txt`: `stale_scope: paths`. Sáu hồ sơ đã ký nhắc `app/tests/viewer-the-duyet.test.tsx` (dong-bang-stage-b-resolve, the-duyet-du-can-cu, the-duyet-hien-nguoi-dang, the-duyet-nguoi-nhieu-nhieu, tin-rao-tren-invest, viewer-khong-thay-the-duyet) đều đã có 5–13 commit đổi tệp đó trên main sau mốc ghim của chúng — đã cũ theo paths từ trước VH4. PR này không chạm thư mục `_acceptance` nào của chúng, nên lưới trước-merge kèm `--base` không gọi tên chúng. Không phát sinh hồ sơ cũ mới; không ghi phát hiện; không ghim lại hồ sơ nào.

### SL-AC-4 đỏ do danh sách scope cho phép

`evidence/cham-r3-sl-ac4-doi-chung.txt`: `app/tests/so-lenh.test.tsx:236` cấp token `ops:read` qua bộ cấp thật để thử ca «token có thật nhưng thiếu scope ops:pull». Từ c9b465b0, `SCOPE_CHO_PHEP = [ops:pull, ops:dead-man]` từ chối `ops:read` (thoát 2), `capToken` đòi thoát 0 nên ca đỏ. Đối chứng: chỉ thay `scripts/cap-token-may.mjs` bằng bản main thì ca xanh. Vòng 2 không bắt được vì chỉ chạy nhắm hai mục, không chạy app_ui trọn. Hướng sửa (P3, cần GS phán vì chạm test đã ký của hồ sơ khác): cấy scope cấp được nhưng không phải ops:pull, vd `ops:dead-man`; ý ca giữ nguyên.

### Danh sách scope và mốc dùng cuối

Danh sách scope cho phép không đổi từ vòng 2 (đã đo 10/10 ca ở `evidence/cham-r2-scope-cli.txt`). Ghi `last_used_at` mỗi lượt gọi vẫn như vòng 1 (phát hiện thấp trong review-findings.md).

## Bàn đo trên M5

- Chấm ở mã fe126b0cd8921918a9447b1cb84aece6115555dd (nhánh feat/dead-man-ngoai-may, chứa hồ sơ vòng 2 e369ce3e). Lượt kit `wf_5f31b029-ecd` (vòng 3, args cắt bỏ E4, app_ui, pipeline_that — `s4-args-r3.json`).
- Hai điều kiện M5 kiểm trước khi chạy: cờ một app_ui (`APP_UI-DANG-DUNG`) và tải 1′. app_ui khởi 10:46Z khi không pipeline_that nào khác chạy (tải 3,98); pipeline_that khởi 10:58Z một mình (tải 3,52).
- ON12-AC-5 đỏ do DB M5 thiếu loại kiểm trong 7 ngày — đỏ y như vòng 1, không do nhánh, không tính vào kết luận.
- E4 không chạy trên M5. Không DB nào của lượt còn lại; không ghi vào `oneinvest_may_thu` hay `oneinvest`.

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay.

Baseline khong do: evals.yaml không đổi từ lần đo cuối (round 1); trường baseline của từng eval ghi n-a. Không có eval nào bị liệt kê là không-phân-biệt.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: REJECT trên M5 ở 94dac1ae — eval xanh, nhưng pipeline_a (entrypoint-symlink bắt scripts/dead-man.test.mjs) và app_ui (VT-AC-8 thiếu route trong bảng kiểm kê) đỏ do nhánh; người chấm tái hiện dm-s03 đóng «Đã hồi» khi facts cũ.
Round 2: REJECT trên M5 ở c9b465b0 — pipeline_a và dm-s03 facts cũ đã sửa, mọi eval máy và sáu suite kit xanh, cap-token-may từ chối mọi scope cấy; còn VT-AC-8 đỏ 37 !== 36 (số điểm vào chưa nâng). E6 hội đồng chưa chắc. E4 chờ Mac mini.
Round 3: REJECT trên M5 ở fe126b0c — VT-AC-8 xanh, dm-s03 chỉ đóng khi S03 nối lại thật (6/6 biến thể đúng), mọi eval máy, sáu suite kit và pipeline_that xanh, E6 hội đồng đề xuất PASS; còn app_ui SL-AC-4 đỏ do danh sách scope cho phép (vòng 2) từ chối scope ops:read mà test Sổ Lệnh cấy. E4 chờ Mac mini.
