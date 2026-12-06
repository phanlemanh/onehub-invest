---
schema_version: 2
feature_slug: canh-bao-day-kho-rieng-nhan
verdict: BLOCKED
failed_evals: []
reason: "Suite pipeline_that (cd pipeline && npm run test:that) khong hoan thanh trong ~30 phut cho, chua co dong __EXIT=<n>, nen khong xac dinh duoc PASS/FAIL. Khong khai long_running cho eval nay trong evals.yaml (theo tran mac dinh 30 phut). Da dung tien trinh bang pkill sau khi het tran cho. Khong sua code, khong doi branch. De co ket qua can chay lai voi long_running khai bao du phut cho eval, hoac kiem tra xem suite co bi treo (vd DB :5433 khong dap ung) truoc khi chay lai."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: c2dff7cdfa043c21b7023547f4d2a4526f924c5e
human_signoff:
---

# Evidence Report: canh-bao-day-kho-rieng-nhan

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | judgment | PASS (de xuat cua hoi dong, cho nguoi xac nhan o Cong 2) |

Tong: nam eval may (E1 den E5) xanh. Verdict tong la BLOCKED vi suite pipeline_that khong xong trong tran cho (khong phai loi code, khong eval nao do). Ba lenh suite do va khong gan eval nao: agent, app_ui, pipeline_a (xem muc Lenh suite).

## Evidence

- eval: E1
  run_id: minted-canh-bao-day-kho-rieng-nhan-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh17_dich
  verified_at: 2026-12-06T11:50:37Z
  output: |
    ℹ duration_ms 7781.68775
    __EXIT=0

- eval: E2
  run_id: minted-canh-bao-day-kho-rieng-nhan-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh17_cam
  verified_at: 2026-12-06T11:50:37Z
  output: |
    ℹ duration_ms 1526.293084
    __EXIT=0

- eval: E3
  run_id: minted-canh-bao-day-kho-rieng-nhan-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh17_kiem_quyen
  verified_at: 2026-12-06T11:50:37Z
  output: |
    ℹ duration_ms 4424.2395
    __EXIT=0

- eval: E4
  run_id: minted-canh-bao-day-kho-rieng-nhan-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh17_boc
  verified_at: 2026-12-06T11:50:37Z
  output: |
    ℹ duration_ms 1281.78325
    __EXIT=0

- eval: E5
  run_id: minted-canh-bao-day-kho-rieng-nhan-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh17_quet
  verified_at: 2026-12-06T11:50:37Z
  output: |
    ℹ duration_ms 1252.703417
    __EXIT=0

### Judgment (E6, AC-6)

De xuat panel: PASS. Chua co human_override; nguoi quyet o Cong 2.

