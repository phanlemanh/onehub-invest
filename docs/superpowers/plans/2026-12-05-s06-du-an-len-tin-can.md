# DS2 s06-du-an-len-tin-can — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

Hợp đồng duyệt 05/12 (Mạnh), hạng **T3**: kế hoạch này chờ Cổng 1.5. Bật công tắc ghi là lời riêng của Mạnh lúc áp, sau gộp (Hỏi-2).

**Goal:** căn (`properties.project_node`) nhận dự án từ các tin sống của nó — 0/142.454 hôm nay → khoảng 10.420 căn — có nhật ký, hoàn tác,
công tắc mặc định tắt, và lên cloud qua lượt đồng bộ thường.

**Architecture:** tệp mới `pipeline/lib/du-an-can.mjs` có một câu SQL theo tập `dienDuAnCan(q)` chạy cuối Stage A của
`pipeline/resolve-properties.mjs` (ngay sau `dienDuongCan`, dòng 103), đọc nút của tin từ view `s06_offer_project`, đi `parent_id` lên nút
`project` gần nhất, ghi `project_node` + một mục `enrichment_log` mỗi ô đổi. Công tắc là dòng `ops_audit` `danh-ba:du-an-can` theo nếp
`danh-ba:gop-sdt` (`pipeline/lib/danh-ba-nguoi.mjs:301`, `docCongTac`). Không sửa `sync-cloud.mjs`, không DDL, không migration.

**Tech Stack:** Node `.mjs`, `pg`, PostGIS :5433, `db/db-thu.sh`.

**Spec:** `_acceptance/s06-du-an-len-tin-can/design.md` · hợp đồng `contract.md` · evals `evals.yaml`.

## Global Constraints

- Chỉ UPDATE `properties(project_node, enrichment_log)`; chỉ INSERT `ops_audit` cho công tắc. Không ghi `sale_offer_records`,
  `field_assertions`, `registry_aliases`, `project_links`; không đổi `pipeline/sync-cloud.mjs`; không CREATE VIEW/TABLE (AC-4).
- Tin sống = dòng view `sale_offers` có `offer_status = 'active'`. Nút của tin đọc từ `s06_offer_project.node_id`, không đọc `offer_project`
  (view đó quy về gốc).
- Luật ô theo bảng §3.1 của thiết kế; ô do nguồn khác (mục `enrichment_log` cuối cho `project_node` không có `src = 'resolve-properties'`,
  hay giá trị có mà không có mục) luôn giữ.
- Mục log: `{src:'resolve-properties', field:'project_node', value, prev, at}`; giá trị là id nút (số), không chữ nguồn.
- Công tắc mặc định TẮT: thiếu dòng hay dòng mới nhất `detail.bat !== true` → in `Stage A: dự án căn — công tắc tắt`, 0 câu ghi.
  `--cong-tac-du-an bat|tat --ly-do «…»`: thiếu `--ly-do` → thoát 2, không ghi.
- Lỗi của bước → `JOB WARN [du-an-can] <thông điệp>`, Stage A còn lại và Stage B vẫn chạy (nếp `JOB WARN` của transform-zalo).
- Test chạm DB qua `db/db-thu.sh` (DB `oneinvest_suite_ds2*`); trên Mac mini chỉ khi giữ s4, không thì soát M5.
- Lúc mở S3: gộp `main` vào nhánh (merge, không rebase) — HT10 đã ở `main`, DS2 không sửa sync-cloud nên không chờ thêm.

## Review Focus

1. **Ô do nguồn khác**: hôm nay 0 ô có giá trị; nhưng nhận biết «do bộ này ghi» phải dựa mục log cuối của `project_node`, không dựa giá trị.
   Ca (h) và ô sửa tay ở AC-2.
2. **Bí danh trỏ phân khu hay nút có cha**: hôm nay 0/660 dự án có cha nên mọi số ra như `offer_project`; đi cây phải dừng ở nút
   `node_type = 'project'` GẦN NHẤT (không lên gốc), giới hạn độ sâu 16 như `offer_project`. Ca (i), (n), (o).
