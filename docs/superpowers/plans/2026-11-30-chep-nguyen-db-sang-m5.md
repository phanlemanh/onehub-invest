# HT32 — Chép nguyên DB máy thu sang M5: kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Một lệnh trên máy thu dump DB `oneinvest` từ một ảnh chụp, đẩy qua cầu Thunderbolt bằng khoá đẩy sẵn có, và bước nhận trên M5 nạp vào `oneinvest_may_thu` có giờ chép, băm khớp hai đầu.

**Architecture:** Ba tệp trong `scripts/chep-db-sang-m5*`. Lệnh đẩy Node (`.mjs`) mượn `pg` từ `app/`. Bước nhận là bash, chạy dưới `command=` của dòng `authorized_keys` sẵn có. Lệnh kiểm Node chạy bằng khoá quản trị. Phần cơ học chép từ nhánh đã cắt HT25 (`c18122444`): `scripts/day-ban-chep.mjs`, `scripts/nhan-ban-chep.sh`, `scripts/day-ban-chep-kiem-m5.mjs`. Đọc bằng `git show c18122444:<tệp>`, bỏ toàn bộ phần soát tầng A và bản chép đã lọc.

**Tech Stack:** Node 22 `node:test`, bash, `pg_dump`/`pg_restore` qua `docker exec one-invest-db`, OpenSSH.

**Spec:** `docs/superpowers/specs/2026-11-30-chep-nguyen-db-sang-m5-design.md` · hợp đồng `_acceptance/chep-nguyen-db-sang-m5/contract.md` (AC-1..AC-9) · `evals.yaml` (E1..E9).

## Global Constraints

- Mọi giá trị riêng máy chỉ đọc từ `~/.config/onehub/hai-may.env` (`VAI`, `M5_DIA_CHI`, `M5_NGUOI_DUNG`, `KHOA_DAY`, `KHOA_DUNG`, `CAU_GIAO_DIEN`, `CAU_MAY_NAY`, `M5_TEN_MAY`). Kho, test, hồ sơ dùng chỗ giữ `<địa chỉ cầu M5>`, `<khoá đẩy>`, `<khoá quản trị>`.
- Lệnh đẩy không bao giờ dùng `KHOA_DUNG`. SSH luôn có `-F /dev/null -o IdentitiesOnly=yes -o IdentityAgent=none -i <KHOA_DAY>`.
- Không thêm khoá, không sửa `authorized_keys`. Buộc phải đổi dòng `command=` thì DỪNG và hỏi GS.
- Trong S3/S4 không đè bước nhận đang cài ở đường `command=`. Chỉ dùng đường tạm `~/.local/share/onehub/tam-cdm-<mã lượt>/`. `cai` và `lui-nhan` chỉ chạy sau chữ ký, theo `ap.md`.
- Bước nhận không bao giờ chạm DB `oneinvest` trên M5. Trên vai `may-thu` chỉ được chạm `oneinvest_suite_*`.
- Test không ghi DB chung `:5433`. Itest chạy dưới `bash db/db-thu.sh oneinvest_suite_cdm --chay …`.
- Thông điệp ghim nguyên văn: «cầu Thunderbolt», «sha256», «đầu vào», «chỉ oneinvest_suite_», «ĐỎ chặng <tên>», «chưa ANALYZE», «authorized_keys», «chưa ký».
- Mã thoát lệnh đẩy: 2 cấu hình, 3 cầu, 1 các lỗi khác.
- Tệp tạm: `state/chep-db-sang-m5/<mã lượt>/` (máy thu, gitignored qua `state/`), `~/.local/share/onehub/den/<mã lượt>/` (M5). Chỉ xoá thư mục mang mã lượt do chính lượt tạo.

## Review Focus

