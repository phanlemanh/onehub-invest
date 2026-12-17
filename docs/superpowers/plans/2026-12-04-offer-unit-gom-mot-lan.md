# View offer_unit gom một lần — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang Dòng chảy dữ liệu và số mốc S03 tính nhanh lại, mọi con số giữ nguyên.

**Architecture:** Một migration đổi đúng một chữ trong view `offer_unit`. Phần còn lại là phép đo: một bộ chạy trên cụm trống, một bộ chạy trên bản chép DB máy thu ở M5.

**Tech Stack:** PostgreSQL 17, Node (`pg` của `pipeline/`), bash.

**Spec:** `docs/superpowers/specs/2026-12-03-offer-unit-gom-mot-lan-design.md`; hợp đồng `_acceptance/offer-unit-gom-mot-lan/contract.md`.

## Global Constraints

- Không sửa `pipeline/sql/600_data_flow.sql`, không sửa migration đã commit, không chạm cloud, không đổi ngưỡng 45 giây, 2 giây, 20%.
- Chỉ áp lên máy thu sau khi Mạnh ký Cổng Bằng chứng.
- Không chạy test chạm DB `:5433` trên Mac mini. `db.sh` dùng `db/db-thu.sh … --chay-trong` (cụm riêng); `that.sh` chạy ở M5.
- `that.sh` chỉ nhận `DATABASE_URL` khớp `/oneinvest_suite_[a-z0-9_]+$`, không thì mã 2.
- Đầu ra phép đo ghi ở `.acceptance-runs/offer-unit-gom-mot-lan/`.
- Mã thoát: 0 đạt · 1 đỏ · 2 không đủ điều kiện đo.

## Review Focus

- Đo nhầm bản view (tưởng 160 nhưng vẫn là 138): phép đo in và kiểm `pg_get_viewdef` ngay trước từng lượt. Task 3.
- 600 tự `COMMIT` nên phép so không lùi được: bỏ `BEGIN`/`COMMIT` của tệp, khuôn không khớp thì ném. Task 3.
- Bảng nhánh thiếu thì số bằng nhau một cách rỗng: đòi `unit_linked`, `stack_linked`, `days[].unitLinked` trên 0. Task 3.
- Máy bận làm số thời gian nhiễu: tải trên 8 thì bỏ vòng, thiếu năm vòng thì mã 2. Task 4.
- Áp 160 khi DB chỉ có 131 làm mất cột `can_pb`: chốt đầu tệp dừng trước khi thay view. Task 1.

---

### Task 1: Migration 160 và bộ kiểm áp, lùi

**Files:**
- Create: `db/migrations/160_offer_unit_gom_mot_lan.sql`
- Create: `_acceptance/offer-unit-gom-mot-lan/probes/db.sh`, `probes/db-ap.mjs`

**Evals phục vụ:** E6 (AC-5). **Independent:** không; các task sau dùng tệp migration.

**Interfaces:**
- Produces: `db.sh <view|ap>`; `bash db/db-thu.sh oneinvest_suite_oug --chay-trong node probes/db-<view|ap>.mjs`.

- [ ] **Step 1: Viết `db-ap.mjs` trước.** Năm ca, mỗi ca một assert:
  - `ap-hai-lan`: băm `pg_get_viewdef('offer_unit')` sau lần 1 bằng sau lần 2.
  - `chi-co-131`: chỉ áp khối view 131, áp 160 → lỗi chứa `160: cần áp 138 trước`, view 131 còn nguyên.
  - `thieu-view`: bỏ view, áp 160 → lỗi chứa `160: cần áp 138 trước`.
  - `lui`: áp khối `CREATE OR REPLACE VIEW` của 138 → viewdef trùng bản trước 160.
  - `van-ban`: khối view của 160 sau khi thay `gom AS MATERIALIZED (` bằng `gom AS (` trùng từng ký tự khối view của 138; trước khi thay thì khác (đối chứng).
