# HT65 nâng kit Delivery Loop 3.10.0 — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kho chạy trên sáu gói Delivery Loop 3.10.0 thay acceptance-gate-kit 2.37.0, mọi lệnh kiểm đo đúng như cũ, kèm bảng hồ sơ dùng đường kit cũ; bước 6 ghim lại khi lưới gọi tên, không ghim hàng loạt.

**Architecture:** Năm chỗ kho đọc kit (settings, lớp chép CI, lệnh config, script kho, tên lệnh trong tài liệu) đổi theo luật «chép không sửa, đổi đường không đổi nghĩa». Mỗi tiêu chí có một probe trong `_acceptance/nang-kit-delivery-loop-3-9-0/probes/`, gọi qua khoá `executors.script.ht65_*`; probe in dòng `ok   HT65-AC-n …` / `FAIL …` và tự chạy chiều đỏ trên bản sao trong bộ nhớ hay thư mục tạm.

**Tech Stack:** Node ≥ 20 (`.mjs`, không phụ thuộc ngoài), bash, git; kit 3.10.0 ở `~/.claude/plugins/cache/delivery-loop/acceptance-gate/3.10.0` (biến `AGK`), công cụ `~/.claude/plugins/marketplaces/delivery-loop/migration/chuyen-kho/chuyen-kho.mjs` (biến `CK`).

**Spec:** `docs/superpowers/specs/2026-12-20-nang-kit-delivery-loop-3-9-0-design.md` · hợp đồng `_acceptance/nang-kit-delivery-loop-3-9-0/contract.md` (đã ký 20/12) · `evals.yaml` cùng thư mục.

## Global Constraints

- Tệp kit chép nguyên byte từ `AGK`, không sửa tay; lỗi kit gửi về kho `delivery-loop`.
- Lệnh config và script chỉ đổi đoạn đường tới kit; `expected` của hồ sơ đã ký không đổi (Hỏi-1, Mạnh nhận khuyến nghị 20/12).
- Chuỗi thay ở config: `marketplaces/acceptance-gate-kit/feature-loop/` → `marketplaces/delivery-loop/plugins/feature-loop/`.
- Hỏi-2 theo gói north star (Mạnh «Nhận cả gói» 20/12, sổ d-20261220T042906Z-15): `bat-dieu-phoi-cap-du-an` E1–E4 khai `status: not-run` + `superseded_by: nang-kit-delivery-loop-3-9-0#AC-1`; `lo-trinh-2310/evals.yaml` KHÔNG sửa, chỉ thêm dòng sổ `revisit`; `check-lo-trinh.sh` bước 1 đổi khoá gói sang `roadmap@delivery-loop`.
- Bước 5 chạy cùng lượt Cổng 1.5, trước Task 1 (sổ -18); lệnh ở `docs/plan/nang-kit-3-9-0.md` mục «Bước 5».
- Bước 6 không ghim lại hàng loạt (sổ -17). Trong PR chỉ ghim lại `can-cung-tieu-chi-gom-tin-suy-ra` và `bat-dieu-phoi-cap-du-an`, một làn trên M5 SAU chữ ký Cổng Bằng chứng (sổ -16).
- Phán của giám sát 20/12: KHÔNG đổi tên `ngoai_n_tu_dinh_tuyen`, `do_san_tren_nen` và không bật khoá mới nào của 3.x trong vòng này; bảng khoá ghi vào bước 8.
- Không sửa chữ đã có của tài liệu lịch sử (`docs/research/**`, `docs/plan/nang-kit-2-34-0.md`, `docs/plan/dot/dot0-cam-mau/**`, ROADMAP §3); chỉ được THÊM dòng có ngày.
- Không chạy test chạm DB :5433 trên Mac mini. Không commit ở checkout chính. Không `--no-verify` trên M5.
- Probe in tiếng Việt, mỗi dòng mở `ok   HT65-AC-n` hay `FAIL HT65-AC-n`; thoát 0 khi không có dòng FAIL, 1 khi có, 2 khi thiếu tiền đề (gói, công cụ).

## Review Focus

