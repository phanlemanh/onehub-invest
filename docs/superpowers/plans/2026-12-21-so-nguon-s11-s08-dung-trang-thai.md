# HT11 thẻ S08 có số thật — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thẻ S08 trên trang Thu thập hiện lần thu và số dòng nạp thật; S07 ghi «Tạm dừng» và thôi làm lưới độ tươi đỏ.

**Architecture:** Một migration dữ liệu sửa đúng hai dòng `source_registry` (S08, S07), kèm tệp lùi. Không sửa mã đo hay giao diện: bước nguồn kho
của NK2 đọc `stg_tables` và `status` nên thẻ tự đổi ở lượt đo kế. Phần còn lại là test trên DB trống và bộ đo trên bản chép DB máy thu.

**Tech Stack:** PostgreSQL (PL/pgSQL), `node:test`, `pg`, bash, `db/db-thu.sh`, `tsx` (gọi mã đọc của `app/`).

**Spec:** `docs/superpowers/specs/2026-12-21-so-nguon-s11-s08-dung-trang-thai-design.md` · hợp đồng và phép đo ở
`_acceptance/so-nguon-s11-s08-dung-trang-thai/{contract.md,evals.yaml}` (Mạnh duyệt Cổng Phạm vi 21/12).

## Global Constraints

- **Chưa bắt đầu trước khi:** NK2 (PR 816) đã vào `main` và kiểm sau áp xong; nhánh đã merge `origin/main`; đường nền đã chạy.
- Số migration 179. Tệp chỉ mang mã nguồn, tên bảng và chữ đã chốt; không tên nguồn thật, không giá trị `source_ids`. Đầu ra probe cũng vậy.
- S08: `stg_tables` = `{stg_s08_inventory,stg_s08_project}`; `reason` = NULL; `note` = «Thu mỗi tuần một lượt, chỉ đọc (AGENTS.md luật 5)».
- S07: `status` = `paused`; `reason` = «ngừng thu theo lời Mạnh 04/12/2026, nhắc lại 11/12/2026»; `resume_when` = «chỉ khi Mạnh có lời riêng cho thu lại S07».
- Chữ cũ của S08 lấy từ `probes/s08-truoc.json`, dòng S07 từ `probes/s07-truoc.json`; không gõ tay lại.
- Không ghi vào DB `oneinvest` ở bất kỳ bước nào của kế hoạch. Test DB trống chạy `--chay-trong`. Bản chép DB máy thu: trên Mac mini chỉ khi giữ khoá `s4`,
  không thì chạy ở khe M5 (`oneinvest_may_thu`).
- Không sửa `pipeline/lib/nguon-kho.mjs`, `605_*`, giao diện khối «Nguồn kho», `sync-cloud.mjs`, `push-ops-facts.mjs`, migration đã commit.
- Mọi DB, tệp tạm của probe tự xoá khi xong; tạo phẩm ở `.acceptance-runs/so-nguon-s11-s08-dung-trang-thai/`.

## Review Focus

1. S08 `paused` mà chữ `note` còn cũ: `note` phải giữ, vì câu mới nói «thu mỗi tuần» sẽ sai → ca trong Task 1.
2. Áp 179 lại sau khi Mạnh đã bật lại S07 bằng nút: S07 phải vẫn đang thu → ca «source.resume» trong Task 1.
3. Bảng nạp khai trong sổ nhưng DB không có (CI, cloud): vế S07 bỏ qua bảng ấy, không lỗi → ca trong Task 1.
4. DB chưa có `change_request_applies` hoặc `airbnb_snapshots`: không coi là «không có dấu thu lại» mà chạy tiếp, không lỗi; hai bảng ấy có ở mọi máy thu → ca trong Task 1.
5. Bản chép lấy sau khi máy thu đã áp 179: probe phải đưa hai dòng về trạng thái trước rồi mới đo, không xanh rỗng → `datVeTruoc` ở Task 3 và đối chứng trong từng lệnh con.

