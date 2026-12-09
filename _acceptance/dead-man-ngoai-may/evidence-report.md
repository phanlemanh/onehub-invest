---
schema_version: 2
feature_slug: dead-man-ngoai-may
verdict: REJECT
failed_evals: []
reason: "Vòng 1 ở 94dac1ae. Mọi eval đã chạy đều xanh (E1, E2, E3, E5 máy; E6 hội đồng đề xuất PASS), nhưng hai lệnh suite đỏ do chính nhánh: pipeline_a (pipeline/scripts/entrypoint-symlink.test.mjs «AC-3 không còn khuôn cũ» bắt tệp mới scripts/dead-man.test.mjs — tệp nhắc argv[1] của gh giả cùng import.meta.url) và app_ui (app/tests/viewer-the-duyet.test.tsx VT-AC-8 «route chưa khai trong bảng kiểm kê: src/app/api/v1/ops/dead-man/route.ts»). Đỏ không do nhánh, ghi rõ, không đổi verdict: app_ui ON12-AC-5 (dữ liệu DB M5), job scripts chep-db-sang-m5 (nền đỏ đã chấp nhận) và JST-AC-9 (so origin/main, nhánh tụt 1074 commit). E4 chưa chạy: chạy chính thức trên Mac mini theo kế hoạch đã duyệt. pipeline_that không chạy vòng này (verdict đã chốt). Người chấm tái hiện được phát hiện mức cao ngoài hợp đồng: dm-s03 bị đóng «Đã hồi» khi facts cũ rồi mở bản trùng."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 94dac1ae8a5affa4be187fe93a202d03d2e7b01c
human_signoff:
---

# Evidence Report: dead-man-ngoai-may

Round 1. Lượt kit (`wf_be20d082-9ee`) chạy E1, E2, E3, E5, E6 và sáu lệnh suite; app_ui và job scripts của CI chạy tay trên M5 ngoài lượt kit, mỗi lượt một dòng `suite-tay` trong run-log. Kết luận REJECT vì hai lệnh suite đỏ do nhánh (pipeline_a, app_ui); mọi eval đã chạy đều xanh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1, AC-2 | test | PASS |
| E2 | AC-3 | test | PASS |
| E3 | AC-4, AC-5, AC-6 | test | PASS |
| E5 | AC-8 | test | PASS |
| E6 | AC-9 | judgment | PASS (đề xuất, chờ human_override) |
| E4 | AC-7 | script | chưa chạy ở lượt M5 — chạy chính thức trên Mac mini (kế hoạch đã duyệt ở Cổng 1.5; log máy thu không chép sang M5) |

## Evidence

- eval: E1
  run_id: minted-dead-man-ngoai-may-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test
  verified_at: 2026-12-09T09:03:35Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_dm --chay node --import tsx --test --test-concurrency=1 tests/dead-man-route.test.tsx
    ℹ duration_ms 1307.090375
    __EXIT=0

- eval: E2
  run_id: minted-dead-man-ngoai-may-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test
  verified_at: 2026-12-09T09:03:35Z
  output: |
    node --test pipeline/lib/ops-flow-down-since.test.mjs
    ℹ duration_ms 49.184917
    __EXIT=0

- eval: E3
  run_id: minted-dead-man-ngoai-may-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test
  verified_at: 2026-12-09T09:03:35Z
  output: |
    node --test scripts/dead-man.test.mjs
    ℹ duration_ms 4731.984417
    __EXIT=0

- eval: E5
  run_id: minted-dead-man-ngoai-may-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test
  verified_at: 2026-12-09T09:03:35Z
  output: |
    node --test scripts/dead-man-workflow.test.mjs
    ℹ duration_ms 51.306833
    __EXIT=0

- eval: E6
  judged_by: judge panel (fresh context), đề xuất PASS
  verdict: PASS
  rationale: Ba thấu kính đều đề xuất PASS (xem bên dưới). Đề xuất của máy, chưa phải chữ ký người.
  human_override:  # chi nguoi ghi

