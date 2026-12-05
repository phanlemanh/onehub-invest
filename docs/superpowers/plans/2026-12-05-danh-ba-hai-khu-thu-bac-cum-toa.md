# DA59 — Danh bạ hai khu theo thứ bậc cụm toà: kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** View `v_toa_nut_vung` đặt toà vào cụm con của phân khu S16 khi cụm ấy khớp đúng một tiền tố tên toà, để 38 toà của The Rainbow và The Origami nằm dưới cụm.

**Architecture:** Một migration thay view, cùng cột và cùng thứ tự với 114. View thêm một nhánh `cum16` đứng trước `pk16` trong `COALESCE`. Không ghi dòng dữ liệu nào. Hai bên đọc đang đếm toà ở đúng một nút được sửa để đếm cả nút con. Ba tệp đo: test ca cấy (E2, E3, E5), test bên đọc (E8), lệnh đo trên bản chép DB máy thu (E1, E4, E6, E7, E9).

**Tech Stack:** PostgreSQL (view, `LATERAL`), Node `.mjs` với `node:test` và `pg`, `db/db-thu.sh` (DB của lượt), `pipeline/scripts/db-thu-dbv.mjs` (`GOC`, `MAY_CHU`, `apTep`).

**Spec:** `docs/superpowers/specs/2026-12-04-danh-ba-hai-khu-thu-bac-cum-toa-design.md` · hợp đồng `_acceptance/danh-ba-hai-khu-thu-bac-cum-toa/contract.md` (duyệt 05/12, Hỏi-1: theo cụm) · `evals.yaml`.

## Global Constraints

- Số migration `NNN` do GS cấp ở đầu S3. Không tự lấy số; mọi chỗ dưới đây viết `NNN`. Ở đầu S3, báo GS một dòng xin số.
- Tên tệp migration là `db/migrations/NNN_v_toa_nut_vung_cum.sql`, khớp glob `paths` của evals.
- Migration chỉ có `CREATE OR REPLACE VIEW v_toa_nut_vung`. Cột giữ đúng thứ tự `building_key, region_node_id, region_node_id_goc, nguon`, kiểu bằng view của 114. Chạy lại không lỗi.
- `nguon` của nhánh mới là `'s09_cum'`, giá trị đã có. Không thêm giá trị `nguon` mới.
- Không ghi dòng nào: không đổi `buildings.region_node_id` (rào chỉ-thêm của 082), không đúc nút, không DDL cloud.
- Tệp lùi nằm ở `_acceptance/danh-ba-hai-khu-thu-bac-cum-toa/lui/lui-NNN.sql`, theo lệ của kho (`lui-111.sql`, `lui-117.sql`, `lui-131.sql`). Không đặt dưới `db/migrations/`: mọi `*.sql` ở đó đều được áp. Tệp lùi áp lại thân view của 114.
- Lệnh đo trên DB máy thu chạy trên bản chép ở M5 (`DATABASE_URL` trỏ `oneinvest_may_thu`). Mọi lần áp nằm trong một giao dịch và kết bằng `ROLLBACK`. Chỉ in số đếm và id nút, không in tên nguồn thật hay mã nguồn.
- Không chạy test chạm DB :5433 trên Mac mini khi không giữ khoá s4: chấm trên M5 qua `soat-m5`.
- Comment domain viết tiếng Việt; code và tên SQL viết tiếng Anh theo tên có sẵn.

## Vùng (khai cho GS)

Tệp sửa:
- `pipeline/phan-khu-s16.mjs` (`kiemNoi`)
- `pipeline/scripts/phan-khu-s16-ma-can-that.mjs` (`demToa`)
- `app/src/lib/ops/registry/du-an.ts` (chỉ sửa chú thích dòng 15)
- `_acceptance/danh-ba-hai-khu-thu-bac-cum-toa/ben-doc.txt`
- `docs/ROADMAP.md` (§2, §4)