## Bản đồ tệp

| Tệp | Việc |
|---|---|
| `db/migrations/179_so_nguon_s08_s07.sql` (mới) | hai khối `DO`: S08, S07 |
| `db/migrations/lui/lui-179.sql` (mới) | lùi hai dòng khi ô còn giá trị 179 |
| `scripts/so-nguon-s08.test.mjs` (mới) | ca DB trống: AC-1, AC-2, AC-6, AC-9 |
| `scripts/so-nguon-kho.test.mjs` | bảng mong đợi nhận sổ sau 179: AC-8 |
| `_acceptance/…/probes/db.sh` (mới) | chạy một nhóm ca trên cụm dùng một lần |
| `_acceptance/…/probes/ban-chep.sh`, `ban-chep.mts` (mới) | sáu phép đo trên bản chép DB máy thu |
| `_acceptance/…/ap-may-thu.md` (mới) | lệnh áp, số chạy thử, sao lưu, lùi, kiểm sau |
| `docs/ROADMAP.md` | dòng as-built của HT11 |

---

### Task 1: Migration 179, tệp lùi và ca DB trống

Phục vụ: E1, E2, E6, E10 · Kiểm: `bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh HT11-AC-<1|2|6|9>` · independent: true

**Files:**
- Create: `db/migrations/179_so_nguon_s08_s07.sql`, `db/migrations/lui/lui-179.sql`, `scripts/so-nguon-s08.test.mjs`,
  `_acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh`

**Interfaces:**
- Consumes: `ap122VaoSchema(c, schema)` từ `scripts/lib/so-nguon-122.mjs` (áp 122 và 140 vào lược đồ tạm).
- Produces: hai tệp SQL; mỗi vế của 179 nằm giữa cặp mốc `-- <<<S08` … `-- S08>>>` và `-- <<<S07` … `-- S07>>>` để test cắt và đột biến.

- [ ] **Step 1: Viết `db.sh`** theo khuôn `_acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh`: nhận `HT11-AC-(1|2|6|9)`, chạy
  `bash db/db-thu.sh oneinvest_suite_ht11_db --chay-trong node --test --test-concurrency=1 --test-reporter=spec --test-name-pattern="^$MA " scripts/so-nguon-s08.test.mjs`; sai đối số thoát 2, không trúng ca nào thoát 1.

- [ ] **Step 2: Viết test đỏ.** Khung: lược đồ tạm `ht11_<pid>`, tạo `source_registry` từ `012`, `013` rồi `ap122VaoSchema`, áp 149; tạo `airbnb_snapshots`,
  ba bảng nạp S07 và `change_request_applies` (câu của 091) trong cùng lược đồ; mỗi mã S01–S17 một dòng, S08 và S07 nạp từ hai tệp JSON, `source_ids` là mã giả `ht11-gia-<mã>`.
  Hàm `anhChup(c)` trả `Map<code, toàn dòng>`; so bằng `deepEqual`, lệch thì in `mã.cột`. Tên ca và khẳng định:

