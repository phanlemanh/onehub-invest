# PB41 đường tìm dự án cho Inventory — kế hoạch thi công (data-api-du-an-cho-inventory)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Một đối tác nạp trọn danh sách dự án một lần, sau đó chỉ gọi phần đổi mà bản sao vẫn khớp danh bạ; mã đã giao ra luôn tra được.

**Architecture:** Máy thu giữ sổ `danh_ba_so_du_an`; hàm thuần `tinhSoDuAn` so sổ cũ với danh bạ hiện tại và đóng giờ cho dòng đổi. View
`registry_projects` lên cloud thành bảng qua `sync-cloud`. `/v1/projects` đọc bảng ấy, chỉ nối hồ sơ công khai cho sáu trường giá và quỹ căn.

**Tech Stack:** Node 24 (.mjs, `node --test`), PostgreSQL + PostGIS, Hono + TypeScript strict, `pg`.

**Spec:** `docs/superpowers/specs/2026-12-21-data-api-du-an-cho-inventory-design.md` · hợp đồng và phép đo: `_acceptance/data-api-du-an-cho-inventory/{contract.md,evals.yaml}`

## Global Constraints

- Migration số **180** (giám sát cấp 21/12), một tệp cho cả bảng lẫn view. 177, 178, 179 thuộc hàng khác; 180 không đọc vật nào của chúng, nên áp trước hay sau đều được và dựng DB trống phải xanh cả khi ba số ấy chưa gộp. Chỉ viết sau khi Mạnh duyệt kế hoạch này. Không sửa migration đã commit.
- Không chạm Supabase, Vercel; không deploy, không `/sync-public`, không cấp khoá. Tệp DDL và quyền cloud chỉ viết, không áp.
- Mac mini chỉ chạy: `node --check`, typecheck, test thuần không DB. Mọi test chạm DB chạy trên M5 bằng `db/db-thu.sh … --chay`, sau khi giám sát xếp khe.
- Không ghi tên nguồn thật vào mã, test, tài liệu, commit; test lấy tên nguồn từ `docSourceNameEntries`. Thông điệp lỗi nêu bảng.cột và số đếm, không nêu giá trị.
- `modificationTimestamp` là UTC ISO 8601 có mili giây (`2026-12-21T14:17:41.123Z`); `updatedSince` là **sau** mốc, không bằng.
- Sáu trường không tính vào giờ đổi: `builderPriceMinVnd, builderPriceMaxVnd, builderPriceAsOf, inventoryTotal, inventoryAvailable, inventoryAsOf`.
- Phanh: hơn **20** dự án rời `active` trong một lượt, hay 0 nút dự án → không ghi, thoát khác 0, in số.
- Bước làm tươi: ngưỡng **21600** giây; hỏng chỉ in `JOB WARN [cloud-sync] bước lam-tuoi-so-du-an`; không plist mới.
- Phép đo mới nào cũng có cặp hai chiều trên cùng fixture, chiều đỏ có thông điệp ghim như `expected` của eval.
- Phiên bản API: **0.3.0**. Tên cột view `registry_projects` đúng thứ tự: `project_node_id, name, slug, alternate_names, iso_region, city, building_count, subzone_count, unit_count, investor, legal_status, project_scale, development_status, sales_status, catalog_tier, status, merged_into, modified_at`.

## Review Focus

1. **Bảng `registry_projects` đã có trên cloud nhưng chưa có dòng** (triển khai mã trước lượt sync đầu): phải 503 `DIRECTORY_UNAVAILABLE`, không trả danh sách rỗng khiến đối tác tưởng mọi dự án đã mất. → Task 5.
2. **`updatedSince=…+07:00` không mã hoá dấu cộng** (URL đổi `+` thành dấu cách): 400 với lời dặn dùng `Z` hoặc `%2B`; bản mã hoá đúng cho cùng kết quả với `Z`. → Task 5.
3. **Đổi tên chỉ khác hoa thường hay dấu, hoặc hai bí danh chỉ khác dấu**: không sinh tên khác vô nghĩa, không lặp. → Task 1.
4. **Hai lượt làm tươi cùng lúc** (launchd và lượt tay): lượt sau bỏ qua một dòng, không ghi hai giờ. → Task 2.
5. **Mốc ở tương lai** (đồng hồ đối tác nhanh): 200, danh sách rỗng, `meta.asOf` vẫn là giờ thật của sổ để đối tác tự về đúng. → Task 5.

