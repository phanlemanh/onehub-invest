---
schema_version: 2
feature_slug: canh-bao-day-node-on-dinh
verdict: REJECT
failed_evals: ["E6"]
reason: "Vòng 2 ở b79cadff1: E6 (AC-6) ghi đỏ theo phán GS 09/12, cùng luật vòng 1 — lời hứa của AC-6 là chứng bằng vật thật, nhưng ở vế «kiem bỏ xem node» dòng VH15-DO dựng từ plist do chính test ghi (chanDoanDia), không từ câu kiem in; người chấm cấy thêm vế chỉ đổi «—» thành «-» trong câu HỎNG của kiem, probe vẫn báo «đỏ — VH15-DO: node «…» không chạy được», 6/6, thoát 0, nên thước chưa phân biệt lỗi đã cấy. E1–E5, E8 xanh; E7 hội đồng đề xuất PASS; E9 chạy tay trên launchd M5 xanh cả hai chiều. Suite agent đỏ một ca (ghi-tam E8 AC-8) là đỏ có sẵn trên main bd79e86d với bản mẫu M5 (migration 146), VH15 không chạm agent/, PR sửa #729 đang ghim — không phải lý do REJECT (phán GS). app_ui không chạy xong vòng này: người chấm dừng lượt chạy tay ở phút thứ 4 sau phán GS «không cần chờ app_ui», vì E6 đã chốt REJECT. Bốn mục ngoài hợp đồng ở review-findings.md để Mạnh định đoạt ở Cổng Bằng chứng. Không nới ngưỡng nào."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b79cadff1c13a5f6e7af6b258917812e5e034636
human_signoff:
---

# Evidence Report: canh-bao-day-node-on-dinh

Vòng 2. REJECT vì E6 (AC-6) theo phán GS 09/12: thước của AC-6 chưa phân biệt lỗi đã cấy ở vế «kiem bỏ xem node» (xem khối E6). Suite `agent` đỏ một ca có sẵn trên main, không phải lý do REJECT (xem khối suite agent).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | FAIL (thước chưa phân biệt lỗi đã cấy — phán GS) |
| E7 | AC-7 | judgment | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS (chạy tay trên M5 ngoài kit, hai chiều) |

## Evidence

- eval: E1
  run_id: minted-canh-bao-day-node-on-dinh-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_chon_node
  verified_at: 2026-12-09T04:18:44Z
  output: |
    ℹ duration_ms 118.643458

- eval: E2
  run_id: minted-canh-bao-day-node-on-dinh-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_tu_choi
  verified_at: 2026-12-09T04:18:44Z
  output: |
    ℹ duration_ms 87.840667

- eval: E3
  run_id: minted-canh-bao-day-node-on-dinh-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_co_node
  verified_at: 2026-12-09T04:18:44Z
  output: |
    ℹ duration_ms 85.750833

- eval: E4
  run_id: minted-canh-bao-day-node-on-dinh-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_dien_tap
  verified_at: 2026-12-09T04:18:44Z
  output: |
    ℹ duration_ms 350.247708

- eval: E5
  run_id: minted-canh-bao-day-node-on-dinh-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_kiem
  verified_at: 2026-12-09T04:18:44Z
  output: |
    ℹ duration_ms 72.90275