- eval: E6
  judged_by: judge panel (3 lens, fresh context)
  verdict: PASS
  rationale: Ba lens deu dong y ho so ap du nam thu, muoi buoc dung thu tu, co cau khoang ho, runbook du ba y, khong cau nao giao token cho agent. Muc 2 (so chay thu) con ghi «điền ở S4», nhung ca do va gia tri mong doi da dinh ro.
  human_override:  # chi nguoi ghi

  Phieu cua tung lens:
  - domain-correctness: PASS — Ho so ap co du nam muc (trang thai truoc §1, so chay thu §2, lenh ap §3, cach lui §4, lenh kiem sau §5). Muoi buoc dung thu tu de bai: tao kho nhan, day workflow, tao token moi va ghi so kho da chon bang 1, gop va keo main, giu token cu o tep 0600 roi thay, --kiem-quyen, dien tap ≤35′, thu hoi va --kiem-thu-hoi 401 roi xoa tep cu, go workflow cu, --kiem-quyen lan hai. Khoang ho giua keo main va thay token duoc noi ro (thoat 4, viec `mo` giu lai nen canh bao tre khong mat). Runbook neu dich gui la kho nhan va quyen token Contents doc-ghi, Issues va Metadata chi doc. Ca hai tep ghi agent va ZV khong tao, doc, in hay cam token. So chay thu o §2 con «điền ở S4», nhung ca do va gia tri mong doi da dinh ro.
  - operational-feasibility: PASS — Muoi buoc muc 3 dung thu tu de bai. Ho so co du nam thu: lenh ap, so chay thu (muc 2), trang thai truoc (muc 1), cach lui (muc 4), lenh kiem sau (muc 5). Buoc 5 co doan «Khoảng hở» noi luot gui loi thoat 4 va canh bao tre chu khong mat. Runbook noi dich gui la kho nhan va token chi chon kho nhan voi Contents doc-ghi, Issues va Metadata chi doc. Ca hai tep noi agent khong tao, doc, in hay cam token, chi tro duong tep. Muc 2 con ghi «điền ở S4», nhung muc nay co mat va neu ro ca do cung so mong doi.
  - spec-alignment: PASS — Ho so ap co du nam thu (lenh ap, so chay thu, trang thai truoc, cach lui, lenh kiem sau). Muoi buoc dung thu tu de bai, co cau «Khoảng hở» (thoat 4, canh bao tre khong mat). Runbook noi dich gui la kho nhan va token chi chon kho nhan voi Contents doc-ghi, Issues va Metadata chi doc. Ca hai tep deu noi agent khong tao, doc, in hay cam token.