1. **Lệnh con có đối số thừa hoặc ký tự shell** (`nhan <sha> oneinvest`, `trang-thai; id`, `nhan $(id)`). Người ta chờ bước nhận từ chối trước mọi lệnh DB. Test ở Task 3 (thêm ca `nhan <sha> oneinvest`, `trang-thai; id` vào ma trận đầu vào lạ, chạy tại máy) và Task 4 (đủ mười một ca trên M5).
2. **Lượt đẩy bị ngắt giữa chừng** (Ctrl-C hay mất cầu lúc gửi). Người ta chờ thư mục tạm hai đầu được dọn, đích giữ nguyên. Test `luong-cat` ở Task 3 và `trap` ở Task 2.
3. **Phiên chấm đang nối vào `oneinvest_may_thu` lúc đổi tên.** Người ta chờ đổi tên bị từ chối, đích giữ nguyên, thông điệp nêu «còn kết nối». Đây là ca `doi-ten-ket-noi` ở Task 3. Không dùng `WITH (FORCE)` cho đích.
4. **Bảng tạo hay xoá giữa lúc đếm và lúc dump** (lượt nạp đêm). Đếm và dump phải cùng ảnh chụp; bảng mới sau ảnh chụp không vào `ke.json`. Test ca CDM-AC-2 ở Task 2.
5. **`ke.json` hợp lệ nhưng `dem` thiếu bảng hay thừa bảng so với dump.** Người ta chờ bước nhận đỏ ở chặng `dem`, nêu tên bảng. Test ở Task 3.

---

### Task 1: Cấu hình, cầu, lời gọi ssh của lệnh đẩy

`independent: true` · phục vụ E1 (AC-1)

**Files:**
- Create: `scripts/chep-db-sang-m5.mjs`
- Create: `scripts/chep-db-sang-m5.test.mjs`

**Interfaces:**
- Produces:
  - `docCauHinh(tep?: string): Record<string,string>`: parse `KEY=value`, bỏ dòng `#`, mở `~` thành `$HOME`.
  - `loiCauHinh(cfg): {ma: 2, khoa: string} | null`: thiếu một trong `VAI, M5_DIA_CHI, M5_NGUOI_DUNG, KHOA_DAY, CAU_GIAO_DIEN` thì nêu tên khoá; `VAI !== "may-thu"` thì nêu `"VAI"`.
  - `kiemCau(cfg, {giaoDien}): {ma: 3, loi: string} | null`: `giaoDien(diaChi)` mặc định chạy `route -n get <địa chỉ>` và đọc dòng `interface:`; sai thì loi chứa «cầu Thunderbolt».
  - `lenhSsh(cfg, lenhCon: string): [string, string[]]`: trả `["ssh", [...]]` có đủ bốn cờ ép khoá, đích `M5_NGUOI_DUNG@M5_DIA_CHI`, lệnh con cuối.
  - `docDoiSo(argv): {viec: "day"|"trang-thai"|"lui"}`.
- Chép từ HT25: `docCauHinh`, `loiCauHinhDay`, `giaoDienCua`, `kiemCau`, `lenhSsh`, `docDoiSo` (bỏ `CAU_MAY_NAY` khỏi khoá bắt buộc).

- [ ] **Step 1: Viết test đỏ** `CDM-AC-1`: ma trận năm khoá thiếu, mỗi ca `loiCauHinh` trả `{ma:2, khoa:<tên>}`; `VAI=may-phat-trien` trả khoa `"VAI"`; `kiemCau` với `giaoDien` tiêm trả `en0` có loi chứa «cầu Thunderbolt»; `dayBanChep` (đã khai ở Task 2, test này tiêm `dump` và `gui` đếm lời gọi) với mỗi ca đỏ: `dump` 0 lần, `gui` 0 lần; ca dương: `lenhSsh` có `-F`,`/dev/null`,`IdentitiesOnly=yes`,`IdentityAgent=none`,`-i`,`<KHOA_DAY>`, và `JSON.stringify` của nó không chứa giá trị `KHOA_DUNG` (cấy khác `KHOA_DAY`).
- [ ] **Step 2: Chạy** `node --test --test-concurrency=1 scripts/chep-db-sang-m5.test.mjs`. Kỳ vọng: FAIL, module chưa có.
- [ ] **Step 3: Viết các hàm trên** trong `scripts/chep-db-sang-m5.mjs` (ESM, export từng hàm; `main` chỉ chạy khi gọi trực tiếp).
- [ ] **Step 4: Chạy lại.** Kỳ vọng: PASS các ca CDM-AC-1 (các ca của Task 2 có thể còn đỏ).
- [ ] **Step 5: Commit** `feat(chep-nguyen-db-sang-m5): cấu hình, cầu, ssh ép khoá đẩy`.

