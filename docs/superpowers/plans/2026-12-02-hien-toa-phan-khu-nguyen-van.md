# PL37 — Hiện toà, phân khu nguyên văn theo tin đăng: kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang tin hiện toà, phân khu đọc từ chữ bài (có câu trích thật) dưới nhãn «theo tin đăng» cho tin S03 chưa gắn Danh bạ, tối đa một dòng toà và một dòng phân khu mỗi tin.

**Architecture:** Máy thu tính hai cột mới trên `sale_offers` từ đọc gộp (`silver_labels` dg3-s03-v3) bằng hàm thuần, chạy sau bước gắn PL20/PL36 trong transform S03; sync đưa hai cột lên cloud (DDL cloud theo `ap.md` sau lời Mạnh); app đọc cột khi có, dựng dòng Thông số theo thứ tự tên Danh bạ → `block_raw` → nguyên văn.

**Tech Stack:** Node .mjs (pipeline), PostgreSQL migration, Next.js/TS (app), node:test.

**Spec:** `docs/superpowers/specs/2026-12-02-hien-toa-phan-khu-nguyen-van-design.md` · hợp đồng `_acceptance/hien-toa-phan-khu-nguyen-van/contract.md` · evals `…/evals.yaml`.

## Global Constraints

- Migration số 159 (giám sát cấp 02/12): `db/migrations/159_nguyen_van_theo_tin.sql`, chạy lại an toàn, có dòng «Lùi:».
- Cột: `sale_offers.building_name_post text`, `sale_offers.subdivision_name_post text` (NULL được).
- Không ghi `field_assertions`, không đụng `block_raw`, `offer_building`, `offer_unit`, `offer_registry_link` (ghi chú hàng «Không đổi bộ phân xử và không gắn nút»).
- Đọc gộp: `silver_labels.source_code = 'S03'`, `prompt_version = 'dg3-s03-v3'`, `probabilities->>'nguon' = 'doc-gop'`, `json_ok`, bản mới nhất mỗi bài; ô `probabilities->'o'->'building'|'subzone'` = `{v, cc, trich, trich_ok}`.
- Nhãn: hằng `OFFER_BLOCK_LABEL` («Toà · theo tin đăng») dùng chung; hằng mới `OFFER_SUBZONE_LABEL` = «Phân khu · theo tin đăng».
- Tên nguồn thật không rời máy; trên trang qua `cheDinhDanh`.
- Test chạm DB chỉ trên DB của riêng lượt (`db/db-thu.sh`), không chạy trên :5433 của Mac mini khi không giữ s4.
- TypeScript strict; chữ UI tiếng Việt; comment domain tiếng Việt.

## Review Focus

1. Câu trích có ký tự xuống dòng hay khoảng trắng kép khác chữ bài — so sau chuẩn hoá khoảng trắng + NFC, không so thô (test ô «trích khác khoảng trắng» ở Task 1).
2. Giá trị có dấu chấm/hoa thường khác nhau giữa các bài («S2.05» vs «s2.05») — coi là cùng một toà qua `chuanHoaTenToa` (Task 1).
3. Tin đổi trạng thái từ chưa gắn sang đã gắn giữa hai lượt — bước điền phải đặt lại NULL, không giữ giá trị cũ (Task 2).
4. Cloud chưa có cột — loader không được lỗi (Task 4, AC-7).
5. Giá trị chứa tên nguồn thật (bài in sẵn tên miền nguồn) — về NULL trước sync (Task 3).

---

### Task 1: Hàm thuần `nguyenVanTheoTin`

**Files:** Create `pipeline/lib/nguyen-van-theo-tin.mjs` · Test `pipeline/lib/nguyen-van-theo-tin.test.mjs`
**Phục vụ:** E1, E2 · **independent:** false (Task 2 dùng)

