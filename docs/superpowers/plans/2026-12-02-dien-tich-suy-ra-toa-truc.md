# GC2 dien-tich-suy-ra-toa-truc Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tin căn hộ S03 thiếu m² mà gắn được trục/toà/phân khu nhận phát biểu `living_area` dạng dải (p10–p90 của ≥ 5 tin có số cùng chỗ × PN), không đổi diện tích, giá/m², thước giá; có thử ngược và thẻ đối chiếu danh mục.

**Architecture:** Migration 154 thêm `field_assertions.value_low` + trigger. Một tệp SQL `pipeline/sql/430_dien_tich_suy_ra.sql` dựng tập dải mong muốn (CTE trên `offer_unit`, `offer_building`, `sale_offers`); `pipeline/lib/dien-tich-suy-ra.mjs` so với phát biểu sống `dtsr-*`, rút/chèn trong một giao dịch, đối chiếu danh mục, thử ngược. Lệnh tay `pipeline/scripts/dien-tich-suy-ra.mjs`; bước `buocDienTichSuyRa` trong `transform-zalo.mjs` sau `buocGhepCan`.

**Tech Stack:** PostgreSQL 16 (`percentile_cont`), Node ESM, `pg`, `node --test`, `db/db-thu.sh --chay-trong`, bash.

**Spec:** `docs/superpowers/specs/2026-12-02-dien-tich-suy-ra-toa-truc-design.md` · `_acceptance/dien-tich-suy-ra-toa-truc/contract.md` (approved 02/12) · `evals.yaml` E1–E9.

## Global Constraints

- Migration số **154** duy nhất (GS cấp): `db/migrations/154_dien_tich_suy_ra_dai.sql`; lùi `_acceptance/dien-tich-suy-ra-toa-truc/lui/lui-154.sql` (khuôn của `ghep-tin-vao-truc-can/lui/`). Idempotent.
- Phát biểu: `resource_name='Property'`, `subject_key='S03:'||post_id` (mọi post của tin), `field='living_area'`, `evidence_tier='inferred'`, `method='e1_rule'`, `method_version='dien-tich-suy-ra@154'`, `rule_id ∈ {dtsr-truc, dtsr-toa, dtsr-phan-khu}`, `value` = p90, `value_low` = p10, làm tròn 0,1; evidence `{muc, nhom, pn, wc, n, p10, p90, living_area_source:"Estimated", co_so:"tin-rao", offer_id}`.
- Mẫu mức X = mọi tin S03 sống, căn hộ, `area_m2 > 0` thuộc X (kể cả gắn sâu hơn), cùng `bedrooms`, cùng `bathrooms` khi tin suy có WC; gộp bán + thuê; `n_min = 5`; mức sâu nhất đủ mẫu.
- Không sửa `resolve_offer_fields`, thước 420–425, `sync-cloud`. Không ghi DB máy thu thật trong test; suite chạm DB chỉ chạy trên M5 hoặc dưới khoá s4.
- `retract_reason` đúng ba chuỗi: `dtsr: dải đổi`, `dtsr: tin có số`, `dtsr: hết nhóm`.
- Thẻ: `review_queue(item_type='data_quality', item_id='dtsr-danh-muc:<building_key>:<pn>')`, chỉ khi ≥ 3 căn danh bạ (phát biểu `Unit` `living_area` sống, căn của toà qua `units.building_key`, cùng `bedrooms`) và trung vị ngoài dải.
- Ngưỡng thử ngược 80 % theo loại và theo mức có ≥ 30 tin thử.

## Review Focus

- So `value_low ≤ value` phải theo số (95 với 105 nhận) — E5.
- Tin nhiều post: mỗi post một phát biểu, rút đủ mọi post khi dải đổi (đếm ≤ 1 sống mỗi post) — E4.
- Bộ phân xử không kéo dải vào `area_m2` khi chạy lại (E3 chạy `resolve_offer_fields`).
- Nhóm mẫu đổi thứ tự số tròn (55 vs 55.0) không sinh dòng rút/chèn giả ở lượt lặp — E4 «lượt hai 0/0».
- Lỗi bước trong lượt nạp không rơi phát biểu cũ — E8.

---

### Task 1: Migration 154 và tệp lùi (E5) — independent: false

**Files:** Create `db/migrations/154_dien_tich_suy_ra_dai.sql`, `_acceptance/dien-tich-suy-ra-toa-truc/lui/lui-154.sql`, `pipeline/tests/dien-tich-suy-ra.itest.mjs` (khung + ca `GC2-AC-5/*`).

- [ ] Test viết trước (ca `GC2-AC-5/*`): cột có; bảy lời chèn sai (bedrooms, fact, e2_llm, «abc», 70>60, 100>64, và một ca thiếu `value` số) bị từ chối với thông điệp ghim chứa «value_low»; 95/105 và 9.5/12.0 được nhận; áp 154 lần hai không lỗi; áp lùi rồi cột vắng.
- [ ] Viết 154: `ALTER TABLE field_assertions ADD COLUMN IF NOT EXISTS value_low text`; hàm + trigger `field_assertions_dai_154` BEFORE INSERT (so `::numeric`); mục `ref_lookup` cho `AreaSource`/`Estimated` nếu sổ từ vựng đòi (theo khuôn 113 mục 5).
- [ ] Chạy trên M5 (`config:executors.script.gc2_test`) — đỏ rồi xanh. Commit `feat(db): GC2 migration 154 cận dưới cho phát biểu diện tích suy ra`.

### Task 2: Dựng dải, ghi và rút (E1, E2, E4) — independent: false

**Files:** Create `pipeline/sql/430_dien_tich_suy_ra.sql`, `pipeline/lib/dien-tich-suy-ra.mjs`; Modify `pipeline/tests/dien-tich-suy-ra.itest.mjs`.

