# AC2 bước che chừa khoá ảnh — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Khoá công khai và tên tệp ảnh (`media_public.media_key`, `object_key`) không còn làm lượt đồng bộ lùi hay ảnh hỏng khi tình cờ trùng
một đoạn tên nguồn, mà tên nguồn ở mọi chỗ khác vẫn bị che và chặn như cũ.

**Architecture:** Hai lớp. Lớp 1: hai hàm sinh của `pipeline/lib/anh-cong-khai.mjs` nhận từ điển tên nguồn, sinh lại tới khi
`findSourceNames` rỗng; lệnh dựng đọc từ điển từ DB một lần đầu lượt. Lớp 2: trong mục HT26 của `pipeline/sync-cloud.mjs`, bảng
`CHUA_KHUON` khai đúng hai ô; bước che bỏ qua ô đúng khuôn, bộ chặn cho qua ô đúng khuôn khi mọi đoạn trùng ≤ `TRAN_DOAN_CHUA` (5)
ký tự, ném «đoạn trùng dài» khi có đoạn ≥ 6, và soát phần còn lại của dòng với ô chừa thay bằng `null`.

**Tech Stack:** Node ESM `.mjs`, `node:test`, `pg`, PostgreSQL (DB của riêng lượt qua `db/db-thu.sh`).

**Spec:** `docs/superpowers/specs/2026-12-11-che-nguon-chua-khoa-anh-design.md` · hợp đồng `_acceptance/che-nguon-chua-khoa-anh/contract.md`
(đã duyệt 11/12) · evals `_acceptance/che-nguon-chua-khoa-anh/evals.yaml`.

## Global Constraints

- Tệp được đổi (AC-7): `pipeline/lib/anh-cong-khai.mjs`, `pipeline/anh-cong-khai.mjs`, `pipeline/sync-cloud.mjs` (CHỈ trong mục từ dòng
  `// ───── Che + soát mọi bảng FILL (HT26` tới `class PhaseError`), tệp mới dưới `pipeline/tests/`, ca thêm trong
  `pipeline/scripts/anh-cong-khai.itest.mjs`, và `_acceptance/che-nguon-chua-khoa-anh/**`. Không tệp nào khác — cần thêm thì hỏi GS.
- `leakGate`, `CLOUD_ALLOW`, `FILL`, `BANG_TUY_CHON`, `selectList`, `findSourceNames`, từ điển: không đổi một byte.
- Import mới của `sync-cloud.mjs` đặt NGAY trong mục HT26 (khai báo `import` hợp lệ ở mọi chỗ cấp mô-đun) — dòng import đầu tệp nằm
  ngoài mục.
- Khuôn khoá: `^[A-Za-z0-9_-]{22}$`; khuôn tên tệp: `^[A-Za-z0-9_-]{22}\.webp$`. `TRAN_DOAN_CHUA = 5`. Trần sinh lại `TRAN_SINH = 64`.
- Thông điệp lỗi: «từ điển tên nguồn rỗng», «sinh lại <n> lần», «đoạn trùng dài», `media_public.<cột>` — không bao giờ in token
  hay giá trị khoá.
- Test thuần (`ac2_thuan`) chạy được trên Mac mini. Test chạm DB (`act_db`) và phép đo (`ac2_do`) CHỈ chạy trên M5 ở lượt chấm S4 —
  không chạy trên Mac mini khi không giữ s4. Không ghi cloud, không chạy sync-cloud thật.
- Ca thử dùng tên nguồn BỊA (mẫu `BIA` của `pipeline/sync-cloud-che.test.mjs`), không tên thật; tiền tố tên ca `AC2-AC-<n>`.
- Mỗi phép đo mới kèm cặp hai chiều trên cùng dữ liệu (vật lành xanh, bản sao phá đỏ với thông điệp ghim) — bản sao qua
  `banSaoMoDun(url, cu, moi)` của `pipeline/tests/fixtures/ban-sao-mo-dun.mjs`.