1. Gói 3.10.0 vắng ở máy chạy probe (bước 5 hỏng hay máy mới) → probe E2, E4 thoát 2/3 với thông điệp nêu bước 5, không in `ok` giả. Pin trong Task 2 và Task 7 bằng ca chạy với `AGK`/`HOME` trỏ thư mục rỗng.
2. Hồ sơ đã ký có eval trỏ khoá config đổi đường nhưng không nằm trong bảng «Hồ sơ dùng đường kit cũ» → E9 tập độc lập bắt. Pin ở Task 6.
6. Con trỏ `superseded_by` chỉ được nhận khi HT65 đã có chữ ký người → lưới lúc chấm S4 báo `bat-dieu-phoi-cap-du-an` (`ho-so-thay-chua-ky`); đó là dòng của chính vòng theo AC-8, không gỡ bằng cách lùi lời hứa. Probe E7 không gọi `recheck-evidence` cho hồ sơ ấy; làn ghim lại sau chữ ký mới chứng chuỗi.
3. `don-hex-tho.test.mjs` hôm nay tự bỏ ca ghim regex vì máy không còn 2.35.0; sau khi trỏ 3.10.0 ca này CHẠY thật → phải xanh (RE_HEX 3.10.0 trùng chữ). Pin ở Task 4 bằng việc đếm ca `skip` = 0 cho ca regex.
4. `test-helpers.mjs` đổi `UI` sang `design-floor/dist/ui.mjs` của 3.10.0 → `reuse-plan.test.mjs` có thể khác kết quả. Task 4 chạy trọn `node --test scripts/design-floor/*.test.mjs`; đỏ thì dừng, báo giám sát (không sửa test cho khớp).
5. Lưới 3.10.0 chặt hơn (luật xét lại C8, `t3_paths`) → Task 7 chạy `pre-merge-check.sh --base origin/main` bản đã chép trước khi đẩy.

---

### Task 1: settings.json (AC-1, E1)

**Files:**
- Modify: `.claude/settings.json` (khối `extraKnownMarketplaces`, `enabledPlugins`)
- Create: `_acceptance/nang-kit-delivery-loop-3-9-0/probes/settings.mjs`
- Modify: `_acceptance/config.yaml` — thêm khoá `executors.script.ht65_settings: "node _acceptance/nang-kit-delivery-loop-3-9-0/probes/settings.mjs"`

**Interfaces:**
- Produces: `probes/lib.mjs` dùng chung cho mọi probe: `ok(ac, msg)`, `fail(ac, msg)`, `ketThuc()` (exit 1 nếu có FAIL), `mergeBase(): string` (`git merge-base HEAD origin/main`), `docTaiCommit(sha, rel): string`, `chuyenKho(args: string[]): {code:number, out:string}` (chạy `node $CK --kho . ...`, `CK` mặc định đường ở Tech Stack, thiếu → exit 2).

- [ ] **Step 1:** Viết `probes/lib.mjs` và `probes/settings.mjs`. Hàm lõi `kiemSettings(cur, nen): string[]` trả danh sách lỗi; probe gọi nó trên tệp thật rồi trên bốn bản phá theo `expected` của E1 (`feature-loop@delivery-loop=false` → «K1», xoá `dieu-phoi@acceptance-gate-kit` → «K2», thêm một quyền allow → «khác nền ở permissions», giữ chợ cũ → «chợ cũ còn khai»). Dòng K1–K3 rút từ đầu ra `chuyenKho([])` (dòng bắt đầu `K1`, `K2`, `K3` có chữ `ĐẠT`).
- [ ] **Step 2:** Chạy `node _acceptance/nang-kit-delivery-loop-3-9-0/probes/settings.mjs` → FAIL ở K1, K2 (chưa sửa settings).
- [ ] **Step 3:** Sửa `.claude/settings.json`: `extraKnownMarketplaces` thay khối `acceptance-gate-kit` bằng `delivery-loop` (nguồn GitHub đúng như `chuyen-kho.mjs --soan` in, bản `v3.10.0`); `enabledPlugins` thêm `acceptance-gate@delivery-loop`, `feature-loop@delivery-loop`, `diagram-design@delivery-loop`, `dispatch@delivery-loop`, `roadmap@delivery-loop`, `knowledge@delivery-loop` = `true`; năm gói `@acceptance-gate-kit` đang bật cộng `tri-thuc@acceptance-gate-kit` = `false`. Không đổi khoá nào khác.
- [ ] **Step 4:** Chạy lại probe → exit 0, đủ năm dòng `ok` + bốn dòng bản phá đỏ.
- [ ] **Step 5:** Commit `feat(kit): HT65 nâng kit Delivery Loop 3.10.0 — settings khai chợ delivery-loop (nang-kit-delivery-loop-3-9-0)`.

