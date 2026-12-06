---
schema_version: 2
feature_slug: thuoc-tinh-nguon-s06
verdict: FAIL
failed_evals: ["suite:pipeline_a", "suite:pipeline_b"]
verified_by: M5.chấm-2 — làn tay, run-log ghi lúc chạy (Workflow không cấp cho phiên này)
enforcement_mode: strict
bypass_used: false
verified_commit: 756c7526e38a548cec0221ebacd000cfe6b1abbb
---

# Evidence Report: thuoc-tinh-nguon-s06 (S4 vòng 1)

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1, AC-2, AC-3, AC-4, AC-5 | test | PASS |
| E2 | AC-6 | test | PASS |
| E3 | AC-7 | script | PASS |
| E4 | AC-8 | test | PASS |
| E5 | AC-8 | ui-check | PASS |
| E6 | AC-9 | test | PASS |
| E7 | AC-10 | test | PASS |

Bảy eval đạt, nhưng hai suite hồi quy đỏ do hàng này (pipeline_a, pipeline_b — mục «Lệnh suite»), nên kết luận vòng 1 là FAIL.

Nơi chạy: M5, worktree `cham2-ts1` tách ở `756c7526e` (đỉnh `origin/feat/thuoc-tinh-nguon-s06` lúc chấm). Lệnh nguyên văn ở
`evals.yaml`; run-log ghi từng lượt NGAY khi lệnh dừng (`cmd` rút chuỗi kết nối thành `<localhost:5433/<DB>>`). Log thô của eval ở
`evidence/cham-r1/`.

Hợp đồng ghi `status: approved`, chưa nâng `implemented`. Người chấm chấm theo lời giao của GS (S4 vòng 1 cho TS1 sau DA13); đỉnh nhánh
có đủ mã và test mà bảy eval trỏ tới.

DB của E3 và E5: `oneinvest_suite_ts1e3_cham`, dựng `CREATE DATABASE … TEMPLATE oneinvest_may_thu` lúc 03:46:53–03:47:03Z (không phiên
nào nối bản mẫu), áp `db/migrations/169_thuoc_tinh_nguon_s06.sql` đúng lệnh của tờ áp (`lock_timeout=5s`, không `-1`, mã 0), rồi chạy
lượt transform S06 đầy đủ `node pipeline/transform-chotot.mjs` (mã 0, 295 giây: 168.417 tin có giá và diện tích, +190.925 phát biểu, phân
xử 168.417 tin, đổi 111.163). Không ghi vào `oneinvest_may_thu` hay `oneinvest`. E2 và E7 chạy trên DB trống của riêng lượt (`db/db-thu.sh`).

Không lấy lại số E3 của lượt 01:03Z ghi trong tờ áp: lượt đó là số chạy thử của người làm, hồ sơ không có dòng run-log nào cho nó, nên người
chấm chạy lại theo hồ sơ.

## Evidence

- eval: E1
  run_id: thuoc-tinh-nguon-s06-E1-20261206T015312Z-r1
  exit_code: 0
  baseline: n-a
  verifier: pipeline/lib/dac-trung-s06.test.mjs
  verified_at: 2026-12-06T01:53:12Z
  output: |
    41/41 ca đạt. Bảng «Giá trị viết trước» đọc từ contract.md (8 hướng, 9 pháp lý, 5 nội thất); tầng 1, 10 từ dòng thật, 100 phát
    biểu, 0, 101, «abc» không; căn hộ ban công mã 3 → south, căn hộ chỉ có hướng cửa không phát biểu, ban công ngoài 1–8 không; nội thất
    mã 3 tin bán «Hoàn thiện cơ bản» và tin thuê «Nhà trống» ra hai mã khác nhau; chín chữ pháp lý ra chín mã, chữ «1», «3» không.
    ✔ chiều đỏ: bộ đọc theo mã số làm sai ca mã 3 nội thất và ca pháp lý mã 4

- eval: E2
  run_id: thuoc-tinh-nguon-s06-E2-20261206T034638Z-r1
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/thuoc-tinh-s06-luoc-do.test.mjs
  verified_at: 2026-12-06T03:46:45Z
  output: |
    11/11 ca đạt trên DB trống của lượt: view sale_offers giữ cột cũ đúng tên, đúng thứ tự, ba cột mới ở cuối; chạy migration lần hai
    không đổi gì; field_assertions nhận đủ 5 mã furnished và 9 mã documents_available; resolve_offer_fields đưa ba trường lên ba cột
    mới kèm nguồn. Chiều đỏ: furnished «3», «khac», «noi_that_cao_cap_x» và documents_available «3», «khac», «da_co_so_x» bị từ chối.