3. **Hoàn tác nhiều đêm**: lùi theo thứ tự ngược mọi mục của bộ này; mỗi bước chỉ khi giá trị hiện tại bằng `value` của mục; dừng ở căn bị
   sửa tay. Ca AC-2.
4. **Lượt thứ hai không đổi**: câu SQL so trước khi ghi (`IS DISTINCT FROM`), không ghi mục khi giá trị không đổi. Ca cuối AC-1.
5. **View lỗi không đánh sập resolve**: cấy lỗi vào `s06_offer_project` → `JOB WARN [du-an-can]`, dòng điền đường trước đó và dòng Stage B
   vẫn in. Ca AC-3.

## Bảng phủ ca

Lấy nguyên `design.md` §4 (đếm 05/12, chỉ đọc). Không thêm chiều ở S2.

## File Structure

| Tệp | Việc | Task |
|---|---|---|
| `pipeline/lib/du-an-can.mjs` (mới) | `CONG_TAC_DU_AN`, `docCongTacDuAn`, `ghiCongTacDuAn`, `dienDuAnCan`, `hoanTacDuAn` | T1, T2 |
| `pipeline/resolve-properties.mjs` | gọi `dienDuAnCan` sau dòng 103 (bọc `JOB WARN`); `main()` thêm `--hoan-tac-du-an`, `--cong-tac-du-an` | T1, T2 |
| `pipeline/tests/du-an-can.itest.mjs` (mới) | E1, E2, E3, E6, E8 trên DB lượt | T1, T2, T3 |
| `pipeline/scripts/du-an-can-ranh-gioi.mjs` (mới) | E4: quét diff, cờ `--doi-chung` | T4 |
| `pipeline/scripts/do-du-an-can.mjs` (mới) | E5: lượt mốc, bật, hai lượt, hoàn tác trên bản chép; in số theo `catalog_tier` | T5 |
| `_acceptance/s06-du-an-len-tin-can/probes/dem-du-an-can.sql` (mới) | câu đếm độc lập viết từ đặc tả | T5 |
| `_acceptance/s06-du-an-len-tin-can/ap.md` (mới) | năm phần áp | T5 |
| `_acceptance/config.yaml` | `executors.script.ds2_can|ds2_ranh_gioi|ds2_kho|ds2_cloud` | T5 |
| `pipeline/CLAUDE.md` | một dòng cho `du-an-can.mjs` trong bảng tệp | T1 |

## Thứ tự và độc lập

T1 `independent: false` (gốc) · T2 cần T1 · T3 cần T1 · T4 `independent: true` · T5 cuối. Tuần tự trong main loop. Task chạm DB chạy dưới
s4 hay soát M5.

---

### Task 1: Công tắc và bước điền — phục vụ E1, E3, E8 — independent: false

**Files:** Create `pipeline/lib/du-an-can.mjs`, `pipeline/tests/du-an-can.itest.mjs`; Modify `pipeline/resolve-properties.mjs:102-104,114-126`, `pipeline/CLAUDE.md`.

**Interfaces — Produces:**
- `CONG_TAC_DU_AN = "danh-ba:du-an-can"`.
- `docCongTacDuAn(q) → Promise<boolean>` — dòng `ops_audit` id lớn nhất của action ấy; dùng lại `docCongTac` của `danh-ba-nguoi.mjs`.
- `ghiCongTacDuAn(q, bat: boolean, lyDo: string) → Promise<void>` — `lyDo` rỗng → ném `Error("thieu --ly-do")`.
- `dienDuAnCan(q) → Promise<{tat: true} | {dien: number, doi: number, rut: number, xungDot: number}>` — một giao dịch; CTE: tin sống của căn
  → nút (`s06_offer_project.node_id`) → nút `project` gần nhất (đệ quy `parent_id`, sâu ≤ 16) → đếm nút phân biệt mỗi căn → áp luật ô.
