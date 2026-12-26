# BT12 quyền thu qua hợp đồng đọc — kế hoạch thi công

> **Cho tác tử thi công:** REQUIRED SUB-SKILL: superpowers:executing-plans. Bước dùng ô `- [ ]`.

**Goal:** Khối thu hỏi «nguồn này có được thu không» qua một tệp quyền do đường ống phát mỗi phút, không mở DB của đường ống.

**Architecture:** `pipeline/lib/quyen-thu/phat.mjs` đọc sổ nguồn bằng một giao dịch chỉ đọc, áp `isRunnable`, ghi `~/.oneinvest/quyen-thu.json`
nguyên tử. `pipeline/ops-apply.mjs` gọi nó trước chỗ kiểm phanh và sau khi áp lệnh. Khối thu có một người đọc
`collector/contract/quyen-thu.mjs`; mười tệp bọc và `cli.js collect` hỏi người đọc ấy.

**Tech Stack:** Node 24 `.mjs`, `pg` (chỉ bên phát), bash, `node --test`, `db/db-thu.sh --chay-trong`.

**Spec:** `docs/superpowers/specs/2026-12-25-quyen-thu-qua-hop-dong-doc-design.md` · hợp đồng `_acceptance/quyen-thu-qua-hop-dong-doc/contract.md`
(Mạnh duyệt 26/12: hạn quyền 24 giờ; bộ nghe S03 ngoài phạm vi; gõ tay nguồn không bật thì chặn, thoát 3).

## Global Constraints

- Tệp quyền: `schemaVersion` 1, `phat_luc` ISO UTC, `nguon.<S0x>.{chay,ly_do}`, `don_vi[]` chỉ ở S05, S06 với `{khoa,chay,ly_do,tham_so}`;
  `tham_so` chỉ nhận `cityCode`, `region`, `region_v2`. Quyền tệp 0600.
- Không có `real_name`, `source_ids`, `reason`, `note`, `registered_by` trong tệp. Người đọc không in khoá đơn vị, trừ `--don-vi-chay`.
- Mã thoát người đọc: 0 được thu · 3 không được thu · 2 không đọc được quyền. Hạn 24 giờ, dòng «quyền cũ» từ 10 phút.
- `collector/**` và các tệp thu (`collect-*`, `apify-*`, `thu-so-s06.mjs`, `scripts/*-daily.sh`…) do làn thu viết. Phiên này không sửa.
- Mã, commit, PR chỉ dùng S0x. Không test nào chạm DB `:5433` của máy thu; DB test chạy trên M5.
- Không gỡ phanh `ops-apply`, không thêm lịch, không sửa migration.

## Review Focus

1. Bước phát chạy từ worktree hay test với DB khác mà ghi đè tệp quyền thật của máy thu: phải từ chối (Task 1, ca QT-DICH).
2. DB nhận kết nối rồi treo: tác vụ mỗi phút không được đứng quá 10 giây (Task 1, ca QT-TREO).
3. Bước phát bị giết để lại tệp tạm, lâu ngày đầy thư mục: lượt sau dọn tệp tạm quá 10 phút (Task 1, ca QT-TAM).
4. Đơn vị có `params` chứa khoá lạ hay `null`: tệp vẫn hợp lệ, khoá lạ không lọt (Task 1, ca QT-THAM-SO).
5. `cloud.env` thiếu token hay cloud 503: quyền vẫn tươi (Task 2, ca QT-CLOUD-LOI).

## Thứ tự giao

Lưới trước gộp đòi hồ sơ đã qua Cổng Bằng chứng cho mọi PR chạm mã, và phép đo E5–E11 cần cả hai phía. Vì vậy cả vòng là **một PR**: nhánh làn thu
gộp vào nhánh này, chấm trọn, ký, gộp một lần. Hợp đồng viết «phía đường ống gộp trước»; làm một PR là khác chữ ấy, nên ghi sổ và đặt ở đầu thẻ
Cổng Bằng chứng để Mạnh quyết. Ý «tệp quyền tươi trước, khối thu đọc sau» giữ bằng thứ tự áp (giám sát phán 26/12), đúng năm bước:

1. Giám sát gộp PR trên GitHub, **chưa kéo** `main` về checkout chính.
2. Phiên BT12 chạy `node pipeline/lib/quyen-thu/phat.mjs` từ worktree đứng đúng commit đã gộp.
3. Kiểm tệp `~/.oneinvest/quyen-thu.json` tươi, đủ mọi nguồn trong sổ (17 ở lần đếm lúc lập hợp đồng), từng nguồn khớp `vong-doi.mjs`. Lệch thì dừng, không kéo.
4. Giám sát kéo `main`: các tệp bọc và bốn tệp thu ở `pipeline/` có hiệu lực ngay lúc này, tệp quyền đã có sẵn.
5. Dựng lại `collector/dist`.