Hội đồng đề xuất cho E6 (AC-9, judgment):
- domain-correctness: PASS — Mục «Ai làm gì sau gộp» liệt kê đủ năm việc theo thứ tự, mỗi việc có lệnh cụ thể. Token đọc đi qua ống từ `cap-token-may.mjs` vào `gh secret set`, và token Issues dán vào lời nhắc ẩn của `gh`. Token Issues giới hạn một kho (`onehub-coord`, chỉ Issues). Phần kiểm và phần gỡ/thu hồi nêu dấu hiệu đạt hay lỗi, nên không bước nào cần agent cầm token. runtime-map mục dead-man tóm tắt cơ chế và trỏ về đúng mục đó.
- operational-feasibility: PASS — Mục «Ai làm gì sau gộp» có đủ năm việc theo thứ tự, mỗi việc kèm lệnh chép được. Việc 1 đưa token từ `cap-token-may.mjs` qua ống vào `gh secret set`, việc 2 dán token Issues vào lời nhắc ẩn của `gh`, nên token không hiện ra màn. Việc 4 nêu cách đọc kết quả và lối xử lý khi gặp 401, 403 hay mã 1. Việc 5 gỡ và thu hồi theo từng lệnh, và mọi bước đều do Mạnh gõ, không bước nào đòi agent cầm token. Mục dead-man trong runtime-map khớp với design doc và trỏ về năm việc đó.
- spec-alignment: PASS — Mục «Ai làm gì sau gộp» nêu đủ năm việc theo thứ tự (cấp token, tạo token Issues, bật công tắc, chạy tay, gỡ và thu hồi), mỗi việc có lệnh hoặc đường bấm cụ thể. Token đọc đi từ `cap-token-may.mjs` qua ống vào `gh secret set`, token Issues dán vào lời nhắc ẩn, và bước nào cũng do Mạnh tự gõ nên agent không cầm token. Runtime-map liệt kê công tắc, hai secret và trỏ về năm việc đó, còn bước kiểm có dấu hiệu đọc kết quả (`giu`, mã 401/403, mã 1) và cách xử lý.

human_override của E6 để trống cho người quyết ở Cổng 2.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-dead-man-ngoai-may-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-09T09:03:35Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-dead-man-ngoai-may-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-09T09:03:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-dead-man-ngoai-may-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-09T09:03:35Z
  note: Lệnh này không gắn eval nào và đỏ. 495 ca, 473 qua, 1 đỏ, 21 bỏ qua. Ca đỏ là `scripts/entrypoint-symlink.test.mjs:134`, «AC-3 không còn khuôn cũ»; thông điệp: «AC-3 còn lối vào khuôn cũ: scripts/dead-man.test.mjs». Tức là test hồi quy của pipeline quét thấy tệp test mới `scripts/dead-man.test.mjs` còn dùng khuôn lối vào cũ. Cần sửa (đổi tệp mới theo khuôn mới hoặc khai ngoại lệ có chủ ý) rồi chấm lại.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-dead-man-ngoai-may-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-09T09:03:35Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-dead-man-ngoai-may-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-09T09:03:35Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-dead-man-ngoai-may-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-09T09:03:35Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: tay-r1-APPUI-20261209T093449Z
  exit_code: 1
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-09T09:45:15Z
  status: FAIL — 2 ca đỏ: VT-AC-8 do nhánh (route mới chưa khai trong bảng kiểm kê của viewer-the-duyet); ON12-AC-5 do dữ liệu DB local của M5 (cần ≥ 2 loại kiểm trong 7 ngày), tệp không thuộc diff — chạy tay trên M5 ngoài lượt kit, 626 s, tải trước 3.44 6.08 5.19, tải sau 11.88 11.80 8.74; log .acceptance-runs/dead-man-ngoai-may/s4-lenh-dai/tay-r1-APPUI-20261209T093449Z.log
  output: |
    ℹ tests 1411
    ℹ pass 1395
    ℹ fail 2
    ℹ skipped 14
    ✖ VT-AC-8 bảng kiểm kê khớp đĩa và hàm che — AssertionError: route chưa khai trong bảng kiểm kê: src/app/api/v1/ops/dead-man/route.ts (app/tests/viewer-the-duyet.test.tsx:600)
    ✖ ON12-AC-5 bảng kiểm chất lượng trên DB local diễn giải đủ — AssertionError: DB local cần ≥ 2 loại kiểm trong 7 ngày để phép đo có nghĩa (app/tests/ops-nhan-theo-context.test.tsx:355)