**Interfaces — Produces:**
- `export function oDat(o, chuBai): boolean` — `o = {v, cc, trich, trich_ok}`; đúng khi `v` khác rỗng, `cc === 'chu_bai'`, `trich_ok === true`, `chuanKt(chuBai).includes(chuanKt(trich))`, `boDau(trich).toUpperCase().includes(boDau(v).toUpperCase())`.
- `export function nguyenVanTheoTin(bai: {chu: string, o: {building?, subzone?}, luc: string}[]): {toa: string|null, phanKhu: string|null}` — mỗi trường: lọc ô đạt; rỗng → null; mọi giá trị cùng `chuanHoaTenToa` → `v` (trim) của bài có `luc` mới nhất; khác → null.

- [ ] Step 1: viết test ma trận 4 căn cứ × 2 trich_ok × 2 trích-trong-bài × 2 giá-trị-trong-trích (32 ô `oDat`, đúng 1 ô true) + ô khoảng trắng/NFC + ba ca gộp (cùng toà khác hoa/dấu chấm, hai toà, một đạt một trượt) cho cả toà và phân khu; đối chứng đỏ: bản sao `oDat` bỏ điều kiện giá-trị-trong-trích → assert ô «giá trị khác trích» đổi, thông điệp ghim tên ô.
- [ ] Step 2: `node --test pipeline/lib/nguyen-van-theo-tin.test.mjs` → FAIL (chưa có mô-đun).
- [ ] Step 3: viết mô-đun (dùng `chuanHoaTenToa` từ `danh-ba-vat-the.mjs`).
- [ ] Step 4: chạy lại → PASS.
- [ ] Step 5: commit.

### Task 2: Migration 159 + bước ghi + itest

**Files:** Create `db/migrations/159_nguyen_van_theo_tin.sql`, `pipeline/lib/nguyen-van-theo-tin-ghi.mjs`, `pipeline/tests/nguyen-van-theo-tin.itest.mjs` · Modify `pipeline/transform-zalo.mjs` (sau khối PL36), `pipeline/mappings.yaml` (khai hai cột, RESO `BuildingName`/`SubdivisionName` biến thể theo tin), `pipeline/test-nua.json` (đưa itest vào một nửa), vocab sinh lại nếu `CANONICAL_FIELDS` đọc từ mappings
**Phục vụ:** E1, E2, E3 · **independent:** false

**Interfaces — Consumes:** `nguyenVanTheoTin` (Task 1). **Produces:** `export async function buocNguyenVan(client): Promise<{dien: number, xoa: number}>`.

- Đọc: tin `sale_offers` S03 căn hộ, `post_ids`; chữ bài từ `stg_zalo_posts` (bản mới nhất mỗi post_id); đọc gộp như Global Constraints; trạng thái gắn từ `offer_building` (status `gan` → cả hai cột NULL; `xung_dot` và vắng → xét).
- Ghi: một `UPDATE sale_offers SET building_name_post = x.toa, subdivision_name_post = x.pk FROM (VALUES …)` chỉ dòng có giá trị khác; tin trước có giá trị nay không còn → NULL.
- transform-zalo: giao dịch riêng, lỗi là `JOB WARN [nguyen-van]`.

- [ ] Step 1: itest PL37-AC-1..3: dòng `silver_labels` dựng qua `SQL_GHI_DOC` và `gop`/`kiemTrich` của `agent/src/enrich/doc-gop-s03` (bên ghi thật, không viết tay khuôn `o`); ma trận E1; ca E2; E3 băm `offer_building`, `offer_registry_link`, `field_assertions`, đầu ra `dealsSql` trước/sau bằng nhau, `block_raw` không đổi, tin xung đột được điền; đối chứng đỏ: bản sao điền cả tin đã gắn → đỏ nêu mã tin.
- [ ] Step 2: `bash db/db-thu.sh oneinvest_suite_pl37 --chay node --test --test-concurrency=1 pipeline/tests/nguyen-van-theo-tin.itest.mjs` → FAIL.
- [ ] Step 3: migration (ADD COLUMN IF NOT EXISTS ×2; Lùi: DROP COLUMN IF EXISTS ×2), bước ghi, nối transform-zalo.
- [ ] Step 4: chạy lại → PASS; `node --test pipeline/scripts/chia-nua.test.mjs` xanh.
- [ ] Step 5: commit.

### Task 3: Sync lên cloud + ap.md

