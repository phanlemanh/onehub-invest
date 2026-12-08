---
schema_version: 2
feature_slug: thuoc-tinh-nguon-s06
verdict: PASS
failed_evals: []
verified_by: M5.P2 — làn tay, run-log ghi lúc chạy (vòng 5 chấm bù E2, E7 sau gộp main 66bd8cb1; vòng 4 sau sửa test cho CI; vòng 3 chấm bù sau gộp main; Workflow không cấp cho phiên này)
enforcement_mode: strict
bypass_used: false
verified_commit: a0658f260a6a61684ec091be1eb448d0cbaf7844
human_signoff: Mạnh 2026-12-06
---

# Evidence Report: thuoc-tinh-nguon-s06 (S4 vòng 5 — chấm bù E2, E7 sau gộp main)

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1, AC-2, AC-3, AC-4, AC-5 | test | PASS |
| E2 | AC-6 | test | PASS |
| E3 | AC-7 | script | PASS |
| E4 | AC-8 | test | PASS |
| E5 | AC-8 | ui-check | PASS |
| E6 | AC-9 | test | PASS |
| E7 | AC-10 | test | PASS |

## Vòng 5 (chấm bù E2, E7 sau gộp main 66bd8cb1)

Mã chấm `98a14ca17ce472cd7e3a76114ddffe7591aa4e54`: commit gộp `origin/main` @`66bd8cb1f` (#687, GC2) vào nhánh, sau chữ ký Cổng
Bằng chứng. Xung đột duy nhất là dòng VB-AC-1 của `pipeline/scripts/vocab.test.mjs` (TS1 thêm hai trục, GC2 thêm một trên cùng nền):
sửa thành 29 trục, 150 nhãn; `vocab --check` khớp 5/5 đích, `vocab.test.mjs` 16/16 trên Mac mini, không DB. Theo phán GS 06/12
(«cách (c)», khuôn #719 `53f188461`):

- `git diff --name-only c4becc09 98a14ca1` ngoài `_acceptance/` có 31 tệp: phía main là GC2 (`db/migrations/154_dien_tich_suy_ra_dai.sql`,
  `pipeline/lib/dien-tich-suy-ra.mjs`, `pipeline/scripts/dien-tich-suy-ra*.{mjs,sh}`, `pipeline/sql/430_dien_tich_suy_ra.sql`,
  `pipeline/transform-zalo.mjs`, `pipeline/mappings.yaml` và ba tệp `vocab.generated`), TT1 (`pipeline/sql/460_thuoc-do-tre.sql`,
  `scripts/thuoc-dang-den-invest*.mjs`), data-api liên hệ người bán, tài liệu và tệp sinh; phía nhánh là commit sửa CI `bcb894cda`
  (`pipeline/lib/nap-045.mjs`, `scripts/kiem-tin-rao-gan-khu-vuc.test.mjs`, `scripts/suite-neu-doi.mjs`) và `vocab.test.mjs` vừa nói.
  Soát theo `paths` từng eval: chỉ E2 và E7 bị chạm, đúng một tệp `db/migrations/154_dien_tich_suy_ra_dai.sql` (khớp `db/migrations/**`).
- E2 (`…E2-20261206T160946Z-r5`) 11/11, E7 (`…E7-20261206T160954Z-r5`) 3/3 trên M5, worktree `cham-ts1-e3` ở đúng `98a14ca1`,
  `git fetch origin main` trước lượt (`origin/main` `66bd8cb1f`), cụm dùng một lần của `db/db-thu.sh --chay-trong` dựng từ
  `db/migrations` (có 154 và 169); không ca nào bỏ qua.
- E1, E3–E6 mang sang kết quả vòng trước: diff trên không chạm `paths` của chúng.
- Tám lệnh suite mang sang vòng 3: diff trên không chạm `paths` của eval nào ngoài E2, E7; phần mã main mang vào đã qua lưới của chính
  PR gộp nó (#687, #697), và ci-test của #717 chạy lại trên đầu `98a14ca1`.

Log `evidence/cham-bu-0612/E2-r5.log`, `E7-r5.log`: chữ trùng log vòng 4 đã quét (0 chỗ trúng tên nguồn), chỉ khác số đo thời gian và
cổng cụm. Chữ ký người không đổi.

## Vòng 4 (sửa test cho CI thiếu DB thử)

Mã chấm `c4becc09724d74dc668e8ad0bb47bfa737218645`. Job pipeline của ci-test trên #717 đỏ vì hai tệp test của hàng
(`pipeline/scripts/thuoc-tinh-s06-luoc-do.test.mjs`, `pipeline/scripts/thuoc-tinh-s06-nguon-khac.test.mjs`) ném lỗi ở mức tệp khi CI
không có `DATABASE_URL`. Sửa theo khuôn #719 (GS giao 06/12): `DATABASE_URL` rỗng thì mọi ca của tệp bỏ qua kèm lý do; có mà không trỏ
DB lượt `oneinvest_suite_*` thì vẫn ném. Phần đo không đổi. `git diff --name-only 6eb0f029 c4becc09` chỉ có hai tệp này, nằm trong
`paths` của E2 và E7, nên chạy lại riêng E2, E7 trên M5 (worktree `cham-ts1-e3`, `git fetch origin main` trước lượt, `origin/main`
`da5e9f40e`); các eval khác và suite mang sang vòng 3. Chữ ký người không đổi.

- E2 (`…E2-20261206T131211Z-r4`) 11/11, E7 (`…E7-20261206T131219Z-r4`) 3/3 trên DB trống của riêng lượt: rào DB lượt vẫn mở cho lệnh đã
  ký, mọi ca chạy thật, không ca nào bỏ qua.
- Hai chiều của lối bỏ qua thử trên Mac mini, không chạm DB: thiếu `DATABASE_URL` → 11 và 3 ca bỏ qua, 0 hỏng; `DATABASE_URL` trỏ DB
  khác `oneinvest_suite_*` → tệp vẫn ném «chỉ chạy qua db/db-thu.sh … --chay-trong».

Log `evidence/cham-bu-0612/E2-r4.log`, `E7-r4.log`, đã quét: 0 chỗ trúng tên nguồn.

## Vòng 3 (chấm bù sau gộp main)

Mã chấm `99584f2244d87aa5b47900ec67fa41a2ca0a1bd3` — commit gộp `origin/main` vào nhánh sau chữ ký Cổng Bằng chứng (`02253d9aa`). Mã
của hàng không đổi; gộp main làm bằng chứng vòng 2 (ở `d4437834`) cũ nên chấm bù theo lời giao của GS. `git diff --name-only d4437834
99584f22` (ngoài `_acceptance/`) có 151 tệp; soát theo `paths` từng eval: chỉ E2 và E7 bị chạm (năm migration mới của main: 141, 144,
150, 151 và `lui/lui-141.sql`, khớp `db/migrations/**`). E1, E3, E4, E5, E6 không có tệp nào trong `paths` đổi, nên mang sang kết quả
vòng 1. Chạy lại E2, E7 và cả chín lệnh suite trên M5, worktree `cham-ts1-e3` ở đúng `99584f22`; chữ ký người không đổi.

- E2 11/11, E7 3/3 (cả ca chiều đỏ) trên DB trống của riêng lượt.
- Suite: app (tsc sạch, lint 0 lỗi 5 cảnh báo), ui_lint_rules 165/165, portal_static, agent 432 ca (431 đạt, 1 bỏ qua), pipeline_a 523 ca
  (502 đạt, 21 bỏ qua), pipeline_b 1.051 ca (1.049 đạt, 2 bỏ qua), pipeline_that 37/37 — đều 0 hỏng.
- pipeline_that: bộ thật xong lúc 10:02:25Z (khoảng 3.995 giây); vỏ chạy bị SIGSTOP để nhường khe cho HG1 E13 rồi SIGCONT lúc 11:23:26Z,
  nên `xong` và `wall_s` (8.856) của dòng run-log tính cả lúc tạm dừng (sổ `~/ts1-bu/giu.log` trên M5).
- app_ui lượt a (`…suite_app_ui-20261206T114029Z-r3`) đỏ đúng một ca đo thời gian DC-AC-1 của hàng khác («600 chạy trung vị 59,2 giây
  > 45») khi M5 tải khoảng 14; hàng TS1 không chạm `pipeline/sql/600` hay bảng nó đọc. Dòng đỏ giữ nguyên trong run-log. Lượt b chạy lại
  đúng lệnh khi tải 1′ dưới 8 (cổng mở 12:10:06Z): 1.504 ca, 1.483 đạt, 21 bỏ qua, 0 hỏng; DC-AC-1 trung vị 27,8 giây.

Lấy main lần hai (GS gọi sau khi #711 vào main `da5e9f40e`; nhánh ở `6eb0f029`, gộp `35931f3c1` cộng commit vẽ lại bản đồ): diff
`99584f22...origin/main` trúng đúng một tệp trong `paths` — `db/migrations/077_stg_s03_album_meta.sql` (thêm cột `album_meta` vào
`stg_zalo_posts`, khớp `db/migrations/**` của E2, E7). GS đồng ý chạy lại riêng E2, E7 trên M5 ở `6eb0f029`, không ghim suite:

- E2 lượt c 11/11.
- E7 lượt c (`…E7-20261206T124355Z-r3c`) đỏ ca «nhánh không sửa bộ đọc hay transform của S03, S05»: ca này lấy `merge-base HEAD
  origin/main`, mà `origin/main` của worktree chấm trên M5 còn ở `fe226785d` (chưa lấy `da5e9f40e`), nên diff gồm tệp main mới
  `pipeline/do-anh-roi-s03.mjs` của ma-album-s03 — lỗi môi trường chấm, không phải của nhánh. `git fetch origin main` (merge-base về
  `da5e9f40e`) rồi chạy lại đúng lệnh: lượt d 3/3. Dòng đỏ giữ nguyên trong run-log.

Log eval E2, E7 và log suite app, ui_lint_rules của vòng 3 ở `evidence/cham-bu-0612/`, đã quét bằng bộ nạp chung (match_whole): 0 chỗ
trúng tên nguồn, 0 chuỗi kết nối. Log suite agent, pipeline, portal_static, app_ui ở lại M5, không đưa vào evidence (luật GS 06/12).

## Vòng 2 (delta)

Mã chấm `d4437834878a5510163b087b331569c2fb3c66aa`. Vòng 1 (`756c7526e`, hồ sơ ở nhánh `cham/thuoc-tinh-nguon-s06-r1`, commit
`ee433252b`) kết luận FAIL: bảy eval đạt, nhưng hai suite pipeline hồi quy do hàng — năm ca dựng lại view `sale_offers` báo «cannot drop
columns from view» (KD-AC-3 ở `kiem-do-sau-070.test.mjs`, SG-AC-4/5 ở `so-ghep-s06.test.mjs`) và CN-1 đòi xếp ba tệp test mới vào
`pipeline/test-nua.json`. Dòng run-log của hai lượt đỏ đó giữ nguyên (`…suite_pipeline_a-20261206T035739Z-r1`,
`…suite_pipeline_b-20261206T040740Z-r1`).

Từ đó nhánh thêm hai commit chỉ sửa tệp test: `19fd8a728` (`pipeline/tests/truoc-070.mjs` bỏ ba cột 169 khi dựng lược đồ trước 070; xếp
ba tệp test TS1 vào nửa a của `pipeline/test-nua.json`) và `d44378348` (`pipeline/scripts/so-ghep-s06.test.mjs` trả lại cột 159, 169 sau
khi dựng view trước 070). `git diff --name-only 756c7526e d4437834` chỉ ra ba tệp đó; không tệp nào nằm trong `paths` của E1–E7, và
`truoc-070.mjs` chỉ hai tệp test của pipeline_a, pipeline_b dùng. Vòng 2 chạy lại đúng hai suite ấy trên worktree `cham2-ts1r2` (có
symlink `agent/node_modules`) và mang sang kết quả vòng 1 của E1–E7 cùng sáu suite còn lại, vì mã chúng đo không đổi.

Hai dòng run-log vòng 2 mang `sha` `939d0d65c` — commit của người chấm mang hồ sơ vòng 1 sang, chỉ đổi tệp trong
`_acceptance/thuoc-tinh-nguon-s06/` (cha là `d4437834`), mã chạy giống hệt `verified_commit`.

Nơi chạy cả hai vòng: M5. Lệnh nguyên văn ở `evals.yaml` và `_acceptance/config.yaml`; run-log ghi từng lượt NGAY khi lệnh dừng (`cmd` rút
chuỗi kết nối thành `<localhost:5433/<DB>>`). Log thô của eval ở `evidence/cham-r1/`.

Hợp đồng ghi `status: approved`, chưa nâng `implemented`. Người chấm chấm theo lời giao của GS.

DB của E3 và E5 (vòng 1): `oneinvest_suite_ts1e3_cham`, dựng `CREATE DATABASE … TEMPLATE oneinvest_may_thu` lúc 03:46:53–03:47:03Z, áp
`db/migrations/169_thuoc_tinh_nguon_s06.sql` đúng lệnh của tờ áp (`lock_timeout=5s`, không `-1`, áp sạch), rồi chạy lượt transform S06 đầy
đủ `node pipeline/transform-chotot.mjs` (xong sạch, 295 giây: 168.417 tin có giá và diện tích, +190.925 phát biểu, phân xử 168.417 tin, đổi
111.163); đã xoá sau vòng 1. Không ghi vào `oneinvest_may_thu` hay `oneinvest`. E2 và E7 chạy trên DB trống của riêng lượt (`db/db-thu.sh`).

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
  run_id: thuoc-tinh-nguon-s06-E2-20261206T160946Z-r5
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/thuoc-tinh-s06-luoc-do.test.mjs
  verified_at: 2026-12-06T16:09:54Z
  output: |
    Vòng 5 ở 98a14ca1 (log evidence/cham-bu-0612/E2-r5.log): 11/11 ca đạt, không ca nào bỏ qua; cụm dựng từ db/migrations có 154 của GC2.
    Vòng 4 ở c4becc09 (log evidence/cham-bu-0612/E2-r4.log): 11/11 ca đạt, không ca nào bỏ qua.
    Vòng 3 lượt c ở 6eb0f029 (log evidence/cham-bu-0612/E2-c.log; lượt ở 99584f22: E2.log), cùng kết quả vòng 1:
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
    Chiều đỏ (cùng DB, `--pha bo-ban-cong`, 03:52:50Z): probe thoát khác 0 như mong đợi; hướng cột chuẩn 9371 so đếm độc lập 12251,
    «KẾT: ĐỎ — hướng: lệch -2880» — lệch đúng bằng số căn hộ có mã ban công. Log: evidence/cham-r1/E3-chieu-do-2.log. Lượt chiều đỏ
    03:52:19Z cùng bảng, nhưng dòng ghi mã của người chấm lấy nhầm mã của lệnh `date`, nên chạy lại để lấy mã thật; đây là lượt phụ,
    không có dòng run-log.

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
  run_id: thuoc-tinh-nguon-s06-E7-20261206T160954Z-r5
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/thuoc-tinh-s06-nguon-khac.test.mjs
  verified_at: 2026-12-06T16:10:00Z
  output: |
    Vòng 5 ở 98a14ca1 (log evidence/cham-bu-0612/E7-r5.log): 3/3 ca đạt, không ca nào bỏ qua.
    Vòng 4 ở c4becc09 (log evidence/cham-bu-0612/E7-r4.log): 3/3 ca đạt, không ca nào bỏ qua.
    Vòng 3 lượt d ở 6eb0f029 (log evidence/cham-bu-0612/E7-d.log; lượt c đỏ vì môi trường, xem mục Vòng 3), cùng kết quả vòng 1:
    3/3 ca đạt trên DB trống của lượt: tin S03, S05 giữ cột cũ qua 169 và resolve, ba cột mới NULL; tin S06 cùng lượt có cột mới.
    ✔ chiều đỏ: bản phá cho tin S03 nhận phát biểu nội thất của S06 thì soát gọi tên tin.

### Lệnh suite (hồi quy)

Cả chín lệnh chạy lại ở vòng 3 (`99584f22`, M5). Dòng run-log vòng 1, 2 giữ nguyên.

- cmd: config:executors.suite.app
  run_id: thuoc-tinh-nguon-s06-suite_app-20261206T075200Z-r3
  exit_code: 0
  verified_at: 2026-12-06T07:52:30Z
  ghi_chu: tsc sạch, lint 0 lỗi 5 cảnh báo; 30 giây

- cmd: config:executors.suite.ui_lint_rules
  run_id: thuoc-tinh-nguon-s06-suite_ui_lint_rules-20261206T075231Z-r3
  exit_code: 0
  verified_at: 2026-12-06T07:52:41Z
  ghi_chu: 165/165 ca

- cmd: config:executors.suite.portal_static
  run_id: thuoc-tinh-nguon-s06-suite_portal_static-20261206T075241Z-r3
  exit_code: 0
  verified_at: 2026-12-06T07:52:51Z
  ghi_chu: sạch

- cmd: config:executors.suite.agent
  run_id: thuoc-tinh-nguon-s06-suite_agent-20261206T075251Z-r3
  exit_code: 0
  verified_at: 2026-12-06T07:59:01Z
  ghi_chu: 432 ca, 431 đạt, 1 bỏ qua; 370 giây

- cmd: config:executors.suite.pipeline_a
  run_id: thuoc-tinh-nguon-s06-suite_pipeline_a-20261206T080102Z-r3
  exit_code: 0
  verified_at: 2026-12-06T08:13:03Z
  ghi_chu: 523 ca, 502 đạt, 0 hỏng, 21 bỏ qua; 721 giây

- cmd: config:executors.suite.pipeline_b
  run_id: thuoc-tinh-nguon-s06-suite_pipeline_b-20261206T084508Z-r3
  exit_code: 0
  verified_at: 2026-12-06T08:47:48Z
  ghi_chu: 1.051 ca, 1.049 đạt, 0 hỏng, 2 bỏ qua; 160 giây

- cmd: config:executors.suite.pipeline_that
  run_id: thuoc-tinh-nguon-s06-suite_pipeline_that-20261206T085550Z-r3
  exit_code: 0
  verified_at: 2026-12-06T11:23:26Z
  ghi_chu: 37/37 ca; bộ thật xong 10:02:25Z (khoảng 3.995 giây), vỏ chạy tạm dừng tới 11:23:26Z nhường khe cho HG1 E13

- cmd: config:executors.suite.app_ui
  run_id: thuoc-tinh-nguon-s06-suite_app_ui-20261206T121006Z-r3b
  exit_code: 0
  verified_at: 2026-12-06T12:22:37Z
  ghi_chu: lượt b — 1.504 ca, 1.483 đạt, 21 bỏ qua, 0 hỏng; 751 giây. Lượt a (…-20261206T114029Z-r3) đỏ đúng ca thời gian DC-AC-1 của hàng
    khác khi M5 tải khoảng 14; chạy lại đúng lệnh khi tải dưới 8.

Đối chứng nền của vòng 1 cho năm ca view (log `evidence/cham-r1/nen-main-c2ce19ce.log`, `nhanh-756c7526.log`): cùng hai tệp test xanh 21/21
tại gốc main `c2ce19ceeb86`, đỏ 16/21 tại `756c7526e`. Vòng 2 cả hai tệp nằm trong hai suite đã xanh ở trên.

## Known limits

- E3 đo trên DB riêng lượt chép nguyên từ `oneinvest_may_thu`, không trên máy thu thật; số trên máy thu thật đo lại bằng chính probe sau
  khi áp (mục «Lệnh kiểm sau» của tờ áp).
- Số của người chấm thấp hơn số chạy thử trong tờ áp một chút (tin hiện được 92.365 so 92.767; tầng 3.508 so 3.535; hướng 12.251 so
  12.329; nội thất 42.686 so 42.879; pháp lý 36.362 so 36.581): probe lọc `last_seen >= now() - 30 ngày`, mốc trôi gần ba giờ giữa hai
  lượt trên bản chép cùng nguồn. Cả hai lượt đều nằm trong khoảng đích và khớp đếm độc lập.
- E5 không đo trên Invest cloud: cột chưa có trên cloud (Hỏi-2 chưa có lời).
- Log suite pipeline, agent, portal_static, app_ui không đưa vào evidence (có thể có tên nguồn thật trong ca test); log eval, suite app,
  ui_lint_rules và hai log đối chứng nền trong `evidence/cham-r1/` đã soát: 0 tên nguồn thật, 0 chuỗi kết nối. Vòng 3 cùng luật:
  bảy log trong `evidence/cham-bu-0612/` quét 0 chỗ trúng; log còn lại ở M5.
- E1, E3, E4, E5, E6 mang kết quả vòng 1 sang vòng 3: diff gộp main không chạm `paths` của chúng. E3, E5 đo trên DB lượt chép máy thu
  ngày 06/12 sáng, không đo lại trên bản chép sau gộp main.

## Ngoài hợp đồng

Xem `review-findings.md`.

### Re-pin lần 1 — 2026-12-08, do hoá cũ do bỏ ca chặn phạm vi khỏi thuoc-tinh-s06-nguon-khac.test.mjs và thêm bước rút khi nguồn bỏ trống (khuôn DS1) theo E3; bản chép DB máy thu 08/12, GS phán lối a
run_id: repin-20261208T022942Z-41081
sha: a0658f260a6a61684ec091be1eb448d0cbaf7844 · suites: 8 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng · ngoài làn máy: E5