## Review Focus

1. Tên có dấu mà bản gập ra chữ không dấu nằm trong khoá (vd «Đà…» → «da…»): hàm sinh vẫn phải sinh lại — ca ở Task 1.
2. Ô `media_key` là `null` hoặc số (dòng hỏng): bước che và bộ chặn không ném vì phép thử khuôn, xử như ô thường — ca ở Task 2.
3. Một khoá mang HAI đoạn trùng ngắn rời nhau (mỗi đoạn ≤ 5): vẫn chừa, không gộp thành «dài» — ca ở Task 2.
4. Tên tệp mà biến thể nằm vắt qua đuôi `.webp` (vd tên «…wwebp»): `tenTep` soát cả chuỗi kèm đuôi nên phải sinh lại — ca ở Task 1.
5. Từ điển của bộ chặn có tên mà bước che không có (sổ thêm tên giữa hai bước): ô khoá trúng đoạn ≤ 5 vẫn qua, ≥ 6 vẫn ném — ca đi
   trọn vòng ở Task 3.

---

### Task 1: Hàm sinh khoá và tên tệp sạch theo từ điển (AC-1, AC-2)

independent: false (Task 2 dùng chung tệp test)

**Files:**
- Modify: `pipeline/lib/anh-cong-khai.mjs:25-28` (hai hằng `khoaCongKhai`, `tenTep`)
- Create: `pipeline/tests/che-chua-khoa-anh.test.mjs`

**Interfaces:**
- Produces:
  - `export const TRAN_SINH = 64`
  - `export function khoaCongKhai(entries?: Entry[], { ngauNhien?: () => string } = {}): string`
  - `export function tenTep(entries?: Entry[], { ngauNhien?: () => string } = {}): string` — trả `${k}.webp`, soát cả chuỗi kèm đuôi.
  - `Entry = { code: string, realName: string, wholeOnly: boolean }` (khuôn của `entriesFromRows`). `ngauNhien` mặc định
    `() => randomBytes(16).toString("base64url")`.
  - Luật: `entries === undefined` → một lần sinh, không soát (giữ cho bộ test AC1 `pipeline/lib/anh-cong-khai.test.mjs` gọi trần; lệnh
    dựng luôn truyền — chiều đỏ AC-3 canh); `entries` là mảng rỗng → ném `anh-cong-khai: từ điển tên nguồn rỗng — không sinh khoá`;
    sinh tới khi `findSourceNames(chuoi, entries).length === 0`, quá `TRAN_SINH` lần → ném `anh-cong-khai: sinh lại ${TRAN_SINH} lần
    vẫn trùng tên nguồn`.

- [ ] **Step 1: Viết test hỏng** — trong `pipeline/tests/che-chua-khoa-anh.test.mjs`:
  - `AC2-AC-1 sinh lại` — ma trận viết trước, mỗi ô một `assert`: biến thể 3, 4, 5, ≥6 ký tự × đầu / giữa / cuối × hoa thường lẫn,
    cho cả `khoaCongKhai` và `tenTep`. Bộ sinh tiêm trả [chuỗi 22 ký tự chứa biến thể, chuỗi sạch]; kỳ vọng: trả chuỗi sạch, khớp
    khuôn, bộ sinh được gọi đúng 2 lần. Biến thể 3 ký tự chỉ trúng khi đứng riêng (rìa chuỗi hoặc kề `-`) — dựng ô theo luật ấy.
  - Thêm hai ô Review Focus 1 và 4: tên có dấu gập vào khoá; biến thể vắt qua đuôi `.webp` của `tenTep`.
  - `AC2-AC-1 chiều đỏ: bản sao bỏ vòng sinh lại` — `banSaoMoDun` thay điều kiện vòng bằng `false`/trả lần đầu; chạy lại một ô ma trận
    trên bản sao, assert ô ấy hỏng với thông điệp chứa «sinh lại».
  - `AC2-AC-2 từ điển rỗng ném` (`/từ điển tên nguồn rỗng/`, bộ sinh không được gọi); `AC2-AC-2 luôn trúng ném sau trần` (thông điệp
    chứa `64`, bộ sinh gọi đúng 64 lần); đối chứng dương: từ điển có, chuỗi sạch ngay → 1 lần gọi.