### Task 2: lớp chép CI (AC-2, E2)

**Files:**
- Modify/Create: 32 tệp của khối `INIT-CI-COPY-LIST` (`AGK/commands/acceptance-init.md`) bỏ 9 dòng nhãn `tin_hieu`, cộng `skills/acceptance/references/opportunity-template.md`
- Create: `probes/chep.mjs`; khoá `ht65_chep`

**Interfaces:**
- Produces: `danhSachChep(ag39: string): {tep:string, nhan:string|null}[]` trong `probes/lib.mjs` — đọc khối giữa `<<<INIT-CI-COPY-LIST` và `INIT-CI-COPY-LIST>>>`; Task 6 dùng lại để biết tệp script nào đổi.

- [ ] **Step 1:** Viết `probes/chep.mjs` theo `expected` của E2: `AGK` vắng → exit 2; mỗi tệp in `trung <tệp>`; đếm `33/33`; bản phá trên thư mục tạm (`fs.mkdtempSync`, chép riêng ba tệp liên quan) cho `lech`, `thieu`, `js-cu`.
- [ ] **Step 2:** Chạy → FAIL (17 lệch, 4 thiếu: `scripts/so-khoa.cjs`, `scripts/doc-ci-trang-thai.cjs`, `lib/ho-goi.cjs`, `scripts/tro-ly-quyet-dinh.cjs`).
- [ ] **Step 3:** Chép bằng vòng `cp "$AGK/$f" "$f"` trên đúng danh sách probe in (tạo thư mục khi cần). Không tệp nào sửa tay.
- [ ] **Step 4:** Chạy probe → `ok   HT65-AC-2 33/33 trùng byte 3.10.0`. Chạy `node scripts/product-map.mjs --root .` (bản mới chép) rồi `--check`; tệp sinh đổi thì commit cùng.
- [ ] **Step 5:** Chạy `bash scripts/pre-merge-check.sh . --base origin/main` → không VIOLATION ngoài hồ sơ của vòng (dòng thiếu chữ ký Cổng 2 được phép). Commit `chore(kit): HT65 … — chép lớp CI từ acceptance-gate 3.10.0`.

### Task 3: lệnh config và hồ sơ trỏ thẳng đường cũ (AC-3, E3)

**Files:**
- Modify: `_acceptance/config.yaml` (32 dòng chứa chuỗi cũ)
- Modify: `_acceptance/can-cung-tieu-chi-gom-tin-suy-ra/evals.yaml:63` (chỉ đổi chuỗi đường) + một dòng `revisit` vào `decisions.jsonl` của hồ sơ ấy
- Create: `probes/lenh.mjs`; khoá `ht65_lenh`

**Interfaces:**
- Produces: `khoaDoiDuong(): string[]` trong `probes/lib.mjs` — tên khoá config (dạng `executors.<nhóm>.<khoá>`) có dòng nền chứa chuỗi cũ; Task 6 dùng.

- [ ] **Step 1:** Viết `probes/lenh.mjs` theo `expected` của E3; phép thử thay chuỗi so từng dòng nền (`docTaiCommit(mergeBase(), …)`) sau thay với dòng nhánh, bỏ dòng khoá `ht65_*`; bản phá `doi-nghia`, `sot`.
- [ ] **Step 2:** Chạy → FAIL «còn chuỗi cũ».
- [ ] **Step 3:** `perl -pi -e 's#marketplaces/acceptance-gate-kit/feature-loop/#marketplaces/delivery-loop/plugins/feature-loop/#g'` trên hai tệp. Dòng sổ revisit theo khối `DEC-ID-RECIPE`: `type revisit`, `stage S3`, decision «Đổi đường lệnh kiểm sang bố cục Delivery Loop 3.10.0, không đổi phép đo — HT65 nang-kit-delivery-loop-3-9-0, Mạnh duyệt Hỏi-1 ngày 20/12», `revisit: "ghim lại trong PR HT65, làn trên M5 sau chữ ký Cổng Bằng chứng"`.
- [ ] **Step 4:** Chạy probe → `N dòng đổi` với N = 32 (+1 ở evals.yaml in riêng).
- [ ] **Step 5:** Commit `fix(acceptance): HT65 … — lệnh kiểm trỏ bố cục delivery-loop`.

### Task 4: sáu script của kho (AC-5, E5)