### Task 2: Dump từ một ảnh chụp, ghim sha256, gửi, dọn

`independent: false` (sau Task 1) · phục vụ E2 (AC-2), E5 (AC-5, phía đẩy)

**Files:**
- Modify: `scripts/chep-db-sang-m5.mjs`
- Create: `scripts/chep-db-sang-m5.itest.mjs`

**Interfaces:**
- Consumes: Task 1.
- Produces:
  - `dumpAnhChup({db, thuMuc, dx?, client?}): Promise<Ke>`: mở `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY`, `SELECT pg_export_snapshot()`, đếm `count(*)` mọi bảng `relkind='r'` của `public` (đọc `pg_class` trong cùng giao dịch), chạy `docker exec one-invest-db pg_dump -Fc --snapshot=<id> --lock-wait-timeout=<CDM_KHOA_CHO|120s> -d <db>` ghi `thuMuc/oneinvest.dump`, rồi COMMIT. Ghi `thuMuc/ke.json`.
  - `Ke = {sha256: string, chep_luc: ISO, nguon: string, dem: Record<bảng, number>, kich_thuoc: number, giay: {dump: number}}`
  - `ghimSha(thuMuc, ke): void`: tính lại sha256 tệp; lệch thì ném lỗi chứa «sha256».
  - `dayBanChep({cfg, ra?, db?, dump?, gui?, giaoDien?, out?, err?}): Promise<number>`: theo đúng sáu chặng của design §Một lượt đẩy; `gui(cfg, thuMuc, sha)` mặc định spawn `lenhSsh(cfg, "nhan "+sha)` với stdin là `tar -C thuMuc -cf - oneinvest.dump ke.json`; `finally` xoá `thuMuc` (chỉ đường bắt đầu bằng `state/chep-db-sang-m5/<mã lượt>`), rồi ghi một dòng vào `state/chep-db-sang-m5/so.jsonl` `{ma_luot, ket_cuc, sha256, giay}`. `SIGINT`/`SIGTERM` cũng dọn.
  - `maLuot(): string`: `cdm-<UTC compact>-<pid>`.
- Chép từ HT25: `sha256Tep`, khung `chayGui`; bỏ `danhSachGui`, `lyDoCam`.

- [ ] **Step 1: Viết itest đỏ** `CDM-AC-2` trên DB lượt (`DATABASE_URL` của `db-thu.sh --chay`): tiêm hook `sauDem` vào `dumpAnhChup` để một client khác `INSERT` một dòng `sale_offers` và COMMIT. Sau đó khôi phục dump vào `oneinvest_suite_cdm_kt` và so `count(*)` của `sale_offers` với `ke.dem.sale_offers`: phải bằng nhau, và bằng số dòng trước khi chèn. Đối chứng: cùng thao tác nhưng tắt `--snapshot` thì lệch đúng 1. Sửa một byte `oneinvest.dump` sau `dumpAnhChup` thì `dayBanChep` thoát khác 0, `err` chứa «sha256», `gui` 0 lần. `ke.json` có `sha256` bằng sha tệp, `chep_luc` parse được, `nguon`, và tập khoá `dem` bằng tập bảng `relkind='r'` của `public`.
- [ ] **Step 2: Viết itest đỏ** `CDM-AC-5` (phía đẩy): cấy hai tệp và một thư mục trong `state/chep-db-sang-m5/`, chạy một lượt xanh (`gui` tiêm trả 0) và một lượt đỏ (`gui` trả 1). Sau mỗi lượt thư mục lượt không còn, các vật cấy giữ băm. Biến thử `CDM_BO_DON=1` thì ca nêu tên thư mục còn sót (chiều đỏ).
- [ ] **Step 3: Chạy** `bash db/db-thu.sh oneinvest_suite_cdm --chay node --test --test-concurrency=1 scripts/chep-db-sang-m5.itest.mjs`. Kỳ vọng: FAIL.
- [ ] **Step 4: Viết các hàm trên.** `dx` mặc định là `["docker","exec","-i","-e","PGPASSWORD=oneinvest","one-invest-db"]`; tên DB lấy từ `DATABASE_URL` khi có, mặc định `oneinvest`.
- [ ] **Step 5: Chạy lại.** Kỳ vọng: các ca CDM-AC-2 và CDM-AC-5 (phía đẩy) PASS.
- [ ] **Step 6: Commit** `feat(chep-nguyen-db-sang-m5): dump một ảnh chụp, ghim sha256, dọn lượt`.