- [ ] **Step 2: Chạy, thấy hỏng** — `node --test --test-name-pattern='^AC2-AC-[12]' pipeline/tests/che-chua-khoa-anh.test.mjs`;
  kỳ vọng FAIL (hàm chưa nhận từ điển).
- [ ] **Step 3: Cài** hai hàm trên `pipeline/lib/anh-cong-khai.mjs`, dùng chung một hàm nội bộ sinh-tới-khi-sạch; import
  `findSourceNames` từ `./mask-source-names.mjs`.
- [ ] **Step 4: Chạy, thấy xanh** — lệnh Step 2 PASS; thêm `node --test pipeline/lib/anh-cong-khai.test.mjs` vẫn PASS (gọi trần).
- [ ] **Step 5: Commit** — `feat(pipeline): AC2 bước che chừa khoá ảnh — sinh lại khoá và tên tệp theo từ điển`.

### Task 2: Mục HT26 chừa hai ô khoá ảnh (AC-4, AC-5, AC-6)

independent: false (cùng tệp test với Task 1)

**Files:**
- Modify: `pipeline/sync-cloud.mjs` — chỉ trong mục HT26 (`cheDong`, `cheDuLieu`, `assertNoSourceNames`, hằng và hàm mới đặt trong mục)
- Modify: `pipeline/tests/che-chua-khoa-anh.test.mjs`

**Interfaces:**
- Consumes: `findSourceNames` (import đặt trong mục HT26).
- Produces:
  - `export const TRAN_DOAN_CHUA = 5`
  - `export const CHUA_KHUON = Object.freeze({ media_public: Object.freeze({ media_key: /^[A-Za-z0-9_-]{22}$/, object_key: /^[A-Za-z0-9_-]{22}\.webp$/ }) })`
  - `export function chuaDong(ct: string, j: string, entries: Entry[], chua = CHUA_KHUON): { j: string, dai: string|null }` — bản soát
    của dòng: ô đúng khuôn mà mọi đoạn trùng ≤ `TRAN_DOAN_CHUA` thay bằng `null`; ô đúng khuôn có đoạn ≥ 6 → `dai` = tên cột. Bảng
    không có trong `chua` → trả nguyên `j`.
  - `cheDong(j, { …, chua = CHUA_KHUON })`, `cheDuLieu(data, entries, { columns, cheOImpl, chua = CHUA_KHUON })`,
    `assertNoSourceNames(data, tokens, { columns, chua = CHUA_KHUON })` — thêm tham số `chua` (Task 5 truyền `{}` làm đối chứng);
    `syncOnce` không đổi, dùng mặc định.
  - Bộ chặn ném `PhaseError("scan", "khoá ở media_public.<cột> mang đoạn trùng dài tên nguồn (≥ 6 ký tự) — dừng trước khi gửi, không dòng nào rời máy")`.