## Thứ tự và chỗ nối

```
1 hàm thuần ─► 2 bảng + làm tươi ─► 3 lên cloud ─► 4 tác vụ
        │               └─────────► 5 API ─► 6 bản sao ─► 9 tờ áp
        └► 7 tài liệu (sau 5)      └► 8 bản mẫu
```

Mọi task `independent: false`: chúng dùng chung hợp đồng khoá và sổ, làm tuần tự trên một nhánh.

`_acceptance/data-api-du-an-cho-inventory/rang/chay.sh <chế độ>` là cửa chạy của mọi eval; mỗi task thêm nhánh `case` của mình. Chế độ
không DB: `vong-doi`, `gio-doi`, `ten-khac`, `tai-lieu`, `tac-vu`. Chế độ có DB bọc `bash db/db-thu.sh oneinvest_suite_pb41<chữ> --chay …`,
mỗi chế độ một tên DB riêng để hai chế độ chạy song song được trên M5. Chế độ lạ → thoát 2.

---

### Task 1: Hợp đồng trường và hàm tính sổ — phục vụ E1, E2, E3 · independent: false

**Files:**
- Modify: `data-api/src/contract/project.ts` (thêm 7 khoá, sửa chú thích «Cố ý KHÔNG có: bí danh»), `pipeline/mappings.yaml` (`api_extensions.project`)
- Create: `pipeline/lam-tuoi-so-du-an.mjs`, `pipeline/lam-tuoi-so-du-an.test.mjs`, `_acceptance/data-api-du-an-cho-inventory/rang/chay.sh`
- Modify: `pipeline/package.json` (`scripts.test`), `pipeline/test-nua.json` (thêm tệp test vào nửa nhẹ hơn; `scripts/chia-nua.test.mjs` canh)

**Interfaces — Produces:**
```js
/** Một dòng sổ: đúng 18 cột của view (snake_case; modified_at: Date), cộng ten_cu: string[]. */
export const NHOM_TRUONG = { tinh: { subdivisionName: "name", slug: "slug", /* … 16 khoá API → cột */ }, khongTinh: [/* sáu trường */], ngoai: ["projectId", "modificationTimestamp"] };
export const TRAN_ROI = 20;
/**
 * soCu: dòng sổ; nut: {id,node_type,parent_id,name,slug,aliases,area_ids,catalog_tier,nghi,ve_nut}[] (MỌI nút);
 * hoSo: Map<id,{ward_area_id,subzone_count,investor,legal_status,project_scale,development_status,sales_status}>;
 * toa: Map<id,{building_count,unit_count,iso:string[]}>; khu: Map<area_id,{name,region_type,iso:string|null}>;
 * tenNguon: entries của docSourceNameEntries; maNguon: Set<string> (chuẩn hoá upper+trim, đã bỏ «du_an/»); themMa: number[]
 */
export function tinhSoDuAn({ soCu, nut, hoSo, toa, khu, tenNguon, maNguon, themMa = [], choPhepRoi = null, luc })
  // → { dong: DongSo[], doi: number[], roi: number, phanh: null | "phanh: <n>" | "phanh: 0 nút dự án" }
export const gapChu;  // cùng phép với gapChu của data-api/src/routes/properties.ts (NFD, bỏ dấu, đ→d, thường, bỏ khoảng trắng)
```

Bảy khoá mới, chèn sau `slug`/`city`/`buildingCount` cho gần nghĩa: `alternateNames` (extension, `string[]`), `stateOrProvince` (DD `StateOrProvince`,
mã ISO 3166-2), `unitCount` (extension, integer), `catalogTier` (extension: `xac_minh` | `mot_loi_khai`), `status` (extension: `active` |
`merged` | `retired`), `mergedInto` (extension, integer|null), `modificationTimestamp` (DD `ModificationTimestamp`). Năm extension khai đủ sáu
điều kiện ở `mappings.yaml` theo khuôn `slug`. `KhoaHopDong` chưa có kiểu mảng thì mở rộng `type` thêm `"string[]"` và cho `schemaTu` sinh `{type:"array",items:{type:"string"}}`.

