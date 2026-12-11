---
schema_version: 2
feature_slug: canh-bao-day-node-on-dinh
verdict: PASS
failed_evals: []
reason: "Vòng 3 chấm lại ở 8af117031 (nhánh đã lấy main 812ff8b9). Lượt kit đầu của vòng 3 (wf_0055c9e9-d80, ở be4433aec) ra REJECT chỉ vì suite agent đỏ ca ghi-tam E8 AC-8, lỗi có sẵn trên main đã sửa ở #729; app_ui chạy tay khi đó đỏ ca E4b, lỗi có sẵn trên main đã sửa ở #737. GS phán: không sửa tay verdict, chờ hai bản sửa gộp, P3 lấy main vào nhánh, chạy một lượt kit mới vẫn tính vòng 3; verdict theo kit. Lượt wf_3ca966b0-36f ra PENDING-JUDGMENT: E1–E6, E8 và mọi suite xanh, E7 chờ Mạnh. app_ui chạy tay ở sha mới xanh. E6 xanh theo phán GS: phép cấy «node:»→«Node:» bị E5 bắt (4 ca kiem đỏ). Bảy mục ngoài hợp đồng ở review-findings.md để Mạnh định đoạt ở Cổng Bằng chứng; giới hạn execPath cũng là mục ngoài hợp đồng. Không nới ngưỡng nào."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 8811d00c4195952e07cb1290c61f9561f3a0309d
human_signoff: Mạnh 2026-12-10
---

# Evidence Report: canh-bao-day-node-on-dinh

Vòng 3, lượt kit thứ hai (wf_3ca966b0-36f) ở 8af11703109e2d61081a91c6f490ba74a611656d. Verdict do kit tính: PENDING-JUDGMENT, E7 chờ Mạnh ở Cổng Bằng chứng. Lượt đầu của vòng 3 (wf_0055c9e9-d80 ở be4433aec) đỏ chỉ vì lỗi có sẵn trên main đã sửa ở #729 (agent ghi-tam) và #737 (app_ui E4b); xem mục «Bàn đo trên M5».

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | judgment | PASS (judge đề xuất, chờ người ký ở Cổng 2) |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS (chạy tay trên launchd M5 ngoài kit, hai chiều, đo ở be4433aec — dùng lại theo phán GS) |

## Evidence

- eval: E1
  run_id: minted-canh-bao-day-node-on-dinh-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_chon_node
  verified_at: 2026-12-09T10:12:14Z
  output: |
    node --test --test-name-pattern 'VH15-AC-1 ' scripts/canh-bao-day/node-on-dinh.test.mjs
    ℹ duration_ms 104.246458

- eval: E2
  run_id: minted-canh-bao-day-node-on-dinh-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_tu_choi
  verified_at: 2026-12-09T10:12:14Z
  output: |
    node --test --test-name-pattern 'VH15-AC-2 ' scripts/canh-bao-day/node-on-dinh.test.mjs
    ℹ duration_ms 112.479209

- eval: E3
  run_id: minted-canh-bao-day-node-on-dinh-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_co_node
  verified_at: 2026-12-09T10:12:14Z
  output: |
    node --test --test-name-pattern 'VH15-AC-3 ' scripts/canh-bao-day/node-on-dinh.test.mjs
    ℹ duration_ms 92.193584

- eval: E4
  run_id: minted-canh-bao-day-node-on-dinh-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_dien_tap
  verified_at: 2026-12-09T10:12:14Z
  output: |
    node --test --test-name-pattern 'VH15-AC-4 ' scripts/canh-bao-day/node-on-dinh.test.mjs
    ℹ duration_ms 542.215959

- eval: E5
  run_id: minted-canh-bao-day-node-on-dinh-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh15_kiem
  verified_at: 2026-12-09T10:12:14Z
  output: |
    node --test --test-name-pattern 'VH15-AC-5 ' scripts/canh-bao-day/node-on-dinh.test.mjs
    ℹ duration_ms 104.036916

