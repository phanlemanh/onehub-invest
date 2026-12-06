---
schema_version: 2
feature_slug: trien-khai-canh-bao-day
verdict: PASS
failed_evals: []
reason:
verified_by: phiên M5.MSA (chạy lệnh máy trên M5) + tác tử đọc ngữ cảnh sạch (E7) + soát mã ngữ cảnh mới (review-findings.md)
enforcement_mode: strict
bypass_used: false
verified_commit: 23e83aadfd5fdb06cb0174ae080d748b1de28c02
human_signoff: Mạnh 2026-12-05
---

# Evidence Report: trien-khai-canh-bao-day

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | judgment | PASS |

Vòng 3, chạy trên M5 ở worktree tách riêng, cây sạch, tuần tự, theo ngưỡng tải hạng 1 của GS. Ba vế vòng 2 ghi FAIL nay có phép đo
phân biệt: diễn tập máy thu ngủ đúng `StartInterval` đọc từ plist, không cấy dòng lùi giờ; sổ `launchctl` giả ghi lời gọi và ca đòi nhãn
vắng sau `go`; lượt xanh đòi dòng log của chính bọc. Bảng vế × phép đo của hàng (`bang-ve-phep-do.md`) chạy lại trên M5: 129 vế, mỗi
vế cấy lỗi đều đỏ, bản gốc xanh. Giờ, mã thoát, tải của mọi lệnh (kể cả lượt không tính): `evidence/s4-m5/vong3/thoi-gian-ma-thoat.md`.

## Evidence
- eval: E1
  run_id: m5-trien-khai-canh-bao-day-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1b_ve
  verified_at: 2026-12-04T17:34:57Z
  output: |
    ✔ VH1b-AC-1 plist qua plutil -lint, mỗi khoá đúng ma trận, không sentinel
    ✔ VH1b-AC-1 cai.mjs ve chạy thật (không tiêm): node tuyệt đối của tiến trình, WorkingDirectory = gốc kho, bọc = <gốc>/scripts/canh-bao-day/cai-boc.mjs
    ✔ chiều đỏ VH1b-AC-1: StartInterval 600 thì ca đỏ gọi «StartInterval»
    ℹ pass 3 · fail 0
    (log: evidence/s4-m5/vong3/E1.txt)
- eval: E2
  run_id: m5-trien-khai-canh-bao-day-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1b_cai_go
  verified_at: 2026-12-04T17:34:58Z
  output: |
    ✔ VH1b-AC-2 cai: plist 0600, chuỗi plutil → bootout → bootstrap gui/<uid>
    ✔ VH1b-AC-2 cai lần hai: cùng băm, cùng chuỗi lời gọi
    ✔ VH1b-AC-2 go: bootout, không plist, không trạng thái, log còn, token còn nguyên băm, một dòng nhắc thu hồi
    ✔ VH1b-AC-2 go: bootout không gỡ được job (print vẫn thấy nhãn) → thoát 1, plist còn, không báo «đã gỡ»
    ✔ VH1b-AC-2 từ chối «worktree» / «nhánh» / «nhánh chứa chữ main» / … / «quyền token 0700» (11 ca): mã khác 0, thông điệp có tên, 0 lời gọi launchctl, không plist
    ℹ pass 19 · fail 0
    (log: evidence/s4-m5/vong3/E2.txt)
- eval: E3
  run_id: m5-trien-khai-canh-bao-day-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1b_boc
  verified_at: 2026-12-04T17:34:58Z
  output: |
    ✔ VH1b-AC-3 bọc chuyển GH_TOKEN, argv (--goc X --trang-thai Y --thu) và mã thoát 0/3/4
    ✔ VH1b-AC-3 token vắng/quyền sai/chủ khác → thoát 5, không chạy con
    ✔ VH1b-AC-3 sentinel không có trong stdout, stderr, log ở mọi ca
    ✔ chiều đỏ VH1b-AC-3: bọc bỏ argv thì ca đỏ gọi «argv»
    ✔ chiều đỏ VH1b-AC-3: bọc in biến môi trường thì ca đỏ gọi «sentinel»
    ℹ pass 5 · fail 0
    (log: evidence/s4-m5/vong3/E3.txt)