Luật tính, theo thứ tự:
- **Vào sổ:** nút `project` chưa nghỉ có hồ sơ hoặc có toà, hoặc mã trong `themMa`. Mã `themMa` không còn nút nào → ném lỗi nêu số mã, không ghi.
- **Đầu nhận:** từ nút không còn là dự án sống, đi theo `ve_nut` nếu có, không thì `parent_id`, tới khi gặp nút `project` sống. Có trong sổ (cũ hoặc vừa vào) → `merged`; gặp lại nút đã đi, hết đường, hay đầu nhận ngoài sổ → `retired`.
- **Dòng `merged`, `retired`:** giữ nguyên các trường khác ở giá trị cuối, chỉ `status`, `merged_into` đổi.
- **Tỉnh:** tập ISO của toà; rỗng thì tập ISO của khu. Đúng một giá trị thì lấy, khác thì null. **Phường:** như `tapDuAn` hôm nay (phường hồ sơ, không thì khu `submarket` duy nhất).
- **Tên khác:** bí danh + `ten_cu`, bỏ cái trùng (sau `gapChu`) với tên chính, tên khu, tên hay bí danh dự án khác, mang tên nguồn, trùng mã nguồn; khử trùng theo `gapChu`; xếp theo chữ. Tên cũ chỉ ghi khi `gapChu` khác tên mới.
- **Giờ:** dòng mới hay dòng có một trường `tinh` khác → `max(luc, giờ lớn nhất của sổ cũ + 1 ms)`, một giá trị cho cả lượt.

- [ ] **Bước 1: test vòng đời, thấy đỏ.** Bảng viết trước `{ca, nut, cho: [status, merged_into]}`: `a-het-tin` active·null, `b-thanh-phan-khu` merged·X, `c-nghi-co-dau-nhan` merged·X, `d-nghi` retired·null, `e-mat-nut` retired·null, `f-dau-nhan-chua-cong-bo` retired·null, `g-gop-tiep` A→C và B→C, `h-song-lai` active·null, `i-chuoi-vong` retired·null. Mỗi ca ba assert (`status`, `merged_into`, dòng còn). Phanh: 21 → `phanh === "phanh: 21"` và `dong` là sổ cũ; 20 → ghi; `choPhepRoi: 21` → ghi; `choPhepRoi: 20` với 21 → phanh; `nut: []` → `"phanh: 0 nút dự án"`.
- [ ] **Bước 2: test giờ đổi.** Đọc `PROJECT_KEYS` từ `../data-api/src/contract/project.ts` (Node 24 bỏ kiểu sẵn). Khoá không thuộc nhóm nào của `NHOM_TRUONG` → `khoá chưa xếp nhóm: <khoá>`. Lặp mọi khoá `tinh`: đổi nguồn của trường ấy → `doi` đúng `[A]`, dòng B giữ giờ. Đổi `themMa` rỗng, sáu trường giá không có trong đầu vào → `doi` rỗng. `luc` lùi 1 giờ → giờ mới > giờ cũ lớn nhất.
- [ ] **Bước 3: test tên khác** (E3) cộng Review Focus 3: đổi «Sunrise City» → «SUNRISE CITY» không thêm tên cũ; hai bí danh «Đảo Sen», «dao sen» còn một.
- [ ] **Bước 4: viết hàm** cho xanh; hàm nhận tuỳ chọn thử `_pha: "vang-la-retired" | "khong-loc-khu"` để dựng hai chiều đỏ của E1, E3.
- [ ] **Bước 5: kiểm.** `bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh vong-doi` · `… gio-doi` · `… ten-khac` · `cd pipeline && node --test scripts/chia-nua.test.mjs` · `cd data-api && npm run typecheck` → thoát 0.
- [ ] **Bước 6: commit** `feat(pipeline): PB41 hàm tính sổ dự án và khoá hợp đồng`.