- `resolve-properties.mjs`: sau dòng điền đường, `ghi(dongDuAnCan(kq))` với
  `dongDuAnCan({tat}) = "Stage A: dự án căn — công tắc tắt"` và `"Stage A: điền dự án N căn · đổi M · rút R · xung đột K"`; lỗi →
  `console.warn("JOB WARN [du-an-can] …")`, đi tiếp. `main()`: `--cong-tac-du-an bat|tat --ly-do «…»` ghi công tắc rồi thoát 0 (thiếu
  lý do → thoát 2).

- [ ] Ca đỏ trước (tên đúng evals): `DS2-AC-1/<a…o>` — mười lăm ô viết trước, công tắc bật, chạy `resolve-properties` thật bằng tiến trình con
  (không gọi hàm lẻ); mỗi ô đổi đúng một mục log; lượt hai 0 ô, 0 mục. Cặp chiều đỏ: bản sao luật bỏ dừng ở nút `project` gần nhất → ca (i)
  đỏ nêu «ghi nút gốc thay dự án con».
- [ ] `DS2-AC-3`: đúng một dòng «Stage A: điền dự án …», bốn số bằng câu đếm SQL độc lập trong test; cấy lỗi vào `s06_offer_project` (đổi view
  trên DB lượt) → `JOB WARN [du-an-can]`, dòng điền đường và dòng `STAGE_B_DONG_BANG` vẫn in.
- [ ] `DS2-AC-8`: chưa có công tắc → dòng tắt, 0 ô; bật → có ô; tắt lại → 0 ô thêm, giá trị giữ; thiếu `--ly-do` → thoát 2, 0 dòng `ops_audit`.
- [ ] Viết mã; itest `bash db/db-thu.sh oneinvest_suite_ds2 --chay-trong node --test --test-concurrency=1 pipeline/tests/du-an-can.itest.mjs`.
- [ ] Commit `feat(pipeline): DS2 căn nhận dự án từ tin sống, công tắc mặc định tắt (s06-du-an-len-tin-can)`.

### Task 2: Hoàn tác — phục vụ E2 — independent: false

**Files:** Modify `pipeline/lib/du-an-can.mjs`, `pipeline/resolve-properties.mjs` (`main()`); Test `pipeline/tests/du-an-can.itest.mjs`.

**Interfaces — Produces:** `hoanTacDuAn(q) → Promise<{buoc: number, dungTay: number}>` — lùi mọi mục `src='resolve-properties'`,
`field='project_node'` theo `at` giảm dần; mỗi bước chỉ khi giá trị hiện tại = `value` của mục (rồi đặt `prev`, thêm mục lùi); căn có giá trị
khác → dừng căn ấy, `dungTay++`. CLI `--hoan-tac-du-an` in `resolve-properties: lùi N bước dự án căn · dừng ở M căn sửa tay`.

- [ ] `DS2-AC-2`: hai lượt đổi ô (g) hai lần, một ô sửa tay sau lượt điền, rồi hoàn tác: mọi ô về giá trị trước lượt đầu, (h) và ô sửa tay giữ,
  số bước in = số mục log hợp lệ. Chiều đỏ: bản lùi chỉ một mục mỗi căn → ô (g) còn giá trị lượt một, ca đỏ nêu «chưa về trước lượt đầu».
- [ ] Commit `feat(pipeline): DS2 hoàn tác dự án căn (s06-du-an-len-tin-can)`.

### Task 3: Payload đồng bộ chở cột — phục vụ E6 — independent: false

**Files:** Test `pipeline/tests/du-an-can.itest.mjs` (không đổi mã sync).

- [ ] `DS2-AC-6`: trên DB của AC-1 sau lượt chạy, `syncOnce` thật (kiểu `tron` ép, cloud giả ghi câu): bảng `properties` chở `project_node`
  bằng giá trị DB từng căn đã điền; mọi `project_node` khác NULL có id trong `asset_nodes` của cùng gói; danh sách cột `properties` trong
  gói = `CLOUD_ALLOW.properties`; bộ soát tên nguồn 0 vi phạm. Chiều đỏ: cấy một `project_node` trỏ id không có trong `asset_nodes` → ca nêu id.