- eval: E6
  run_id: minted-canh-bao-day-node-on-dinh-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh15_cay_node
  verified_at: 2026-12-09T04:18:44Z
  output: |
    cay-node: 5/5 vế đỏ gọi tên, 0 sống
  status: FAIL — phán GS 09/12 (cùng luật vòng 1): lời hứa của AC-6 là chứng bằng vật thật. Probe vòng 2 chỉ tính dòng mang dấu «VH15-DO:» do test dựng từ trạng thái đo; bốn vế execPath, realpath, bỏ từ chối, PATH đã giải gọi tên từ plist sinh ra hay câu cai.mjs in trên bản cấy, và hai vế tự kiểm của người chấm cho «ĐỎ KHÔNG TÊN» đúng như phải (lạc tên; chay sập ngay đầu, không dính node). Nhưng ở vế «kiem bỏ xem node» dòng VH15-DO lấy từ plist do chính test ghi (node-on-dinh.test.mjs:381 qua chanDoanDia, đọc node trên đĩa mà test đã cố ý xoá), không từ câu kiem in. Người chấm cấy thêm một vế chỉ đổi dấu «—» thành «-» trong câu HỎNG của kiem (cai.mjs:211, không dính phép xem node), chạy bản chép của probe ở cùng mã trên M5:
    cay-node: bản không cấy xanh
    vế execPath: đỏ — error: 'VH15-DO: ProgramArguments[0] «/Users/manhphan/.local/node-v24.21.0/bin/node» mang số phiên bản (đoạn «node-v24.21.0»); PATH «/Users/manhphan/.local/node-v24.21.0/bin:/opt/hom
    vế realpath: đỏ — VH15-DO: cai.mjs in «từ chối: node «<tạm>/vh15-cay-qLMS3A/node-v1.0.0/bin/node» mang số phiên bản — nâng node rồi xoá bản cũ thì job chết; dùng --nod
    vế bỏ từ chối: đỏ — VH15-DO: ProgramArguments[0] «<tạm>/vh15-dang-tarball-B1tjE9/node-v24.21.0/bin/node» mang số phiên bản (đoạn «node-v24.21.0»); PATH «/private/var/fol
    vế kiem bỏ xem node: đỏ — VH15-DO: node «<tạm>/vh15-cay-epO1kY/local/bin/node» không chạy được
    vế PATH đã giải: đỏ — error: 'VH15-DO: PATH «<tạm>/vh15-cay-UC97ua/node-v1.0.0/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin» mang số phiên bản (đoạn «node-v1.0.0»)'
    vế kiem đổi gạch (người chấm): đỏ — VH15-DO: node «<tạm>/vh15-cay-UX6phF/local/bin/node» không chạy được
    cay-node: 6/6 vế đỏ gọi tên, 0 sống
  Vế đổi gạch được tính «đỏ gọi tên» với câu y hệt vế «kiem bỏ xem node», 6/6, thoát 0 — thước chưa phân biệt lỗi đã cấy. Hai vế tự kiểm của người chấm (cùng bản chép, chỉ thêm vế):
    === 
    cay-node: 5/5 vế đỏ gọi tên, 0 sống
    rc=0
    === --them-ve-vo-hai
    vế vô hại (tự kiểm): SỐNG — test VH15 vẫn xanh trên bản cấy
    cay-node: 5/6 vế đỏ gọi tên, 1 sống
    rc=1
    === --them-ve-lac-ten
    vế lạc tên (tự kiểm): ĐỎ KHÔNG TÊN — 6 khối lỗi, không khối nào có dòng chẩn đoán «VH15-DO:» chứa «số phiên bản» hay «không chạy được»
    cay-node: 5/6 vế đỏ gọi tên, 0 sống, 1 đỏ không tên
    rc=1
    === --ve-sap
    vế sập đầu chay (người chấm): ĐỎ KHÔNG TÊN — 28 khối lỗi, không khối nào có dòng chẩn đoán «VH15-DO:» chứa «số phiên bản» hay «không chạy được»
    cay-node: 5/6 vế đỏ gọi tên, 0 sống, 1 đỏ không tên
    rc=1

- eval: E8
  run_id: minted-canh-bao-day-node-on-dinh-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh15_vh1b_khong_lui
  verified_at: 2026-12-09T04:18:44Z
  output: |
    node --test cai.test.mjs: fail 0

- eval: E9
  run_id: tay-r2-E9-20261209T041937Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh15_launchd_m5
  verified_at: 2026-12-09T04:24:39Z
  status: PASS — chạy tay trên M5 ngoài lượt kit (cần VH15_CHO_LAUNCHD=1, GS giao 09/12), 302 s, tải trước 2.00 2.98 3.91, tải sau 2.12 2.85 3.62; nhãn thử com.oneinvest.vh15-thu.<pid>, không chạm job thật
  output: |
    launchd-m5: plist com.oneinvest.vh15-thu.90112, node /private/tmp/vh15-launchd.4X3e0T/local/bin/node
    launchd-m5: lượt một ghi log
    launchd-m5: đổi symlink, xoá bản cũ
    launchd-m5: lượt kế ghi log trong 300s (≤ 330)
    launchd-m5: đã bootout, launchctl print không còn nhãn
    launchd-m5: thư mục tạm đã xoá (302s)

- eval: E9 (chiều đối chứng --doi-chung-da-giai)
  run_id: tay-r2-E9-doichung-20261209T042439Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh15_launchd_m5
  verified_at: 2026-12-09T04:30:17Z
  status: PASS — chạy tay trên M5 ngoài lượt kit (cần VH15_CHO_LAUNCHD=1, GS giao 09/12), 338 s, tải trước 2.12 2.85 3.62, tải sau 2.74 2.82 3.34; nhãn thử com.oneinvest.vh15-thu.<pid>, không chạm job thật
  output: |
    launchd-m5: plist com.oneinvest.vh15-thu.98627, node /private/tmp/vh15-launchd.WHFdEU/node-v1.0.0/bin/node
    launchd-m5: lượt một ghi log
    launchd-m5: đổi symlink, xoá bản cũ
    launchd-m5: đối chứng đỏ: không dòng mới sau 330s
    launchd-m5: đã bootout, launchctl print không còn nhãn
    launchd-m5: thư mục tạm đã xoá (338s)
    _acceptance/canh-bao-day-node-on-dinh/probes/launchd-m5.sh: line 118: 98640 Terminated: 15          ( sleep 900; echo "launchd-m5: quá trần 15′ — dừng"; kill -TERM $$ ) 2> /dev/null

### Judgment