Tới hết Task 4, `/v1/projects` trả bảy khoá mới là null; không triển khai giữa chừng.

### Task 2: Bảng sổ, view, bước làm tươi — phục vụ E4, E5 · independent: false

**Files:**
- Create: `db/migrations/180_so_du_an_cong_khai.sql`, `db/migrations/lui/lui-180.sql`, `pipeline/tests/so-du-an.itest.mjs`, `pipeline/scripts/dem-so-du-an.mjs`
- Modify: `pipeline/lam-tuoi-so-du-an.mjs`, `rang/chay.sh` (`so-du-an-db`, `so-du-an-that`)

**Interfaces:**
- Consumes: `tinhSoDuAn`.
- Produces:
```sql
danh_ba_so_du_an        -- 18 cột của view + ten_cu text[] NOT NULL DEFAULT '{}' + lan_dau timestamptz; PK project_node_id
                        -- CHECK status IN ('active','merged','retired'); CHECK ((status='merged') = (merged_into IS NOT NULL)); modified_at timestamptz(3)
danh_ba_so_du_an_phien  -- một dòng: lam_luc timestamptz, so_dong int, so_doi int
VIEW registry_projects  -- đúng 18 cột
```
```js
export async function lamTuoiSoDuAn({ client, neuCuGiay, themMa, choPhepRoi, log })
  // → { ket: "chua-ap"|"con-non"|"dang-chay"|"phanh"|"da-lam-tuoi", soDong?, soDoi?, giay? }
// CLI: node pipeline/lam-tuoi-so-du-an.mjs --neu-cu <giây> [--them-ma <tệp> …] [--cho-phep-roi <số>]
```

Khuôn CLI, một dòng mỗi kết cục và mã thoát theo `pipeline/lam-tuoi-ban-chieu.mjs`; `phanh` thoát 1. `pg` nạp trong `main()` qua `createRequire` của
`app/package.json`: job data-api của CI không cài phụ thuộc của `pipeline/` mà test Task 5, 6 import tệp này. Tệp `--them-ma`: mảng JSON các
số nguyên. Một giao dịch REPEATABLE READ, khoá `pg_try_advisory_xact_lock(hashtext('lam_tuoi_so_du_an'))`. Căn đếm từ `units` có `status='active'` nối
`registry_buildings` (không đọc `registry_units`: bản chiếu ấy chậm tới 20 giờ). ISO của khu: thị trường cha → `areas.admin_code` → `iso_regions`.
Chỉ `INSERT … ON CONFLICT DO UPDATE` dòng trong `doi`; không có câu `DELETE`.

- [ ] **Bước 1: viết itest** theo E4: bốn dự án (hồ sơ · toà · toà dưới phân khu · không gì) → đúng ba dòng `active`; `--them-ma` thêm đúng một; giá trị so với SQL độc lập viết trong test; hai tỉnh → `iso_region` null; lượt hai `soDoi === 0` và `modified_at` không đổi; cột view đúng danh sách; áp migration hai lần; tắt một căn → `doi` đúng một, chỉ `unit_count` khác. Review Focus 4: phiên khác giữ khoá → `ket === "dang-chay"`, sổ không đổi.
- [ ] **Bước 2: viết migration, tệp lùi, bước làm tươi.** Header migration theo mẫu 164: mục đích, tra RESO, cách lùi.
- [ ] **Bước 3: `dem-so-du-an.mjs`** theo E5: số đếm độc lập không gọi `tinhSoDuAn`; in `active <a> = độc lập <b>`, thiếu tỉnh, tổng căn hai phía, số tên khác giữ, số giây; lệch → thoát 1.
- [ ] **Bước 4 (Mac mini):** `node --check` ba tệp `.mjs`. **(M5):** `… rang/chay.sh so-du-an-db` · `… rang/chay.sh so-du-an-that` → thoát 0; lần đầu cho thấy bản chưa có migration đỏ `chua-ap`.
- [ ] **Bước 5: commit** `feat(db): PB41 sổ dự án công khai và bước làm tươi`.

### Task 3: Đưa sổ lên cloud — phục vụ E6, E7 · independent: false