- eval: E4
  run_id: m5-trien-khai-canh-bao-day-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1b_xu_ly
  verified_at: 2026-12-04T17:35:00Z
  output: |
    ✔ VH1b-AC-4 việc × issue (6 ô viết trước + khoá khác, khoá tiền tố chung, đóng tay)
    ✔ VH1b-AC-4 hai gói mo cùng khoá → 1 issue
    ✔ VH1b-AC-4 lệch khuôn: <mười luật> — mỗi ca thoát 1, 0 lời gọi gh
    ✔ VH1b-AC-4 biên luật (18 ca) → đường vào thoát 1, 0 lời gọi gh
    ✔ VH1b-AC-4 docGoiTin và bộ đọc workflow cùng kết quả từng ca
    ℹ pass 40 · fail 0
    (log: evidence/s4-m5/vong3/E4.txt)
- eval: E5
  run_id: m5-trien-khai-canh-bao-day-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1b_workflow
  verified_at: 2026-12-04T17:35:00Z
  output: |
    ✔ VH1b-AC-5 kích chỉ repository_dispatch canh-bao, permissions issues:write contents:read, concurrency theo khoá, không secret lạ
    ✔ chiều đỏ VH1b-AC-5: contents: write thì ca đỏ gọi tên quyền
    ✔ VH1b-AC-5 xuat-workflow chép đúng hai tệp cùng băm, không gọi git
    ✔ VH1b-AC-5 xuat-workflow chạy thật: không tiến trình git nào (git giả trên PATH ghi sổ)
    ℹ pass 6 · fail 0
    (log: evidence/s4-m5/vong3/E5.txt)
- eval: E6
  run_id: m5-trien-khai-canh-bao-day-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1b_dien_tap
  verified_at: 2026-12-04T17:35:03Z
  output: |
    StartInterval=300 phut=34
    ✔ VH1b-AC-6 diễn tập: lượt xanh 0 gói tin, 1 issue mở ≤ 35′ sau cấy, đóng sau hai lượt hồi, go sạch
    ✔ chiều đỏ VH1b-AC-6: StartInterval 3600 thì > 35′, ca đỏ gọi «35′»
    ℹ pass 2 · fail 0
    (log: evidence/s4-m5/vong3/E6.txt)
- eval: E7
  judged_by: tác tử feature-loop:cham-doc, ngữ cảnh sạch, đầu vào ở 482fb85c0 (một người đọc, không hội đồng); giờ chấm không ghi được (sau 16:20Z, trước 17:32:56Z)
  verdict: PASS (đề xuất của máy, chưa phải quyết định)
  rationale: 13/13 vế AC-7 đạt — năm thứ, bốn bước diễn tập, tạm dừng job thật (bootout) rồi nạp lại, runbook đủ bốn ý token, không câu nào giao token cho agent. Số phút diễn tập đo «bây giờ − dòng DOWN đầu» nên phụ thuộc nhịp đọc từ plist (300 s → khoảng 30–32′, 3600 s → 60′), cùng khuôn AC-6. Mọi lệnh trong hồ sơ có trong mã (`kiem`, `--home`, thoát 2, `go` chịu job đã bootout). Lượt đọc đầu UNCERTAIN chỉ vì ba tệp mã giao người đọc bị trích rỗng (lỗi bước trích); trích lại, cùng tác tử phán lại. Chi tiết evidence/s4-m5/vong3/E7-cham-doc.md.
  human_override: Mạnh 2026-12-05 — Đạt

Suite của kho ở 482fb85c0 (thoát 0, tuần tự): agent 431 · 0 · 1; app (tsc + lint) 0 lỗi; app_ui 1407 · 0 · 14 (lượt lại; DC-AC-1
trung vị 33.9 s ≤ 45, SL1-AC-8 69.8 s ≤ 120); pipeline_a 474 · 0 · 21; pipeline_b 960 · 0 · 2; ui_lint_rules, portal_static thoát 0.
pipeline_that không chạy: bộ lọc `suite-neu-doi` bỏ qua vì không tệp nào trong vùng — không tính là xanh. `entrypoint-symlink.test.mjs`
(lỗi vòng 1) 4/4. Probe `cay-loi.mjs` 129 vế, 0 hỏng (evidence/s4-m5/vong3/cay_loi.txt).

