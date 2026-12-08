# DC-AC-1 tách khỏi bộ chung — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Bộ app chung bỏ đúng ca «DC-AC-1 thời gian thật»; ca chạy riêng trên DB lượt riêng ở mỗi lượt ghim.

**Architecture:** Cờ `--test-skip-pattern` của node trong `scripts.test`; executor `dc1_thoi_gian_that` (đã có trong config ở S1)
nằm trong `suite_keys`; ca soát trong `suite-chung-bo-ca.test.tsx` và `S4V-AC-6`; năm probe dưới `_acceptance/<slug>/probes/`.

**Tech Stack:** node 24.21 `node:test`, tsx, bash, js-yaml (mượn từ `app/node_modules`).

**Spec:** `docs/superpowers/specs/2026-12-05-dc-ac-1-tach-khoi-bo-chung-design.md`

## Global Constraints

- Mẫu duy nhất, chép nguyên văn ở mọi chỗ: `^DC-AC-1 thời gian thật`.
- Không đổi `app/tests/dong-chay-cloud.test.tsx`, `pipeline/sql/600*`, `scripts/suite-neu-doi.mjs`.
- Mọi phép đo mới có cặp hai chiều trên cùng fixture, thông điệp ghim (khuôn MEASURE-BIRTH).
- Probe chạm DB chỉ chạy dưới `db/db-thu.sh`; chấm trên M5.

## Sự thật đo lúc lập kế hoạch (05/12)

Node 24.21: `--test-skip-pattern` LỌC ca ra khỏi đầu ra, không in `# SKIP`; mẫu khớp tên RIÊNG của ca (không ghép tên describe),
nên `^DC-AC-1 thời gian thật` khớp ca nằm trong describe «DC-AC-1 bảng tính sẵn». Hệ quả cho E2: «bị bỏ qua» đo bằng tên ca VẮNG trên
toàn đầu ra bộ chung và số ca của tệp = tổng − 1 (tổng lấy từ lượt chạy tệp không cờ), không đo bằng dòng `# SKIP` (dòng sổ `fix` S2).

## Review Focus

1. Mẫu trong package.json nằm trong nháy kép qua `sh -c` rồi `db-thu.sh "$@"` — chữ có dấu và khoảng trắng phải tới node nguyên vẹn (E2 chạy thật).
2. Ca bị lọc mà đếm bằng `# skipped` sẽ ra 0 — probe E2 không được đọc số skipped làm bằng chứng.
3. Đầu ra ca thời gian thật có thể chỉ hai lần đo (vòng `while` thoát sớm khi hai lần cùng phía trần) — E5 phải nhận 2 hoặc 3 số.
4. Tên ca của tệp khác trùng tiền tố «DC-AC-1 thời gian thật» → khớp 2 (SCB-AC-3 đỏ).
5. `bang-phu` gặp evals.yaml hỏng hay khoá `cmd` không phải `config:` → in cảnh báo, không đỏ cả lượt.

---

### Task 1: package.json + ca soát SCB-AC-3, SCB-AC-4 (phục vụ E1, E3) — independent: false

**Files:** Modify `app/package.json` (scripts.test), `app/tests/suite-chung-bo-ca.test.tsx`.

- [ ] Ca `SCB-AC-3 mẫu bỏ qua khớp đúng một ca DC-AC-1 thời gian thật`: hàm `demKhop(mau: RegExp, tep: {ten,src}[]): {tep,ten}[]`
  đọc mọi `app/tests/*.test.tsx`, rút tên `test("…"`/`it("…"`; kỳ vọng đúng 1, tệp `dong-chay-cloud.test.tsx`. Hàm `kiemMau(n)` ném
  `khớp ${n} ca` khi n ≠ 1. Đối chứng: mẫu đổi một chữ → «khớp 0 ca»; nguồn giả thêm một bản tên → «khớp 2 ca». Lệnh vẫn có
  `ONEHUB_SUITE_CHUNG=1`.
- [ ] Ca `SCB-AC-4 executor riêng cùng mẫu, có trong suite_keys`: đọc `_acceptance/config.yaml` (chuỗi, regex khoá), `executors.test.dc1_thoi_gian_that`
  == `executors.suite.dc1_thoi_gian_that`, chứa `db-thu.sh oneinvest_suite_dc1 --chay` và `--test-name-pattern=\"<mẫu>\"`, mẫu ==
  mẫu của package.json, `suite_keys` chứa key; mẫu lệch → «mẫu lệch».
- [ ] Chạy `config:executors.test.scb_bo_ca` → đỏ (package.json chưa có cờ). Thêm `--test-skip-pattern=\"^DC-AC-1 thời gian thật\"`
  ngay sau `--test-concurrency=8`. Chạy lại → xanh. Commit.

### Task 2: S4V-AC-6 nhận chín key (E4) — independent: true

