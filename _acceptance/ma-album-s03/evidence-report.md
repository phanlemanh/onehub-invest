---
schema_version: 2
feature_slug: ma-album-s03
verdict: PASS
failed_evals: []
verified_by: M5.chấm-2 (phiên chấm trên M5, làn tay theo phán của GS; E10 do U2 chạy trên Mac mini)
enforcement_mode: strict
bypass_used: false
verified_commit: 2d15236f53f391d4ea2ce17fc83523b0ed888042
human_signoff:
---

# Evidence — ma-album-s03, vòng 3 (S4-r3, vòng cuối trong trần)

Chấm tại `2d15236f53f391d4ea2ce17fc83523b0ed888042` (feat/ma-album-s03), 2026-12-05 03:04Z – 04:31Z. GS mở vòng 3 ngày 05/12. s4-args
round 3 `--no-carry` (vòng trước làm tay, không có run-log để carry). Từ 7c698ea2e tới 2d15236f5 chỉ đổi hai trang tài liệu
(runbook-openclaw-hook, runtime-map), một dòng sổ quyết định (d-…-49) và LO-TRINH.html. Mạnh chọn «Chạy lại E10» (dòng 28, phiên U2
01:07:42Z); E10 chạy lại đúng một lần trong vòng này.

Nơi chạy:
- M5, làn tay: E4–E8, E12a–E12d và bốn suite. Mỗi lần một lệnh, khởi khi tải 1′ dưới 9; app_ui chỉ khởi khi không có `test-concurrency=8` khác.
- Mac mini, do U2 chạy, một lần: E10.
- Dùng lại lượt Mac mini 03–04/12 (ghi-chu-cham.md): E1, E2, E3, E9. `git diff --name-only 6ae7c8b02 2d15236f5` không chạm `paths` của bốn eval này.
- Phiên đọc ngữ cảnh mới (cham-doc): E11.

| Eval | AC | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | script | PASS |
| E11 | AC-10 | judgment | PASS |
| E12a | AC-5 | test | PASS |
| E12b | AC-5 | test | PASS |
| E12c | AC-5 | test | PASS |
| E12d | AC-5 | test | PASS |

E1b khai `status: not-run` (không chạy theo hồ sơ, ngoài bảng). Nguồn kết quả: E1 dùng lại Mac mini ＠ba6ccc95a; E2, E3, E9 dùng lại Mac mini ＠6ae7c8b02; E10 Mac mini, U2 chạy ở vòng 3; còn lại M5 vòng 3.

## Evidence

- eval: E4
  run_id: ma-album-s03-E4-20261205-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_api
  verified_at: 2026-12-05T03:06:22Z
  output: |
    build collector + dist/test/album-meta.test.js: tests 3, pass 3, fail 0 (1 giây)

- eval: E5
  run_id: ma-album-s03-E5-20261205-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_db
  verified_at: 2026-12-05T03:16:58Z
  output: |
    ✔ E5: 077-idempotent + nạp album_meta đúng + hai bộ nạp nhận số mới + transform S03 không đổi + snapshot cũ NULL + DB thiếu cột vẫn nạp
    625 giây; DB lượt oneinvest_album_s03 (localhost:5433, lệnh nguyên văn ở evals.yaml) đã xoá sau lượt

- eval: E6
  run_id: ma-album-s03-E6-20261205-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_do
  verified_at: 2026-12-05T03:06:22Z
  output: |
    tests 8, pass 8, fail 0

- eval: E7
  run_id: ma-album-s03-E7-20261205-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_tien_kiem
  verified_at: 2026-12-05T03:06:30Z
  output: |
    tests 18, pass 18, fail 0 (7 giây)

- eval: E8
  run_id: ma-album-s03-E8-20261205-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_lui
  verified_at: 2026-12-05T03:06:33Z
  output: |
    tests 20, pass 20, fail 0; có ca E8l «không đọc được launchctl → dung-goi-Manh (không bỏ qua lặng)»

- eval: E10
  run_id: ma-album-s03-E10-20261205-r3-macmini
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_patch
  verified_at: 2026-12-05T03:43:05Z
  output: |
    Mac mini, U2 chạy một lần, cây sạch ＠2d15236f5, không biến môi trường thêm; 03:42:50Z–03:43:05Z, 15 giây
    E10 PASS: .patch áp lên 568ed825b ra đúng mã nhánh feat/s03-ma-album-ext (extensions/zalouser) + tài liệu sạch poll / có mapper-runtime