- eval: E6
  run_id: minted-canh-bao-day-node-on-dinh-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh15_cay_node
  verified_at: 2026-12-09T10:12:14Z
  output: |
    node _acceptance/canh-bao-day-node-on-dinh/probes/cay-node.mjs
    cay-node: 5/5 vế đỏ gọi tên, 0 sống
  status: PASS — người chấm tự cấy lại, đo ở be4433aec; cai.mjs, node-on-dinh.test.mjs, cai.test.mjs và ba probe không đổi từ đó tới 8af117031 (lần lấy main chỉ đổi scripts/lib/canh-bao/gui.mjs, so-viec.mjs của VH17, không tệp nào ở đây nạp), nên GS cho dùng lại. Bản chép probe ở thư mục tạm của phiên chấm, thêm năm vế «NC» khuôn rỗng và in ma trận vế × khuôn:
    cay-node: bản không cấy xanh
    vế execPath: đỏ — error: 'VH15-DO: ProgramArguments[0] «~/.local/node-v24.21.0/bin/node» mang số phiên bản (đoạn «node-v24.21.0»); PATH «~/.local/node-v24.21.0/bin:/opt/homebrew/bin:/usr/loc
    vế realpath: đỏ — VH15-DO: cai.mjs in «từ chối: node «<tạm>/vh15-cay-eHbIiD/node-v1.0.0/bin/node» mang số phiên bản — nâng node rồi xoá bản cũ thì job chết; dùng --nod
    vế bỏ từ chối: đỏ — VH15-DO: ve không từ chối: thoát 0, ProgramArguments[0] «<tạm>/vh15-dang-tarball-5g5dqC/node-v24.21.0/bin/node» mang số phiên bản
    vế kiem bỏ xem node: đỏ — VH15-DO: kiem im về node: không dòng «node:» nào, ProgramArguments[0] «<tạm>/vh15-cay-g2RnCe/local/bin/node» không chạy được
    vế PATH đã giải: đỏ — error: 'VH15-DO: PATH «<tạm>/vh15-cay-Bhirxp/node-v1.0.0/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin» mang số phiên bản (đoạn «node-v1.0.0»)'
      [NC] vế NC đổi gạch (tự cấy) khớp khuôn chính: [] · dòng DO: không
    vế NC đổi gạch (tự cấy): ĐỎ KHÔNG TÊN — 3 khối lỗi, không dòng chẩn đoán «VH15-DO:» nào khớp khuôn của vế
      [NC] vế NC nhãn Node: hoa khớp khuôn chính: [kiem bỏ xem node] · dòng DO: VH15-DO: kiem im về node: không dòng «node:» nào, ProgramArguments[0] «<tạm>/vh15-cay-e89 | VH15-DO: kiem im về node: không dòng «node:» nào, Pr
    vế NC nhãn Node: hoa: ĐỎ SAI TÊN — có dòng chẩn đoán nhưng không khớp khuôn của vế (/(?!)/): VH15-DO: kiem im về node: không dòng «node:» nào, ProgramArguments[0] «<tạm>/vh15-cay-e89kLt/local/bin/node» 
      [NC] vế NC từ chối quá tay khớp khuôn chính: [] · dòng DO: VH15-DO: cai.mjs in «từ chối: node «<tạm>/vh15-cay-VlPA0g/local/bin/node» mang số phiên b | VH15-DO: cai.mjs in «từ chối: node «<tạm>/vh15-cay-ZXf1jj/local/bin
    vế NC từ chối quá tay: ĐỎ SAI TÊN — có dòng chẩn đoán nhưng không khớp khuôn của vế (/(?!)/): VH15-DO: cai.mjs in «từ chối: node «<tạm>/vh15-cay-VlPA0g/local/bin/node» mang số phiên bản — nâng node rồi x
      [NC] vế NC chay sập đầu khớp khuôn chính: [] · dòng DO: không
    vế NC chay sập đầu: ĐỎ KHÔNG TÊN — 28 khối lỗi, không dòng chẩn đoán «VH15-DO:» nào khớp khuôn của vế
      [NC] vế NC kiem nói ổn định khi hỏng khớp khuôn chính: [] · dòng DO: không
    vế NC kiem nói ổn định khi hỏng: ĐỎ KHÔNG TÊN — 3 khối lỗi, không dòng chẩn đoán «VH15-DO:» nào khớp khuôn của vế
    cay-node: ma trận vế × khuôn chỉ khớp đường chéo
    cay-node: 5/10 vế đỏ gọi tên, 0 sống, 3 đỏ không tên, 2 đỏ sai tên
    rc=1
  Vế «NC đổi gạch» (phép «—»→«-» của vòng 2) nay là ĐỎ KHÔNG TÊN — chỗ hở vòng 2 đã đóng. Ba cờ tự kiểm của P3 chạy trên cùng mã, mỗi cờ thoát 1:
    === --them-ve-vo-hai
    cay-node: 5/6 vế đỏ gọi tên, 1 sống
    rc=1
    === --them-ve-lac-ten
    cay-node: 5/6 vế đỏ gọi tên, 0 sống, 1 đỏ không tên
    rc=1
    === --them-ve-doi-gach
    cay-node: 5/6 vế đỏ gọi tên, 0 sống, 1 đỏ không tên
    rc=1
  Phép cấy mới của người chấm «nhãn Node: hoa» (đổi ba câu `node: …` của kiem thành `Node: …`, cai.mjs:211–214) khớp khuôn của vế «kiem bỏ xem node». Phán GS 09/12: khác vòng 2, câu «kiem im về node» vòng 3 dựng từ đầu ra thật của kiem, và với phép cấy này đầu ra thật đúng là không còn dòng `node: <đường> — …` mà AC-5 ghim nguyên văn; E6 xanh nếu một eval khác bắt được bản cấy. Chạy E5 trên bản chép mang phép cấy ấy:
    ✖ VH15-AC-5 kiem nói thật về node (23.324917ms)
    ℹ pass 2
    ℹ fail 4
    ✖ VH15-AC-5 kiem ổn định (2.729959ms)
      AssertionError [ERR_ASSERTION]: thiếu dòng mong đợi của kiem: com.oneinvest.canh-bao-day: đã nạp
    ✖ VH15-AC-5 kiem vắng (2.656375ms)
      AssertionError [ERR_ASSERTION]: VH15-DO: kiem im về node: không dòng «node:» nào, ProgramArguments[0] «<tạm>/vh15-cay-CC8OAO/local/bin/node» không chạy được
    ✖ VH15-AC-5 kiem số phiên bản còn tệp (1.6875ms)
      AssertionError [ERR_ASSERTION]: VH15-DO: kiem im về node: không dòng «node:» nào, ProgramArguments[0] «<tạm>/vh15-cay-nD7FQ3/node-v1.0.0/bin/node» mang số phiên bản
    ✖ VH15-AC-5 kiem số phiên bản tệp vắng (2.090583ms)
      AssertionError [ERR_ASSERTION]: VH15-DO: kiem im về node: không dòng «node:» nào, ProgramArguments[0] «<tạm>/vh15-cay-NVaUmp/node-v1.0.0/bin/node» không chạy được, mang số phiên bản
  E5 thoát 1, bốn ca kiem đỏ, nên phép cấy bị bắt thật; E6 xanh theo chữ AC-6. Phát hiện «khuôn vế kiem khoá vào nhãn chữ thường» ghi ở review-findings.md, đề xuất Known limits để Mạnh định đoạt.