Phụ thuộc: ZC37 lịch nguồn kho vào kho phải vào main trước Task 5.

---

### Task 1: Bước phát

`independent: false` · phục vụ E1, E2, E3

**Files:**
- Create: `pipeline/lib/quyen-thu/phat.mjs`
- Create: `pipeline/scripts/quyen-thu.test.mjs`; Modify: `pipeline/test-nua.json` (xếp tệp test vào nửa nhẹ hơn)

**Interfaces — Produces:**
- `TEP_MAC_DINH: string` = `~/.oneinvest/quyen-thu.json`
- `dungQuyen({ nguon: {code,status}[], donVi: {source_code,group_key,status,params}[], phatLuc: string }): object` — thuần
- `ghiNguyenTu(duong: string, noiDung: string): void` — tệp tạm `.quyen-thu.<pid>.<ngẫu nhiên>.tmp` cùng thư mục, mở `wx` 0600, `fsync`, đổi tên
- `phat({ databaseUrl, duong, now? }): Promise<{ ok: boolean, ly_do: string, soNguon?: number, soDonVi?: number }>` — không bao giờ ném
- CLI `node pipeline/lib/quyen-thu/phat.mjs`: `DATABASE_URL`, `QUYEN_THU_TEP`; in một dòng; thoát 0 hay 1

`ly_do` khi hỏng: `db-khong-toi-duoc` · `so-trong` · `khong-ghi-duoc` · `dich-may-thu-db-la`.

- [ ] **Step 1: Viết test đỏ** — DB lượt của `--chay-trong`, lược đồ tạm từ `so-lenh-fixture.mjs`, gỡ hai ràng buộc CHECK để cấy trạng thái lạ:

```js
test("QT-49 mỗi ô trạng thái nguồn × trạng thái đơn vị trùng isRunnable")   // 7 × 7, in «49 ô, lệch 0»
test("QT-TRUONG tập khoá của tệp bằng bảng trường, 0600, không giá trị cấy nào của năm cột cấm lọt ra")
test("QT-THAM-SO params null hay có khoá lạ: chỉ cityCode, region, region_v2 ra tệp")
test("QT-GIU DB cổng chết, sổ trống: băm tệp cũ không đổi, ok=false, ly_do đúng")
test("QT-GIET tiến trình bị SIGKILL giữa lúc ghi: băm tệp cũ không đổi")
test("QT-SONG-SONG 200 lần phát, 1.000 lần đọc: 0 lần JSON dở")
test("QT-TREO cổng nhận kết nối rồi im: phat() trả về trong 10 giây, db-khong-toi-duoc")
test("QT-TAM tệp tạm quá 10 phút được dọn, tệp tạm mới giữ nguyên")
test("QT-DICH đích là TEP_MAC_DINH mà tên DB khác oneinvest: không ghi, dich-may-thu-db-la")
```

- [ ] **Step 2: Chạy, thấy đỏ** — `bash db/db-thu.sh oneinvest_suite_bt12 --chay-trong node --test pipeline/scripts/quyen-thu.test.mjs` (M5). Mong: đỏ vì thiếu `phat.mjs`.
- [ ] **Step 3: Viết `phat.mjs`** — `connectionTimeoutMillis` 5000, `query_timeout` 5000; `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY`; đơn vị giữ thứ tự `id`.
- [ ] **Step 4: Chạy lại, thấy xanh** — cùng lệnh, 9 ca đạt; `node --test scripts/chia-nua.test.mjs` trong `pipeline/` xanh.
- [ ] **Step 5: Commit** — `feat(pipeline): BT12 bước phát quyền thu ra tệp`

### Task 2: `ops-apply` gọi bước phát

`independent: false` · phục vụ E4

**Files:**
- Modify: `pipeline/ops-apply.mjs` (đầu `main()` trước chỗ kiểm phanh; sau vòng áp lệnh, trước bước báo kết quả)
- Test: `pipeline/scripts/quyen-thu.test.mjs`

**Interfaces — Consumes:** `phat()` của Task 1. Đích = `QUYEN_THU_TEP` hoặc `<OPS_APPLY_CONFIG_DIR>/quyen-thu.json`.

- [ ] **Step 1: Test đỏ**