Tệp mới:
- `db/migrations/NNN_v_toa_nut_vung_cum.sql`
- `_acceptance/danh-ba-hai-khu-thu-bac-cum-toa/lui/lui-NNN.sql`
- `_acceptance/danh-ba-hai-khu-thu-bac-cum-toa/ap-may-thu/ap.md`
- `pipeline/scripts/danh-ba-cum-toa.itest.mjs`
- `pipeline/scripts/danh-ba-cum-toa-doc.itest.mjs`
- `pipeline/scripts/danh-ba-cum-toa-that.mjs`

Không chạm `pipeline/sync-cloud.mjs`, `pipeline/mappings.yaml` hay `pipeline/lib/noi-du-an-s08.mjs`: E9 chỉ `import` hàm của `sync-cloud`. Vì vậy hàng này không chồng tệp với DN4, DA13, DA3, DA7 hay DA65.

## Review Focus

1. **Ocean Park 1** có ba cụm R1, S1, S2 (nút 40–42) tự mang `s16_khu_ids`, nên `pk16` đã là cụm. Nhánh mới đòi `parent_id = pk16.id`, nên 30 toà ấy phải giữ nguyên nút và `nguon`. E4 trên bản chép bắt được ca này: mọi toà ngoài 38 toà giữ nguyên bốn cột.
2. **Hai cụm cùng tiền tố** dưới cùng một phân khu thì giữ `pk16`, không lấy cụm có `id` nhỏ nhất. Nhánh mới không dùng `ORDER BY … LIMIT 1` như các nhánh cũ; phải đếm đúng một nút (ca `trung-hai` ở Task 1).
3. **Tiền tố so đúng như nhánh `cum` cũ**: `n.meta ->> 's09_cum' = c.tien_to`, với `tien_to` đã viết hoa trong CTE `s09`. Không thêm `upper()` một phía, để hai nhánh cụm không lệch nhau.
4. **Bên đọc đếm toà ở đúng một nút** (`WHERE region_node_id = $1`), nay hụt số khi toà xuống cụm. `kiemNoi` của `phan-khu-s16.mjs` sẽ báo nhầm `giu-rong` cho phân khu Grand Park. Task 2 sửa cho đếm cả nút con và ghim ca này.
5. **Hiệu năng**: view có thêm một `LATERAL` trên mỗi toà. Đếm `offer_building` phải ≤ 1,0 giây (E7, mốc 0,67 giây). Nếu vượt, thêm điều kiện sớm `pk16.id IS NOT NULL AND c.tien_to IS NOT NULL` trong `WHERE` của `LATERAL`, không đánh chỉ mục mới.

---

### Task 1: Migration thay view, tệp lùi và test ca cấy (E2, E3, E5)

`independent: false` — Task 2 và Task 3 cần migration này.

**Files:**
- Create: `db/migrations/NNN_v_toa_nut_vung_cum.sql`
- Create: `_acceptance/danh-ba-hai-khu-thu-bac-cum-toa/lui/lui-NNN.sql`
- Test: `pipeline/scripts/danh-ba-cum-toa.itest.mjs` (lệnh `config:executors.script.da59_cum`)

**Interfaces:**
- Produces: `v_toa_nut_vung` có thêm nhánh `cum16`. Thứ tự chọn mới là `COALESCE(cum16.id, pk16.id, cum.id, pk.id, b.region_node_id)`. `nguon` là `'s09_cum'` khi `cum16.id IS NOT NULL`, các ca còn lại như 114.
- Produces: `lui-NNN.sql` là thân `CREATE OR REPLACE VIEW v_toa_nut_vung` của 114, chép nguyên văn.