**Files:**
- Modify: `pipeline/sync-cloud.mjs`, `pipeline/sync-cloud-danh-ba.test.mjs`, `scripts/suite-neu-doi.mjs` (khai tệp DDL mới), `scripts/quet-ten-nguon-html.mjs` nếu danh sách bảng của nó đòi
- Create: `docs/ops/cloud-schema-catchup-2026-12-21-so-du-an.sql`, `docs/ops/cloud-grant-2026-12-21-so-du-an-sync-swap.sql`, `pipeline/tests/so-du-an-ddl.itest.mjs`

**Interfaces — Produces (export của `sync-cloud.mjs`):**
```js
FILL: "registry_projects" ngay sau "project_public_profiles";  BANG_TUY_CHON: → tệp DDL trên
export const COT_SO_DU_AN;                         // 18 cột
export async function trangThaiSoDuAn(local);      // { kieu: "vang"|"chua-lam-tuoi"|"rong"|"tuoi", tuoiGiay }
export async function soatSoDuAn(local, fill = FILL);  // PhaseError("ban-chieu", "registry_projects.<cột>: <n> dòng …")
```

Hằng riêng, không nới `COT_BAN_CHIEU`: test DN4 đã ký đòi hằng ấy phủ đúng năm bảng. Soát cột lạ, và mã nguồn sống ở `name` cùng từng phần tử
`alternate_names`. **Không soát `slug`:** 6 slug dự án trùng chữ với mã của một nguồn (đo 21/12) vì cùng sinh từ tên, và slug đã công khai từ
DN4; soát thì mọi lượt sync dừng. Sổ cũ hơn `TUOI_CANH_BAO_GIAY` → thêm một dòng cảnh báo.

- [ ] **Bước 1: test sync** theo E6: `da-lam-tuoi` (cột gửi bằng `COT_SO_DU_AN`, đủ dòng), `cloud-thieu-bang`, `may-thu-chua-ap`, `so-rong` (mỗi ca đúng một dòng bắt đầu `bỏ qua registry_projects`, bảng khác vẫn tráo), `ten-nguon` ở `name` và ở phần tử mảng, `ma-nguon` (thông điệp nêu cột, không chứa giá trị). Đối chứng: `slug` trùng mã → vẫn qua.
- [ ] **Bước 2: itest DDL** theo E7, khuôn `danh-ba-len-cloud-ddl.itest.mjs`; chiều đỏ bỏ `unit_count` khỏi bản sao → `cot-khop: thiếu unit_count`.
- [ ] **Bước 3: viết mã và hai tệp SQL.** DDL: `CREATE TABLE IF NOT EXISTS`, PK `project_node_id`, không khoá ngoại, `REVOKE ALL … FROM anon, authenticated`; quyền `SELECT, INSERT, DELETE` cho `sync_swap` trong khối `DO` như mẫu DN4.
- [ ] **Bước 4 (M5):** `… rang/chay.sh sync` · `… rang/chay.sh ddl-cloud` · `node --test pipeline/sync-cloud-trang-du-an.test.mjs` trong DB lượt → thoát 0. **(Mac mini):** `node --test scripts/suite-neu-doi.test.mjs`.
- [ ] **Bước 5: commit** `feat(pipeline): PB41 registry_projects lên cloud`.

### Task 4: Nối vào tác vụ đồng bộ — phục vụ E8 · independent: false

**Files:**
- Modify: `scripts/cloud-sync.sh` (ngay sau dòng `lam-tuoi-ban-chieu`), `pipeline/lam-tuoi-so-du-an.test.mjs`, `scripts/cloud-sync-nhip.test.mjs`, `scripts/cloud-sync-do.test.mjs`, `scripts/job-exit.test.mjs`

Dòng thêm, nguyên văn:
```bash
node "$ROOT/pipeline/lam-tuoi-so-du-an.mjs" --neu-cu "${CLOUD_SYNC_SO_DU_AN_TUOI_GIAY:-21600}" || echo "JOB WARN [cloud-sync] bước lam-tuoi-so-du-an mã $?" >&2
```