- [ ] **Step 1: Viết test hỏng**:
  - `AC2-AC-4 bước che chừa khoá` — ma trận viết trước: ô media_key/object_key × biến thể 3/4/5 × đầu/giữa/cuối × hoa thường; dòng ra
    bằng từng byte ở hai ô, `dem` không có khoá `media_public.media_key`/`media_public.object_key`. Chiều đỏ: `banSaoMoDun` bỏ dòng
    bỏ-qua-ô-chừa trong `cheDong` → assert nêu tên ô bị đổi.
  - `AC2-AC-5 bộ chặn không ném trên khoá chừa`; `AC2-AC-5 syncOnce khô gửi khoá không đổi` — `syncOnce({ kho: true, fill:
    ["media_public"], … })` với local giả theo mẫu `cauDocSyncOnce` của `pipeline/sync-cloud.test.mjs:624`, trả một dòng cấy; `r.data`
    giữ hai ô bằng từng byte; `exec` ném nếu bị gọi. Chiều đỏ: bản sao bỏ `chuaDong` trong `assertNoSourceNames` (chỉ chừa ở che) →
    `e.phase === "scan"`.
  - `AC2-AC-6 chỗ không chừa vẫn che` — ma trận viết trước, mỗi ô một assert: `resource_record_key`; media_key 21 và 23 ký tự; có khoảng
    trắng / ký tự ngoài base64url; object_key `.jpg` / không đuôi; object_key đúng khuôn ở bảng khác; khoá json lồng trùng tên cột;
    tên nguồn trọn ở trường chữ kế ô chừa. Mỗi ô: bị che và bộ chặn sau che không ném; cấy thẳng không qua che → ném «định danh nguồn».
  - `AC2-AC-6 khoá đúng khuôn mang đoạn trùng ≥6 ký tự` — che không sửa ô, bộ chặn ném, thông điệp chứa `media_public.` và «đoạn trùng
    dài»; đối chứng dương cùng dòng đoạn 5 ký tự thì qua.
  - Review Focus 2 và 3: ô `media_key` null/số không ném vì khuôn; khoá có hai đoạn ngắn rời nhau vẫn chừa.
- [ ] **Step 2: Chạy, thấy hỏng** — `node --test --test-name-pattern='^AC2-AC-[456]' pipeline/tests/che-chua-khoa-anh.test.mjs`.
- [ ] **Step 3: Cài** trong mục HT26: `cheDong` bỏ qua ô `k` khi `chua[ct]?.[k]` khớp giá trị đã giải; `assertNoSourceNames` gọi
  `chuaDong` trước mọi phép soát của dòng, `dai` → ném, rồi soát `j` của bản soát như cũ.
- [ ] **Step 4: Chạy, thấy xanh** — lệnh Step 2 PASS; chạy thêm bộ HT26 cũ KHÔNG đặt `DATABASE_URL`
  (`env -u DATABASE_URL node --test pipeline/sync-cloud-che.test.mjs`): ca cần DB tự skip, ca thuần PASS. Bộ đủ có DB chạy trên M5 ở S4.
- [ ] **Step 5: Commit** — `feat(pipeline): AC2 bước che chừa khoá ảnh — bước che và bộ chặn chừa khoá đúng khuôn`.

### Task 3: Lệnh dựng sinh khoá theo từ điển của DB, đi trọn vòng (AC-3)

independent: false (cần Task 1 và Task 2)

**Files:**
- Modify: `pipeline/anh-cong-khai.mjs` (đầu `dungAnhCongKhai`, dòng `sinhKhoa`, dòng `objectKey = tenTep()`)
- Modify: `pipeline/scripts/anh-cong-khai.itest.mjs` (thêm ca, không sửa ca ACT-AC-*)

**Interfaces:**
- Consumes: `khoaCongKhai`, `tenTep` (Task 1); `docSourceNameEntries` (`pipeline/lib/source-name-entries.mjs`); `cheDuLieu`,
  `assertNoSourceNames`, `localReadSql`, `selectList` (Task 2, sync-cloud); `tokensFromEntries`.
- Produces: `dungAnhCongKhai(client, { …, ngauNhien?: () => string })` — đọc `tuDien = await docSourceNameEntries(client)` một lần
  sau phép kiểm model; rỗng → ném `lệnh dựng: từ điển tên nguồn rỗng — không sinh khoá`; `sinhKhoa` mặc định
  `() => khoaCongKhai(tuDien, { ngauNhien: o.ngauNhien })`, tên tệp `tenTep(tuDien, { ngauNhien: o.ngauNhien })`. Dòng
  `const khoa = sinhKhoa(a, sha);` và tuỳ chọn `o.khoaCongKhai` giữ nguyên.