- [ ] **Step 2: Trong `db.sh ap`,** sau `db-ap.mjs`, ghép 138 + 160 vào một tệp tạm rồi chạy bộ test ghép với `GHEP_MIG_138=<tệp tạm> node --test --test-concurrency=1 pipeline/tests/ghep-tin-truc-can-131.itest.mjs`. Không sửa bộ test ấy.
- [ ] **Step 3: Chạy** `bash _acceptance/offer-unit-gom-mot-lan/probes/db.sh ap`. Kỳ vọng: đỏ vì chưa có tệp 160.
- [ ] **Step 4: Viết 160.** Chú thích đầu tệp (lý do, cách lùi, không lên cloud); khối chốt; rồi view chép từ 138, đổi đúng một chữ:

```sql
DO $$
BEGIN
  IF to_regclass('public.offer_unit') IS NULL
     OR pg_get_viewdef('public.offer_unit'::regclass) NOT LIKE '%can_pb%' THEN
    RAISE EXCEPTION '160: cần áp 138 trước';
  END IF;
END $$;
```

  Kiểm bằng hai lệnh `IF` tách nhau nếu PostgreSQL tính vế sau khi view chưa có (ca `thieu-view` bắt).
- [ ] **Step 5: Chạy lại** → năm ca và bộ test ghép xanh. Commit `feat(db): 160 offer_unit gom một lần`.

### Task 2: Kết quả view trên DB trống

**Files:** Create `pipeline/tests/offer-unit-gom-fixture.mjs`, `_acceptance/offer-unit-gom-mot-lan/probes/db-view.mjs`

**Evals phục vụ:** E1 (AC-1 phần a). **Independent:** có, sau Task 1.

**Interfaces:**
- Produces: `TAM_O` (mảng 8 tên ô) và `napFixture(c): Promise<Record<tên ô, offer_id>>`.

- [ ] **Step 1: Fixture tám ô.** Mỗi ô một tin giả với kết quả viết sẵn:

| Ô | Kết quả `status` / `muc` |
|---|---|
| toa | gan / toa |
| truc | gan / truc |
| can-ma-phat-bieu | gan / can |
| can-tra-tang | gan / can |
| nhieu-can | gan / truc (`unit_key` trống) |
| xung-dot-toa-khac | xung_dot / toa |
| hai-truc | xung_dot / toa |
| tang-lech | gan / truc (hai tầng khác nhau) |

- [ ] **Step 2: Assert:** `TAM_O.length === 8`; view 138 trả đúng bảng trên; `EXCEPT ALL` hai chiều 138 và 160 bằng 0; bỏ một dòng khỏi bản 138 → chiều ngược ra đúng 1. Giữ hai kết quả trong bảng tạm.
- [ ] **Step 3: Chiều đỏ:** chạy lại với bản 160 bỏ `'ghep-can-ma'` → `EXCEPT ALL` khác 0 và thông điệp nêu ô `can-ma-phat-bieu`.
- [ ] **Step 4: Chạy** `db.sh view` → mã 0. Commit.

### Task 3: So số trên bản chép máy thu

**Files:** Create `_acceptance/offer-unit-gom-mot-lan/probes/that.sh`, `probes/that.mjs`, `probes/that-chung.mjs`, `probes/that-chung.test.mjs`

**Evals phục vụ:** E2, E3, E5 (AC-1 phần b, AC-2, AC-4). **Independent:** có, sau Task 1.

**Interfaces:**
- Produces ở `that-chung.mjs`: `kiemDieuKien(c)` (ném mã 2, nêu tên điều kiện thiếu: `ANALYZE`, 138, 148, `flow_s03_branch`, cờ nhánh) · `doiView(c, '138'|'160')` (đổi rồi kiểm và in viewdef) · `boGiaoDich(sql)` · `boSoMoc(sql)` (chép ba khuôn của `do-may-thu.mjs`; tệp ấy chạy ngay khi import nên không import được).

