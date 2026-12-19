# Kế hoạch thi công — canh-bao-day-node-on-dinh (VH15)

Duyệt kế hoạch (Cổng 1.5): đã duyệt — Mạnh «VH15 kế hoạch: duyệt» 08/12 (sổ gate1.5, 7973242e).

Hợp đồng: `_acceptance/canh-bao-day-node-on-dinh/contract.md` (duyệt 08/12). Thiết kế:
`docs/superpowers/specs/2026-12-06-canh-bao-day-node-on-dinh-design.md`. Nhánh đã lấy `main` có #681 (VH1b) lúc 08/12 (merge
`3460aa14c`). Mọi task tuần tự trong vòng chính (`independent: false` cả sáu: T2 dùng bộ chọn node của T1, T3–T4 đo cả hai, T5 cấy vào
mã của T1–T2, T6 viết theo câu in đã chốt). Kiểm từng task bằng `node --test` đúng tệp — không test nào chạm DB, không gọi launchctl
thật, không chạm `~/Library/LaunchAgents` thật, không đọc token thật.

Chồng tệp với VH17 (PR chưa gộp, cùng P4): chỉ `docs/ops/canh-bao-day.md`, mỗi bên một mục riêng; VH17 không đổi `cai.mjs` hay
`cai.test.mjs`.

## T1 — bộ cài chọn node như `command -v node`, từ chối số phiên bản

- Files: `scripts/canh-bao-day/cai.mjs`
- Việc:
  - `export const MAU_PHIEN_BAN = /^(node-)?v?\d+\.\d+\.\d+/`; `export function coSoPhienBan(duong)`: đúng khi một đoạn của
    `duong.split("/")` khớp mẫu (bắt `node-v24.21.0`, nvm `v24.21.0`, Cellar và hostedtoolcache `24.21.0`).
  - `export function chayDuoc(duong)`: `statSync` (theo symlink) là tệp và `accessSync(X_OK)` qua; lỗi nào cũng trả `false`.
  - `export function timNode(PATH)`: duyệt từng thư mục khác rỗng của `PATH.split(":")`, trả `path.join(thư mục, "node")` đầu tiên
    `chayDuoc`; KHÔNG `realpath`. Không thấy → `null`.
  - `export function chonNode({ argv, pathEnv })` → `{ node }` hoặc `{ loi }`: `--node <đường>` thắng PATH. Ba lỗi, mỗi lỗi một câu:
    - không tìm thấy: `từ chối: không tìm thấy node trên PATH — chỉ đường bằng --node ~/.local/bin/node`
    - không chạy được (chỉ khi từ `--node`): `từ chối: node «<đường>» không chạy được — kiểm lại đường --node`
    - mang số phiên bản: `từ chối: node «<đường>» mang số phiên bản — nâng node rồi xoá bản cũ thì job chết; dùng --node
      ~/.local/bin/node (symlink ổn định)`
  - `chay()`: bỏ `process.execPath`. `o.node` (chỉ test VH1b tiêm) dùng thẳng, không qua `chonNode` — giữ nguyên 30+ ca VH1b đang tiêm
    `/opt/node/bin/node` và một ca tiêm `process.execPath` (đường CI mang số phiên bản). Vắng `o.node` thì luôn qua `chonNode` với
    `o.pathEnv ?? process.env.PATH` (`o.pathEnv` chỉ test VH15 tiêm). `ve` và `cai` gặp `loi` → in câu, thoát 2, TRƯỚC `lyDoTuChoi` và trước mọi ghi tệp, mọi lời gọi `boChay`.
  - `vePlist` giữ nguyên chữ ký: đoạn đầu `PATH` vẫn là `path.dirname(node)` — đúng thư mục chưa giải vì `node` chưa giải.
  - Dòng dùng ở đầu tệp và câu `dùng:` thêm `[--node <đường>]` cho `ve`, `cai`.
- Kiểm: `node --test --test-name-pattern 'VH15-AC-1 |VH15-AC-2 |VH15-AC-3 ' scripts/canh-bao-day/node-on-dinh.test.mjs`
- Phục vụ E1, E2, E3.

## T2 — `kiem` xem đường node của plist đã cài