## Known limits

- Năm mục low trong hợp đồng ở `review-findings.md`: câu «so 34′» của hồ sơ áp chưa khớp dải 30–35′ máy thật; plist thêm khoá lạ
  không ca nào đỏ; vế 6c, 6d của bảng vế đỏ ở assert khác; phép cấy 4o phá cả luật `tieu_de`; lệnh `kiem` chưa có ca test.
- pipeline_that không chạy (bộ lọc theo vùng đổi bỏ qua).
- Diễn tập trên máy thu chưa chạy: chạy sau chữ ký theo `ho-so-ap.md`, số thật đặt cạnh ngưỡng `bat_khi`.

## Ngoài hợp đồng

Mười một mục ở `review-findings.md` (mục «Ngoài hợp đồng — người quyết ở Gate 2»), gồm ba mục từ vòng 2. Đáng chú ý nhất: plist ghi
cứng đường node có số phiên bản (high, đề xuất new-contract) và token có quyền Contents ghi trên kho điều phối (medium, new-contract).

## Analyst

Không đo A/B trên baseline: các eval là ca mới của hàng. Phân biệt bằng chiều đỏ trong cùng tệp test và bằng probe cấy lỗi chạy trên
máy chấm: 129 vế máy đo, mỗi vế một lần cấy đúng một chuỗi trong bản chép tạm, ca của vế phải đỏ; bản chép không cấy xanh. Soát mã
ngữ cảnh mới đối chiếu tay chín mục bảng vế (1c, 2o, 3b, 4f, 4h, 5d đúng vế; 6c, 6d, 4o đỏ ở assert khác — ghi Known limits).

## Variance

none — mỗi eval một lượt tính ở vòng 3; app_ui chạy hai lần (lượt đầu hạ tầng, không tính).

## Iterations

Round 1: REJECT ở 7e321e296 — suite pipeline_a đỏ thật `entrypoint-symlink.test.mjs` AC-3 (ba lối vào `scripts/canh-bao-day/cai*.mjs`
so đường thô, thiếu realpathSync); app_ui đỏ DC-AC-1 do tải 25–41 (bốn suite chạy cùng lúc) — hạ tầng. P4 sửa ở 19c188b25.
Round 2: REJECT ở 19c188b25 — mọi lệnh máy xanh (chạy tuần tự), nhưng soát mã ngữ cảnh mới tìm ba vế AC-6/AC-7 không có phép đo
phân biệt cùng ba mục low trong hợp đồng (AC-2, AC-3, chiều đỏ AC-6 và tên ca trong evals.yaml).
Round 3: PASS ở 482fb85c0 (đã gộp nhánh chính). Trước vòng, P4 dựng bảng vế × phép đo (`bang-ve-phep-do.md`, 129 vế máy đo, mỗi vế
một phép cấy lỗi) và tự soát chín lượt; người chấm chạy lại probe trên M5: 129 vế, 0 hỏng. Mọi lệnh máy thoát 0 (app_ui đỏ lượt đầu chỉ
ở hai ca nhạy tải — hạ tầng, chạy lại xanh). E7 PASS. Soát mã ngữ cảnh mới: không lỗi trái câu tiêu chí; năm mục low trong hợp đồng,
mười một mục ngoài hợp đồng chờ Cổng 2.


### Re-pin lần 1 — 2026-12-06, do E7 judgment không khai paths; nhánh lấy main sau khi #662 gộp
run_id: repin-20261206T052255Z-89541
sha: 23e83aadfd5fdb06cb0174ae080d748b1de28c02 · suites: 8 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng · ngoài làn máy: E7 (E7 không khai paths) · AC không có chốt máy: AC-7