- eval: E8
  run_id: minted-canh-bao-day-node-on-dinh-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh15_vh1b_khong_lui
  verified_at: 2026-12-09T10:12:14Z
  output: |
    node _acceptance/canh-bao-day-node-on-dinh/probes/vh1b-khong-lui.mjs
    node --test cai.test.mjs: fail 0

- eval: E9
  run_id: tay-r3-E9-20261209T045956Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh15_launchd_m5
  verified_at: 2026-12-09T05:04:58Z
  status: PASS — chạy tay trên M5 ngoài lượt kit (VH15_CHO_LAUNCHD=1), đo ở be4433aec, 302 s, tải trước 1.67 2.13 2.56, tải sau 5.41 4.60 3.61; nhãn thử com.oneinvest.vh15-thu.<pid>, không chạm job thật. Dùng lại ở 8af117031 theo phán GS: probe chỉ chạy cai.mjs ve và một bọc giả, hai tệp này không đổi khi lấy main.
  output: |
    launchd-m5: plist com.oneinvest.vh15-thu.26833, node /private/tmp/vh15-launchd.CMMbSP/local/bin/node
    launchd-m5: lượt một ghi log
    launchd-m5: đổi symlink, xoá bản cũ
    launchd-m5: lượt kế ghi log trong 301s (≤ 330)
    launchd-m5: đã bootout, launchctl print không còn nhãn
    launchd-m5: thư mục tạm đã xoá (302s)

