---
schema_version: 2
feature_slug: dead-man-ngoai-may
verdict: REJECT
failed_evals: []
reason: "Vòng 2 ở c9b465b0. Hai lỗi vòng 1 đã sửa: pipeline_a xanh (AC-3 entrypoint-symlink không còn bắt dead-man.test.mjs), dm-s03 khi facts cũ giữ một issue (ca 11 lượt xanh, đột biến về mã vòng 1 thì đỏ). Còn một lỗi do nhánh: app_ui ca VT-AC-8 (app/tests/viewer-the-duyet.test.tsx:625) đỏ 37 !== 36 — route dead-man đã thêm vào KIEM_KE nhưng số điểm vào chưa nâng 36 → 37. Mọi eval máy xanh (E1, E2, E3, E5); E6 hội đồng chưa chắc (UNCERTAIN). E4 chưa chạy: chạy chính thức trên Mac mini. Danh sách scope cho phép của cap-token-may từ chối mọi scope lạ người chấm cấy. Phát hiện ngoài hợp đồng mới, người chấm tái hiện: dm-s03 vẫn bị đóng «Đã hồi» rồi mở bản trùng khi bản tin còn tươi nhưng trạng thái S03 là null."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: c9b465b09cfda79a59385937dab777ad6f6eeeab
human_signoff:
---

# Evidence Report: dead-man-ngoai-may

Round 2. Lượt kit (`wf_b8011464-b62`, chạy lại trọn, `--no-carry`) chạy E1, E2, E3, E5, E6 và sáu lệnh suite (agent, app, pipeline_a, pipeline_b, ui_lint_rules, portal_static) — đều xanh. app_ui không chạy trọn ở vòng này: phần app của vòng 2 chỉ đổi `app/tests/viewer-the-duyet.test.tsx`, nên người chấm chạy nhắm ca VT-AC-8 (đỏ ở vòng 1) và hai tệp test scripts vòng 2 sửa, mỗi lượt một dòng `suite-tay`. Kết luận REJECT vì VT-AC-8 vẫn đỏ do nhánh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1, AC-2 | test | PASS |
| E2 | AC-3 | test | PASS |
| E3 | AC-4, AC-5, AC-6 | test | PASS |
| E5 | AC-8 | test | PASS |
| E6 | AC-9 | judgment | UNCERTAIN (hội đồng chưa chắc, chờ human_override) |
| E4 | AC-7 | script | chưa chạy ở lượt M5 — chạy chính thức trên Mac mini (log máy thu không chép sang M5) |

## Evidence

- eval: E1
  run_id: minted-dead-man-ngoai-may-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: app/tests/dead-man-route.test.tsx
  verified_at: 2026-12-09T09:53:42Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_dm --chay node --import tsx --test --test-concurrency=1 tests/dead-man-route.test.tsx
    ℹ duration_ms 884.141708

- eval: E2
  run_id: minted-dead-man-ngoai-may-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: pipeline/lib/ops-flow-down-since.test.mjs
  verified_at: 2026-12-09T09:53:42Z
  output: |
    node --test pipeline/lib/ops-flow-down-since.test.mjs
    ℹ duration_ms 61.78725

- eval: E3
  run_id: minted-dead-man-ngoai-may-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/dead-man.test.mjs
  verified_at: 2026-12-09T09:53:42Z
  output: |
    node --test scripts/dead-man.test.mjs
    ℹ duration_ms 4472.577542

- eval: E5
  run_id: minted-dead-man-ngoai-may-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/dead-man-workflow.test.mjs
  verified_at: 2026-12-09T09:53:42Z
  output: |
    node --test scripts/dead-man-workflow.test.mjs
    ℹ duration_ms 54.998166

### Judgment

Panel đề xuất cho E6 (ba góc nhìn). Người điền human_override ở Cổng 2.