```js
test("QT-PHANH phanh bật: tệp mới, cloud 0 yêu cầu, 0 dòng sổ áp, thoát 0, có dòng phanh")
test("QT-AP-NGAY phanh tắt, lệnh source.pause S06: cùng lượt tệp ghi S06 nguon-paused; bản sao bỏ lần phát sau áp thì S06 còn được thu")
test("QT-HONG đích không ghi được: mã thoát và số lệnh áp bằng lượt lành, đúng một dòng cảnh báo mỗi lần phát")
test("QT-CLOUD-LOI cloud 503 và thiếu token: thoát 2 như cũ, tệp quyền vẫn mới")
```

- [ ] **Step 2: Chạy, thấy đỏ** (cùng lệnh Task 1)
- [ ] **Step 3: Sửa `ops-apply.mjs`** — hàm `phatQuyen()` nuốt mọi lỗi, chỉ in khi hỏng: `ops-apply: phát quyền thu hỏng (<ly_do>) — giữ tệp cũ`. Giữ nguyên
  chuỗi kiểm phanh, vì SL-AC-10 thay đúng chuỗi ấy để đột biến.
- [ ] **Step 4: Chạy lại, thấy xanh**; chạy cả `node --test pipeline/scripts/so-lenh.itest.mjs` dưới `--chay`: SL-AC-6, SL-AC-10 xanh.
- [ ] **Step 5: Commit** — `feat(pipeline): BT12 ops-apply phát quyền thu mỗi phút, trước phanh`

### Task 3: Lệnh đo phía đường ống và tài liệu

`independent: false` · phục vụ E1, E2, E3, E4

**Files:**
- Create: `_acceptance/quyen-thu-qua-hop-dong-doc/rang/{chay.sh,chay-ca.mjs,do-ban-chep.mjs}`
- Modify: `docs/ops/runtime-map.md` (dòng `ops-apply`: phát quyền, đường tệp, lệnh phát tay, nghĩa của phanh)

- [ ] **Step 1:** `chay.sh E1|E3|E4` chạy đúng tập ca QT-* bằng `chay-ca.mjs <tiền tố> <số ca>`; thiếu ca hay ca bị bỏ qua là chưa đạt; dòng cuối «E<n> đạt».
- [ ] **Step 2:** `do-ban-chep.mjs` (E2, DB nguồn chép của M5, phiên chỉ đọc): số nguồn, số đơn vị S05, S06 so với câu SQL riêng; từng nguồn so CLI
  `vong-doi.mjs`; soát `real_name`, `source_ids` trên tệp, chỉ khoá đơn vị S05 được khớp; đầu ra chỉ S0x và số đếm. Chiều đỏ: bản sao lật một quyết định.
- [ ] **Step 3:** Phá thử từng chiều đỏ ghi trong `expected` của E1–E4, thấy đúng thông điệp ghim.
- [ ] **Step 4: Commit** — `test(acceptance): BT12 phép đo E1–E4`

### Task 4: Bàn thử hai phía

`independent: true` với Task 3 · phục vụ E5–E11

**Files:** Create `_acceptance/quyen-thu-qua-hop-dong-doc/rang/ban-thu/{loi-vao.mjs,nha-gia.mjs,chay-hai-phia.mjs,soat-tinh.mjs,ca-cu.mjs}`

- `loi-vao.mjs`: bảng mười lối vào `{ ten, nguon, lenh, can_danh_sach_viec }` theo bảng «Hiện trạng» của design doc.
- `nha-gia.mjs`: máy chủ giả đếm lời gọi theo nguồn; `cli.js` giả cho các lối gọi `dist` ghi một lời gọi khi vượt cổng.
- [ ] **Step 1:** Viết bàn thử, chạy trên cây hiện tại: E5–E11 đỏ, mỗi eval gọi tên phần khối thu còn thiếu.
- [ ] **Step 2:** Chạy bàn thử với người đọc mẫu để trong thư mục tạm (không vào kho): các ca E5 xanh, chứng bàn thử đo được.
- [ ] **Step 3: Commit** — `test(acceptance): BT12 bàn thử hai phía`

### Task 5: Phía khối thu — LÀN THU viết, qua LL

`independent: true` với Task 1–4 · phục vụ E5–E11

**Files:** Create `collector/contract/quyen-thu.mjs`, `collector/contract/quyen-thu.test.mjs`. Modify `collector/src/cli.ts`, mười tệp bọc, bốn tệp thu ở
`pipeline/` (S05, S06 quét đủ, S06 đuôi, S06 số), các test giả `vong-doi.mjs` của chúng.