**Interfaces:** `export async function dungDai(client) → Array<{offer_id, post_ids, kind, muc, nhom, pn, wc, n, p10, p90}>`; `export async function ghiDai(client, { write, runId }) → { chen, rut: { dai_doi, tin_co_so, het_nhom }, theo_muc }` (một giao dịch khi `write`); `export const RULE = { truc:'dtsr-truc', toa:'dtsr-toa', phan_khu:'dtsr-phan-khu' }`.

- [ ] Test viết trước: dữ liệu cấy qua `sale_offer_records` + phát biểu ghép của câu ghi thật PL20/PL36 (`ghiGan` của `ghep-tin-truc-can-ghi.mjs`, `buocGhepToa`) — ca E1 (toà 7 mẫu [50…70] → 51,2/64,0; trục 5 → dtsr-truc; trục 4 → toà; toà 4 + phân khu 6 → dtsr-phan-khu; chiều đỏ mẫu chỉ đúng mức), ma trận năm lớp loại trừ E2 có đối chứng dương, E4 (lượt hai 0/0; dải đổi; tin có số; rời gắn; tin nghỉ; ≤ 1 sống mỗi post; chiều đỏ bỏ rút).
- [ ] Viết 430 (một câu trả tập mong muốn) và `dien-tich-suy-ra.mjs` (so khoá `(subject_key, value, value_low, rule_id)` với phát biểu sống, rút rồi chèn).
- [ ] Xanh trên M5. Commit `feat(pipeline): GC2 dựng dải diện tích suy ra theo trục, toà, phân khu`.

### Task 3: Thử ngược, đối chiếu danh mục, lệnh tay (E6 thuần, E7) — independent: false

**Files:** Create `pipeline/scripts/dien-tich-suy-ra.mjs`; Modify `pipeline/lib/dien-tich-suy-ra.mjs`, `pipeline/tests/dien-tich-suy-ra.itest.mjs`.

**Interfaces:** `export async function thuNguoc(client) → { bang: [{kind, muc, n_thu, trung, rong_tv}], ma }`; `export function phanNguong(bang, { nguong: 0.8, toiThieuMuc: 30 }) → { ma: 0|1, duoi: [string] }`; `export async function doiChieuDanhMuc(client, { write }) → { the_moi, nhom_lech }`. CLI cờ `--write`, `--thu-nguoc`, `--doi-chieu-danh-muc`; mặc định khô.

- [ ] Test viết trước: `GC2-AC-6/nguong` (thuần, 9/10 → 0, 7/10 → 1 nêu loại; mức 29 tin không phán), E7 (80/82/85 ngoài dải → 1 thẻ đúng `item_id`, chạy lại vẫn 1; trung vị 56 → 0; 2 căn → 0).
- [ ] Viết; xanh trên M5. Commit `feat(pipeline): GC2 thử ngược và thẻ đối chiếu danh mục`.

### Task 4: Lượt nạp và từ vựng (E8, E9) — independent: false

**Files:** Modify `pipeline/transform-zalo.mjs` (bước `buocDienTichSuyRa` sau `buocGhepCan`, xuất ra để test gọi), `pipeline/mappings.yaml` (mục `living_area_source`), sinh lại `pipeline/lib/vocab.generated.mjs`, `app/src/lib/vocab.generated.ts`, `agent/src/vocab.generated.ts` bằng `node pipeline/vocab.mjs --write`; `pipeline/scripts/vocab.test.mjs` (ca `GC2-AC-9`); itest ca `GC2-AC-8/*`.

- [ ] Test viết trước (E8: dòng nhật ký `dien-tich-suy-ra: chèn N, rút M (trục a, toà b, phân khu c)`; lỗi cấy → `JOB WARN [dien-tich-suy-ra]`, hàm không ném, phát biểu cũ còn; E9 thuần).
- [ ] Viết; `node --test pipeline/scripts/vocab.test.mjs` xanh trên Mac mini; E8 xanh trên M5. Commit `feat(pipeline): GC2 bước diện tích suy ra trong lượt nạp S03, nhãn LivingAreaSource`.

### Task 5: Bản chép DB máy thu (E3, E6 thật) và hồ sơ áp — independent: false

**Files:** Create `pipeline/scripts/dien-tich-suy-ra-db.sh` (chế độ `khong-doi` | `thu-nguoc`; chọn nguồn chép như `pipeline/scripts/gan-tin-db.sh` của VT1: `GC2_NGUON` → vai máy → `oneinvest`; chép vào `oneinvest_p2_gc2_*`, áp 154, chạy, xoá DB chép), `pipeline/scripts/dien-tich-suy-ra-db.test.mjs` (thuần: chọn nguồn, `--thu-pha` thoát 1 nêu «area_m2 lệch»), `_acceptance/dien-tich-suy-ra-toa-truc/ap.md`.

- [ ] `khong-doi`: băm md5 theo khoá trước; `--write`; `SELECT resolve_offer_fields(...)` cho mọi tin được suy; băm sau; so; `--thu-pha` cho bộ phân xử bản chép nhận lớp inferred → thoát 1.
- [ ] `ap.md` năm mục: lệnh áp (154 lên máy thu; lượt đầu `--write`; lượt nạp tự chạy sau đó), số chạy thử (`--thu-nguoc`, số dải dự kiến bán 221/thuê 946), sao lưu trước (`pg_dump --schema-only -t field_assertions`), cách lùi (rút mọi phát biểu `dtsr-*`, `lui-154.sql`), lệnh kiểm sau.
- [ ] Chạy trên M5. Commit `feat(pipeline): GC2 phép đo trên bản chép DB máy thu, hồ sơ áp`.