```js
// AC-1
"HT11-AC-1 ba ô S08 đúng giá trị viết trước, ô khác và mã khác (trừ S07) giữ nguyên"
"HT11-AC-1 chiều đỏ: bỏ điều kiện code = 'S08' thì gọi tên mã bị đổi"
"HT11-AC-1 chiều đỏ: chỉ khai stg_s08_inventory thì gọi «S08.stg_tables»"
// AC-2 — mỗi dòng một ca, so toàn sổ
"HT11-AC-2 áp lần hai không đổi ô nào"
"HT11-AC-2 người đã khai bảng khác thì giữ"      // stg_tables = {stg_khac}
"HT11-AC-2 người đã sửa reason thì giữ"           // note vẫn đổi
"HT11-AC-2 người đã sửa note thì giữ"             // reason vẫn về NULL
"HT11-AC-2 S08 paused: reason và note giữ, bảng nạp vẫn khai"
"HT11-AC-2 không có dòng S08 thì bỏ vế S08, không lỗi"
"HT11-AC-2 không có source_registry thì thoát sạch, không tạo bảng"
"HT11-AC-2 chiều đỏ: bỏ điều kiện còn rỗng / bỏ điều kiện chữ cũ thì gọi tên ô"
// AC-9 — chạy trọn hai lần, SET TimeZone 'UTC' và 'Asia/Ho_Chi_Minh'
"HT11-AC-9 active, bản thu cuối 03/12 → paused, đúng ba giá trị, nhịp 48 và ô khác giữ"
"HT11-AC-9 bản thu 2026-12-04T23:59:59+07:00 → vẫn dừng"
"HT11-AC-9 bản thu 2026-12-05T00:00:00+07:00 → không đổi"
"HT11-AC-9 bản thu mới chỉ khớp source_ids / chỉ khớp bảng nạp → không đổi"
"HT11-AC-9 đã có source.resume outcome applied → không đổi; failed → vẫn dừng"
"HT11-AC-9 đã paused với lý do khác → không đổi"
"HT11-AC-9 thiếu dòng S07 vẫn sửa S08; thiếu dòng S08 vẫn dừng S07"
"HT11-AC-9 bảng nạp khai mà DB không có, hay thiếu change_request_applies, airbnb_snapshots → không lỗi"
"HT11-AC-9 chiều đỏ: bỏ điều kiện bản thu mới / xoá cadence_hours thì gọi tên ô"
// AC-6
"HT11-AC-6 179 rồi lui-179: toàn sổ bằng trước áp"
"HT11-AC-6 người sửa note S08, khai thêm bảng sau áp → lui giữ hai ô ấy"
"HT11-AC-6 người sửa reason, hoặc chỉ resume_when của S07 → lui không đổi ô nào của S07"
"HT11-AC-6 chiều đỏ: lui bỏ điều kiện giá trị thì gọi tên ô"
```

- [ ] **Step 3: Chạy để thấy đỏ.** `for m in 1 2 6 9; do bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/db.sh HT11-AC-$m; done`
  Mong: cả bốn thoát khác 0 vì không có tệp 179.

- [ ] **Step 4: Viết 179.** Đầu tệp theo khuôn 149 (nguồn, hồ sơ, chỉ máy thu, áp lại không đổi). Mỗi khối mở bằng `IF to_regclass('source_registry') IS NULL THEN RETURN; END IF;`.
  - Khối S08, ba `UPDATE … WHERE code = 'S08'` riêng: bảng nạp khi `cardinality(stg_tables) = 0`; `reason` và `note` mỗi ô khi `status = 'active'` và ô ấy
    `LIKE 'Chưa thu — đổi active khi%'`.
  - Khối S07, theo đúng thứ tự này:

```sql
DO $$
DECLARE
  so   record;
  bang text;
  moc  constant timestamptz := '2026-12-05T00:00:00+07:00';
  moi  boolean := false;
BEGIN
  IF to_regclass('source_registry') IS NULL THEN RETURN; END IF;
  SELECT source_ids, stg_tables INTO so FROM source_registry WHERE code = 'S07' AND status = 'active';
  IF NOT FOUND THEN RETURN; END IF;
  -- Dấu «đã được cho thu lại» thứ nhất: lệnh bật lại đã áp.
  IF to_regclass('change_request_applies') IS NOT NULL THEN
    SELECT EXISTS (SELECT 1 FROM change_request_applies WHERE type = 'source.resume' AND target = 'S07' AND outcome = 'applied') INTO moi;
    IF moi THEN RETURN; END IF;
  END IF;
  -- Dấu thứ hai: bản thu từ mốc, nhận theo source_ids hoặc theo dòng ở bảng nạp.
  IF to_regclass('airbnb_snapshots') IS NOT NULL THEN
    SELECT EXISTS (SELECT 1 FROM airbnb_snapshots s WHERE s.collected_at >= moc AND s.source = ANY (so.source_ids)) INTO moi;
    IF moi THEN RETURN; END IF;
    FOREACH bang IN ARRAY coalesce(so.stg_tables, ARRAY[]::text[]) LOOP
      CONTINUE WHEN to_regclass(quote_ident(bang)) IS NULL;
      EXECUTE 'SELECT EXISTS (SELECT 1 FROM airbnb_snapshots s WHERE s.collected_at >= $1 AND EXISTS (SELECT 1 FROM '
              || quote_ident(bang) || ' t WHERE t.snapshot_id = s.snapshot_id))' INTO moi USING moc;
      IF moi THEN RETURN; END IF;
    END LOOP;
  END IF;
  UPDATE source_registry
     SET status = 'paused', reason = 'ngừng thu theo lời Mạnh 04/12/2026, nhắc lại 11/12/2026',
         resume_when = 'chỉ khi Mạnh có lời riêng cho thu lại S07'
   WHERE code = 'S07' AND status = 'active';
END $$;
```