- [ ] **Step 1: Viết test đỏ.** Dựng `danh-ba-cum-toa.itest.mjs` trên DB của lượt (`db-thu.sh oneinvest_suite_da59 --chay-trong`, đọc `DATABASE_URL`). Fixture theo khuôn `danh-ba-s16-cau-truc.itest.mjs`: dự án → phân khu P (`meta.s16_khu_ids = [khoaKhu(...)]`) → cụm C (`node_type 'subzone'`, `meta.s09_cum = 'S1'`). Toà gắn khu S16 trỏ P, và mã S09 có `block_code 'S1.01'` qua `v_s09_toa` + `registry_aliases` nguồn S09. Các ca:
  - `DA59-AC-2`: nút hiệu lực = C, `nguon = 's09_cum'`, thông điệp ghim «DA59-AC-2: toà S1.01 phải ở cụm S1».
  - `DA59-AC-3/khac-cha`, `/nghi`, `/trung-hai`, `/khong-tien-to` («Tháp A»): nút = P, `nguon = 's16_phan_khu'`.
  - `DA59-AC-3/khong-s16`, `/pk-s09`, `/cot-goc`: nút và `nguon` bằng kết quả của thân view 114 trên cùng fixture. Lấy kết quả này bằng cách áp `lui-NNN.sql` trong `SAVEPOINT` rồi `ROLLBACK TO`.
  - `DA59-AC-5/cot`: danh sách `(column_name, data_type, ordinal_position)` từ `information_schema.columns` sau migration bằng danh sách khi chỉ có view của 114.
  - `DA59-AC-5/chay-lai`: áp migration lần hai không lỗi.
  - `DA59-AC-5/lui`: áp tệp lùi thì bản chụp toà của fixture bằng bản chụp trước migration.
  - Tổng: 7 assert cho AC-3, thêm 3 assert cho AC-5.
- [ ] **Step 2: Chạy, thấy đỏ.** Chạy `bash db/db-thu.sh oneinvest_suite_da59 --chay-trong node --test --test-concurrency=1 pipeline/scripts/danh-ba-cum-toa.itest.mjs`. Mong đợi: FAIL vì chưa có tệp migration. Chạy trên M5 qua `soat-m5`, hoặc trên Mac mini khi giữ s4.
- [ ] **Step 3: Viết migration và tệp lùi.** Thêm vào thân 114 một `LEFT JOIN LATERAL (…) cum16` đặt sau `pk16`. Nhánh chọn `id` khi có đúng một nút `n` thoả:
  - `pk16.id IS NOT NULL`, `c.tien_to IS NOT NULL`;
  - `n.parent_id = pk16.id`;
  - `n.meta ->> 's09_cum' = c.tien_to`;
  - `COALESCE((n.meta ->> 'nghi')::boolean, false) = false`.

  Dạng: `SELECT min(n.id) AS id … HAVING count(*) = 1`. Header theo lệ của 114: hàng, slug, số do GS cấp, «cùng cột, cùng thứ tự», «Lùi: `_acceptance/…/lui/lui-NNN.sql` áp lại view của 114», «Idempotent. Cần 114 đã áp».
- [ ] **Step 4: Chạy, thấy xanh, rồi phá thử.** Chạy lại lệnh ở Step 2, mong đợi PASS cả 10 assert. Phá thử trong bản chép (`DBV_MIG_THAY` hoặc tệp tạm): đổi `HAVING count(*) = 1` thành `LIMIT 1` thì `DA59-AC-3/trung-hai` phải đỏ. Thêm một cột vào cuối view thì `DA59-AC-5/cot` phải đỏ và nêu tên cột.
- [ ] **Step 5: Commit** migration, tệp lùi và test: `feat(db): DA59 v_toa_nut_vung đặt toà vào cụm con của phân khu S16 (danh-ba-hai-khu-thu-bac-cum-toa)`.

### Task 2: Ma trận bên đọc và sửa bên đếm toà ở một nút (E8)

`independent: false` — cần migration của Task 1.

**Files:**
- Modify: `pipeline/phan-khu-s16.mjs`, hàm `kiemNoi` (dòng 271: `dem(id)`)
- Modify: `pipeline/scripts/phan-khu-s16-ma-can-that.mjs`, `demToa` (dòng 56)
- Modify: `app/src/lib/ops/registry/du-an.ts:15` (chú thích: «cụm con của phân khu S16, rồi phân khu S16, rồi cụm S09, rồi phân khu S09, rồi cột gốc»)
- Modify: `_acceptance/danh-ba-hai-khu-thu-bac-cum-toa/ben-doc.txt` (thêm `pipeline/scripts/danh-ba-cum-toa-that.mjs` của Task 3, vì lệnh dò của Đường đo sẽ trả cả tệp ấy)
- Test: `pipeline/scripts/danh-ba-cum-toa-doc.itest.mjs` (lệnh `config:executors.script.da59_doc`)