- eval: E9 (chiều đối chứng --doi-chung-da-giai)
  run_id: tay-r3-E9-doichung-20261209T050458Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh15_launchd_m5
  verified_at: 2026-12-09T05:10:35Z
  status: PASS — chạy tay trên M5 ngoài lượt kit (VH15_CHO_LAUNCHD=1), đo ở be4433aec, 337 s, tải trước 5.41 4.60 3.61, tải sau 3.13 4.30 3.84; nhãn thử com.oneinvest.vh15-thu.<pid>, không chạm job thật. Dùng lại ở 8af117031 theo phán GS: probe chỉ chạy cai.mjs ve và một bọc giả, hai tệp này không đổi khi lấy main.
  output: |
    launchd-m5: plist com.oneinvest.vh15-thu.36820, node /private/tmp/vh15-launchd.hWelsq/node-v1.0.0/bin/node
    launchd-m5: lượt một ghi log
    launchd-m5: đổi symlink, xoá bản cũ
    launchd-m5: đối chứng đỏ: không dòng mới sau 330s
    launchd-m5: đã bootout, launchctl print không còn nhãn
    launchd-m5: thư mục tạm đã xoá (337s)

### Judgment

- eval: E7
  judged_by: hội đồng ba lens (panel giữ nguyên từ round 2 — inputs không đổi, không chấm lại; rationale xem round 2)
  verdict: PASS
  rationale: Đề xuất PASS từ hội đồng carried. domain-correctness PASS (r2), operational-feasibility PASS (r2), spec-alignment PASS (r2).
  required_evidence:
    - (judge không nêu bằng-chứng-thiếu)
  human_override: Đạt — Mạnh 2026-12-10  # chi nguoi ghi

Ghi chú người chấm: phiếu mang inputs_hash c45035e7… của vòng 2; băm đầu vào ở 8af117031 là 341cc7b3…, vì lần lấy main đổi docs/ops/canh-bao-day.md (kho nhận `onehub-canh-bao` của VH17, phép thử quyền token, tên kho ở mục xuất workflow). Mục «Nâng node trên máy thu» và ho-so-ap.md không đổi. E7 là judgment, Mạnh chấm ở Cổng Bằng chứng.

Phiếu hội đồng E7 (carried từ round 2):
- domain-correctness: PASS (r2)
- operational-feasibility: PASS (r2)
- spec-alignment: PASS (r2)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-09T10:12:14Z
  ghi chú: lượt đầu của vòng 3 (wf_0055c9e9-d80, be4433aec) đỏ một ca — ✖ E8 AC-8 loại hình ghi tạm … «AC-8 lô đạt mà căn không lên B3» (agent/tests/ghi-tam.test.ts), lỗi có sẵn trên main với bản mẫu M5 (migration 146), VH15 không chạm agent/. #729 sửa ca này đã gộp vào main 812ff8b9; ở 8af117031 suite xanh.

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-09T10:12:14Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-09T10:12:14Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-09T10:12:14Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-09T10:12:14Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-09T10:12:14Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-09T10:12:14Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-canh-bao-day-node-on-dinh-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-09T10:12:14Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: tay-r3b-app_ui-20261209T103534Z
  exit_code: 0
  verified_at: 2026-12-09T10:43:58Z
  ghi chú: chạy tay một mình qua cổng tải sau lượt kit (tách khỏi kit từ vòng 1, công cụ ngắt ở 600 s), 504 s, tải trước 2.82 3.43 3.99, tải sau 4.73 5.62 5.06. Lượt đầu của vòng 3 ở be4433aec đỏ đúng một ca «E4b đối chiếu DB máy thu» (app/tests/tin-rao-doi-chieu.test.tsx:96, «tin mang định danh không đọc lại được qua đường công khai»), lỗi có sẵn trên main; #737 sửa ca này đã gộp vào main 812ff8b9.
  output: |
    ℹ pass 1501
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 14
    ℹ todo 0
    ℹ duration_ms 492024.172625