- cmd: node scripts/ci-test-local.mjs --job scripts
  run_id: tay-r1-SCRIPTS-20261209T092119Z
  exit_code: 1
  verifier: job scripts của .github/workflows/ci-test.yml qua scripts/ci-test-local.mjs (docker, clone sạch, DB dùng một lần)
  verified_at: 2026-12-09T09:26:48Z
  status: FAIL — 2 ca đỏ, không ca nào của diff: scripts/chep-db-sang-m5.test.mjs (nền đỏ có sẵn, GS chấp nhận 05/12, ghi ở duong-nen.md); JST-AC-9 của scripts/job-step-thoi-luong.test.mjs so với bản origin/main, lệch vì nhánh tụt sau main 1074 commit (tệp không thuộc diff). cap-token-may.test.mjs, dead-man.test.mjs, dead-man-workflow.test.mjs xanh trong job này — chạy tay trên M5 ngoài lượt kit, 329 s, tải trước 4.31 2.82 2.10, tải sau 9.49 7.39 4.42; log .acceptance-runs/dead-man-ngoai-may/s4-lenh-dai/tay-r1-SCRIPTS-20261209T092119Z.log
  output: |
    bản sạch: clone 94dac1ae8a5affa4be187fe93a202d03d2e7b01c → .acceptance-runs/ci-test-module/local/sach
         scripts: node 24 · service kartoza/postgis:17-3.5 5433:5432 · 4 bước (cài phụ thuộc@. · kiểm cú pháp .mjs@. · dựng DB trống từ migration@. · test@.)
    FAIL job scripts: exit 1 (đỏ ở bước «test») · 328s · test 821/850 (fail 2) · bỏ qua 18
    ok   job scripts: tập ca bỏ qua khớp scripts/ci-bo-qua.json (18 ca)
    
    ci-test-local sach: FAIL (1)
    (log trọn của job: .acceptance-runs/dead-man-ngoai-may/s4-lenh-dai/tay-r1-SCRIPTS-20261209T092119Z-sach-scripts.log)
    ✖ scripts/chep-db-sang-m5.test.mjs — 'test failed'
    ✖ JST-AC-9 hai lượt: dãy lời gọi và mã thoát bằng bản origin/main — [nhanh] dãy lời gọi phải bằng bản origin/main (thừa một bước nạp ở đầu dãy so với bản origin/main)

## Soát của người chấm (GS giao 09/12)

### Khuôn scope của scripts/cap-token-may.mjs