- [ ] **Step 5: Viết `lui-179.sql`.** S08: ba `UPDATE` riêng, mỗi ô chỉ khi còn đúng giá trị 179 (`stg_tables = ARRAY['stg_s08_inventory','stg_s08_project']`, `reason IS NULL`
  và `status = 'active'`, `note` = câu mới); chữ cũ chép nguyên văn từ `s08-truoc.json`. S07: một `UPDATE` cho `status`, `reason`, `resume_when` về `active`, NULL, NULL, chỉ khi cả ba còn đúng.
  Thêm ca `"HT11-AC-6 chữ trong lui-179 khớp md5 của s08-truoc.json"`.

- [ ] **Step 6: Chạy để thấy xanh.** Lệnh ở Step 3. Mong: bốn lần thoát 0, không ca nào bỏ qua.

- [ ] **Step 7: Commit** `feat(db): HT11 thẻ S08 có số thật — migration 179 khai bảng nạp S08, tạm dừng S07 (so-nguon-s11-s08-dung-trang-thai)`.

---

### Task 2: Test sổ nguồn nhận trạng thái sau 179

Phục vụ: E9 · Kiểm: `node --test --test-name-pattern="^HT11-AC-8" scripts/so-nguon-kho.test.mjs` · independent: true

**Files:**
- Modify: `scripts/so-nguon-kho.test.mjs` — `MONG`, `mongHienHanh`, ca «bảng mong đợi lệch một nhịp» (biến `tho`)

**Interfaces:**
- Produces: `mongHienHanh(rows, da140)` giữ chữ ký; `mong.S08.stg_tables` có mặt khi sổ đã khai; `mong.S07.cadence_hours` = 48 khi S07 là `active` hoặc `paused`.

- [ ] **Step 1: Viết ca thuần đỏ** (không DB):

```js
test("HT11-AC-8 bảng mong đợi nhận sổ trước và sau 179", () => {
  const so = (s08, s07) => Object.entries(mongHienHanh([{ code: "S09", stg_tables: ["stg_s09_item", "stg_s09_danh_ba"] }, s08, s07], {}));
  const lay = (s08, s07, ma) => Object.fromEntries(so(s08, s07))[ma];
  const HAI = ["stg_s08_inventory", "stg_s08_project"];
  const s07 = { code: "S07", status: "paused" };
  assert.equal(lay({ code: "S08", stg_tables: [] }, s07, "S08").stg_tables, undefined);     // trước 179: đòi rỗng
  assert.deepEqual(lay({ code: "S08", stg_tables: HAI }, s07, "S08").stg_tables, HAI);
  assert.deepEqual(lay({ code: "S08", stg_tables: HAI.slice(0, 1) }, s07, "S08").stg_tables, HAI); // khai thiếu: vẫn đòi đủ
  assert.equal(lay({ code: "S08", stg_tables: HAI }, s07, "S07").cadence_hours, 48);
  assert.equal(lay({ code: "S08", stg_tables: HAI }, { code: "S07", status: "draft" }, "S07").cadence_hours, null);
});
```