## Bàn đo trên M5

- Chấm ở 8af11703109e2d61081a91c6f490ba74a611656d (nhánh fix/canh-bao-day-node-on-dinh, merge origin/main 812ff8b9 vào be4433aec, P3 đẩy 09/12, không sửa gì ngoài phần gộp), lượt kit `wf_3ca966b0-36f` (vòng 3, --no-carry, nền origin/main 812ff8b9), mở 10:12Z lúc tải 1′ 3,10. Args bỏ khoá thuocChup, cayChup để vừa lời gọi, như các vòng trước trên M5; E7 mang panel vòng 2.
- Lượt kit đầu của vòng 3 `wf_0055c9e9-d80` ở be4433aec20964b2f137e70963bd9665b354bc4f (mở 04:59Z): E1–E6, E8 xanh; REJECT chỉ vì suite agent đỏ ca ghi-tam E8 AC-8 (pass 430, fail 1). Kit chỉ đối chứng trên main cho lệnh có eval (acceptance-verify.js dòng 784–788), nên không tự xếp ca này là có sẵn. GS phán: không sửa tay verdict, không ghi REJECT vì lý do duy nhất là lỗi ngoài diff; chờ #729 gộp, P3 lấy main, rồi chấm lại. Chạy tiếp cùng lượt không chạy lại được riêng lệnh agent (cache khớp theo vị trí, lời gọi đầu là lệnh agent với prompt không mang sha) nên GS chọn lượt kit mới, vẫn vòng 3. Dòng run-log của lượt đầu không ghi vào hồ sơ; kết quả lưu ở nhật ký M5.
- app_ui chạy tay ở be4433aec lúc đó: mã 1, pass 1489, fail 1 (đúng ca E4b có sẵn trên main, GS báo trước); ở 8af117031: mã 0, run_id tay-r3b-app_ui-20261209T103534Z.
- E9 (hai chiều) và các phép cấy E6 đo ở be4433aec, dùng lại theo phán GS vì mã VH15 không đổi khi lấy main.
- Kiểm thêm E6 bằng bản chép probe và bản chép scripts/canh-bao-day ở thư mục tạm của phiên chấm, không sửa kho.

## Known limits

## Ngoài hợp đồng

Có bảy mục ngoài hợp đồng (sáu của lượt kit, một của người chấm) chờ người quyết ở Cổng 2, đọc trong review-findings.md.

## Analyst

carried tu round 1 — baseline khong do lai round nay

Không có eval không-phân-biệt cần liệt kê. Baseline các eval máy round này: n-a (không đo lại, evals.yaml không đổi từ lần đo cuối ở round 1). Lệnh suite xanh là regression-guard bình thường.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: baseline đo lần đầu, các eval máy đã được ghi nhận trong run-log.
Round 2: kết quả REJECT theo run-log (14/14 eval trả về), trả về triển khai; hội đồng E7 chấm PASS, panel giữ lại.
Round 3: lượt wf_0055c9e9-d80 ở be4433aec REJECT chỉ vì suite agent đỏ lỗi có sẵn trên main (#729), không ghi verdict theo phán GS; nhánh lấy main 812ff8b9; lượt wf_3ca966b0-36f ở 8af11703 — E1–E6, E8, mọi suite xanh, app_ui tay xanh, E9 tay xanh hai chiều; E7 chờ Mạnh nên PENDING-JUDGMENT.

### Re-pin lần 1 — 2026-12-10, do chồng HT45 ec8c13d3 (sửa DTD-2/3 GC3, test app hai pha), VH4 1fa36de2 (8811d00c), ghim lại trước gộp (GS 10/12, M5)
run_id: repin-20261210T164538Z-30830
sha: 8811d00c4195952e07cb1290c61f9561f3a0309d · suites: 9 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng · ngoài làn máy: E7 (E7 không khai paths) · AC không có chốt máy: AC-7