**Files:** Modify `pipeline/sync-cloud.mjs` (CLOUD_ALLOW.sale_offers thêm hai cột; bộ che tên nguồn áp cho hai cột) · Create `pipeline/sync-cloud-nguyen-van.test.mjs`, `_acceptance/hien-toa-phan-khu-nguyen-van/ap.md`
**Phục vụ:** E4 · **independent:** true (so với Task 4)

- [ ] Step 1: test: mẻ chạy khô có hai cột; giá trị chứa tên nguồn của `source_registry` thử → NULL (mỗi cột một assert); quét diff nhánh so merge-base không có gọi Management API/DDL ngoài `ap.md`; `ap.md` có năm mục + câu chờ lời Mạnh; đối chứng đỏ: bỏ cột khỏi bộ che → đỏ nêu cột.
- [ ] Step 2: FAIL → Step 3: sửa sync, viết `ap.md` (DDL `ALTER TABLE sale_offers ADD COLUMN IF NOT EXISTS …` ×2 trên cloud, số chạy thử, sao lưu, lùi, lệnh kiểm) → Step 4: PASS → Step 5: commit.

### Task 4: App — loader, Thông số, CONTEXT.md

**Files:** Modify `app/src/lib/offers-public.ts` (dò cột một lần như `hasDealRanks`; đọc `building_name_post`, `subdivision_name_post`; dò `offer_registry_link` + `registry_buildings` để lấy tên Danh bạ), `app/src/components/listing/offer-body.tsx` (`offerFacts`), `CONTEXT.md` · Create `app/tests/hien-toa-phan-khu-nguyen-van.test.tsx`
**Phục vụ:** E5, E6, E7, E8, E11 · **independent:** true (so với Task 3)

**Interfaces — Produces:** `PublicOfferDetail` thêm `blockPost: string|null`, `subzonePost: string|null`, `registryBlock: string|null`, `registrySubzone: string|null`; `export const OFFER_SUBZONE_LABEL`.
Luật `offerFacts`: có `registryBlock|registrySubzone` → dòng «Toà»/«Phân khu» tên Danh bạ, không dòng «theo tin đăng»; ngược lại dòng `OFFER_BLOCK_LABEL` = `block ?? blockPost`, dòng `OFFER_SUBZONE_LABEL` = `subzonePost`.

- [ ] Step 1: test sáu tin AC-5, hai lược đồ AC-6, lược đồ thiếu cột AC-7, CONTEXT/nhãn/tên nguồn AC-8; đối chứng đỏ như evals.
- [ ] Step 2: `cd app && bash ../db/db-thu.sh oneinvest_suite_pl37a --chay node --import tsx --test --test-concurrency=1 tests/hien-toa-phan-khu-nguyen-van.test.tsx` → FAIL.
- [ ] Step 3: sửa loader, `offerFacts`, CONTEXT.md (thuật ngữ «Phân khu · theo tin đăng», code `subdivision_name_post`; dòng toà thêm `building_name_post`).
- [ ] Step 4: PASS; `cd app && npx tsc --noEmit && npm run lint` xanh; test VT0 `tests/ten-du-an-tren-tin.test.tsx` vẫn xanh.
- [ ] Step 5: commit.

### Task 5: Probe đo máy thu E9

**Files:** Create `_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts`, `…/probes/dem.sql`
**Phục vụ:** E9 · **independent:** false (cần Task 2, 4)

- Trên M5 (bản chép, READ ONLY): trong giao dịch ROLLBACK áp migration 159 + VT1 view nếu vắng, chạy `buocNguyenVan`, đếm qua `getPublicOffer`-dòng + `offerFacts` so `dem.sql`; in trước/sau, tách đọc bài (toà, phân khu), tên Danh bạ, tin gắn nút còn nhãn, dải ngưỡng; 20 mẫu mỗi cột kiểm SQL độc lập; đối chứng đỏ: câu đếm bỏ điều kiện giá-trị-trong-trích phải lệch.
- [ ] Step 1: viết probe → Step 2: chạy trên M5 → Step 3: commit số đo vào `discovery/`.

### Task 6: Sàn thiết kế + chuyển `implemented`

- [ ] Chạy `design-floor-s3.mjs`; set contract `status: implemented`; vào S4 trên M5.