- Phía công cụ cấp (`evidence/cham-r1-scope-cli.txt`, không DB, exec giả): khuôn mới `^[a-z]+:[a-z]+(?:-[a-z]+)*$` NHẬN mọi scope có gạch ngang đúng dạng, không riêng `ops:dead-man`: cấy `ops:dead-mans`, `ops:dead-man-x`, `ops:pull-all`, `admin:xoa-du-lieu`, `ops:a-b-c-d-e` và cặp `ops:dead-man,ops:pull-all` đều được cấp (thoát 0, có câu INSERT). Dạng sai (gạch đầu, gạch cuối, hai gạch liền, gạch ở nhóm, gạch dưới, chữ hoa, nháy, sao) bị từ chối thoát 2. Bản gốc nhánh và bản main từ chối mọi scope có gạch ngang, kể cả `ops:dead-man`. Vậy khuôn KHÔNG chỉ mở đúng scope ấy: nó mở cả lớp scope có gạch ngang. Khuôn cũ cũng không phải danh sách cho phép (nhận mọi `[a-z]+:[a-z]+`, vd `admin:all`).
- Phía route (`evidence/cham-r1-scope-route.txt`, lượt `tay-r1-SCOPE-20261209T092130Z`, DB dùng một lần): token mang từng scope cấy, cấp bằng chính cap-token-may vào lược đồ cloud tạm, gọi ba route machine. Mọi scope cấy bị từ chối ở cả ba (dead-man 403, change-requests/pull 403, ingest 401); chỉ `ops:dead-man` được 200 và chỉ ở dead-man. `kiemTokenMay` so khớp đúng phần tử (`scopes.includes(scope)`), nên scope cấp nhầm không mở cửa nào. Tệp thử ra 6 ca đỏ chỉ vì bảng mong đợi của người chấm ghi ingest 403, còn ingest trả 401 (thân `{}` đi nhánh bản tin, chỉ nhận bearer chung); cả hai mã đều là từ chối, số giữ nguyên, không sửa bảng sau khi thấy kết quả. Lượt đầu `tay-r1-SCOPE-20261209T092009Z` hỏng ở mức tệp (tệp thử ngoài cây không tìm được gói pg), không ca nào chạy.
- Kết luận cho GS phán: khuôn rộng hơn lời «chỉ ops:dead-man»; hậu quả hiện chỉ là cấp được token vô dụng khi gõ nhầm, vì phía route khớp chính xác. Hai cách khép: danh sách cho phép (`ops:pull`, `ops:dead-man`) ở cap-token-may, hoặc ghi rõ trong hồ sơ rằng khuôn là kiểm dạng, quyền nằm ở route.

### Hai chỗ lệch kế hoạch

- Khai route ở `app/src/lib/api-surface.ts` (chế độ `machine`): kế hoạch Task 3 không liệt tệp này, nhưng `scripts/check-api-surface.mjs` đòi mọi route có trong sổ; chạy lại ở HEAD: «26/26 route khớp sổ … ĐẠT». Hợp đồng AC-1 đòi chỉ token `ops:dead-man` vào được; chế độ `machine` của sổ khớp đúng điều đó (bộ soát đỏ nếu route machine nhận phiên người). Không lệch hợp đồng.
- Gọi `kiemTokenMay` ngay trong `route.ts`, phần đọc dòng và chọn trường tách sang `chon-truong.ts`: kế hoạch Task 3 Step 3 vốn ghi route gọi `kiemTokenMay(req, "ops:dead-man")`; lệch chỉ là chỗ đặt. E1 xanh trên route thật, phép soát phía route ở trên đi qua route.ts. Ca đối chứng «trả nguyên payload» của E1 gọi `traThan` với hàm chọn trường tiêm vào, nên không đi qua bước kiểm token — đúng phạm vi AC-2 (tập khoá), không làm yếu AC-1. Phát hiện ngoài hợp đồng của kit ghi tham số tiêm này là lệch nếp (mức thấp).
- Ghi chú: `kiemTokenMay` ghi `machine_tokens.last_used_at` mỗi lượt gọi, tức route dead-man có một câu UPDATE mỗi 30′ trên cloud. Mục Never của hợp đồng ghi «route ghi bất cứ thứ gì»; câu ghi này đến từ hàm dùng chung mà kế hoạch đã khai là đầu vào, cùng hành vi với route `ops:pull`. Ghi để GS phán, không tính vào verdict.

### Tái hiện phát hiện mức cao của kit (dm-s03)

`evidence/cham-r1-dm-s03-tai-hien.txt`: chạy `chayLuot` thật với route giả và gh giả (chép từ scripts/dead-man.test.mjs). S03 đứt từ T, không nối lại; facts tươi tới T+120′, máy thu ngừng đẩy, rồi đẩy lại ở T+270′. Kết quả: dm-s03 mở ở T+90′, bị ĐÓNG với lời «Đã hồi theo lượt dead-man.» ở T+210′ (facts 95′, cùng lượt mở dm-facts), rồi MỞ issue dm-s03 thứ hai ở T+270′. Hai issue cho một chuỗi đứt, kèm một lời báo hồi sai. Kit xếp mục này ngoài hợp đồng (đề xuất hợp đồng mới); nếu P3 sửa ở vòng 2 thì phạm vi ấy cần Cổng.