- [ ] **Bước 1: ca `tac-vu`** theo E8 (khuôn cây tạm + `node` giả của `lam-tuoi-ban-chieu.test.mjs`), chạy trước khi sửa script → đỏ.
- [ ] **Bước 2: thêm dòng;** ba test nhịp có sẵn thêm nhãn `lam-tuoi-so-du-an` vào danh sách bước, không nới phép so nào.
- [ ] **Bước 3:** `… rang/chay.sh tac-vu` · `node --test scripts/cloud-sync-nhip.test.mjs scripts/cloud-sync-do.test.mjs scripts/job-exit.test.mjs` → thoát 0.
- [ ] **Bước 4: commit** `ops(pipeline): PB41 làm tươi sổ dự án trong cloud-sync`.

### Task 5: `/v1/projects` đọc từ sổ — phục vụ E9, E11 · independent: false

**Files:**
- Modify: `data-api/src/routes/projects.ts`, `data-api/src/contract/ban-chieu.ts` (`BANG_PROJECTS` = `registry_projects, registry_code_hashes, asset_nodes, project_public_profiles`: đúng bốn bảng route còn đọc), `data-api/test/ban-chieu-db.ts`, `data-api/test/projects.test.ts`

**Interfaces:**
- Consumes: `lamTuoiSoDuAn`, `NHOM_TRUONG`, view `registry_projects`.
- Produces: `GET /v1/projects?q&stateOrProvince&updatedSince&limit&offset` → `{data, meta:{total,limit,offset,asOf}}`; `GET /v1/projects/:id` → `{data}` | 404 `MERGED` (`error.mergedInto`) | 404 `RETIRED` | 404 `NOT_FOUND`. Trong `ban-chieu-db.ts`: `congBoSoDuAn(schema: string): Promise<void>` = chạy `lamTuoiSoDuAn` thật trên lược đồ gốc rồi tráo bảng `registry_projects` của lược đồ thử trong một giao dịch.

Tập đọc: **một** câu lệnh lấy mọi dòng sổ (mọi trạng thái), `max(modified_at)`, sáu trường hồ sơ và bí danh của nút; một mục đệm 10 phút
giữ cả ba. Không có `updatedSince`: dòng `active`, xếp như hôm nay (tên theo `vi`, rồi mã). Có: dòng giờ > mốc, mọi trạng thái, xếp giờ rồi mã; `q` và
`stateOrProvince` ghép được. Khuôn tỉnh `^VN-[A-Z0-9]{2,3}$`, không cắt khoảng trắng (E9: `'VN-HN '` → 400). Khuôn mốc: ISO
8601 có giờ và có `Z` hoặc `±hh:mm`, và `Date.parse` ra số. `/:id` giữ thứ tự hôm nay: tìm mã trong sổ trước, rồi mới soát mã nguồn. Bảng rỗng coi như thiếu bảng.

- [ ] **Bước 1: sửa `projects.test.ts`.** Bộ DN4 cấy thẳng vào bản chép; nay cấy vào lược đồ gốc của DB lượt rồi gọi `congBoSoDuAn`. Giữ mọi phép so của DN4, trừ đúng hai chỗ Mạnh đã đổi ở Cổng Phạm vi: `aliases` thô vẫn cấm nhưng `alternateNames` được phép; `buildingCount` so với `/v1/properties` sau một lần công bố. Ghi hai chỗ ấy vào sổ (`revisit`) để thẻ Cổng Bằng chứng trình.
- [ ] **Bước 2: ca mới** theo E9, E11, cộng: `so-rong` → 503 (Review Focus 1); `updatedSince=2026-12-21T10:00:00+07:00` thô → 400, thông điệp có `%2B`, bản mã hoá cho cùng `data` với `03:00:00Z` (Review Focus 2); mốc năm 2099 → 200, `data: []`, `meta.asOf` bằng giờ lớn nhất của sổ (Review Focus 5).
- [ ] **Bước 3: viết route.**
- [ ] **Bước 4:** `cd data-api && npm run typecheck`; **(M5)** `… rang/chay.sh api` và `test/properties-ban-chieu.test.ts`, `test/bang-duong-lop.test.ts`, `test/khoa-khach.test.ts`, `test/v1-me.test.ts` → thoát 0.
- [ ] **Bước 5: commit** `feat(data-api): PB41 /v1/projects đọc sổ dự án, lọc tỉnh và phần đổi`.