- [ ] **Step 2: Chạy** `node --test --test-name-pattern="^HT11-AC-8" scripts/so-nguon-kho.test.mjs`. Mong: đỏ ở dòng thứ hai của khẳng định. Ca thuần không chạm DB.
- [ ] **Step 3: Sửa** `mongHienHanh`: S08 đã khai bất kỳ bảng nào thì đòi đúng hai bảng; điều kiện nhịp 48 của S07 nhận `active` và `paused`. Biến `tho` chép thêm `S08: mong.S08`.
- [ ] **Step 4: Chạy lại** lệnh Step 2 (xanh), rồi trọn tệp trên cụm trống:
  `bash db/db-thu.sh oneinvest_suite_ht11_nk --chay-trong node --test scripts/so-nguon-kho.test.mjs`. Mong: 0 đỏ.
- [ ] **Step 5: Commit** `test(scripts): HT11 thẻ S08 có số thật — bảng mong đợi sổ nguồn nhận trạng thái sau 179 (so-nguon-s11-s08-dung-trang-thai)`.

---

### Task 3: Bộ đo trên bản chép: `ba-o`, `the-s08`, `test-so-nguon`

Phục vụ: E3, E8, E9 · Kiểm: `bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh <ba-o|the-s08|test-so-nguon>` · independent: false (cần Task 1, 2)

**Files:**
- Create: `_acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh`, `probes/ban-chep.mts`

**Interfaces:**
- `ban-chep.sh <ba-o|the-s08|do-tuoi|s11-s07|test-so-nguon|s07-con-nguyen>`: chọn nguồn chép và xoá DB như `_acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh`
  (biến `HT11_NGUON`, tên DB `oneinvest_suite_ht11_mt_<pid>`), rồi gọi `ban-chep.mts` bằng `app/node_modules/.bin/tsx`. Sai đối số thoát 2.
- `ban-chep.mts` từ chối `DATABASE_URL` không khớp `/\/oneinvest_(suite_[a-z0-9_]+|ht11)$/`. Hàm dùng chung cho Task 4, 5:
  - `datVeTruoc(c): Promise<void>` — đưa ba ô S08 và ba ô S07 về hai tệp JSON; trước đó, khi sổ còn chữ cũ, md5 `reason` và `note` phải khớp, lệch thì ném «chữ S08 trên sổ đã đổi».
  - `ap179(c): Promise<void>`, `lui179(c): Promise<void>` — chạy đúng tệp SQL của kho.
  - `anhSo(c): Promise<Map<string, Record<string, unknown>>>`, `lechSo(a, b): string[]` — mục `mã.cột`, không in giá trị.
  - `doKho(url): Promise<Map<string, {status: string, d: any}>>` — `buocNguonKho({ write: true })` rồi đọc dòng `kho-luot-thu` mới nhất từng mã.
  - `demDocLap(c, ma)` — `{lanThu, ganLuc, ganDong, truocDong, tong}` bằng câu SQL riêng, không gọi `nguon-kho.mjs`.
- Mọi lệnh con in bảng trước, sau; thoát 1 kèm danh sách lệch; tập so rỗng là đỏ.

- [ ] **Step 1: `ba-o`** (E8): đúng các khẳng định của E8, cộng đối chứng sửa một ký tự `reason` trước khi áp thì `reason` không đổi.
- [ ] **Step 2: `the-s08`** (E3): trước `warn` + đúng một cảnh báo `chua-khai-bang-nap`; sau: hết cảnh báo ấy, số khớp `demDocLap` (lệch 0, `lanThu` > 0), trạng thái bằng phép tính riêng
  `ganDong * 100 < truocDong * 95 → fail, ngược lại pass`; S07 `skip`, `trang_thai_nguon` `paused`, `lan_thu`, `lan_gan`, `tong_dong` giữ; thẻ mã khác bằng nhau. Đối chứng bỏ `stg_s08_project`: tổng phải lệch.