### Lenh suite (hoi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 1
  verified_at: 2026-12-06T11:50:37Z
  ghi chu: lenh do va khong gan eval nao. Muoi tep test bao «test failed» ngay khi nap (khoang 25-42 ms moi tep: judge-run-dong-bang, judge-run, luat-trich-so-phong, model-agent, nhan-bac-s03, parsers, phieu-doc-lap, s03-len-cong, vlm-anh-s03, vocab-enrich), dau hieu loi nap moi truong chu khong phai logic. Chua doi chieu voi baseline.

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-06T11:50:37Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-06T11:50:37Z
  ghi chu: lenh do va khong gan eval nao. Loi nhin thay trong phan cuoi dau ra: ERR_MODULE_NOT_FOUND «Cannot find package 'pg'» khi nap data-api/src/db/client.ts trong worktree (tests/hang-gia-doc.test.tsx, ca CG9-AC-7). Dau hieu thieu node_modules o worktree, khong lien quan canh bao kho nhan. Chua doi chieu voi baseline.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-06T11:50:37Z
  ghi chu: lenh do va khong gan eval nao. Dau ra cuoi bao do hai ca GTA-AC-8 (scripts/goi-thang-anthropic.test.mjs) assert 0 so voi 1 ve so lan goi. Tep nay khong thuoc vung dieu chinh cua tinh nang; chua doi chieu voi baseline.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-06T11:50:37Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: bymxx9o24
  exit_code: khong co (khong in dong __EXIT; tien trinh bi pkill sau ~30 phut cho)
  verified_at: 2026-12-06T11:50:37Z
  ghi chu: day la lenh gay BLOCKED. Thong bao exit 144 cua tac vu nen la do chinh lenh pkill, khong phai ket qua suite.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-06T11:50:37Z
  ghi chu: suite tu bo qua vi khong doi app/**, db/**.

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-06T11:50:37Z
  ghi chu: suite tu bo qua vi khong doi app/**, db/** va cac tep portal.

## Đối chứng soát M5 (ngoài lượt chấm, ghi theo lời GS)

Suite hồi quy chạy trên M5 bằng `~/dev/onehub-coord/bin/soat-m5` (container ci-test-local, có đủ node_modules), không phải trong lượt chấm này:

- app 1422/1478 và agent 421/432 ở `21ad80dc1eb3e9e5ecbe5fdf9a8d58d6bc0c61a9`; từ đó tới `c2dff7cdf` chỉ đổi `scripts/canh-bao-day/kho-nhan.test.mjs`, không chạm app hay agent.
- pipeline 1396/1492, 0 ca đỏ, ở `c2dff7cdfa043c21b7023547f4d2a4526f924c5e` (mã lượt soát `c2dff7cdf-20261206T172353`).
- scripts: 43 ca đỏ do mawk của container ci-test-local, có từ #696 (cùng 45 tên với ZC30 trên nền `7180644e2`), không do vòng này. GS đề nghị ghi vào Known limits khi ký.

Ghi chú về lượt chấm trên Mac mini:
- Worktree không có `agent/node_modules` và `data-api/node_modules`, nên suite agent (mười tệp đỏ ngay lúc nạp) và app_ui (`Cannot find package 'pg'` khi nạp `data-api/src/db/client.ts`) đỏ vì môi trường.
- pipeline_a đỏ ở GTA-AC-8 (`scripts/goi-thang-anthropic.test.mjs`), tệp ngoài vùng của vòng này; chưa đối chiếu baseline.
- pipeline_that chạy quá trần chờ 30 phút. Sau khi tác tử báo đã dừng, tiến trình vẫn sống (pid 1414, 55531 dưới `db/db-thu.sh oneinvest_suite_pipeline_that`); phiên P4 đã dừng nó giữa 2026-12-06T12:48:14Z và 12:49:21Z, và DB lượt đã được dọn.

## Known limits

## Ngoài hợp đồng

Hai finding ngoai hop dong nam o review-findings.md, nguoi quyet o Cong 2.

## Analyst

none — moi eval feature deu red tren baseline (co phan biet): KHONG DUNG cho report nay, vi baseline khong do duoc. Khong eval nao duoc xac nhan la green-ca-hai-phia: danh sach eval khong-phan-biet la rong.

Baseline khong do
- node --test --test-name-pattern 'VH17-AC-1 ' scripts/canh-bao-day/kho-nhan.test.mjs: bo qua baseline: tep scripts/canh-bao-day/kho-nhan.test.mjs co o cay dang kiem nhung chua co o merge-base 06ef7490ab615ac296c51ef90808b1dcc1bc5d85 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH17-AC-2 ' scripts/canh-bao-day/kho-nhan.test.mjs: bo qua baseline: tep scripts/canh-bao-day/kho-nhan.test.mjs co o cay dang kiem nhung chua co o merge-base 06ef7490ab615ac296c51ef90808b1dcc1bc5d85 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH17-AC-3 ' scripts/canh-bao-day/kho-nhan.test.mjs: bo qua baseline: tep scripts/canh-bao-day/kho-nhan.test.mjs co o cay dang kiem nhung chua co o merge-base 06ef7490ab615ac296c51ef90808b1dcc1bc5d85 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH17-AC-4 ' scripts/canh-bao-day/kho-nhan.test.mjs: bo qua baseline: tep scripts/canh-bao-day/kho-nhan.test.mjs co o cay dang kiem nhung chua co o merge-base 06ef7490ab615ac296c51ef90808b1dcc1bc5d85 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH17-AC-5 ' scripts/canh-bao-day/kho-nhan.test.mjs: bo qua baseline: tep scripts/canh-bao-day/kho-nhan.test.mjs co o cay dang kiem nhung chua co o merge-base 06ef7490ab615ac296c51ef90808b1dcc1bc5d85 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform (moi eval chay mot lan, deterministic).

## Iterations

Round 1: BLOCKED — suite pipeline_that khong xong trong tran cho 30 phut (chua khai long_running); ba suite agent, app_ui, pipeline_a do voi nguyen nhan dang ngo la moi truong (thieu goi, loi nap) hoac test ngoai vung, chua doi chieu baseline. Nam eval feature E1 den E5 xanh. Huong xu ly: khai long_running cho pipeline_that hoac kiem tra DB :5433, cai node_modules cho worktree roi chay lai.