### Task 6: Diễn lại một bên gọi — phục vụ E10 · independent: false

**Files:** Create `data-api/test/projects-phan-doi.test.ts`; Modify `rang/chay.sh` (`ban-sao`).

**Interfaces — Consumes:** `congBoSoDuAn`, `app.request`, `xoaBoNhoProperty`.

Bên gọi giả là lớp `BanSao { moc: string|null; dong: Map<number, Json>; docTron(); layDoi(limit) }`, chỉ dùng API. Sau mỗi lượt so `dong` với lần đọc trọn
mới (`updatedSince=1970-01-01T00:00:00Z`), bỏ sáu trường giá.

- [ ] **Bước 1: ca `tam-luot`** đúng tám lượt và thứ tự của E10; ca `dem-nong`, `trao-giua-trang`, `goi-hai-lan`, `khong-doi`, `limit-1`, `moc-sai` (`hôm qua`, `2026-12-21`, `2026-12-21T10:00:00`).
- [ ] **Bước 2: chiều đỏ `dong-ho-rieng`:** `BanSao` lấy mốc bằng đồng hồ của nó, công bố trễ hơn giờ đóng dấu → bản sao lệch; test đòi lệch và ghim `mốc đồng hồ riêng sót`.
- [ ] **Bước 3 (M5):** `… rang/chay.sh ban-sao` → thoát 0; sửa route nếu một ca đỏ.
- [ ] **Bước 4: commit** `test(data-api): PB41 bản sao của bên gọi khớp sau tám lượt công bố`.

### Task 7: Tài liệu, điều khoản, phiên bản 0.3.0 — phục vụ E12 · independent: false

**Files:**
- Modify: `data-api/src/contract/openapi.ts`, `data-api/src/docs/tham-chieu.ts`, `data-api/README.md`, `data-api/CLAUDE.md`, `data-api/test/openapi-tai-lieu.test.ts`, `data-api/test/docs-tham-chieu.test.ts`

- [ ] **Bước 1: test.** Mốc của PB27 đổi có chủ ý: tham số `/v1/projects` = `q, stateOrProvince, updatedSince, limit, offset` (tổng ô 21 → 23). Schema `ProjectListMeta` có `asOf`. Ba điều phải có trong mô tả, mỗi điều một ca bỏ-thì-đỏ: `moc-tu-asof`, `asof-doi-doc-lai`, `gio-khong-tinh-gia`. Trang Điều khoản: đoạn «Danh bạ dự án.» bằng khối giữa hai dấu `DIEU-KHOAN-DU-AN` của design doc; năm đoạn cũ so như PB30, bỏ riêng đoạn mới khỏi phép so.
- [ ] **Bước 2: viết.** Mã lỗi `RETIRED` 404: «Dự án đã ngừng trong danh bạ và không có dự án nhận.» · «Đánh dấu ngừng ở bản sao của bạn, đừng xoá căn, tin đã gắn.» Sửa nghĩa `MERGED` cho cả dự án. Đoạn điều khoản chép nguyên văn, đứng sau «Phạm vi dùng.».
- [ ] **Bước 3: hai commit, đúng thứ tự** vì test nhật ký đòi `commit` là commit đặt phiên bản: (a) `feat(data-api): PB41 phiên bản 0.3.0` đổi `API_VERSION`; (b) `docs(data-api): PB41 nhật ký 0.3.0` (nêu cả hai thay đổi của chặng A chưa ghi nhật ký: đường `/v1/projects`, tiền tố mã nhà mới) thêm mục `{version:"0.3.0", ngay, commit}` với sha đủ 40 ký tự của (a) và ngày giờ Việt Nam. Sau (b) không rebase, không squash: đổi sha là test đỏ.
- [ ] **Bước 4:** `… rang/chay.sh tai-lieu` · `npm run typecheck` → thoát 0.

### Task 8: Bản mẫu — phục vụ E13 · independent: false