- [ ] **Step 3: `test-so-nguon`** (E9): bốn lượt `scripts/so-nguon-kho.test.mjs` (trước · sau · S08 khai một bảng · S07 nhịp NULL) và hai lượt `--test-name-pattern="NK5-AC-7"` của `scripts/check-freshness.test.mjs`;
  đọc số ca từ `--test-reporter=tap`; khối NK-AC-1 phải chạy > 0 ca, 0 bỏ qua; hai lượt hỏng phải có đúng chuỗi lệch nêu ở E9.
- [ ] **Step 4: Chạy ba lệnh** ở khe M5 (hoặc Mac mini khi giữ `s4`). Mong: thoát 0; ghi số trước, sau vào `ap-may-thu.md` ở Task 6.
- [ ] **Step 5: Commit** `test(acceptance): HT11 thẻ S08 có số thật — đo thẻ S08, S07 trên bản chép máy thu (so-nguon-s11-s08-dung-trang-thai)`.

---

### Task 4: Bộ đo độ tươi: `do-tuoi`, `s11-s07`

Phục vụ: E4, E5 · Kiểm: `bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh <do-tuoi|s11-s07>` · independent: false (cần Task 3)

**Files:** Modify `probes/ban-chep.mts`

**Interfaces:** Consumes `datVeTruoc`, `ap179`, `doKho` của Task 3; `readFreshness(client, {now})` của `scripts/lib/freshness.mjs` và `app/src/lib/freshness.ts`; `dongDoQ1(rows)` của
`scripts/lib/bao-cao-ngay.mjs`; `gom(client, {now})` của `scripts/bao-cao-ngay.mjs`.

- [ ] **Step 1: `do-tuoi`** (E4): một `now` cho mọi lượt; hai bản `readFreshness`: trước có đúng 1 hàng S07, sau 0, phần còn lại `deepEqual`; mỗi bản có hàng S08; tập `dongDoQ1` bằng nhau;
  `ngu.freshnessBad` cộng `ngu.daBiet` bớt đúng một mục S07/vn. Ba đối chứng của E4, mỗi cái trong một giao dịch `ROLLBACK`.
- [ ] **Step 2: `s11-s07`** (E5): `spawnSync("node", ["scripts/check-freshness.mjs", …])` bốn lượt (chữ và `--json`, trước và sau), cùng `--now`, `env` bỏ `WEBHOOK_URL`; hai đối chứng `active` lại.
  In mã thoát của `check-freshness`, không dùng nó làm điều kiện.
- [ ] **Step 3: Chạy hai lệnh.** Mong: thoát 0; `do-tuoi` in «S07/vn» ở phía trước và không ở phía sau.
- [ ] **Step 4: Commit** `test(acceptance): HT11 thẻ S08 có số thật — đo độ tươi và báo cáo ngày trước, sau 179 (so-nguon-s11-s08-dung-trang-thai)`.

---

### Task 5: Bộ đo dữ liệu S07 còn nguyên: `s07-con-nguyen`

Phục vụ: E11 · Kiểm: `bash _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/ban-chep.sh s07-con-nguyen` · independent: false (cần Task 3, cùng tệp với Task 4)

**Files:** Modify `probes/ban-chep.mts`

**Interfaces:** Consumes `docBanGhi(client, "S07")`, `docDanhBa(client)`, `getPublicProject(slug)`, `syncOnce({ local, exec: execKho, kho: true, log })` (trả `data`), `push-ops-facts.mjs --kho --ra <tệp>`.
`app/src/lib/db.ts` đọc `DATABASE_URL` lúc import, nên hai bộ đọc của app nạp bằng `import()` sau khi kiểm tên DB.