- [ ] **Step 1: Viết test hỏng** (trong `anh-cong-khai.itest.mjs`, mỗi ca trong `trongGiaoDich`):
  - `AC2-AC-3 lệnh dựng sinh lại theo từ điển của DB` — chèn một tên BỊA vào `source_registry` của DB lượt; `ngauNhien` trả biến thể
    của tên ấy ở lần đầu rồi chuỗi sạch; một ảnh `cong_khai`; assert dòng `media_public` có hai ô sạch theo `docSourceNameEntries` đọc
    lại, tệp ở thư mục đích mang đúng `object_key`.
  - `AC2-AC-3 chiều đỏ: bản sao không truyền từ điển` — `banSaoMoDun` của `pipeline/anh-cong-khai.mjs` thay `tuDien` ở hai lời gọi
    sinh bằng `undefined` → ca đỏ nêu `media_key`/`object_key`.
  - `AC2-AC-3 đi trọn vòng: từ điển lớn dần` — sau khi dựng, chèn vào `source_registry` một tên = đoạn 4–5 ký tự giữa `media_key` vừa
    sinh; đọc dòng bằng `localReadSql("media_public", selectList(…))` trên cùng client; `cheDuLieu` + `assertNoSourceNames` với từ điển
    mới → hai ô bằng từng byte giá trị trong DB, bộ chặn không ném; bản sao sync-cloud bỏ chừa → đỏ nêu ô.
- [ ] **Step 2: Kiểm cú pháp trên Mac mini** — `node --check pipeline/scripts/anh-cong-khai.itest.mjs` và
  `node --check pipeline/anh-cong-khai.mjs` (KHÔNG chạy itest: chạm DB, không giữ s4).
- [ ] **Step 3: Cài** thay đổi của lệnh dựng theo Interfaces.
- [ ] **Step 4: Kiểm lại cú pháp** như Step 2; chạy đỏ/xanh thật dồn sang lượt chấm S4 trên M5 (`act_db`) — ghi rõ trong báo cáo S3.
- [ ] **Step 5: Commit** — `feat(pipeline): AC2 bước che chừa khoá ảnh — lệnh dựng đọc từ điển tên nguồn`.

### Task 4: Phép kiểm ranh giới và bộ ghi duy nhất (AC-7, AC-9)

independent: true

**Files:**
- Create: `pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs`

**Interfaces:**
- Produces (thuần, xuất để chiều đỏ dùng chung):
  - `kiemRanhGioi({ tepDoi: string[], syncCu: string, syncMoi: string, hunks: {cu:[number,number], moi:[number,number]}[] }): string[]`
    — trả danh sách vi phạm có tên luật: `ngoai-vung` (tệp ngoài danh sách AC-7), `ngoai-muc-ht26` (khối đổi ngoài mục, tính trên cả
    số dòng cũ lẫn mới), `doi-than:<tên>` (thân `leakGate`, `CLOUD_ALLOW`, `FILL`, `BANG_TUY_CHON`, `selectList` khác giữa cũ và mới).
  - `quetBoGhi(tep: {duong: string, noiDung: string}[]): string[]` — tệp có câu ghi `media_public` (`INSERT INTO`, `UPDATE`, `COPY`,
    upsert; có/không `public.`, có/không nháy), trừ tệp test (`*.test.*`, `*.itest.*`, dưới `tests/`) và `db/migrations/` (liệt riêng).