- eval: E3
  run_id: thuoc-tinh-nguon-s06-E3-20261206T035158Z-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-nguon-s06/probes/dem-may-thu.mjs
  verified_at: 2026-12-06T03:52:08Z
  output: |
    tin S06 hiện được: 92365 · nối được bản thô: 92365
    trường | cột chuẩn | đếm độc lập trên bản thô | khoảng đích | kết
    tầng | 3508 | 3508 | 3486–3852 | khớp
    hướng | 12251 | 12251 | 12158–13436 | khớp
    nội thất | 42686 | 42686 | 42284–46734 | khớp
    pháp lý | 36362 | 36362 | 36005–39795 | khớp
    căn hộ có mã ban công 1–8: 2880
    chữ lạ (cảnh báo, không chặn): hướng 0 · nội thất 0 · pháp lý 5
    tờ áp máy thu: đủ năm mục
    KẾT: XANH
    Chiều đỏ (cùng DB, `--pha bo-ban-cong`, 03:52:50Z, mã 1): hướng cột chuẩn 9371 so đếm độc lập 12251, «KẾT: ĐỎ — hướng: lệch -2880»
    — lệch đúng bằng số căn hộ có mã ban công. Log: evidence/cham-r1/E3-chieu-do-2.log. Lượt chiều đỏ 03:52:19Z cùng bảng, nhưng
    dòng ghi mã của người chấm lấy nhầm mã của lệnh `date` (in 0), nên chạy lại để lấy mã thật; đây là lượt phụ, không có dòng run-log.

- eval: E4
  run_id: thuoc-tinh-nguon-s06-E4-20261206T015313Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.app_ui
  verified_at: 2026-12-06T01:53:15Z
  output: |
    8/8 ca đạt (lệnh riêng của eval: `cd app && node --import tsx --test tests/thuoc-tinh-nguon-s06.test.tsx`; tệp nằm trong vùng
    `tests/*.test.tsx` của executors.test.app_ui). Bảng đủ 8 hướng, 5 nội thất, 9 pháp lý; ca nối E1 → E4 từ dòng thô thật ra đúng chữ
    nguồn hay nhãn hướng. Chiều đỏ: bản phá bỏ hậu tố nhãn nguồn bị gọi tên dòng; bản phá thiếu một mã trong bảng nhãn bị gọi tên mã.

- eval: E5
  run_id: thuoc-tinh-nguon-s06-E5-20261206T035542Z-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-06T03:55:42Z
  output: |
    Dev :3460 trên DB lượt E3. Ảnh evidence/E5-ban-375.png, evidence/E5-thue-375.png (375×812, hai tin S06 căn hộ có đủ bốn trường,
    một bán một thuê): khối Thông số có «Tầng · theo tin đăng», «Hướng · theo tin đăng», «Nội thất · theo tin đăng», «Pháp lý · theo tin
    đăng», cùng kiểu nhãn–giá trị như các dòng sẵn có; scrollWidth tài liệu 375; bốn dòng không in «chưa có» hay mã thô. Ảnh màn rộng
    evidence/E5-ban-1280.png (run_id thuoc-tinh-nguon-s06-E5-20261206T035705Z-r1-rong): lưới hai cột, bốn dòng xen hai cột như dòng sẵn
    có. Ở 375 px mọi dòng của lưới (cả dòng sẵn có) xếp một cột.

- eval: E6
  run_id: thuoc-tinh-nguon-s06-E6-20261206T015312Z-r1
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/thuoc-tinh-s06-cloud.test.mjs
  verified_at: 2026-12-06T01:53:13Z
  output: |
    5/5 ca đạt: ba cột mới trong CLOUD_ALLOW.sale_offers; tệp DDL cloud chỉ có ADD COLUMN; tờ áp cloud đủ năm mục; diff nhánh không thêm
    lời gọi cloud. ✔ chiều đỏ: tệp DDL có thêm câu khác ADD COLUMN thì soát in đúng câu ấy. Không lệnh nào chạm cloud trong lượt chấm.

- eval: E7
  run_id: thuoc-tinh-nguon-s06-E7-20261206T034645Z-r1
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/thuoc-tinh-s06-nguon-khac.test.mjs
  verified_at: 2026-12-06T03:46:53Z
  output: |
    3/3 ca đạt trên DB trống của lượt: tin S03, S05 giữ cột cũ qua 169 và resolve, ba cột mới NULL; tin S06 cùng lượt có cột mới.
    ✔ chiều đỏ: bản phá cho tin S03 nhận phát biểu nội thất của S06 thì soát gọi tên tin.

### Lệnh suite (hồi quy)

- cmd: config:executors.suite.app
  run_id: thuoc-tinh-nguon-s06-suite_app-20261206T035239Z-r1
  exit_code: 0
  verified_at: 2026-12-06T03:52:59Z
  ghi_chu: tsc sạch, lint 0 lỗi 5 cảnh báo; 20 giây

- cmd: config:executors.suite.portal_static
  run_id: thuoc-tinh-nguon-s06-suite_portal_static-20261206T035259Z-r1
  exit_code: 0
  verified_at: 2026-12-06T03:52:59Z