- eval: E6
  judged_by: judge-subagent (fresh context), lens domain-correctness
  verdict: UNCERTAIN
  rationale: Năm việc trong design doc có đủ thứ tự, lệnh đầy đủ và dấu hiệu đúng/sai. Token đọc đi qua ống thẳng vào `gh secret set`, token Issues dán vào lời nhắc ẩn, không bước nào bắt agent cầm token. Hai chỗ chưa chắc khi chỉ có hai tệp này. Một là điều kiện cho `--qua-mgmt` (khoá Management API lấy ở đâu, đặt biến môi trường nào) không được nêu. Hai là việc script in token đúng một dòng ra stdout và lời nhắn ra stderr chỉ là lời khẳng định trong doc, chưa kiểm được.
  required_evidence:
    - Một câu trong design doc hoặc runtime-map nêu điều kiện tiên quyết của `--qua-mgmt` (biến môi trường hay khoá Supabase Management API cần có sẵn trên Mac mini, lấy ở đâu). Nếu chạy lệnh bước 1 và 5 mà chưa có thì lệnh báo lỗi gì cũng nên ghi. Chỗ lấy: mục «Ai làm gì sau gộp» của design doc, hoặc phần usage của `scripts/cap-token-may.mjs --help`.
    - Bằng chứng cho khẳng định «script in token đúng một dòng ra stdout, lời nhắn ra stderr». Có thể là test của `scripts/cap-token-may.mjs` (chạy với stdout bắt riêng) hoặc một người chưa đọc mã chạy thử bước 1 trên DB thử. Chỗ lấy: tệp test trong `scripts/` hoặc `_acceptance/dead-man-ngoai-may/evidence/`.
  human_override:  # chi nguoi ghi

- eval: E6
  judged_by: judge-subagent (fresh context), lens operational-feasibility
  verdict: UNCERTAIN
  rationale: Năm bước theo đúng thứ tự mà hai tài liệu mô tả. Token đọc chảy thẳng qua ống vào `gh secret set`, token Issues dán vào lời nhắc ẩn, không bước nào đưa token cho agent. Hai tài liệu không nói `--qua-mgmt` cần điều kiện gì (khoá Management API lấy ở đâu, máy nào có sẵn). Người chưa đọc mã có thể kẹt ở bước 1 mà không biết lý do, nên chưa đủ căn cứ để PASS.
  required_evidence:
    - Một câu trong mục «Ai làm gì sau gộp» của docs/superpowers/specs/2026-12-05-dead-man-ngoai-may-design.md, hoặc trong mục dead-man của runtime-map.md, nêu điều kiện tiên quyết của `cap-token-may.mjs --qua-mgmt` (biến môi trường hay khoá nào, lấy ở đâu, đã có sẵn trên Mac mini chưa). Có câu này thì người chưa đọc mã chạy được bước 1 mà không cần hỏi agent.
    - Một dòng trong cùng mục nói rõ hành vi khi bước 1 lỗi: `cap-token-may` thoát khác 0 hay in rỗng thì `gh secret set` không được ghi một secret rỗng. Hai tài liệu hiện không nói điều này.
  human_override:  # chi nguoi ghi

- eval: E6
  judged_by: judge-subagent (fresh context), lens spec-alignment
  verdict: PASS
  rationale: Mục «Ai làm gì sau gộp» của design doc nêu đủ năm việc theo thứ tự, mỗi việc có lệnh và nơi bấm cụ thể. Token đọc đi qua ống từ `cap-token-may.mjs` vào `gh secret set`, script in token ra stdout đúng một dòng. Token Issues dán vào lời nhắc ẩn của `gh`. Việc bật, chạy tay, gỡ và thu hồi không dùng token nào. Mục dead-man trong runtime-map khớp với doc và trỏ về mục này. Người làm là Mạnh, không phải agent.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-dead-man-ngoai-may-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-09T09:53:42Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-dead-man-ngoai-may-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-09T09:53:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-dead-man-ngoai-may-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-09T09:53:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-dead-man-ngoai-may-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-09T09:53:42Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-dead-man-ngoai-may-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-09T09:53:42Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-dead-man-ngoai-may-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-09T09:53:42Z