### Task 3: Bước nhận trên M5

`independent: true` (shell riêng; dùng chung tệp itest với Task 2, làm sau Task 2 để khỏi chồng tệp) · phục vụ E3 (AC-3), E4 (AC-4), E5 (AC-5, phía nhận)

**Files:**
- Create: `scripts/chep-db-sang-m5-nhan.sh`
- Modify: `scripts/chep-db-sang-m5.itest.mjs`

**Interfaces:**
- Produces: bước nhận đọc lệnh từ `SSH_ORIGINAL_COMMAND`. Chỉ nhận đúng ba dạng khớp toàn chuỗi `^nhan [0-9a-f]{64}$`, `^trang-thai$`, `^lui$`. Không có biến này hoặc khác ba dạng → thoát 2, «đầu vào: lệnh không nhận». Biến môi trường cho test (chỉ đọc trên vai `may-thu`): `CDM_DICH` (đích, mặc định `oneinvest_may_thu`), `CDM_DEN` (thư mục đến), `CDM_LOI_CHANG` (một trong `sha, nap, dem, doi-ten-giua, doi-ten-ket-noi, luong-cat`), `CDM_BO_ANALYZE=1`, `CDM_DEM_LENH` (tệp ghi mỗi lời gọi `docker exec`/`pg_restore`). Trên vai `may-phat-trien` bước nhận bỏ qua mọi biến `CDM_*` và dùng đích cố định.
  - Thứ tự: vai (`VAI` từ `hai-may.env`: `may-phat-trien` → đích cố định; `may-thu` → đích phải khớp `^oneinvest_suite_[a-z0-9_]+$`, không khớp thì «chỉ oneinvest_suite_», 0 lệnh docker) → giải tar từ stdin vào `<DEN>/<mã lượt>/` với `tar -xf - --no-same-owner` sau khi liệt kê `tar -tf`: đúng hai mục `oneinvest.dump`, `ke.json`, không thư mục, không đường có `/` → khác thì «đầu vào» → `ke.json` qua `jq -e` có `sha256` 64 hex, `chep_luc`, `nguon`, `dem` là object → ba sha256 bằng nhau → `pg_restore -d <đích>_moi` → `ANALYZE` → đếm từng bảng so `dem` → `COMMENT ON DATABASE <đích>_moi IS '{chep_luc, sha256, nguon}'` → đổi tên (`DROP <đích>_cu` nếu có, in tên và cỡ; `<đích>` → `<đích>_cu`; `<đích>_moi` → `<đích>`) → xoá `<DEN>/<mã lượt>`.
  - Mỗi chặng lỗi: `DROP DATABASE IF EXISTS <đích>_moi WITH (FORCE)` (chỉ `_moi`), đích giữ nguyên, thông điệp «ĐỎ chặng <tên>», thoát 1. `trap` EXIT dọn thư mục đến của lượt.
  - `trang-thai`: in `shobj_description` của đích và `_cu`. `lui`: đổi `<đích>` ↔ `<đích>_cu` qua tên tạm `<đích>_lui`, theo HT25 `lui`.
- Chép từ HT25 `nhan-ban-chep.sh`: `tu_choi`, `chan_vai`, `co_db`, `xoa_db`, `doi_ten_db`, `giu_khoa`, `bat_dau`/`xong`, `do_chang`, khối `lui`. Bỏ `ban-chep-da-loc --kiem`.

