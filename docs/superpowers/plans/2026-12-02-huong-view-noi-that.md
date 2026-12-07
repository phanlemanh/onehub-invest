# CG12 Lọc Căn giá tốt theo hướng, view, nội thất, pháp lý — Implementation Plan

> **Làm lại 07/12 trên nền TS1 (`thuoc-tinh-nguon-s06`, migration 169 đã gộp main) — GS phán sau khi gộp main va chạm.**
> Thiết kế dưới đây là bản đã ký 03/12; phần sau thay nó ở những chỗ này:
> - Bỏ migration 161. Migration **170** (`db/migrations/170_view_cua_tin.sql`) chỉ thêm trường `view`: CHECK
>   `field_assertions_field_chk` dựng lại từ danh sách đang có cộng `view` (không viết tay), trigger miền
>   `field_assertions_gia_tri_170`, cột `sale_offer_records."view" text[]` + CHECK, trigger chiếu cột
>   `sale_offer_records_chieu_view_170` từ `field_provenance`, cột cuối của view `sale_offers`. Tệp lùi `ap-may-thu/170-lui.sql`.
> - Hướng, nội thất, pháp lý là cột của 169: `direction_faces`, `furnished` (trục `furnished_level`, năm chữ nguồn),
>   `documents_available` (chín chữ nguồn, nguồn duy nhất theo RESO DD). Bỏ trục `legal_status` (§3.4) và mọi cột trùng nghĩa.
> - Bộ đọc trường nguồn S06 là `docDacTrungS06` của TS1 (đọc chữ nguồn, không đọc mã số); `docDacDiemS06` của vòng này bỏ.
> - Luật chữ bài (`dac-diem-chu.mjs`) ra mã của TS1: năm mã nội thất (nêu hai mức lọc khác nhau thì không đoán), mã
>   `documents_available` cho pháp lý («sổ hồng chính chủ» → `da_co_so`, «sổ hồng/đỏ riêng», «SHR» → `so_hong_rieng`).
> - Bộ lọc `/ops/deals`: ô Nội thất gom năm chữ nguồn về ba mức `furnished`/`partially`/`unfurnished` bằng bảng `MUC_NOI_THAT`
>   ở tầng đọc (`app/src/lib/deals-chi-tiet.ts`; SQL CASE dựng từ bảng ấy); ô Pháp lý lọc thẳng mã `documents_available`.
> - Chỗ đổi so lời tiêu chí đã ký ghi ở `_acceptance/huong-view-noi-that/decisions.jsonl`, chờ Mạnh ở Cổng Bằng chứng.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (tuần tự — M5
> tải cao, không fan-out worktree). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tin S06 và S03 có phát biểu hướng, view, nội thất, pháp lý (từ trường nguồn S06 và từ chữ bài bằng luật xác định),
bốn giá trị thắng hiện thành cột của tin, và `/ops/deals` lọc được theo bốn thông số kèm số phủ «Có giá trị x / y tin».

**Architecture:** Migration 156 mở ba trường phát biểu (`furnished`, `view`, `legal_status`) và bốn cột tin, chiếu cột từ
`field_provenance` bằng trigger (không sửa thân `resolve_offer_fields`). `pipeline/lib/dac-trung-s06.mjs` thêm bộ đọc mã S06;
`pipeline/lib/dac-diem-chu.mjs` (mới) là bộ luật chữ. Hai transform đẩy phát biểu vào đường đêm có sẵn. `deals.ts` thêm điều
kiện lọc + hàm đếm phủ; `deals-grid.tsx` thêm bốn ô. Cloud: bốn cột vào `CLOUD_ALLOW` + tệp DDL catch-up (áp sau Cổng Bằng chứng).

**Tech Stack:** PostgreSQL 16, Node `.mjs` + `node:test`, Next.js 16 (React, ReUI/shadcn), DB của riêng lượt (`db/db-thu.sh … --chay`).

**Spec:** `docs/superpowers/specs/2026-12-02-huong-view-noi-that-design.md` + `_acceptance/huong-view-noi-that/contract.md`
(AC-1…AC-10, Mạnh duyệt 02/12) + `evals.yaml` (E1–E10c).

## Global Constraints

- Migration số **156** (GS cấp 02/12): `db/migrations/156_huong_view_noi_that.sql` + `db/migrations/lui/156_huong_view_noi_that.sql`,
  idempotent. Trên main hiện cao nhất là 148; 152–155 thuộc GCQ1, GC2, GCQ2 chưa gộp — 156 không dựa vào chúng (chỉ dựa 131
  cho CHECK và trigger miền). Gộp main sau cùng thứ tự số (luật sổ số của GS).