- [ ] **Step 1: Băm hai phía.** `bam(rows)` = sha256 của JSON đã xếp khoá và xếp dòng. So: ba bảng nạp S07, bản thu S07 (hợp hai cách nhận như 179), `project_links`, `registry_aliases` nguồn S07 (mỗi tập > 0 dòng);
  `docBanGhi`; `docDanhBa`; `getPublicProject` cho 20 slug đầu theo thứ tự chữ của dự án có liên kết S07 (in số slug đo được, 0 là đỏ).
- [ ] **Step 2: Gói cloud và bản tin.** `syncOnce` khô hai phía sau `doKho`: bảng khác duy nhất là `dq_check_results`, chỉ ở `kho-luot-thu` của S07, S08. Bản tin: bỏ trường giờ (in tên trường đã bỏ), khác đúng
  `sourceRuns` S07 `active → paused` và hàng S07 rời `blocks.freshness.rows`; không chuỗi nào chứa câu lý do.
- [ ] **Step 3: Hai đối chứng của E11.** Xoá một dòng `stg_s07_project`; sửa một ô chữ của một dòng danh bạ. Mỗi cái chạy sau phép so chính, trên bản chép sắp xoá.
- [ ] **Step 4: Chạy.** Mong: thoát 0, không lời gọi mạng nào (`execKho` ném nếu có). Đo thời gian: quá 25 phút thì khai `long_running` cho E11 trước lượt chấm.
- [ ] **Step 5: Commit** `test(acceptance): HT11 thẻ S08 có số thật — đo dữ liệu S07 còn nguyên và phần lên cloud (so-nguon-s11-s08-dung-trang-thai)`.

---

### Task 6: Hồ sơ áp, tài liệu, kiểm cuối

Phục vụ: E7 và mọi eval · Kiểm: `/verify`, bốn lệnh `db.sh`, sáu lệnh `ban-chep.sh` · independent: false

**Files:** Create `_acceptance/so-nguon-s11-s08-dung-trang-thai/ap-may-thu.md`; Modify `docs/ROADMAP.md`

- [ ] **Step 1: `ap-may-thu.md`** đủ năm mục theo khuôn NK2. Trước mục áp có hai bước chặn: hỏi lại giám sát xem Mạnh có lời mới về S07 không; so md5 `reason`, `note` của S08 với
  `s08-truoc.json`, lệch thì dừng. Sao lưu: `pg_dump -t source_registry -Fc` vào `~/onehub-backups/db/` với `umask 077` (bảng mang tên nguồn thật, không rời máy).
  Lệnh áp: `psql -v ON_ERROR_STOP=1 -1` với tệp 179 từ `main`. Kiểm sau: ba ô của hai dòng; `check-freshness` không còn dòng S07; sau lượt job kế, thẻ S08 có số và thẻ S07 «Tạm dừng».
- [ ] **Step 2: ROADMAP** thêm dòng as-built HT11 ở §2, trỏ hồ sơ; ghi rõ «đã gộp, chưa áp» cho tới khi áp.
- [ ] **Step 3: Kiểm cuối.** `/verify`; bốn lệnh `db.sh`; sáu lệnh `ban-chep.sh`; `node scripts/product-map.mjs --root . --check`; soát tên nguồn thật trên toàn phần đổi (chỉ in cờ và số đếm).
- [ ] **Step 4: Commit**, `status: implemented`, vào lượt chấm.

## Phụ thuộc

Task 1 → 3 → 4, 5 → 6. Task 2 độc lập với Task 1 (ca thuần), làm song song được. Task 4 và 5 cùng sửa một tệp nên làm tuần tự.

## Rủi ro và cách lùi

- Trước khi áp: bỏ nhánh, không có gì trên DB thật. Sau khi áp: `lui-179.sql`, hoặc nút «Bật lại» cho riêng S07.
- Lần thu S08 sau giảm quá 5% thì thẻ S08 đỏ. Đó là thước NK2 báo đúng, không phải lỗi của 179.