- CLI: `--base <ref>` (diff `base...HEAD`, `git diff -U0` cho hunks, `git show base:pipeline/sync-cloud.mjs`); quét các thư mục
  `pipeline db/migrations collector scripts app data-api agent` bỏ `node_modules`; in `AC2-AC-7 ranh giới: sạch · <n> tệp đổi · <m>
  khối đổi trong mục HT26` và `AC2-AC-9 bộ ghi media_public: 1 (pipeline/anh-cong-khai.mjs) · <k> tệp đã quét`; vi phạm → thoát 1.
  `--doi-chung`: ba đầu vào phá cho `kiemRanhGioi` (đổi một dòng trong `leakGate`, thêm tệp ngoài vùng, đổi một dòng ngoài mục) và
  một danh sách tệp có bộ ghi thứ hai cho `quetBoGhi` — mỗi cái phải ra đúng tên luật / tên tệp, không thì thoát 1.

- [ ] **Step 1: Viết** phần thuần + CLI theo Interfaces.
- [ ] **Step 2: Chạy** `node pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs --base origin/main --doi-chung` — kỳ vọng thoát 0 và hai
  dòng in đúng khuôn. Bộ ghi ≠ 1 trên kho thật là phát hiện thật: DỪNG, báo GS, không nới phép quét.
- [ ] **Step 3: Commit** — `test(pipeline): AC2 bước che chừa khoá ảnh — kiểm ranh giới và bộ ghi`.

### Task 5: Phép đo trên từ điển thật (AC-8)

independent: false (cần Task 1, Task 2)

**Files:**
- Create: `pipeline/tests/che-chua-khoa-anh-do.mjs`

**Interfaces:**
- Consumes: `entriesFromRows`, `khoaCongKhai`, `tenTep`, `cheDuLieu`, `CHUA_KHUON`, `findSourceNames`.
- Đầu vào stdin: một mảng JSON dòng sổ `{code, real_name, ids, match_whole}` (lệnh `ac2_do` của `_acceptance/config.yaml` dựng);
  `--n <số>` (mặc định 200000). Mảng rỗng hay đọc lỗi → thoát 2.
- In đúng các dòng (chỉ số, không tên): `số mục từ điển: <n>` · `sinh trúng: khoá 0, tên tệp 0 / 200000` · `bước che mới sửa ô khoá:
  0 / 200000` · `đoạn trùng theo độ dài 3·4·5·≥6: a·b·c·d` · `đối chứng bảng chừa rỗng sửa ô khoá: N` · `chiều đỏ resource_record_key:
  1/1`. Thoát 1 khi: sinh trúng > 0, che mới sửa > 0, N = 0, d ≥ a+b+c, chiều đỏ ≠ 1/1.
- Dòng giả: `media_public` với `media_key`/`object_key` sinh kiểu cũ (`randomBytes(16).toString("base64url")`, không soát),
  `resource_record_key` chữ thường; đối chứng gọi `cheDuLieu(…, { chua: {} })`; chiều đỏ cấy `realName` của một mục vào
  `resource_record_key` của một dòng.

- [ ] **Step 1: Viết** script theo Interfaces.
- [ ] **Step 2: Chạy thử trên từ điển BỊA** (Mac mini, không DB): `echo '[{"code":"S97","real_name":"Nguonbia Kappa","ids":[],"match_whole":true}]' | node pipeline/tests/che-chua-khoa-anh-do.mjs --n 2000` — kỳ vọng in
  đủ sáu dòng đúng khuôn, «chiều đỏ resource_record_key: 1/1»; mã thoát ở bước này không phải thước (từ điển bịa một tên hiếm khi cho
  N ≥ 1). Số đo thật chạy trên M5 ở S4 (`ac2_do`).
- [ ] **Step 3: Commit** — `test(pipeline): AC2 bước che chừa khoá ảnh — phép đo trên từ điển thật`.

### Hết S3

- [ ] Chạy `node --test pipeline/tests/che-chua-khoa-anh.test.mjs` (trọn) và Task 4 CLI một lần nữa trên HEAD; đổi `status:
  implemented`, sang S4 (chấm trên M5: `ac2_thuan`, `act_db`, `ac2_ranh`, `ac2_do`).