**Interfaces:**
- Produces: `dem(id)` trong `kiemNoi` và `demToa(id)` đếm toà có nút hiệu lực là `id` hoặc một nút con cháu của `id` (CTE đệ quy trên `asset_nodes.parent_id`, sâu ≤ 16 như `ghep-tin-danh-muc-doc.mjs`). Chữ ký và giá trị trả về không đổi.

- [ ] **Step 1: Viết test đỏ.**
  - `DA59-AC-8/ma-tran`: tập tệp do lệnh dò của contract trả (`git grep -l -E 'v_toa_nut_vung|offer_building' -- app/src data-api/src pipeline scripts`, bỏ test, fixture, `CLAUDE.md`, `mappings.yaml`) bằng tập dòng của `ben-doc.txt`. Lệch thì nêu tên tệp thừa hoặc thiếu.
  - Mỗi tệp trong ma trận một assert `DA59-AC-8/<tệp>`, theo bảng khai trong test:
    - Nhóm lọc theo nút vùng: `ghep-tin-danh-muc-doc.mjs`, `phan-khu-s16.mjs` (`kiemNoi`), `phan-khu-s16-ma-can-that.mjs`, `du-an.ts`. Mỗi tệp một ca trên DB của lượt: toà trong cụm C dưới phân khu P, hỏi theo P vẫn ra toà. Với `kiemNoi`, P không bị báo `giu-rong`. Với `du-an.ts`, đọc chuỗi SQL `CTE_CON` và câu toà rồi chạy trên DB.
    - Mọi tệp còn lại: assert tĩnh rằng tệp không có mẫu `(region_node_id|subzone_node_id)\s*=\s*\$\d`.
- [ ] **Step 2: Chạy, thấy đỏ.** Chạy `bash db/db-thu.sh oneinvest_suite_da59d --chay-trong node --test --test-concurrency=1 pipeline/scripts/danh-ba-cum-toa-doc.itest.mjs`. Mong đợi FAIL ở `DA59-AC-8/pipeline/phan-khu-s16.mjs`, `…/phan-khu-s16-ma-can-that.mjs` và `…/ma-tran` (thiếu tệp của Task 3 nếu Task 3 chưa có).
- [ ] **Step 3: Sửa** `dem` và `demToa` sang đếm cây con. Sửa chú thích `du-an.ts:15`. Thêm dòng vào `ben-doc.txt`.
- [ ] **Step 4: Chạy, thấy xanh, rồi phá thử.** Trả `dem` về `WHERE region_node_id = $1` thì phải đỏ với thông điệp «DA59-AC-8: pipeline/phan-khu-s16.mjs mất toà của cụm». Rồi chạy test sẵn có của hai tệp đã sửa (`node --test pipeline/phan-khu-s16*.test.mjs` nếu có, và itest của DA37 theo `config.yaml`) trên DB của lượt.
- [ ] **Step 5: Commit**: `fix(pipeline): DA59 bên đọc đếm toà theo cây con khi toà xuống cụm (danh-ba-hai-khu-thu-bac-cum-toa)`.

### Task 3: Lệnh đo trên bản chép DB máy thu (E1, E4, E6, E7, E9)

`independent: false` — cần migration và tệp lùi của Task 1.

**Files:**
- Create: `pipeline/scripts/danh-ba-cum-toa-that.mjs` (lệnh `config:executors.script.da59_that`)

**Interfaces:**
- Consumes: `GOC`, `MAY_CHU` từ `pipeline/scripts/db-thu-dbv.mjs`. `selectList`, `localReadSql`, `childFilterSql` từ `pipeline/sync-cloud.mjs` (chỉ import, không chép SQL). Câu nối `asset_nodes` lấy tên của `app/src/lib/offers-public.ts:409`: đọc chuỗi từ tệp, không viết lại.
- Produces: CLI `node pipeline/scripts/danh-ba-cum-toa-that.mjs [--khong-ap]` chạy trên `DATABASE_URL`. Thoát 0 khi đạt, 1 khi lệch (nêu ô lệch), 2 khi DB sai: từ chối khi tên DB là `oneinvest` hoặc không bắt đầu bằng `oneinvest_`.