- [ ] **Step 1: Viết itest đỏ** `CDM-AC-3`: dựng một bản chép bằng `dumpAnhChup` (Task 2), gọi bước nhận với `VAI=may-thu`, `CDM_DICH=oneinvest_suite_cdm_dich`. Kiểm: đích có đúng `dem`; `last_analyze` của `sale_offers` khác NULL (`CDM_BO_ANALYZE=1` thì ca nêu «chưa ANALYZE»); `shobj_description` là JSON có `chep_luc`, `sha256` bằng `ke.json`; sau lượt thứ hai có đúng một `oneinvest_suite_cdm_dich_cu`. Ma trận năm đầu vào lạ (tar có tệp thứ ba · tên khác `oneinvest.dump` · `ke.json` không phải JSON · sha đối số ≠ sha `ke.json` · sha tệp ≠ cả hai): năm ca thoát khác 0, chứa «đầu vào», `CDM_DEM_LENH` không có `pg_restore`, đích giữ vân tay. Ma trận tên đích `oneinvest`, `oneinvest_may_thu`, `postgres`: chứa «chỉ oneinvest_suite_», 0 lệnh docker. Vân tay DB `oneinvest` (oid + danh sách datname) trước bằng sau.
- [ ] **Step 2: Viết itest đỏ** `CDM-AC-4`: ma trận sáu `CDM_LOI_CHANG`, mỗi ca kiểm đích còn, vân tay số dòng trước bằng sau, `_moi` không còn, «ĐỎ chặng <tên>». Ca `doi-ten-ket-noi` giữ một kết nối mở vào đích thật thay vì tiêm. Sau ma trận: `lui` đổi bản cũ thành đích, `lui` lần hai đổi về.
- [ ] **Step 3: Viết itest đỏ** `CDM-AC-5` (phía nhận): một lượt xanh và một lượt đỏ ở chặng `dem`; `<DEN>/<mã lượt>` không còn, vật cấy cùng cha giữ băm.
- [ ] **Step 4: Chạy** lệnh itest của Task 2. Kỳ vọng: FAIL các ca mới.
- [ ] **Step 5: Viết `scripts/chep-db-sang-m5-nhan.sh`** (`set -euo pipefail`, không `eval`, mọi biến trong nháy kép).
- [ ] **Step 6: Chạy lại.** Kỳ vọng: CDM-AC-2..5 PASS. Chạy thêm `bash -n` và `shellcheck` nếu có.
- [ ] **Step 7: Commit** `feat(chep-nguyen-db-sang-m5): bước nhận từ chối đầu vào lạ, nạp vào _moi, đổi tên giữ một bản cũ`.

### Task 4: Lệnh kiểm và cài: `thu-nhan`, `khoa`, `that`, `tai-lieu`, `cai`, `lui-nhan`

`independent: false` (sau Task 3) · phục vụ E6 (AC-6), E7 (AC-7), E8 (AC-8), E9 (AC-9)

**Files:**
- Create: `scripts/chep-db-sang-m5-kiem.mjs`
- Modify: `scripts/chep-db-sang-m5.test.mjs`