**Files:** Modify `scripts/suite-neu-doi.test.mjs` (chỉ khối S4V-AC-6); Create `probes/diff-s4v.mjs`.

- [ ] `kiem` so `suite_keys` với tám key bọc + `executors.suite.dc1_thoi_gian_that`; key mới phải bằng nguyên văn `executors.test.dc1_thoi_gian_that`
  (miễn bọc — chú thích lý do GS 05/12, #677/#672). Đối chứng mới: bỏ key chín → `["suite_keys"]`; thêm `executors.suite.la` → `["suite_keys"]`.
  Đối chứng cũ (app lệch) giữ.
- [ ] `diff-s4v.mjs`: `git diff -U0 origin/main...HEAD -- scripts/suite-neu-doi.test.mjs`; mọi hunk (dòng mới) nằm trong khoảng dòng của
  khối `test("S4V-AC-6` … `});` của tệp hiện hành; lệch → thoát 1 «diff ngoài khối S4V-AC-6: dòng <n>». `--thu-pha` giả một hunk ở dòng 1 → đỏ.
- [ ] Chạy `config:executors.script.snd_test` → xanh. Commit.

### Task 3: probe E2, E5, E6, E7 — independent: true

**Files:** Create `_acceptance/dc-ac-1-tach-khoi-bo-chung/probes/{bo-trong-chung.sh,bo-trong-chung.mjs,chung-goc.sh,chung-goc.mjs,khong-doi.mjs,bang-phu.mjs}`.

- [ ] `khong-doi.mjs` (E6): diff tên tệp so origin/main không chứa ba vùng cấm; tệp ca chứa `TRAN_GIAY = 45` và `lanDo.length < 3`.
  `--thu-pha` thêm dòng `app/tests/dong-chay-cloud.test.tsx` → thoát 1 nêu tên tệp.
- [ ] `chung-goc.mjs` (E5): hàm `xetGoc(out: string): {ok, a, b, tv, loi}` bóc dòng `# DC-AC-1 thời gian thật: trung vị X giây (lần đo: a, b[, c])`
  và tóm tắt `ℹ pass N`/`ℹ skipped N` (spec) hoặc `# pass`/`# skip` (tap); đòi pass 1, skip 0, b ≤ 2a, b ≤ 45, tv ≤ 45; sai → «gốc sai: lần hai <b> s
  so lần một <a> s». `chung-goc.sh` in `uptime` rồi chạy lệnh của `executors.test.dc1_thoi_gian_that` (đọc từ config), đưa đầu ra cho
  `chung-goc.mjs`. `--thu-pha` đưa đầu ra giả «lần đo: 24.5, 198.4, 31.7» → «gốc sai» dù trung vị 31,7.
- [ ] `bo-trong-chung.mjs` (E2): chạy tệp dong-chay-cloud không cờ (dưới db-thu, lượt `oneinvest_suite_dc1b`) lấy danh sách tên ca; chạy
  `cd app && npm test`; đòi bộ chung thoát 0, tên «DC-AC-1 thời gian thật…» vắng trên toàn đầu ra, các tên khác của tệp có mặt (= tổng − 1).
  `--thu-pha`: chạy tệp không cờ bỏ qua rồi soát chính đầu ra ấy bằng cùng hàm → «ca không bị bỏ».
- [ ] `bang-phu.mjs` (E7): duyệt `_acceptance/*/evals.yaml` (js-yaml), lọc eval nhắc «DC-AC-1»/«dong-chay-cloud» ở cmd/expected/paths,
  giải `config:` ra lệnh; vi phạm khi expected/cmd nêu «thời gian thật» mà lệnh giải chứa `npm test` trong app hoặc là suite `app_ui`.
  In bảng + đếm (toàn bộ và trừ hồ sơ này). `--thu-pha` cấy eval giả trỏ `executors.suite.app_ui` → thoát 1 nêu eval giả.
- [ ] Chạy E6, E7 thật và mọi `--thu-pha` trên máy này (không DB). E2, E5 chạy ở lượt chấm M5. Commit.

### Task 4: bảng phủ ca theo số đo GS, trạng thái implemented

- [ ] Thêm mục «Số đo gốc (GS 05/12)» vào design doc: hai nguồn nhiễu (cùng DB lượt: `CREATE TABLE … AS SELECT * FROM public.sale_offers`
  của tệp khác ~264 s; job cloud-sync thật trên DB oneinvest 23:07–23:23Z, tải 18–28). Nguồn một: hàng này gỡ (AC-2, AC-3). Nguồn hai:
  ngoài phạm vi, vì executor riêng vẫn chung cụm Postgres với máy thu; E5 in tải máy để người đọc số tách được.
- [ ] Dòng sổ `fix` S2 (skip lọc, không in SKIP) và `approach` S2 (nguồn hai ngoài phạm vi). Contract `status: implemented`. Commit, đẩy.