- Files: `scripts/canh-bao-day/cai.mjs`
- Việc:
  - `export function docNodePlist(xml)`: lấy `<string>` đầu tiên sau `<key>ProgramArguments</key><array>`, bỏ thoát `&lt; &gt;
    &amp;` (nghịch đảo của `x()`); không thấy → `null`.
  - `kiem`: giữ hai dòng cũ (nạp, log). Thêm: plist vắng → `plist: vắng`; có plist → đọc node, xét theo thứ tự HỎNG trước:
    `!chayDuoc` → `node: <đường> — HỎNG: không chạy được`; `coSoPhienBan` → `node: <đường> — mang số phiên bản`; còn lại →
    `node: <đường> — ổn định`. Có lệch (plist vắng, HỎNG, số phiên bản) → thêm dòng `chạy lại cai: node scripts/canh-bao-day/cai.mjs
    cai` và thoát 1 kể cả khi `launchctl print` báo đã nạp. Thoát 0 chỉ khi đã nạp VÀ node ổn định.
- Kiểm: `node --test --test-name-pattern 'VH15-AC-5 ' scripts/canh-bao-day/node-on-dinh.test.mjs`
- Phục vụ E5.

## T3 — ca VH1b đo `ve` thật: giữ tên, đổi PATH sang node ổn định

- Files: `scripts/canh-bao-day/cai.test.mjs`
- Việc: ca «VH1b-AC-1 cai.mjs ve chạy thật (không tiêm): node tuyệt đối của tiến trình, …» đang chạy `ve` dưới `process.env.PATH` và
  chờ `ProgramArguments[0] = process.execPath`. Sau T1 ca này đỏ ở cả hai máy (CI: PATH mang `hostedtoolcache/node/<phiên bản>` →
  thoát 2; Mac mini: `~/.local/bin/node` ≠ đường đã giải). Giữ NGUYÊN tên ca (AC-8 đòi tập tên bằng nhau); thân ca dựng thư mục tạm
  `bin/node` là symlink tới `process.execPath`, chạy `ve` với `PATH=<tạm>/bin:<PATH cũ>`, chờ `ProgramArguments[0] = <tạm>/bin/node`.
  Số `assert` của ca không ít hơn sáu (bản cơ sở). Không ca VH1b nào khác đổi.
- Kiểm: `node --test scripts/canh-bao-day/cai.test.mjs` xanh trọn; `node _acceptance/canh-bao-day-node-on-dinh/probes/vh1b-khong-lui.mjs`
  (T5) đạt.
- Phục vụ E8.

## T4 — test VH15: cây node tạm như máy thu

- Files: `scripts/canh-bao-day/node-on-dinh.test.mjs` (mới)
- Việc:
  - Bộ dựng `cayNode()`: thư mục tạm có `node-v1.0.0/bin/node`, `node-v2.0.0/bin/node` (tệp sh `exec "<process.execPath>" "$@"`,
    0755), `local/node → node-v1.0.0`, `local/bin/node → ../node/bin/node`. Gốc kho tạm (không trong `.claude/worktrees`) có
    `scripts/canh-bao-day/cai-boc.mjs` giả chỉ nối một dòng vào `pipeline/logs/canh-bao-day.log`; HOME tạm có token giả 0600;
    `boChay` giả cho git (`main`), launchctl, plutil (lint thật nếu có `/usr/bin/plutil`).
  - Mọi plist mẫu sinh bằng `cai.vePlist` thật; không chuỗi plist viết tay.
  - AC-1: `ve` và `cai` (tiến trình con `node cai.mjs …` với `PATH=<tạm>/local/bin:/usr/bin:/bin`, gốc và HOME tạm qua biến môi
    trường của test — cờ `--goc`/`--home` KHÔNG thêm; ca `cai` gọi `chay()` trực tiếp với `pathEnv` tiêm). Chiều đỏ: plist từ
    `realpathSync(node)` thì phép soát gọi «số phiên bản».
  - AC-2: ba dạng đường × `ve`, `cai` = sáu ca; ca `cai` thêm không tệp plist, 0 lời gọi launchctl; đối chứng dương đường ổn định.
  - AC-3: `--node` ổn định, số phiên bản, vắng, không chạy được (tệp không bit x); PATH không có node.
  - AC-4: chạy đúng `ProgramArguments` của plist dưới `EnvironmentVariables.PATH` của plist (như launchd), đổi symlink, xoá
    `node-v1.0.0`, chạy lại; đối chứng đỏ cùng cây với plist `vePlist({ node: realpath })`.
  - AC-5: năm trạng thái theo T2; trên macOS so `docNodePlist` với `plutil -extract ProgramArguments.0 raw`.
  - Tên ca mở bằng `VH15-AC-<n> ` đúng khuôn `expected` của E1–E5.
- Kiểm: `node --test scripts/canh-bao-day/node-on-dinh.test.mjs`
- Phục vụ E1–E5.