- Hỏi-1 (Mạnh 02/12): ZT đọc nhãn 5 mã pháp lý S06; **chưa có nhãn → mã pháp lý S06 không thành phát biểu** (`bo: chua-nhan`),
  pháp lý chỉ lấy từ chữ. Bảng mã là một hằng (`MA_PHAP_LY_S06 = {}` lúc đầu); có nhãn thì điền hằng + `mappings.yaml`, không đổi mã khác.
- Hỏi-3: view, nội thất, pháp lý từ chữ bằng **luật xác định** (`e1_rule`, `observed`) — không gọi model (luật 7).
- Hỏi-4: không dựng bản bấm được trước; bố cục chấm ở AC-8 trên bản chạy thật ở S4.
- Hỏi-2: DDL cloud chỉ VIẾT ở vòng này (tệp catch-up), áp lên Supabase thuộc hồ sơ áp sau Cổng Bằng chứng.
- Không ghi DB chung của máy thu trong mọi lệnh của vòng; test chạy trên DB của riêng lượt. Trên M5: chỉ chạy test thuần một
  tệp, concurrency 1, khi `uptime` ≤ 8 (luật GS 02/12); itest, suite, đo để lượt S4.
- Tham số truy vấn tiếng Anh: `direction`, `view`, `furnished`, `legal` (tham số truy vấn, không phải đoạn đường dẫn — test slug
  route không xét). «Nội thất», «Hướng», «View» đã có ở bảng trường của `CONTEXT.md`; T1 thêm dòng «Pháp lý» cùng bảng.
- Chữ UI tiếng Việt, nhãn lấy từ `mappings.yaml` (`label_vi`) và `CONTEXT.md`; ReUI rules của AGENTS.md cho mọi tệp UI.
- Tệp ngoài vùng M5 (`app/src/app/ops/**`, `app/src/components/ops/**`, `app/src/lib/**`, `pipeline/**`, `db/migrations/156_*`): GS đã cho.

## Review Focus

1. «view» trong chữ không mang nghĩa hướng nhìn («review», «preview», «view đẹp không?» trong câu hỏi) — luật khớp nguyên từ, ca
   ở Task 3.
2. Một bài nêu cả «không có view hồ» lẫn «view công viên» — chỉ phủ định đúng cụm, giữ `park_greenbelt`; ca ở Task 3.
3. Tin S06 căn hộ có cả `balconydirection` và `direction` khác nhau — căn hộ chỉ đọc ban công; ca ở Task 2.
4. Trigger chiếu cột với `field_provenance` mang mục chỉ có `goi_y` (không `v`) — cột giữ NULL; ca ở Task 1/4.
5. `view` cột là `text[]`, phát biểu là chuỗi nối phẩy — lọc `view` dùng `= ANY(view)`; ca ở Task 6.

---

### Task 1: Migration 156, từ vựng, CONTEXT

**Files:** Create `db/migrations/156_huong_view_noi_that.sql`, `db/migrations/lui/156_huong_view_noi_that.sql`;
Modify `pipeline/mappings.yaml` (trục `legal_status` mới, `columns` của `furnished`, `view`, `direction_faces`, `legal_status`),
tệp sinh của `pipeline/vocab.mjs`, `CONTEXT.md` («Pháp lý»), `pipeline/scripts/huong-view-noi-that.itest.mjs` (ca AC-1, AC-10c).

**Interfaces — Produces:** CHECK `field_assertions_field_chk` = danh sách 131 + `furnished`, `view`, `legal_status`;
`field_assertions_vat_the_082()` = thân 131 + ba nhánh (furnished ∈ 4 mã; view = mã sắp xếp nối phẩy, mỗi phần ∈ 8 mã;
legal_status ∈ 5 mã); cột `sale_offer_records.direction_faces text, furnished text, legal_status text, view text[]`;
`sale_offers` nối bốn cột cuối; trigger `sale_offer_records_chieu_dac_diem` BEFORE INSERT OR UPDATE OF field_provenance.

- [ ] Viết ca AC-1 trong itest trước (áp 2 lần → băm định nghĩa bằng nhau; bốn giá trị sai bị từ chối nêu trường + giá trị;
      `view = 'lake,river'` nhận; lùi → `pg_dump --schema-only` bằng trước 156) + chiều đỏ.
- [ ] Viết migration theo `.claude/rules/` (header, idempotent, «KHÔNG sync cloud» cho phần trigger; cột thì sync ở T5).
- [ ] `mappings.yaml`: trục `legal_status` khai đủ sáu điều kiện ADR-0011 (vì sao DD 2.1 không có, mã, `label_vi`, ràng buộc,
      cột, DQ); `node pipeline/vocab.mjs` sinh lại; `node pipeline/vocab.mjs --check` xanh (thuần).