**Files:**
- Modify: `scripts/check-lo-trinh.sh:10,27-31` (+ dòng `KIT_VER`), `scripts/design-floor-vung.test.mjs:103`, `scripts/don-hex-tho.test.mjs:19,81`, `scripts/ui-standards/acceptance.mjs:77-82`, `scripts/glossary/acceptance.mjs:25`, `scripts/design-floor/test-helpers.mjs:12-14`
- Create: `probes/script.sh`; khoá `ht65_script`

- [ ] **Step 1:** Viết `probes/script.sh` theo `expected` của E5 (dòng K4 từ `chuyen-kho.mjs`, `grep -rl acceptance-gate-kit scripts/` trừ tệp chép, rồi `node --test` hai tệp test; bản phá `chuoi-cu` trên thư mục tạm).
- [ ] **Step 2:** Chạy → FAIL K4.
- [ ] **Step 3:** Sửa đường:
  - `check-lo-trinh.sh`: `KIT_VER="3.10.0"`, `AG` mặc định `$HOME/.claude/plugins/cache/delivery-loop/acceptance-gate/$KIT_VER`; bước 1 đổi bốn chỗ `road-map@acceptance-gate-kit` → `roadmap@delivery-loop` (Hỏi-2).
  - `design-floor-vung.test.mjs`: `resolve-plugin.mjs` ở `.claude/plugins/marketplaces/delivery-loop/plugins/feature-loop/scripts/`.
  - `don-hex-tho.test.mjs`, `design-floor/test-helpers.mjs`: `.claude/plugins/cache/delivery-loop/acceptance-gate/3.10.0`; chữ chú thích và thông điệp «2.35.0» đổi thành «3.10.0» (RE_HEX 3.10.0 trùng chữ bản 2.35.0, đã so 20/12).
  - `ui-standards/acceptance.mjs`, `glossary/acceptance.mjs`: `base` = `.claude/plugins/cache/delivery-loop/acceptance-gate`; nhánh ghim `2.32.0` giữ nguyên logic «không có thì lấy bản mới nhất».
- [ ] **Step 4:** Chạy probe → exit 0. Chạy `node --test scripts/design-floor/*.test.mjs` và `node scripts/ui-standards/acceptance.mjs kit-sockets`, `node scripts/glossary/acceptance.mjs runner` → xanh; ca regex của `don-hex-tho` không còn `skip`. Chạy `bash scripts/check-lo-trinh.sh static` → bước 1 và bước 6 ok.
- [ ] **Step 5:** Commit `fix(scripts): HT65 … — sáu script trỏ bố cục 3.10.0`.

### Task 5: tên lệnh trong tài liệu sống (AC-6, E6)

**Files:**
- Modify: `AGENTS.md:8,88` (`/acceptance-gate:cat-luot` → `/acceptance-gate:scope-slice`; plugin `dieu-phoi` → `dispatch`, khẩu lệnh giữ), `docs/ROADMAP.md` §0 (dòng 21, 26), trường `ghi_chu` đầu `docs/plan/lo-trinh.json`, chú thích bản kit trong `.github/workflows/acceptance-gate.yml`
- Create: `_acceptance/nang-kit-delivery-loop-3-9-0/lich-su-giu-nguyen.txt`, `probes/ten-lenh.mjs`; khoá `ht65_ten_lenh`

- [ ] **Step 1:** Viết `probes/ten-lenh.mjs` theo `expected` của E6; tập lịch sử: `docs/research/**`, `docs/plan/nang-kit-2-34-0.md`, `docs/plan/dot/dot0-cam-mau/**`, `docs/ROADMAP.md` dòng trong §3 (tính từ tiêu đề `## 3.` tới `## 4.` lúc chạy). Bản phá `ngoai-ds`, `ngoai-tap-lich-su`.
- [ ] **Step 2:** Chạy → FAIL (K5 còn chỗ ngoài danh sách).
- [ ] **Step 3:** Sửa tài liệu sống; sinh `lich-su-giu-nguyen.txt` từ phần K5 còn lại (mỗi dòng `tệp:dòng`). Chỗ K5 nằm ngoài tập lịch sử → sửa chữ, không đưa vào danh sách.
- [ ] **Step 4:** Chạy probe → exit 0. `node scripts/product-map.mjs --root . --check` khớp (lo-trinh.json đổi thì sinh lại).
- [ ] **Step 5:** Commit `docs: HT65 … — tên lệnh Delivery Loop trong tài liệu sống`.

### Task 6: hai hồ sơ hứa chợ cũ và bảng hồ sơ dùng đường cũ (AC-7, AC-9, E7, E9)