### soat-tang-a

`pipeline/scripts/soat-tang-a.test.mjs` nằm trong nửa a của pipeline (`pipeline/test-nua.json`); lượt pipeline_a trên M5 có đúng một ca đỏ (entrypoint-symlink), nên bộ soát tầng A xanh với trường `health.downSince` mới. `app/tests/soat-tang-a.test.tsx` chạy trong app_ui, không nằm trong hai ca đỏ.

## Bàn đo trên M5

- Chấm ở mã 94dac1ae8a5affa4be187fe93a202d03d2e7b01c (nhánh feat/dead-man-ngoai-may; gốc chung với main e0df21549, nhánh tụt sau main 1074 commit). Lượt kit `wf_be20d082-9ee` (vòng 1, args cắt bỏ E4, app_ui, pipeline_that — `s4-args-r1.json`).
- Cổng tải M5 kiểm trước mỗi lượt: tải 1′ < 9 (pipeline_that < 6), không app_ui hay pipeline_that khác đang chạy, app_ui giữ cờ chung.
- Làn tay tuần tự: SCOPE (soát của người chấm, hai lượt), job scripts (ci-test-local, docker), app_ui (một mình, chờ tải 8′).
- E4 không chạy trên M5: log máy thu không chép sang M5 (lời Mạnh 26/11 chỉ phủ DB). Chạy chính thức trên Mac mini bằng lệnh của evals.yaml.
- pipeline_that không chạy vòng này: verdict đã chốt bởi hai suite đỏ do nhánh; chạy ở vòng sau cùng mọi suite.
- Không DB nào của lượt còn lại sau khi chấm; không ghi vào `oneinvest_may_thu` hay `oneinvest`.

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều không đo được baseline (xem dưới), không có eval nào xanh cả trên baseline lẫn HEAD.

Baseline không đo:
- cd app && bash ../db/db-thu.sh oneinvest_suite_dm --chay node --import tsx --test --test-concurrency=1 tests/dead-man-route.test.tsx: bỏ qua baseline: tệp app/tests/dead-man-route.test.tsx có ở cây đang kiểm nhưng chưa có ở merge-base e0df215492a0e11aeafe180cf04e8d26c0b0c7f4 — eval mới, chạy trên code cũ không phân biệt gì
- node --test pipeline/lib/ops-flow-down-since.test.mjs: bỏ qua baseline: tệp pipeline/lib/ops-flow-down-since.test.mjs có ở cây đang kiểm nhưng chưa có ở merge-base e0df215492a0e11aeafe180cf04e8d26c0b0c7f4 — eval mới, chạy trên code cũ không phân biệt gì
- node --test scripts/dead-man.test.mjs: bỏ qua baseline: tệp scripts/dead-man.test.mjs có ở cây đang kiểm nhưng chưa có ở merge-base e0df215492a0e11aeafe180cf04e8d26c0b0c7f4 — eval mới, chạy trên code cũ không phân biệt gì
- node --test scripts/dead-man-workflow.test.mjs: bỏ qua baseline: tệp scripts/dead-man-workflow.test.mjs có ở cây đang kiểm nhưng chưa có ở merge-base e0df215492a0e11aeafe180cf04e8d26c0b0c7f4 — eval mới, chạy trên code cũ không phân biệt gì

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, tất định).

## Iterations

Round 1: REJECT trên M5 — eval xanh, nhưng pipeline_a (entrypoint-symlink bắt scripts/dead-man.test.mjs) và app_ui (VT-AC-8 thiếu route trong bảng kiểm kê) đỏ do nhánh; trả về triển khai (P3). E4 chờ lượt Mac mini.