- [ ] `CONTEXT.md`: dòng «Pháp lý» · `legal_status` · local · năm mã kèm nhãn, cạnh «Nội thất», «Hướng», «View» ở bảng trường.
- [ ] Commit `feat(db): CG12 migration 156 hướng, view, nội thất, pháp lý trên tin`.

Verify: `node pipeline/vocab.mjs --check` (M5, thuần). Phục vụ E1, E10, E10b, E10c. independent: false.

### Task 2: Bộ đọc mã S06

**Files:** Modify `pipeline/lib/dac-trung-s06.mjs`; Create `pipeline/lib/dac-trung-s06.test.mjs`.

**Interfaces — Produces:** `docDacDiemS06(ad, propertyType) → { phat: [{field, value, rule_id, evidence}], bo: [{khoa, ma, ly_do}] }`;
hằng `MA_HUONG_S06` (1…8 → 8 mã), `MA_NOI_THAT_S06` (1,2 → furnished · 3 → partially · 4 → unfurnished), `MA_PHAP_LY_S06 = {}`.

- [ ] Ma trận viết trước (8 hướng × {căn hộ ban công, căn hộ chỉ cửa, nhà, đất}; 4 mã nội thất × {sell, rent}; mỗi mã pháp lý
      → `chua-nhan`; mã lạ `9`, `""`, `"abc"`, khoá vắng) — mỗi ô một assert; chiều đỏ: tráo 6↔7 → ô «căn hộ ban công 6» đỏ.
- [ ] Viết hàm cho xanh.
- [ ] Commit `feat(pipeline): CG12 đọc hướng, nội thất, pháp lý từ mã S06`.

Verify: `node --test pipeline/lib/dac-trung-s06.test.mjs` (M5, thuần, tải ≤ 8). Phục vụ E2. independent: false (hằng từ T1).

### Task 3: Bộ luật chữ

**Files:** Create `pipeline/lib/dac-diem-chu.mjs`, `pipeline/lib/dac-diem-chu.test.mjs`.

**Interfaces — Produces:** `docDacDiemChu(text) → [{field, value, rule_id, evidence: {trich}}]`; view theo 8 mã (nối phẩy sắp
xếp khi nhiều), «view đẹp/thoáng» không tên → `other`, phủ định → bỏ; nội thất, pháp lý, hướng ban công chỉ khi khớp mẫu; chuẩn
hoá không dấu/chữ hoa bằng hàm bỏ dấu sẵn có; `trich` ≤ 120 ký tự quanh chỗ khớp.

- [ ] Ma trận câu viết trước đúng danh sách AC-3 (mỗi mã view ≥ 1 câu, hai view, phủ định, «nội thất tuỳ khách», «sổ hồng chính
      chủ», «HĐMB», «chờ sổ», «ban công hướng Đông Nam», `view ho`) + ca Review Focus 1–2; chiều đỏ: bỏ luật phủ định → câu «không
      có view» đỏ, thông điệp nêu câu.
- [ ] Viết bộ luật cho xanh.
- [ ] Commit `feat(pipeline): CG12 luật chữ view, nội thất, pháp lý, hướng ban công`.

Verify: `node --test pipeline/lib/dac-diem-chu.test.mjs` (M5, thuần). Phục vụ E3. independent: true với T2 (chạy tuần tự vẫn được).

### Task 4: Nối đường đêm

**Files:** Modify `pipeline/transform-chotot.mjs` (thêm `docDacDiemS06` + `docDacDiemChu(subject + body)` vào `phatBieu`,
`method_version` mới), `pipeline/transform-zalo.mjs` (`docDacDiemChu` trên bài đầu của tin, `e1_rule`); itest ca AC-4.

- [ ] Ca AC-4 trong itest: payload rút từ fixture transform S06 có sẵn (không viết tay khuôn bên đọc), tin S03 có bài; chạy
      transform S06, S03, phân xử → bốn cột đúng; nguồn và chữ lệch → cột theo nguồn, `lower_disagree`; chạy lại → 0 phát biểu
      mới; chiều đỏ: tắt trigger chiếu cột → ca nêu «cột furnished trống».
- [ ] Nối hai transform.
- [ ] Commit `feat(pipeline): CG12 transform S06, S03 ghi phát biểu hướng, view, nội thất, pháp lý`.

Verify: lượt S4 (`hvn_db`). Phục vụ E1, E4, E10c. independent: false.

### Task 5: Cloud