## T5 — ba probe

- Files: `_acceptance/canh-bao-day-node-on-dinh/probes/cay-node.mjs`, `…/vh1b-khong-lui.mjs`, `…/launchd-m5.sh`
- Việc:
  - `cay-node.mjs`: chép `scripts/canh-bao-day/` sang thư mục tạm (giữ đường tương đối tới `scripts/lib/canh-bao/` bằng symlink),
    chạy test VH15 trên bản không cấy (phải xanh), rồi năm vế, mỗi vế một phép thay chuỗi trên bản chép mới: (1) `chonNode` trả
    `process.execPath`; (2) `timNode` bọc `realpathSync`; (3) `coSoPhienBan` trả `false`; (4) `kiem` bỏ khối xem node; (5) `vePlist`
    dùng `path.dirname(realpathSync(node))`. Phép thay không khớp → `exit 2` (bản cấy lỗi thời, không tính là xanh). In bảng vế, dòng
    cuối `cay-node: 5/5 vế đỏ gọi tên, 0 sống`.
  - `vh1b-khong-lui.mjs`: `git show origin/main:scripts/canh-bao-day/cai.test.mjs` làm cơ sở; so tập tên ca (`test("…"` và mẫu
    tên trong vòng `for`), đếm `skip`/`todo`, số `assert.` mỗi ca; chạy `node --test scripts/canh-bao-day/cai.test.mjs`. Chiều đỏ tự
    kiểm trên bản chép tạm: đổi tên một ca, `test.skip`, bớt một assert → mỗi phép exit 1 nêu tên ca.
  - `launchd-m5.sh`: chỉ chạy khi `uname = Darwin` VÀ `VH15_CHO_LAUNCHD=1` (lời Mạnh Hỏi-2 08/12); thiếu → exit 2 «không chạy ở đây».
    Nhãn `com.oneinvest.vh15-thu.$$`, mọi tệp dưới `mktemp -d`, plist do `cai.mjs ve` sinh rồi thay nhãn và đường bọc giả (bọc giả chỉ
    ghi một dòng, không token, `StartInterval` giữ 300). `trap` luôn `launchctl bootout` + `rm -rf` thư mục tạm, kể cả khi lỗi hay bị
    ngắt; tổng thời gian ≤ 15′ (trần cứng `timeout`). Cờ `--doi-chung-da-giai` cho chiều đỏ. Chạy trên M5 qua bộ soát (khoá soát,
    không khoá quản trị).
- Kiểm: `node …/vh1b-khong-lui.mjs`, `node …/cay-node.mjs` trên Mac mini; `bash -n …/launchd-m5.sh` trên Mac mini (không chạy),
  chạy thật ở lượt chấm trên M5.
- Phục vụ E6, E8, E9.

## T6 — runbook và hồ sơ áp

- Files: `docs/ops/canh-bao-day.md`, `_acceptance/canh-bao-day-node-on-dinh/ho-so-ap.md` (mới)
- Việc:
  - Runbook: mục «Nâng node trên máy thu» — nâng (đổi symlink `~/.local/node`, xoá bản cũ) xong chạy `node
    scripts/canh-bao-day/cai.mjs kiem`; dòng node khác «ổn định» thì chạy lại `cai` (kèm `--node ~/.local/bin/node` nếu PATH của
    shell mở đầu bằng đường mang số phiên bản). Mục cài: thêm cờ `--node`.
  - Hồ sơ áp, năm thứ: lệnh áp (ZV qua tin GIAO từ `main`, sau lời riêng của Mạnh; đúng một lần sau khi VH15 gộp — Hỏi-1); chạy thử
    (`cai.mjs ve` trên checkout chính, `ProgramArguments[0]` mong đợi `/Users/manhphan/.local/bin/node`); sao lưu
    `~/Library/LaunchAgents/com.oneinvest.canh-bao-day.plist` sang `.bak-<UTC>`; cách lùi (`bootout`, chép bản sao lưu về,
    `bootstrap`); lệnh kiểm sau (`plutil -extract ProgramArguments.0 raw …` và chờ một dòng log mới ≤ 5′, `cai.mjs kiem` thoát 0).
    Không câu nào giao agent tự nạp launchd, nâng node hay đọc token.
- Kiểm: E7 (judgment) ở S4.
- Phục vụ E7.

## Sau S3

S4 chấm trên M5 (làn ghim, khoá soát) gồm E9 thật. E1–E8 không chạm DB nên không cần s4 trên Mac mini; nếu bộ chạy đòi s4 thì xin
qua GS.