- [ ] Commit `test(pipeline): DS2 payload đồng bộ chở dự án căn (s06-du-an-len-tin-can)`.

### Task 4: Phép quét ranh giới — phục vụ E4 — independent: true

**Files:** Create `pipeline/scripts/du-an-can-ranh-gioi.mjs`.

**Interfaces — Produces:** CLI quét `git diff origin/main...HEAD` của các tệp mới/đổi: mọi câu `UPDATE|INSERT|DELETE|CREATE (VIEW|TABLE)`
phải thuộc tập cho phép {`UPDATE properties` với cột `project_node`, `enrichment_log`; `INSERT INTO ops_audit`}; `pipeline/sync-cloud.mjs`
không đổi. `--doi-chung`: dựng cây tạm (bản sao trong `.acceptance-runs/`) thêm một câu `INSERT INTO field_assertions` → thoát 1 nêu tệp và bảng.

- [ ] Hai chiều trên cùng nhánh: thật → thoát 0; `--doi-chung` → thoát 1, thông điệp ghim `field_assertions` và tên tệp.
- [ ] Commit `test(pipeline): DS2 quét ranh giới ghi (s06-du-an-len-tin-can)`.

### Task 5: Đo trên bản chép, khoá executor, hồ sơ áp — phục vụ E5, E7

**Files:** Create `pipeline/scripts/do-du-an-can.mjs`, `_acceptance/s06-du-an-len-tin-can/probes/dem-du-an-can.sql`, `_acceptance/s06-du-an-len-tin-can/ap.md`;
Modify `_acceptance/config.yaml`.

- [ ] `dem-du-an-can.sql`: câu đếm độc lập (viết từ luật §3.1, không gọi hàm của bộ): số căn đủ điều kiện, số xung đột, tỉ lệ tin S06 căn hộ
  sống có dự án.
- [ ] `do-du-an-can.mjs` trên bản chép M5 (soát M5): lượt công tắc tắt (mốc, `project_node` không đổi, băm năm cột `street`, `bedrooms`,
  `bathrooms`, `area_id`, `property_type`) → bật → hai lượt (lượt hai 0 ô) → băm năm cột bằng mốc → hoàn tác về 0 căn; in thời gian bước,
  số xung đột, số căn theo `catalog_tier`, so `dem-du-an-can.sql` (mốc 05/12 ≈ 10.497 − 77).
- [ ] Khoá `executors.script.ds2_can|ds2_ranh_gioi|ds2_kho|ds2_cloud` (bọc `db/db-thu.sh` như `dv7_db`); kiểm bằng `resolveConfigKey`.
- [ ] `ap.md` năm phần: lệnh áp (đọc chỉ-đọc cột cloud trước; `--cong-tac-du-an bat` — lời riêng của Mạnh) · số chạy thử (E5) · sao lưu trước
  (`pg_dump -t properties`) · cách lùi (tắt công tắc, `--hoan-tac-du-an`, một lượt đồng bộ) · lệnh kiểm sau (E7: đếm hai phía).
- [ ] `bash scripts/pre-merge-check.sh . --base origin/main`; commit `docs(acceptance): DS2 đo bản chép, khoá executor, hồ sơ áp (s06-du-an-len-tin-can)`.

## Lựa chọn load-bearing của kế hoạch

- Nhận biết «ô do bộ này ghi» bằng mục log cuối của `project_node`, không bằng giá trị — để ô do nguồn khác ghi sau này không bị bộ này rút.
- AC-6 chạy `syncOnce` kiểu `tron` ép: lượt tăng dần của HT10 chỉ chở phần đổi so sổ, không phải trọn gói nên không đo được quan hệ
  «mọi `project_node` có nút trong gói».