- eval: E1
  run_id: r2-mac-mini-20261203T194744Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_ext
  verified_at: 2026-12-03T19:48:02Z
  output: |
    Dùng lại lượt Mac mini r2-mac-mini-20261203T194744Z ＠ba6ccc95a (ghi-chu-cham.md, bảng «Kết quả Mac mini cho lượt chấm sau»): 15 giây, trần 300.
    paths của E1 không đổi từ ba6ccc95a tới 2d15236f5 (git diff --name-only).

- eval: E2
  run_id: r2-mac-mini-20261204T192440Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_mapper
  verified_at: 2026-12-04T19:24:55Z
  output: |
    Dùng lại lượt Mac mini r2-mac-mini-20261204T192440Z ＠6ae7c8b02 (ghi-chu-cham.md, bảng «Kết quả Mac mini cho lượt chấm sau»): 0 giây, trần 15.
    paths của E2 không đổi từ 6ae7c8b02 tới 2d15236f5 (git diff --name-only).

- eval: E3
  run_id: r2-mac-mini-20261204T192440Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_handler
  verified_at: 2026-12-04T19:25:03Z
  output: |
    Dùng lại lượt Mac mini r2-mac-mini-20261204T192440Z ＠6ae7c8b02 (ghi-chu-cham.md, bảng «Kết quả Mac mini cho lượt chấm sau»): 8 giây, trần 30.
    paths của E3 không đổi từ 6ae7c8b02 tới 2d15236f5 (git diff --name-only).

- eval: E9
  run_id: r2-mac-mini-20261204T192440Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.mas3_dien_tap
  verified_at: 2026-12-04T19:25:18Z
  output: |
    Dùng lại lượt Mac mini r2-mac-mini-20261204T192440Z ＠6ae7c8b02 (ghi-chu-cham.md, bảng «Kết quả Mac mini cho lượt chấm sau»): 15 giây, trần 240; không bật gateway; máy thật không đổi.
    paths của E9 không đổi từ 6ae7c8b02 tới 2d15236f5 (git diff --name-only).

- eval: E12a
  run_id: ma-album-s03-E12a-20261205-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-05T03:27:00Z
  output: |
    495 ca, pass 474, skip 21, fail 0; 293 giây

- eval: E12b
  run_id: ma-album-s03-E12b-20261205-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-05T03:29:10Z
  output: |
    962 ca, pass 960, skip 2, fail 0; 130 giây

- eval: E12d
  run_id: ma-album-s03-E12d-20261205-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-05T03:42:50Z
  output: |
    1421 ca, pass 1407, skip 14, fail 0; 639 giây; khởi ở tải 7.66, không có test-concurrency=8 khác

- eval: E12c
  run_id: ma-album-s03-E12c-20261205-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-05T04:30:57Z
  output: |
    37/37; 2826 giây

### Judgment (E11)

- eval: E11
  verdict: PASS
  verified_by: phiên đọc ngữ cảnh mới (feature-loop:cham-doc), chỉ đọc runtime-map, runbook-openclaw-hook, contract
  rationale: |
    Build, thứ tự cài, tiền kiểm (kể cả MAS3_TR_MOC_LUC, hai lượt cách ≥60′), mốc phán lùi, kiểm hai phía sau khởi động, điều kiện
    lùi, phạm vi lùi, ai canh và các vế AC-10 đều có trong hai tài liệu, khớp contract (runtime-map.md:74-152, runbook:52-114).
    Không chỗ phải đoán nào làm người làm lệch hợp đồng. Bốn chỗ còn phải đoán ghi ở Ngoài hợp đồng.

### Lệnh suite (hồi quy)

| Suite | Mã | Giây | Số ca |
|---|---|---:|---|
| agent | 0 | 287 | 432, pass 431, skip 1 |
| app (tsc + lint) | 0 | 21 | 0 lỗi, 5 cảnh báo lint |
| ui_lint_rules | 0 | 0 | 165/165 |
| portal_static | 0 | 0 | portal-compliance: ĐẠT |
| pipeline_a (E12a) | 0 | 293 | 495, pass 474, skip 21 |
| pipeline_b (E12b) | 0 | 130 | 962, pass 960, skip 2 |
| app_ui (E12d) | 0 | 639 | 1421, pass 1407, skip 14 |
| pipeline_that (E12c) | 0 | 2826 | 37/37 |

## Known limits

Chép từ contract.md (Notes), không đổi:

- Known limits (Mạnh «GT0 theo khuyên» 03/12): chưa chứng gateway thử qua hết startup phases. AC-9 không bật gateway nào; các lượt E9 xanh trước 03/12 cũng không chứng được vế này vì phép đo cũ chỉ tìm chữ «startup phase» trong khi gateway thử có thể đã bị chặn lúc mở. Gateway chạy với bản mới chỉ được kiểm ở bước khởi động lại thật, theo lời giao triển khai riêng.
- Giới hạn đã biết: không có nguồn đối chứng để đo số tin mất trong lúc đứt; chỉ có cận từ số đo Context, tối đa 13 bài trong 90 giây. Phiên thật của tài khoản thu không diễn tập được vì hai kết nối có thể đá nhau (mã 3003, chưa kiểm nguyên nhân). Mục `media` là mượn trường có nghĩa khác, nên mỗi lần nâng runtime phải chạy lại AC-2.
- `group_layout_id` đã có quan sát ủng hộ là khoá gom, chưa đủ để đo ảnh rơi: phản biện 05/11 quét dữ liệu còn sót của hàng đợi trong state gateway, chỉ đếm, 61 nhóm trong khoảng 2 giờ 10 phút có 4 nhóm từ 2 tin, cả 4 cùng người gửi, cùng hội thoại, `id_in_group` khác nhau; 0 trùng `id_in_group`, 0 vượt tổng. Chưa thấy album từ 2 ảnh nào đủ tin; 27/73 nhóm tổng bằng 1; 11/70 lần gặp không có tổng. Thư viện sinh khoá bằng `Date.now()` nên khoá trần có thể đụng giữa các nhóm. Liên làn chưa chạy lại phép quét này. AC-6 đo trong 24 giờ đầu; hai ngưỡng 2%, 5% là tạm, chốt lại sau đó. Phép đo chỉ báo, không chặn ghi.
- Chưa kiểm: plugin `typesafe` đang nạp có đọc `media` không (nguồn tham chiếu không đăng ký hook, bản chạy chưa đọc); các phép chạy bộ chiếu và handler dùng node, gateway chạy bằng bun; chặng monitor → hook với bản build mới. Phiên chạy E2, E3 phải dùng bun nếu được; tiền kiểm AC-7 đọc bản chạy của `typesafe`.
- `schemaVersion`: số kế tiếp lúc gộp; `DATA-CONTRACT` hiện ở 5 nên là 6 nếu không có việc nào gộp trước; không giữ chỗ cho PL5.
- `album_meta` là cột stg, không thêm field canonical, nên chưa cần khai `pipeline/mappings.yaml` (ADR-0011).

## Ngoài hợp đồng

Ghi đủ trong review-findings.md (khuôn kit). Tóm: một mục trung bình (runbook chưa nói còn phải sửa tay openclaw.plugin.json và
chạy registry --refresh không) và ba mục thấp từ E11. Không mục nào chặn.

## Analyst

Baseline không đo: làn tay theo phán GS (không Workflow). Run-log: làn tay không ghi dòng run-log.jsonl; run_id ở trên do phiên chấm
đặt, nhật ký thô từng lệnh ở scratchpad của phiên chấm M5 (không vào git) — cùng giới hạn đã báo GS cho GC2 vòng 5.
`recheck-evidence.cjs` trên báo cáo này đỏ L2 PROVENANCE (12 run_id không có trong run-log.jsonl). Phiên chấm KHÔNG viết tay dòng run-log; cách ghim (re-pin bằng làn máy, hay chấm lại bằng Workflow trên máy có ~/dev/openclaw) để GS quyết.

Dòng baseline của E5 trong báo cáo vòng 1 giữ nguyên văn dưới đây theo phán GS (05/12, cách a: hook git-secrets M5 bắt cả dòng bị xoá; chuỗi là DB thử cục bộ, lệnh nguyên văn ở evals.yaml):

- bash db/db-thu.sh oneinvest_album_s03 >/dev/null && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest_album_s03 node --test pipeline/tests/album-meta-nap.itest.mjs: bỏ qua baseline: tệp pipeline/tests/album-meta-nap.itest.mjs có ở cây đang kiểm nhưng chưa có ở merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval mới, chạy trên code cũ không phân biệt gì

## Variance

Không có eval ngẫu nhiên. Tải lúc chạy: E12d khởi ở 7.66 và kết thúc ở 12.94; E12c khởi ở 7.65 và kết thúc ở 11.13. Không ca đo thời gian nào đỏ.

## Iterations

- r1 (b435ee5003): REJECT [E7, E9, E12d].
- r2: chấm trên M5 03/12 (làn máy, xem cham-m5-0212-dinh-chinh.md) và Mac mini 03–04/12; sửa ở d-…-28, 46, 47, 48.
- r3 (2d15236f5): PASS — mọi eval máy xanh, E10 chạy lại một lần trên Mac mini theo lời Mạnh, E11 PASS.