**Files:**
- Modify: `_acceptance/bat-dieu-phoi-cap-du-an/evals.yaml` (E1–E4) + một dòng `revisit` vào `decisions.jsonl` của nó
- Modify: `_acceptance/lo-trinh-2310/decisions.jsonl` (một dòng `revisit`; `evals.yaml` giữ nguyên byte)
- Modify: `docs/plan/nang-kit-3-9-0.md` — thêm mục «Hồ sơ dùng đường kit cũ» (bảng `hồ sơ · lý do`, khối ```` ```text ```` mở bằng dòng `LENH-DO-DUONG-CU`, câu «Bước 6 không ghim lại hàng loạt: hồ sơ trong bảng chỉ ghim lại khi lưới trước-gộp của một PR sau gọi tên nó.»)
- Create: `probes/thay-the.mjs`, `probes/ghim-lai.mjs`; khoá `ht65_thay_the`, `ht65_ghim_lai`

**Interfaces:**
- Consumes: `khoaDoiDuong()` (Task 3), danh sách sáu script (Task 4), `mergeBase()`, `docTaiCommit()` (Task 1).

- [ ] **Step 1:** Viết `probes/thay-the.mjs` theo `expected` của E7: đọc khối eval E1–E4 của `bat-dieu-phoi-cap-du-an` (bộ đọc theo dòng như `lib/workspace-record.cjs`), kiểm bốn thẻ trong design doc, so `lo-trinh-2310/evals.yaml` với `docTaiCommit(mergeBase(), …)`, chạy `config:executors.script.lo_trinh_static` (thoát 0), kiểm dòng sổ `revisit`. Viết `probes/ghim-lai.mjs` theo `expected` của E9: rút lệnh ở khối `LENH-DO-DUONG-CU`, chạy, so tập với bảng và với tập độc lập (hồ sơ `signed-off|machine-cleared` có eval `cmd: config:<k>` với `k ∈ khoaDoiDuong()` ∪ hồ sơ có `evals.yaml` nền chứa chuỗi cũ ∪ hồ sơ có eval chạy một trong sáu script).
- [ ] **Step 2:** Chạy hai probe → FAIL.
- [ ] **Step 3:** Thêm `status: not-run` + `superseded_by: nang-kit-delivery-loop-3-9-0#AC-1` cho bốn eval (đúng khuôn `EVAL-THAY-BOI-TEMPLATE`, giữ `cmd`). Dòng `revisit` mỗi hồ sơ theo khối `DEC-ID-RECIPE`; dòng của `lo-trinh-2310` ghi: dòng `ok` của E1 nay in `roadmap@delivery-loop`, nghĩa «gói lộ trình bật ở cấp kho» giữ nguyên, `evals.yaml` không đổi. Viết lệnh đo và bảng; mỗi dòng ghi lý do (`lệnh config đổi đường`, `evals.yaml trỏ thẳng đường cũ`, `script đổi đường`).
- [ ] **Step 4:** Chạy hai probe → exit 0.
- [ ] **Step 5:** Commit `docs(plan): HT65 … — hai hồ sơ hứa chợ cũ, bảng hồ sơ dùng đường cũ`.

### Task 7: bước 5, sau gộp, bước 8, lưới và chạy mới (AC-4, AC-8, AC-10, E4, E8, E10)

**Files:**
- Modify: `docs/plan/nang-kit-3-9-0.md` — mục «Bước 5» đã có (viết trước Cổng 1.5); thêm «Sau gộp» (Mac mini: gỡ sáu dòng chặn `@delivery-loop` trong `settings.local.json` của checkout chính và mọi worktree còn mang chúng; M5: không gỡ gì, phạm vi kho bật gói; chạy `chuyen-kho.mjs --kho ~/dev/onehub-invest --phien` trên mỗi máy cho K6; bỏ ép `--ag-root`), «Bước 8» (bảng khoá theo phán GS 20/12, xếp theo thước north star của kit — ký→gộp trước, giờ máy sau: 1 `ghim_lai_chi_dau_hang_gop` (lúc mở MSD, sau khi lỗi «dãy vừa gộp» có cách gỡ), 2 `pre_push_premerge`, 3 `tep_chu_ho_so`, 4 `repin_scope: diff`, 5 `suites_after_evals`, `eval_blank_env`, `chay_rieng`, `suite_long_running` (đo trước rồi bật), cuối cùng đổi tên hai khoá (ghi hai tên cùng giá trị rồi bỏ tên cũ); mỗi khoá đo trước và sau; chưa bật: `may_phu` và mọi khoá chạm quyền gộp cần lời riêng của Mạnh, `suites_from_ci` (trái vế «vẫn tin được»), `carry_inputs`, `duong_nen_doc_lai`; mặc-ký để Mạnh quyết riêng, đường mở: gửi hai lỗi so vùng và án lệ máy về kho kit, soạn `governance/autonomy.yaml` cho kho thành một hàng riêng Mạnh ký, kit vá xong thì bật thử cho loại câu ít bị chọn khác), và một dòng: lượt chấm 3.10.0 dừng ở `PENDING-JUDGMENT` khi còn mục mức vừa hay thấp, không có khoá tắt — hồ sơ ghim lại ở bước 6 đổi phán quyết vì lý do này không phải lỗi.
- Modify: `docs/ROADMAP.md` — THÊM một dòng có ngày dưới mục 80 (không sửa chữ cũ): «20/12 Mạnh nhận gói soát north star: bước 6 không ghim lại hàng loạt (ghim khi lưới gọi tên), bước 5 chạy cùng lượt Cổng 1.5; GS phán bước 8 theo bảng ở `docs/plan/nang-kit-3-9-0.md`»; §2 as-built + §4 trạng thái HT65.
- Create: `probes/chay-moi.sh`, `probes/luoi.mjs`; khoá `ht65_chay_moi`, `ht65_luoi`

- [ ] **Step 1:** Viết `probes/chay-moi.sh` theo `expected` của E4 (thiếu `resolve-plugin.mjs` bố cục mới → exit 3 «chưa cài chợ delivery-loop trên máy này — bước 5»; bản phá `HOME` rỗng). Viết `probes/luoi.mjs` theo `expected` của E8 (hàm lọc dòng VIOLATION thuần, thử trên chuỗi mẫu).
- [ ] **Step 2:** Chạy `probes/luoi.mjs` → exit 0. Chạy `probes/chay-moi.sh` trên Mac mini → exit 0 (bước 5 đã chạy); ca `HOME` rỗng → exit 3.
- [ ] **Step 3:** Viết ba mục tài liệu và dòng ROADMAP như trên.
- [ ] **Step 4:** Chạy lại cả chín probe trên Mac mini → exit 0; `bash scripts/pre-merge-check.sh . --base origin/main` → chỉ dòng của chính vòng: HT65 chờ ký, `can-cung-tieu-chi-gom-tin-suy-ra` cũ vì `evals.yaml` đổi đường, `bat-dieu-phoi-cap-du-an` `ho-so-thay-chua-ky`.
- [ ] **Step 5:** Commit `docs(plan): HT65 … — bước 5, sau gộp, bảng khoá bước 8`; đẩy nhánh. Contract → `status: implemented`.

### Ngoài kho, cùng lượt (theo phán GS 20/12)

- Ghi lại trang `wiki/chu-de/nang-kit-delivery-loop.md` của kho tri thức `onehub-invest-tri-thuc` bằng `/tri-thuc:ghi` (tài liệu thô mới: bảng khoá 2.38–3.9 + phán GS; trang tóm sửa mục «Phương án … bước 8»). Kho tri thức là kho git riêng nên không vào được PR của HT65: commit ở kho ấy, đường trỏ băm ghi vào mô tả PR.

### Sau Task 7 (không phải task viết mã)

- S4 trên M5 (worktree `ht65-cham` kéo đầu nhánh), ép `--ag-root` kit 2.37.0. Known limits của hồ sơ ghi dòng `PENDING-JUDGMENT` ở bước viết bằng chứng.
- Cổng Bằng chứng (Mạnh ký).
- Ngay sau chữ ký: một làn ghim lại trên M5 cho hai hồ sơ, `repin-lane.mjs --slug can-cung-tieu-chi-gom-tin-suy-ra --slug bat-dieu-phoi-cap-du-an --reason "HT65 đổi đường kit, hai hồ sơ PR sửa evals.yaml" --tran-phut 140 --write` (lượt ghim cuối của can-cung 109 phút, cộng 25%), chạy nohup + setsid, nhật ký ở `~/.local/share/onehub/cham/`. Xanh thì commit pin, chạy lưới `--base origin/main` → `clean`, mở PR, chờ CI xanh trọn, báo giám sát sha40.