- eval: E7
  judged_by: judge-subagent (fresh context), panel đề xuất PASS
  verdict: PASS
  rationale: Ba judge cùng thấy runbook mục «Nâng node trên máy thu» có hai ý (chạy `kiem` sau khi nâng, chạy lại `cai` khi dòng node khác «ổn định»), hồ sơ áp có đủ năm thứ, và không câu nào giao việc cần lời riêng cho agent tự làm.
  votes:
    - domain-correctness: PASS — hồ sơ áp đủ năm thứ (lệnh áp từ main qua tin GIAO cho ZV sau lời riêng của Mạnh, chạy thử `cai.mjs ve`, sao lưu plist, cách lùi, lệnh kiểm sau). Không câu nào cho agent tự nạp launchd, nâng node hay đọc token, và hồ sơ cấm rõ ba việc đó.
    - operational-feasibility: PASS — khi dòng node khác «ổn định» thì chạy lại `cai` qua ZV theo tin GIAO của LL sau lời riêng của Mạnh. Hồ sơ nói rõ agent không tự nạp launchd, không nâng node, không đọc hay in token.
    - spec-alignment: PASS — có bước `kiem` lần hai và chờ một dòng log mới trong 5′. Các câu liên quan đều là lời cấm đối với agent.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 1
  verified_at: 2026-12-09T04:18:44Z
  ghi chú: lệnh này không gắn eval nào và ĐỎ một ca — ✖ E8 AC-8 loại hình ghi tạm không làm căn lên B3; lô đạt thì lên; bậc tin không đổi — AssertionError «AC-8 lô đạt mà căn không lên B3» (agent/tests/ghi-tam.test.ts:379). Đỏ có sẵn trên main bd79e86d với bản mẫu M5 (migration 146): chạy riêng agent/tests/ghi-tam.test.ts trên origin/main bd79e86d3 ở M5 đỏ y hệt (pass 14, fail 1); chạy lại một mình cả suite ở b79cadff1 vẫn đỏ đúng ca ấy (pass 430, fail 1, run_id tay-r2-agent-kiemlai-20261209T043925Z, 306 s). VH15 không chạm agent/. PR sửa #729 đang ghim. Theo phán GS 09/12 ca này không phải lý do REJECT.

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-09T04:18:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-09T04:18:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-09T04:18:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-09T04:18:44Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-09T04:18:44Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-09T04:18:44Z

## Bàn đo trên M5

- Chấm ở b79cadff1c13a5f6e7af6b258917812e5e034636 (nhánh fix/canh-bao-day-node-on-dinh, nền 83b14f901; đã gộp hồ sơ vòng 1 60103cf15), lượt kit `wf_8a34deef-daa` (vòng 2, --no-carry), mở 04:18Z ngày 09/12 lúc tải 1′ 2,21.
- Lượt kit chạy E1–E8 và bảy suite. Suite app_ui tách khỏi lượt kit (vòng 1 bị công cụ ngắt ở 600 s) và chạy tay một mình qua cổng tải sau lượt kit: không có mã: lượt chạy tay mở 04:46Z, người chấm dừng ở phút thứ 4 sau phán GS «không cần chờ app_ui» (E6 đã chốt REJECT); không còn tiến trình hay DB thử sót lại — app_ui vòng này ghi «không chạy xong», không ghi «đạt».
- E9 chạy tay ngoài kit, hai chiều nối nhau, song song lượt kit; sau lượt, launchctl không còn nhãn vh15-thu, thư mục tạm đã xoá.
- Kiểm thêm bản sửa trap của launchd-m5.sh: chạy probe trong nhóm tiến trình riêng với SIGINT mặc định, gửi SIGINT cho cả nhóm ở giây 25 (như Ctrl-C) → thoát 130 ngay, in «bị ngắt — dọn rồi thoát», nhãn launchd đã gỡ, thư mục tạm đã xoá, không tiến trình sót. (Lần thử đầu khởi chạy nền trong shell không tương tác nên SIGINT bị bỏ qua từ lúc vào — lỗi bàn đo của người chấm, không tính.)
- Mục ngoài hợp đồng «vh1b-khong-lui đọc skipped/todo» đã sửa: probe chạy trọn cai.test.mjs trước và thêm lỗi khi lượt chạy báo skipped hay todo khác 0; E8 xanh.
- Kiểm thêm E6 bằng bản chép probe ở thư mục tạm của phiên chấm (chỉ đổi ROOT và thêm vế), không sửa kho.
- Args của lượt kit bỏ khoá thuocChup, cayChup để vừa lời gọi, như các vòng chấm trước trên M5.

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay. Mọi field baseline của round này ghi n-a. Không có eval không-phân-biệt cần liệt kê.

## Variance

none — mọi eval chạy một lần và xác định, không eval nào có phương sai.

## Iterations

Round 1: ở 7e3acdfda — REJECT: E6 đỏ vì probe cay-node đếm chữ regex và câu mong đợi của assert là «đỏ gọi tên» (phán GS). Hồ sơ chấm 60103cf15.
Round 2: ở b79cadff1 — REJECT theo phán GS: E6 đỏ vì ở vế «kiem bỏ xem node» dòng VH15-DO dựng từ plist do test ghi, vế cấy chỉ đổi dấu gạch vẫn được tính «đỏ gọi tên» (6/6). E1–E5, E8, E9 xanh, E7 đề xuất PASS. Suite agent đỏ một ca có sẵn trên main (ghi-tam E8 AC-8, PR #729), không tính. Vòng 3 là vòng cuối theo kit.