**Files:** Modify `data-api/db/schema.sql`, `data-api/seed.sql`, `data-api/scripts/ban-mau-ky-vong.json`, `data-api/test/ban-mau.test.ts`, `scripts/data-api-ten-nguon.test.mjs` (mốc thêm `BASE TABLE registry_projects`).

Ở lược đồ mẫu `registry_projects` là **bảng** (không có bước làm tươi). Seed chèn ba dòng bịa, giờ cố định: `900001` active với `alternate_names`
`{Khu mẫu Hoàn Kiếm}`, `VN-HN`, 1 toà, 1 căn; `900002` merged vào `900001`; `900003` retired. Chèn lại không nhân đôi.

- [ ] **Bước 1: ca `PB41-ban-mau`** theo E13 trong `ban-mau.test.ts`, thấy đỏ.
- [ ] **Bước 2: sửa lược đồ, seed;** sinh lại tệp kỳ vọng bằng `node data-api/scripts/dung-db-ban-mau.mjs --sinh-ky-vong` trên DB mẫu của lượt, không sửa tay.
- [ ] **Bước 3 (M5):** `… rang/chay.sh ban-mau` · `node --test scripts/data-api-ten-nguon.test.mjs` trong DB lượt → thoát 0.
- [ ] **Bước 4: commit** `feat(data-api): PB41 dữ liệu mẫu ba trạng thái dự án`.

### Task 9: Lệnh kiểm sau và tờ áp — phục vụ E14, E15 · independent: false

**Files:** Modify `pipeline/scripts/do-danh-ba-cloud.mjs`, `pipeline/scripts/do-danh-ba-cloud.test.mjs`; Create `_acceptance/data-api-du-an-cho-inventory/ap.md`.

**Interfaces — Produces:** thêm hai cờ cho lệnh đo có sẵn, hành vi cũ giữ nguyên. Chụp mã dùng `chang-a/chup-ma.mjs` đã có:
```
--so-du-an                 so số active và số dòng phần đổi (updatedSince=1970…) của API với sổ trên DATABASE_URL
--ma-da-giao <tệp> …       tra từng mã; đếm mã trả NOT_FOUND
```
Dòng in: `du-an active <api> · sổ <db>`, `phan-doi <api> · sổ <db>`, `ma-mat <n>`.

- [ ] **Bước 1: test** bốn ca của E15 với data-api thật trên DB thử; lệch → thoát 1, 503 → `DIRECTORY_UNAVAILABLE`.
- [ ] **Bước 2: viết cờ.**
- [ ] **Bước 3: `ap.md`** theo khuôn tờ áp DN8: bảng lời nào phủ bước nào, rồi B1–B4 mỗi bước năm thứ; số chạy thử lấy từ E5 trên M5. Phải nêu:
  - Hai lần chụp mã (`chang-a/chup-ma.mjs`): ngay sau A2, và ngay trước lần làm tươi đầu; B1 nhận cả hai qua `--them-ma`.
  - **B2 kéo theo B3:** bảng vừa có trên cloud thì lượt `cloud-sync` kế tự chép, nên lời của Mạnh cho B2 phải gồm B3.
  - B4 đẩy riêng phần data-api như A2 (`chang-a/CAC-BUOC.md`), không chạy trọn `/sync-public`; bản mẫu cần thêm bảng `registry_projects` và ba dòng mẫu.
  - Bảng trên cloud có đủ dòng trước, mã sau; ngược thứ tự thì `/v1/projects` trả 503.
- [ ] **Bước 4 (M5):** `… rang/chay.sh lenh-kiem-sau` → thoát 0.
- [ ] **Bước 5: commit** `docs(acceptance): PB41 tờ áp và lệnh kiểm sau`.

---

## Sau Task 9

1. Cập nhật ROADMAP §2 as-built; vẽ lại `PRODUCT-MAP.md`, `LO-TRINH.html`; `bash scripts/pre-merge-check.sh --base origin/main`.
2. Xin giám sát khe M5 cho đường nền hạ tầng (chưa đo) và lượt chấm trọn; mọi lệnh dài khởi tách khỏi phiên.
3. Chấm, rồi trình Cổng Bằng chứng. Không mở bước B nào trước chữ ký.