- cmd: cd app && node --import tsx --test --test-name-pattern=VT-AC-8 tests/viewer-the-duyet.test.tsx
  run_id: tay-r2-VTAC8-20261209T100833Z
  exit_code: 1
  verifier: ca VT-AC-8 của app_ui (app/tests/viewer-the-duyet.test.tsx)
  verified_at: 2026-12-09T10:08:34Z
  status: FAIL do nhánh — route dead-man đã khai trong KIEM_KE nhưng số điểm vào ở dòng 625 vẫn là 36, đĩa có 37 — chạy tay trên M5 ngoài lượt kit, 1 s, tải trước 4.32 3.78 4.46, tải sau 4.32 3.78 4.46; log .acceptance-runs/dead-man-ngoai-may/s4-lenh-dai/tay-r2-VTAC8-20261209T100833Z.log
  output: |
    ▶ VT-AC-8 kiểm kê route
      ✖ VT-AC-8 bảng kiểm kê khớp đĩa và hàm che (94.186625ms)
    ✖ VT-AC-8 kiểm kê route (134.912666ms)
    ℹ tests 1
    ℹ pass 0
    ℹ fail 1
    ✖ failing tests:
    ✖ VT-AC-8 bảng kiểm kê khớp đĩa và hàm che (94.186625ms)
      AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
      37 !== 36

- cmd: node --test scripts/cap-token-may.test.mjs scripts/dead-man.test.mjs
  run_id: tay-r2-SCRIPTS-DOI-20261209T100834Z
  exit_code: 0
  verifier: hai tệp test scripts mà vòng 2 sửa
  verified_at: 2026-12-09T10:08:38Z
  status: PASS — 21/21, gồm ca 11 lượt dm-s03 và ca danh sách scope cho phép khớp các cửa kiemTokenMay — chạy tay trên M5 ngoài lượt kit, 4 s, tải trước 4.32 3.78 4.46, tải sau 4.29 3.78 4.45; log .acceptance-runs/dead-man-ngoai-may/s4-lenh-dai/tay-r2-SCRIPTS-DOI-20261209T100834Z.log
  output: |
    ℹ tests 21
    ℹ pass 21
    ℹ fail 0

## Soát của người chấm (GS giao vòng 2, 09/12)

### Danh sách scope cho phép của scripts/cap-token-may.mjs

`evidence/cham-r2-scope-cli.txt` (không DB, exec giả, HOME tạm; tệp thử `evidence/cham-r2-scope-cli.mjs.txt`): `SCOPE_CHO_PHEP = ["ops:pull","ops:dead-man"]`. Người chấm cấy sáu scope lạ ngoài các ca P3 đã có: `ops:ingest` và `ops:coverage` (tên cửa có thật trong app), `ops:dead-man:x`, `ops:dead-man` kèm ký tự rỗng bề rộng, `OPS:DEAD-MAN`, cặp `ops:pull,admin:all`. Cả sáu bị từ chối (thoát 2, không câu SQL nào). Bốn đối chứng dương được cấp (thoát 0, một câu SQL): `ops:dead-man`, `ops:pull,ops:dead-man`, `ops:pull` có khoảng trắng hai đầu, `ops:dead-man,` có dấu phẩy thừa. 10/10 ca đúng mong đợi. Phía route khớp chính xác (đã đo ở vòng 1, `evidence/cham-r1-scope-route.txt`; vòng 2 không đổi `app/src`). Ca mới của P3 so danh sách với mọi cửa `kiemTokenMay(req, "...")` trong app/src, nên thêm cửa mà quên danh sách là đỏ.

### Ca 11 lượt dm-s03