**Files:** Modify `pipeline/sync-cloud.mjs` (`CLOUD_ALLOW.sale_offers` + 4 cột), `pipeline/sync-cloud.test.mjs`;
Create `docs/ops/cloud-schema-catchup-2026-12-02-huong-view.sql` (chỉ `ADD COLUMN IF NOT EXISTS` bốn cột).

- [ ] Ca E7b: bốn cột có trong `CLOUD_ALLOW`; `field_provenance` thêm vào → ca canh cột cấm đỏ; tệp catch-up chỉ bốn câu ADD.
- [ ] Commit `feat(pipeline): CG12 bốn cột lên cloud, tệp DDL catch-up`.

Verify: `node --test pipeline/sync-cloud.test.mjs` (M5, thuần). Phục vụ E7b. independent: true.

### Task 6: Lọc máy chủ + số phủ

**Files:** Modify `app/src/lib/deals-chi-tiet.ts` (`ThamSoDeal` + `direction`, `view`, `furnished`, `legal`; `docThamSoDeal`
mã sai → null; `urlThamSoDeal`), `app/src/lib/deals.ts` (điều kiện vào `dealsNheSql` bản máy thu; bản cloud không đọc bốn cột,
`truyVan` rơi 42703 → `coDacDiem = false`; `soPhuDacDiem(thamSo)` đếm x/y và theo giá trị trong phạm vi kind + vị trí + loại);
Create `app/tests/deals-dac-diem.test.tsx`.

- [ ] Ca AC-5, AC-6, AC-7 trên lược đồ tạm (đủ tổ hợp, view hai mã, round-trip URL, đếm độc lập lệch 0, cloud thiếu cột) + ba
      chiều đỏ (bỏ điều kiện view · đếm toàn bảng · `field_provenance` vào CLOUD_ALLOW đã ở T5).
- [ ] Viết mã cho xanh; `npx tsc --noEmit` app.
- [ ] Commit `feat(ops): CG12 lọc Căn giá tốt theo hướng, view, nội thất, pháp lý ở máy chủ`.

Verify: lượt S4 (`hvn_app`); trên M5 chỉ `cd app && npx tsc --noEmit` khi tải ≤ 8. Phục vụ E5, E6, E7. independent: false.

### Task 7: Bốn ô trên thanh lọc

**Files:** Modify `app/src/components/ops/deals-grid.tsx` (`DealsBoLoc`, `DealsBoLocKhiLoi`).

- [ ] Viết kế hoạch ReUI theo `.agents/skills/reui/SKILL.md` trước khi sửa (bốn `Select` cạnh «Loại hình», dòng «Có giá trị x / y
      tin» `text-xs`, dòng «Đang ẩn N tin chưa có …», `Alert` khi `coDacDiem=false`, «Xoá bộ lọc» xoá bốn tham số, empty state).
- [ ] Sửa; tự soát ReUI trên tệp đổi (2 vòng tối đa); `npx tsc --noEmit` + lint tệp.
- [ ] Commit `feat(ops): CG12 bốn ô lọc trên /ops/deals`.

Verify: lượt S4 (E8 ui-check trên bản chạy thật, DB lượt của T8). Phục vụ E6, E8. independent: false.

### Task 8: Đo phủ trên bản chép

**Files:** Create `pipeline/scripts/do-phu-dac-diem.mjs`, `app/tests/deals-dac-diem-that.test.tsx`.

- [ ] `--ban-chep --giu-db oneinvest_suite_hvndo --kiem`: chép DB máy thu vào DB lượt (lệnh chép sẵn của `db-thu.sh`), áp 156,
      chạy transform S06 + S03 + phân xử, in bảng nguồn × loại × kind, ngưỡng (căn hộ bán S06 nội thất ≥ 50%, pháp lý ≥ 40%,
      mỗi trường < 20% đỏ), lệch 0 so câu đếm độc lập, băm DB chung trước/sau; DB đích không `oneinvest_suite_*` → thoát 2.
- [ ] `deals-dac-diem-that.test.tsx` gọi `soPhuDacDiem` thật trên DB lượt, so số lệnh đo (lệch 0) cho từng kind × loại.
- [ ] Commit `feat(pipeline): CG12 lệnh đo phủ đặc điểm trên bản chép`.

Verify: lượt S4 (`hvn_do`). Phục vụ E9 (và DB cho E8). independent: false.

## Sau S3

Contract → `implemented`; GS xếp lượt S4 trên M5 (chạy tuần tự như GCQ1). Hồ sơ áp sau Cổng Bằng chứng: migration 156 + lượt
transform trên DB máy thu (số chạy thử = AC-9) và DDL cloud (Hỏi-2).