- [ ] **Step 1: Test thuần `that-chung.test.mjs`:** `boSoMoc` và `boGiaoDich` trên 600 thật ra chuỗi khác đầu vào, không còn `moc_chuoi`, `BEGIN;`, `COMMIT;`; khuôn lệch thì ném; ba biểu thức của `boSoMoc` trùng từng ký tự với `do-may-thu.mjs`.
- [ ] **Step 2: Viết hàm,** chạy `node --test` → xanh.
- [ ] **Step 3: `view`:** 138 trên 1.000 dòng, `EXCEPT ALL` hai chiều 0, đối chứng bỏ một dòng ra 1.
- [ ] **Step 4: `so-600`:** ghim `oneinvest.flow_now`; nạp nhánh một lần; chạy 600 với từng view trong giao dịch rồi `ROLLBACK`; so `facts` của `7d`, `30d`, `all` và `detail` của `s03-moc-ngay`, bỏ `computed_at`, `checked_at`; ba số gắn căn trên 0. Đối chứng: bọc view, hạ một tin `can` xuống `truc` → `unit_linked` giảm đúng 1, `facts` lệch đúng ở khoá gắn căn.
- [ ] **Step 5: `noi-doc`:** `offer_registry_link` bằng nhau hai chiều và khác rỗng; cột, kiểu, thứ tự, quyền của `offer_unit` giữ nguyên; đối chứng hạ một tin → lệch; thêm một cột → đỏ.
- [ ] **Step 6: Commit.** Lượt thật chạy ở M5.

### Task 4: Đo thời gian

**Files:** Modify `probes/that.mjs`; Create `probes/toc-do.mjs` (phần tính thuần), `probes/toc-do.test.mjs`

**Evals phục vụ:** E4 (AC-3). **Independent:** không; sau Task 3.

**Interfaces:**
- Produces: `ketLuan({ du138, du160, nen160, loops138, loops160 }): { dat: boolean, dieuKien: [tên, boolean, số đo][] }` · `loopsGom(planJson): number`.

- [ ] **Step 1: Test `ketLuan`:** đúng biên thì đạt (70%; 2 giây; 20%; `loops=1` với 160 và trên 1.000 với 138), quá biên một đơn vị thì đỏ đúng điều kiện đó; thay số 160 bằng số 138 → cả ba nhóm điều kiện đỏ. `loopsGom` đọc nút Aggregate dưới CTE `gom`, không thấy thì ném.
- [ ] **Step 2: Viết hàm** → test xanh.
- [ ] **Step 3: `toc-do`:** một lượt làm nóng, rồi năm vòng đảo thứ tự 138/160 cho 600 đủ và 600 nền; đọc tải một phút trước mỗi lượt, trên 8 thì bỏ vòng và chạy lại, tối đa 10 vòng, thiếu thì mã 2. Trần mỗi câu 300 giây. `EXPLAIN (ANALYZE, FORMAT JSON)` hai câu `gan_can_link`, `truc_link`. In số thô và tải.
- [ ] **Step 4: Commit.**

### Task 5: Hồ sơ áp máy thu

**Files:** Create `_acceptance/offer-unit-gom-mot-lan/ap-may-thu.md`

**Evals phục vụ:** E7 (AC-6). **Independent:** có, sau Task 1; số chạy thử điền sau lượt M5.

- [ ] **Step 1: Viết năm mục:** lệnh áp · số chạy thử (từ M5) · sao lưu `pg_get_viewdef` · lùi (khối view 138) · kiểm sau (`EXPLAIN` gom `loops=1`; thời gian bước `refresh-data-flow` trong `cloud-sync.log` trước và sau).
- [ ] **Step 2: Ghi mức đạt, mức phải lùi và khung giờ áp** đúng chữ AC-6. Commit.

## Trình tự và rủi ro

Làm tuần tự 1 → 2 → 3 → 4 → 5 trong một phiên. Xong thì GS xếp lượt chấm ở M5. Việc khó lùi duy nhất là áp lên máy thu; nó chỉ thay định nghĩa view, lùi bằng một lệnh, và chờ chữ ký Cổng Bằng chứng.