**Interfaces:**
- Consumes: Task 1 (`docCauHinh`, `lenhSsh`), Task 2 (`dumpAnhChup`, `ghimSha`, `maLuot`).
- Produces:
  - `dongKhoaDay(authorizedKeys: string, pubDay: string): {dong: string, duongLenh: string}`: đúng một dòng chứa blob của khoá đẩy, có `restrict` và `command="<đường>"`; 0 hay 2 dòng thì ném lỗi chứa «authorized_keys».
  - `docAp(tep): {muc: Record<"lenh-ap"|"so-chay-thu"|"sao-luu"|"cach-lui"|"kiem-sau", string>, daKy: boolean}`: mục là tiêu đề `## <tên mục>`; thiếu mục thì ném lỗi nêu tên mục; `daKy` là có dòng `Ký: <tên> <YYYY-MM-DD>`.
  - `quaKhoaDung(cfg, lenh, {input?})` và `quaKhoaDay(cfg, lenhCon, {input?})`: chép từ HT25.
  - `thuNhan(cfg) -> {duongTam}`: tạo `~/.local/share/onehub/tam-cdm-<mã lượt>/`, chép bước nhận vào đó bằng khoá quản trị, `chmod 700`.
  - `khoa(cfg)`: in bốn băm (bước nhận ở đường `command=`, `authorized_keys`, trước và sau); chạy bước nhận ở đường tạm với `SSH_ORIGINAL_COMMAND` lần lượt mười lệnh của E6 và một ca không có biến; đếm `docker exec` bằng `CDM_DEM_LENH` ở đường tạm; khoá đẩy thử `sh`, `scp` tới `/tmp/cdm-x`, `-L`; cuối lượt xoá đường tạm. Thoát 0 chỉ khi mọi ca đúng.
  - `that(cfg)`: dưới khoá s4 của đợt (đọc `khoa/s4/chu.json`, phải là dãy của lượt, không thì thoát 2). Dump DB máy thu, lấy mẫu `pg_stat_activity` mỗi 5 giây trong chặng dump (`wait_event_type='Lock'` và `now()-query_start>30s` → đếm), gửi tới bước nhận ở đường tạm qua khoá quản trị với đích thử `oneinvest_may_thu_thu`. Đo chặng nạp, ANALYZE, đếm. Đối chứng đỏ: cùng dump sửa một byte. Kiểm `oneinvest` trên M5 giữ oid và tập DB. Đọc `chep_luc` bằng `shobj_description`, cách giờ lượt không quá 2 giờ. In giây từng chặng, `uptime` lúc dump. Cuối lượt `DROP` đích thử và xoá đường tạm. Ghi số vào `.acceptance-runs/chep-nguyen-db-sang-m5/that-<mã lượt>.json` để chép vào ADR.
  - `taiLieu(cfg)`: kiểm sáu mục trong ADR-0019 và `hai-may.md` (lệnh đẩy, kiểm, lùi, tên `oneinvest_may_thu`, câu `shobj_description`, «giây chặng dump»); `git grep -F` mọi giá trị của `M5_DIA_CHI`, `CAU_MAY_NAY`, `M5_NGUOI_DUNG@`, `M5_TEN_MAY`, `KHOA_DAY`, `KHOA_DUNG`; chiều đỏ trên bản sao tạm.
  - `cai(cfg)` và `luiNhan(cfg)`: `cai` đòi `docAp(...).daKy`, không thì «chưa ký», 0 lời gọi ssh. Rút `duongLenh` bằng `dongKhoaDay`, sao lưu `<duongLenh>.bak-cdm-<mã lượt>` rồi chép đè, so sha256 `authorized_keys` trước và sau. `luiNhan` chép bản sao lưu mới nhất về.
- Chép từ HT25 `day-ban-chep-kiem-m5.mjs`: `blobKhoa`, `kiemDongKhoa`, `quaKhoaDung`, `quaKhoaDay`, khung `khoa`, `giaTriRieng`, `grepRieng`, `taiLieu`. Bỏ `motChieu`, `lich`, `go`.