- [ ] **Step 1: Viết lệnh và chạy chiều đỏ trước.** Mọi bước trong một `BEGIN … ROLLBACK`:
  1. Chụp bốn cột của mọi toà, `offer_building`, và số tin theo dự án Grand Park (nút 16).
  2. Áp migration (bỏ qua khi có `--khong-ap`).
  3. E1: in «hai khu: k/38 toà dưới cụm, m toà có tiền tố treo dưới phân khu».
  4. E4: in «khác: …» rồi áp tệp lùi, in «sau lùi: …».
  5. Áp lại migration cho các bước sau.
  6. E6: tập tin đổi bằng tập tin của 38 toà, `subzone_node_id` là cụm của toà; số vi phạm L7 trước bằng sau.
  7. E7: ba lần đếm `offer_building`, in trung vị.
  8. E9: nút vùng lên cloud đều có trong tập `asset_nodes` đồng bộ; tên rỗng 0; số tin theo dự án trước bằng sau.

  Chạy với `--khong-ap` trên bản chép: mong đợi thoát 1 và in «0/38».
- [ ] **Step 2: Chạy có áp trên bản chép ở M5**: `soat-m5 soat <sha40> <job da59_that>`, hoặc chạy tay trên M5 với `DATABASE_URL` trỏ `oneinvest_may_thu`. Mong đợi thoát 0, in 38/38, số tin đổi (mốc 815), trung vị ≤ 1,0 giây, và «sau lùi: 0 toà khác bản chụp trước áp». Ghi các số này làm **số chạy thử** cho tờ áp.
- [ ] **Step 3: Commit**: `test(pipeline): DA59 lệnh đo cụm toà trên bản chép DB máy thu (danh-ba-hai-khu-thu-bac-cum-toa)`.

### Task 4: Tờ áp lên DB máy thu và trạng thái

`independent: false` — cần số chạy thử của Task 3.

**Files:**
- Create: `_acceptance/danh-ba-hai-khu-thu-bac-cum-toa/ap-may-thu/ap.md`
- Modify: `docs/ROADMAP.md` (§2 as-built: view chọn cụm con của phân khu S16; §4: DA59 chờ chấm)

- [ ] **Step 1: Viết `ap.md` đủ năm thứ**:
  1. Lệnh áp, chạy từ `main` sau khi gộp và dưới s4: `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/NNN_v_toa_nut_vung_cum.sql`.
  2. Số chạy thử từ Task 3 (E1, E4, E6, E7).
  3. Sao lưu trước: `pg_get_viewdef('v_toa_nut_vung')` ghi ra tệp ngoài kho, kèm băm.
  4. Cách lùi: `lui-NNN.sql`.
  5. Lệnh kiểm sau: `node pipeline/scripts/danh-ba-cum-toa-that.mjs --khong-ap` trên DB máy thu thật phải in 38/38. Sau khi áp, chính chiều «không áp» là trạng thái thật.

  Ghi thêm: không DDL cloud; dữ liệu `registry_buildings`, `offer_registry_link` đổi ở lượt sync thường.
- [ ] **Step 2: Kiểm.** Chạy `node scripts/product-map.mjs --root . --check` sau khi vẽ lại bản đồ, và `bash scripts/pre-merge-check.sh --base origin/main .` chỉ để đọc cảnh báo; hồ sơ chưa có bằng chứng nên chưa xanh.
- [ ] **Step 3: Commit**: `docs(acceptance): DA59 tờ áp máy thu và ROADMAP (danh-ba-hai-khu-thu-bac-cum-toa)`.

## Thứ tự và chỗ chạy

Thứ tự: Task 1 → Task 2 và Task 3. Task 2 và Task 3 đều chỉ cần Task 1, nhưng cùng sửa `ben-doc.txt` và cùng lệnh dò, nên làm tuần tự. Cuối cùng là Task 4.

Test chạm DB chạy trên M5 qua `soat-m5`, hoặc trên Mac mini khi giữ s4. S4 chấm cả chín eval trên M5. Gộp theo thứ tự đã ghi trong contract: DA59 trước `noi-gan-doc-theo-mot-tin` (P3).