- cmd: config:executors.suite.ui_lint_rules
  run_id: thuoc-tinh-nguon-s06-suite_ui_lint_rules-20261206T035259Z-r1
  exit_code: 0
  verified_at: 2026-12-06T03:53:00Z
  ghi_chu: 165/165 ca

- cmd: config:executors.suite.agent
  run_id: thuoc-tinh-nguon-s06-suite_agent-20261206T035300Z-r1
  exit_code: 0
  verified_at: 2026-12-06T03:57:39Z
  ghi_chu: 432 ca, 431 đạt, 1 bỏ qua; 279 giây

- cmd: config:executors.suite.pipeline_a
  run_id: thuoc-tinh-nguon-s06-suite_pipeline_a-20261206T035739Z-r1
  exit_code: 1
  verified_at: 2026-12-06T04:06:43Z
  ghi_chu: 504 ca, 480 đạt, 3 hỏng, 21 bỏ qua; 544 giây. Hỏng — CN-1 (chia-nua.test.mjs) «tệp npm test chạy mà chưa xếp vào nửa nào
    (thêm vào test-nua.json)» với đúng ba tệp mới scripts/thuoc-tinh-s06-cloud.test.mjs, -luoc-do.test.mjs, -nguon-khac.test.mjs; và hai ca
    KD-AC-3 (kiem-do-sau-070.test.mjs:200, :221) «cannot drop columns from view».

- cmd: config:executors.suite.pipeline_b
  run_id: thuoc-tinh-nguon-s06-suite_pipeline_b-20261206T040740Z-r1
  exit_code: 1
  verified_at: 2026-12-06T04:09:46Z
  ghi_chu: 986 ca, 981 đạt, 3 hỏng, 2 bỏ qua; 126 giây. Hỏng — SG-AC-4 (hai ca) và SG-AC-5 (so-ghep-s06.test.mjs:333, :359, :370), cùng lỗi
    «cannot drop columns from view».

- cmd: config:executors.suite.pipeline_that
  run_id: thuoc-tinh-nguon-s06-suite_pipeline_that-20261206T040946Z-r1
  exit_code: 0
  verified_at: 2026-12-06T04:56:26Z
  ghi_chu: 37/37 ca; 2800 giây (trần 2981), khe một mình khởi ở tải 4.18

- cmd: config:executors.suite.app_ui
  run_id: thuoc-tinh-nguon-s06-suite_app_ui-20261206T054734Z-r1
  exit_code: 0
  verified_at: 2026-12-06T05:57:21Z
  ghi_chu: 1476 ca, 1462 đạt, 14 bỏ qua, 0 hỏng; 587 giây. Khởi sau khi lượt ghim VH1b chạy xong (lời GS xếp khe theo hạn mốc).

Đối chứng nền cho năm ca «cannot drop columns from view» (chạy ngoài run-log, log ở evidence/cham-r1/): cùng lệnh
`bash db/db-thu.sh <DB> --chay-trong node --test --test-concurrency=1 pipeline/scripts/kiem-do-sau-070.test.mjs pipeline/scripts/so-ghep-s06.test.mjs`
— tại gốc nhánh trên main `c2ce19ceeb86` 21/21 đạt (mã 0); tại `756c7526e` 16/21, đúng năm ca trên hỏng (mã 1). Hồi quy do hàng này.

Ba suite pipeline_b, pipeline_that, app_ui chạy sau commit WIP của người chấm `39101c72a` nên trường `sha` của dòng run-log là sha đó;
commit chỉ đổi tệp trong `_acceptance/thuoc-tinh-nguon-s06/`, mã chạy giống hệt `verified_commit`.

## Known limits

- E3 đo trên DB riêng lượt chép nguyên từ `oneinvest_may_thu`, không trên máy thu thật; số trên máy thu thật đo lại bằng chính probe sau
  khi áp (mục «Lệnh kiểm sau» của tờ áp).
- Số của người chấm thấp hơn số chạy thử trong tờ áp một chút (tin hiện được 92.365 so 92.767; tầng 3.508 so 3.535; hướng 12.251 so
  12.329; nội thất 42.686 so 42.879; pháp lý 36.362 so 36.581): probe lọc `last_seen >= now() - 30 ngày`, mốc trôi gần ba giờ giữa hai
  lượt trên bản chép cùng nguồn. Cả hai lượt đều nằm trong khoảng đích và khớp đếm độc lập.
- E5 không đo trên Invest cloud: cột chưa có trên cloud (Hỏi-2 chưa có lời).
- Log suite pipeline, agent, portal_static, app_ui không đưa vào evidence (có thể có tên nguồn thật trong ca test); log eval, suite app,
  ui_lint_rules và hai log đối chứng nền trong `evidence/cham-r1/` đã soát: 0 tên nguồn thật, 0 chuỗi kết nối.

## Ngoài hợp đồng

Xem `review-findings.md`.