- [ ] **Step 1: Viết test đỏ** `CDM-AC-9` (thuần): bỏ từng mục trong bản sao tạm của `ap.md` thì năm ca nêu đúng tên mục. `cai` với `authorized_keys` giả 0 dòng và 2 dòng khoá đẩy thì nêu «authorized_keys», băm tệp giả trước bằng sau. `cai` với `ap.md` chưa ký thì nêu «chưa ký», `ssh` tiêm 0 lần. Ca dương: một dòng `restrict,command="/x/y/nhan.sh" ssh-ed25519 AAAA…` thì `dongKhoaDay(...).duongLenh === "/x/y/nhan.sh"`.
- [ ] **Step 2: Chạy** `node --test --test-concurrency=1 scripts/chep-db-sang-m5.test.mjs`. Kỳ vọng: FAIL.
- [ ] **Step 3: Viết `chep-db-sang-m5-kiem.mjs`.** Với `that`, khi chuyển tar qua khoá quản trị, `SSH_ORIGINAL_COMMAND` được đặt trong lệnh từ xa: `env SSH_ORIGINAL_COMMAND='nhan <sha>' VAI=may-phat-trien CDM_DICH=oneinvest_may_thu_thu <đường tạm>/chep-db-sang-m5-nhan.sh`. Bước nhận trên vai `may-phat-trien` chỉ nhận `CDM_DICH` khi giá trị đúng bằng `oneinvest_may_thu_thu`; mọi giá trị khác bị bỏ qua.
- [ ] **Step 4: Chạy lại.** Kỳ vọng: PASS E1, E9.
- [ ] **Step 5: Chạy `khoa` trên M5 thật** (`node scripts/chep-db-sang-m5-kiem.mjs khoa`). Lệnh không cần khoá s4 vì không đọc DB máy thu. Kỳ vọng: exit 0, bốn băm in ra, trước bằng sau.
- [ ] **Step 6: Commit** `feat(chep-nguyen-db-sang-m5): lệnh kiểm khoá, lượt thật ở đường tạm, cài sau chữ ký`.

### Task 5: Tài liệu, hồ sơ áp, số đo lượt thật

`independent: false` (sau Task 4, cần số của `that`) · phục vụ E7 (AC-7, ghi số), E8 (AC-8), E9 (AC-9, `ap.md` thật)

**Files:**
- Create: `docs/adr/0019-chep-nguyen-db-sang-m5.md`
- Create: `docs/ops/hai-may.md`
- Create: `_acceptance/chep-nguyen-db-sang-m5/ap.md`

**Interfaces:**
- Consumes: số trong `.acceptance-runs/chep-nguyen-db-sang-m5/that-<mã lượt>.json`.

- [ ] **Step 1: Xin khoá s4** (`dieu-phoi.mjs xin s4 --uoc-phut 60`, chờ lệnh nền), chạy `node scripts/chep-db-sang-m5-kiem.mjs that`, rồi nhả khoá. Kỳ vọng: exit 0, có tệp số.
- [ ] **Step 2: Viết ADR-0019**: bối cảnh (PR #618 luật nền), quyết định (lối A, đích cố định, giữ một bản cũ, Hỏi-1 Mạnh 30/11), số đo (giây dump, gửi, nạp, ANALYZE, đếm; số phiên chờ khoá quá 30 giây; tải máy), kết luận khoá s4 (theo số đo, không viết trước), cách đọc giờ chép bằng `shobj_description`. Viết `hai-may.md`: ba lệnh (đẩy, kiểm, lùi), năm khoá cấu hình của `hai-may.env` (chỉ tên khoá), thư mục tạm hai đầu.
- [ ] **Step 3: Viết `ap.md`** đủ năm mục `## lenh-ap`, `## so-chay-thu` (chép số của Step 1), `## sao-luu`, `## cach-lui`, `## kiem-sau`. Để TRỐNG dòng `Ký:`; Mạnh ký ở Cổng Bằng chứng.
- [ ] **Step 4: Chạy** `node scripts/chep-db-sang-m5-kiem.mjs tai-lieu` và `node --test --test-concurrency=1 scripts/chep-db-sang-m5.test.mjs`. Kỳ vọng: exit 0.
- [ ] **Step 5: Commit** `docs(chep-nguyen-db-sang-m5): ADR-0019, hai-may.md, hồ sơ áp năm thứ`.

## Thứ tự và khoá

Task 1 → 2 → 3 → 4 → 5, tuần tự, vì cả năm task chung hai tệp test. Khoá của đợt:
- Itest (Task 2, Task 3) chạy trên DB lượt `oneinvest_suite_cdm` của máy thu: chép DB lượt trên máy thu cần khoá `s4` (ước 10 phút), báo GS một dòng trước khi xin.
- Task 4 Step 5 (`khoa`) không cần khoá.
- Task 5 Step 1 (`that`) cần khoá s4 ước 60 phút.
- S4 chạy E7 với `long_running: 75`.