**Interfaces — Produces:**
- `node collector/contract/quyen-thu.mjs <S0x> [--don-vi <khoá>] [--don-vi-chay]`; một dòng JSON `{code, run, ly_do, tuoi_giay}`; `QUYEN_THU_TEP` đổi đường tệp
- `--don-vi-chay` in `[{khoa, tham_so}]` theo thứ tự trong tệp
- `ly_do` khi thoát 2: `quyen-vang` · `quyen-hong` · `phien-ban-la` · `gio-tuong-lai` · `quyen-qua-han`; nguồn vắng `nguon-khong-co`, đơn vị vắng `don-vi-khong-co` (thoát 3)
- [ ] Người đọc: không `pg`, không cần build, không mở mạng.
- [ ] Người đọc ghi hạn bằng hằng `24 * 3600` (giây); E5 gỡ đúng hằng ấy để thử chiều đỏ. Mã thoát 2 vẫn in dòng JSON có `run: false` và `ly_do`.
  Quá 10 phút thì người đọc in thêm ra stderr một dòng `quyền cũ <tuổi>` không mang khoá đơn vị.
- [ ] Kiểu `Collector` có trường bắt buộc `nguon: "S0x" | null`; `cli.js` hỏi quyền theo trường ấy. `null` chỉ cho bộ thu không phải nguồn trong sổ
  (bộ mẫu, ranh giới bản đồ, bộ giả) và không bị chặn. Không suy mã từ tên bộ thu.
- [ ] S02, S06 thu đuôi, S06 thu số khi DB chết: qua cổng quyền rồi mới đọc DB; đọc hỏng thì in một dòng có chữ `danh sách việc`, thoát khác 0.
- [ ] Mỗi lượt đúng một dòng nêu lý do dừng, kể cả khi tệp bọc và tệp thu cùng hỏi. S05 thử mã 42 như cũ, không in thêm dòng có `ly_do`.
- [ ] Mười tệp bọc hỏi ở đầu lượt: thoát 3 thì in `<JSON> — bỏ qua lượt thu <S0x>` và thoát 0; thoát 2 thì thoát 1. Không tệp bọc nào in đầu ra của `--don-vi-chay`.
- [ ] `cli.js collect` hỏi trước mọi lượt thu: thoát 3 khi không được thu, thoát 1 khi không đọc được quyền.
- [ ] `weekly-collect.sh`: lô thoát 3 là dừng vòng lô, giữ bản thu các lô trước, vẫn chạy bước chế biến.
- [ ] Chín ca của `cong-tac-that*.test.mjs` giữ nguyên phần khẳng định, chỉ thêm bước phát trước khi chạy; ca «(e) DB lỗi» rời bảng.
- [ ] Nghiệm: `bash _acceptance/quyen-thu-qua-hop-dong-doc/rang/chay.sh E5` … `E11` xanh.
  Bàn thử (`rang/ban-thu/`) chạy tệp bọc thật trong một bản chép kho, HOME riêng, thay bộ thu ở `dist/collectors/index.js` và chặn mọi kết nối ra
  ngoài máy, nên chạy được khi chưa có mạng; cần Docker cho `db-thu.sh --chay-trong`. E10 chỉ đọc cây, chạy ở đâu cũng được.

### Task 6: Gộp hai phía, hồ sơ áp, chấm

`independent: false` · phục vụ E1–E11

- [ ] Lấy main có ZC37, gộp nhánh làn thu (merge, không rebase), chạy E1–E11 trên M5.
- [ ] Viết `ap-may-thu.md`: lệnh áp (năm bước ở «Thứ tự giao»), số chạy thử, sao lưu (không ghi DB; bản
  `dist` cũ), cách lùi, lệnh kiểm sau (so 17 nguồn với `vong-doi.mjs`; nhật ký lượt kế từng nguồn).
- [ ] `status: implemented`, chạy lượt chấm S4 theo khoá của đợt.
  Mọi phép chạm DB hay docker (E1–E9, E11) khai `chay_rieng: true`. Bước đối chứng trên commit gốc dựng DB ở Mac mini: khi lượt chấm không giữ khoá `s4`
  của Mac mini thì đặt `runBaseline: false` trong tệp args của lượt trước khi chạy. Bộ test đỏ thì chạy lại đúng bộ ấy trên `main` ở M5 để biết đỏ có từ trước không.
- [ ] Thẻ Cổng Bằng chứng: mục đầu là «một PR thay vì hai, khác chữ hợp đồng» kèm năm bước áp.