- Đột biến (`evidence/cham-r2-dm-s03-dot-bien.txt`): chạy test ở c9b465b0 trên `scripts/dead-man.mjs` và `scripts/lib/dead-man.mjs` của mã vòng 1 (78b683d6), hai ca mới đỏ («một chuỗi đứt mở 2 issue dm-s03»); trên mã vòng 2 thì xanh. Ca đo đúng nhánh nó sửa.
- Tái hiện kịch bản vòng 1 trên mã mới (`evidence/cham-r2-dm-s03-tai-hien.txt`): dm-s03 mở ở T+90′ và giữ suốt lúc facts cũ; tổng một issue dm-s03; dm-facts mở ở T+210′, đóng ở T+270′ khi máy đẩy lại. Lỗi vòng 1 đã hết.
- Biến thể người chấm thêm (`evidence/cham-r2-dm-s03-bien-the-null.txt`, tệp thử `…bien-the-null.mjs.txt`): facts LUÔN tươi, nhưng lượt 4–7 bản tin có `s03.connected = null`, `down_since = null` (log heartbeat vắng hay đọc lỗi), S03 thực vẫn đứt. Kết quả: dm-s03 bị ĐÓNG «Đã hồi theo lượt dead-man.» ở T+150′ rồi mở issue thứ hai ở T+270′. Kit cũng nêu đúng lỗ này (phát hiện ngoài hợp đồng, mức trung bình, đề xuất hợp đồng mới). `khongXet` chỉ phủ facts cũ, chưa phủ trạng thái S03 chưa biết.

### soat-tang-a

`pipeline/scripts/soat-tang-a.test.mjs` nằm trong nửa a; lượt pipeline_a của kit vòng 2 xanh trọn.

## Bàn đo trên M5

- Chấm ở mã c9b465b09cfda79a59385937dab777ad6f6eeeab (nhánh feat/dead-man-ngoai-may, chứa hồ sơ chấm vòng 1 78b683d6). Lượt kit `wf_b8011464-b62` (vòng 2, `--no-carry`, args cắt bỏ E4, app_ui, pipeline_that — `s4-args-r2.json`).
- Cổng tải M5 kiểm trước lượt: tải 1′ 2,77 lúc khởi; một pipeline_that của phiên khác đang chạy nên app_ui trọn và pipeline_that của hàng này không chạy chồng.
- app_ui không chạy trọn: kết quả đã chốt bởi ca VT-AC-8 đỏ, phần app vòng 2 chỉ đổi đúng tệp test ấy, và M5 đang có PX1, HT61, VH15 chờ khe app_ui. Vòng 1 app_ui trọn có đúng hai ca đỏ (VT-AC-8 do nhánh, ON12-AC-5 do dữ liệu DB M5).
- Job scripts trọn của CI không chạy lại: vòng 2 chỉ đổi hai tệp test scripts, chạy nhắm xanh 21/21; vòng 1 job trọn có hai ca đỏ không do nhánh (chep-db-sang-m5, JST-AC-9).
- E4 và pipeline_that không chạy trên M5 vòng này. Không DB nào của lượt còn lại; không ghi vào `oneinvest_may_thu` hay `oneinvest`.

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay

Eval không-phân-biệt (xanh cả trên HEAD lẫn baseline): none.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: REJECT trên M5 ở 94dac1ae — eval xanh, nhưng pipeline_a (entrypoint-symlink bắt scripts/dead-man.test.mjs) và app_ui (VT-AC-8 thiếu route trong bảng kiểm kê) đỏ do nhánh; người chấm tái hiện dm-s03 đóng «Đã hồi» khi facts cũ.
Round 2: REJECT trên M5 ở c9b465b0 — pipeline_a và dm-s03 facts cũ đã sửa, mọi eval máy và sáu suite kit xanh, cap-token-may từ chối mọi scope cấy; còn VT-AC-8 đỏ 37 !== 36 (số điểm vào chưa nâng). E6 hội đồng chưa chắc. E4 chờ Mac mini.
