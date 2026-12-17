# Sổ nhóm lưu tiêu đề chuẩn hoá và mô tả đặc trưng — kế hoạch thi công (ON19)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sổ `collection_units` có tiêu đề chuẩn hoá và mô tả đặc trưng, ghi qua action `set-title` của route ops `source-groups`.
Mỗi lần sửa ghi lịch sử và `ops_audit` cùng giao dịch, và tên gốc bị khoá.

**Architecture:** Migration 142 thêm ba cột, một bảng lịch sử chỉ-thêm và trigger khoá tên gốc. Thư viện mới
`app/src/lib/so-nhom-tieu-de.ts` theo khuôn `khaiDonVi` (`so-don-vi.ts`) và khuôn phiên bản / lịch sử của thẻ địa chỉ nhóm
(`the-dia-chi-nhom.ts`). Route `source-groups` thêm một nhánh POST và một nhánh GET.

**Tech Stack:** PostgreSQL 17 (PostGIS), Next.js 16 route handler, `pg`, `node:test` + tsx, cụm dùng một lần `db/db-thu.sh --chay-trong`.

**Spec:** `docs/superpowers/specs/2026-11-30-so-nhom-tieu-de-mo-ta-design.md` · hợp đồng `_acceptance/so-nhom-tieu-de-mo-ta/contract.md`
(đã duyệt 30/11, Hỏi-1 = vai `ops`, Hỏi-2 = mọi đơn vị) · `evals.yaml`.

## Global Constraints

- Số migration **142**, tên tệp `db/migrations/142_so_nhom_tieu_de_mo_ta.sql`. Áp lại được. Chỉ máy thu, không Supabase. Không sửa migration đã commit.
- Không đổi view `source_groups`, cột `name`, cột `note`, `CLOUD_ALLOW` của `pipeline/sync-cloud.mjs`, `pipeline/push-ops-facts.mjs`.
- Tên ràng buộc, đúng chữ:
  - `collection_units_title_chk`: NULL, hoặc `title = btrim(title)` và `char_length` 1–120.
  - `collection_units_description_chk`: như trên, `char_length` 1–2000.
  - Trigger khoá tên gốc: `collection_units_khoa_ten_goc`.
  - Ba trigger chỉ-thêm: `collection_unit_meta_history_chi_them` (UPDATE, DELETE) và `collection_unit_meta_history_khong_truncate`.
- Khoá quyền mới `unit.title_edit`, giá trị `{ vai: "ops", bearer: false }`.
- Action audit `unit.update_meta`. Detail `{ thao_tac: "set-title", unit_code, version, from: {title, description}, to: {title, description} }`.
- Câu lỗi tầng A chỉ nêu mã `S0x`, không lặp chữ người gõ.
- Mọi phép đo mới có cặp hai chiều trên cùng fixture (MEASURE-BIRTH): vật lành xanh, bản phá đỏ với thông điệp ghim tên ca `ON19-AC-n`.
- Ca test chạy trên lược đồ tạm (khuôn `so-nhom.test.tsx` / `so-nhom-fixture.mjs`). Lệnh chấm bọc `db/db-thu.sh --chay-trong`, nên không ca nào chạm DB chung.

## Review Focus

1. Tiêu đề toàn khoảng trắng Unicode (NBSP, U+3000). `btrim` của Postgres không cắt chúng, trong khi JS `trim()` có cắt. Cắt bằng JS trước khi ghi; ca E5 phụ gửi `" A "` và đòi lưu `"A"`.
2. Hai lần `set-title` đồng thời cùng `expectedVersion`. `FOR UPDATE` xếp tuần tự: lần sau phải 409, không được thành phiên bản 2 đè. Ca E5 phụ chạy hai `datTieuDe` song song (`Promise.all`) và đòi đúng một 200 + một 409.
3. `unitCode` có khoảng trắng hay sai hoa thường (`s03-n001`): 404, không đoán. Ca E5 phụ.
4. Mô tả nhiều dòng, có `\n`: giữ nguyên xuống dòng bên trong, chỉ cắt hai đầu. Ca E4 dùng mô tả hai dòng.
5. GET `?history=` cho mã không có: 404, không trả mảng rỗng (rỗng là «có đơn vị, chưa sửa»). Ca E4 phụ.

---

### Task 1: Migration 142 và ca DB

**Phục vụ:** E1, E2, E2d, E3 · **independent:** false (Task 2, 3 cần cột và số migration)

**Files:**
- Create: `db/migrations/142_so_nhom_tieu_de_mo_ta.sql` (bằng skill `new-migration`; đầu tệp ghi khối lùi `-- <<<LUI-142` … `-- LUI-142>>>`, gồm DROP các trigger, hàm, bảng lịch sử, ba cột)
- Create: `pipeline/scripts/so-nhom-tieu-de.itest.mjs`

**Interfaces:**
- Produces (DB):
  - `collection_units.title text NULL`, `collection_units.description text NULL`, `collection_units.meta_version integer NOT NULL DEFAULT 0`.
  - Bảng `collection_unit_meta_history (id bigserial PK, unit_code text NOT NULL, version int NOT NULL, actor text NOT NULL, at timestamptz NOT NULL DEFAULT now(), before jsonb NOT NULL, after jsonb NOT NULL, UNIQUE (unit_code, version))`.
- Produces (itest): hàm `lui142(client)` đọc khối `LUI-142` từ chính tệp migration. Ca AC-1 dùng nó để đưa lược đồ tạm về khuôn trước 142, nên khối lùi được đo luôn.

- [ ] **Step 1: Viết ca đỏ** trong `so-nhom-tieu-de.itest.mjs`, mỗi ca dựng lược đồ tạm `on19_db_<pid>` bằng `dungSauGop` rồi áp 142:
  - `ON19-AC-1`: `lui142` → cấy 4 đơn vị (S03 nhom, S05 nhom, S06 vung, S02 market) → chụp cột cũ, số dòng, cột view `source_groups` → áp 142 hai lần → ba cột mới đúng kiểu, mặc định và NULL/0; chụp cũ deepEqual; cột view deepEqual; ảnh lần 2 deepEqual lần 1.
  - `ON19-AC-2`: UPDATE `original_name` sang chữ khác và sang NULL đều ném, message chứa `collection_units_khoa_ten_goc`; dòng NULL thì đặt được; UPDATE `name`, `note`, `title` chạy.
  - `ON19-AC-2 bên ghi`: danh sách viết trước 9 tệp ghi sổ (8 tệp trên main + `app/src/lib/so-nhom-tieu-de.ts`). `git grep -lE "(INSERT INTO|UPDATE) +(public\.)?(collection_units|source_groups)"` lọc khỏi test, `_acceptance`, `docs`, `db/migrations` phải deepEqual danh sách ấy. Mỗi tệp có một assert: không mệnh đề `SET`/`DO UPDATE SET` nào nhắc `original_name`.
  - `ON19-AC-3`: lịch sử có 2 dòng; UPDATE, DELETE, TRUNCATE đều ném, tên trigger nằm trong message, số dòng vẫn 2; ma trận CHECK 6 phần tử (code 23514, đúng tên ràng buộc); đối chứng dương 120 và 2000 ký tự.
- [ ] **Step 2: Chạy, kỳ vọng đỏ.** Lệnh `bash db/db-thu.sh oneinvest_suite_on19 --chay-trong node --test --test-concurrency=1 pipeline/scripts/so-nhom-tieu-de.itest.mjs`; đỏ vì chưa có tệp 142.
- [ ] **Step 3: Viết migration 142** theo Global Constraints. Trigger chỉ-thêm và khoá tên gốc theo khuôn 079 (`party_contacts`), dùng `RAISE EXCEPTION` nêu tên trigger.
- [ ] **Step 4: Chạy lại, kỳ vọng xanh.** Chạy thêm `executors.test.so_nhom` (hồi quy E2b), kỳ vọng xanh, tệp test cũ không sửa.
- [ ] **Step 5: Phá thử.** Ba bản sao 142, mỗi bản bỏ một thứ (`IF NOT EXISTS` của một ADD COLUMN · trigger khoá tên gốc · trigger TRUNCATE), đòi đúng ca đỏ với thông điệp ghim. Bên ghi lạ: bản sao một tệp chèn `SET original_name = $1`, ca bên ghi đỏ nêu tên tệp. Cơ chế: probe `_acceptance/so-nhom-tieu-de-mo-ta/probes/dot-bien-db.mjs` chép cây bằng `git archive` như `bai-anh-thanh-tin-s03/probes/dot-bien.mjs`. Ghi kết quả vào `probes/dot-bien-db.txt`.
- [ ] **Step 6: Commit** `feat(db): 142 tiêu đề, mô tả và lịch sử sổ nhóm, khoá tên gốc (ON19)`.

### Task 2: Thư viện, route và quyền

**Phục vụ:** E2c, E4, E5, E6, E6b, E7, E8 · **independent:** false (cần Task 1)

**Files:**
- Create: `app/src/lib/so-nhom-tieu-de.ts`
- Modify: `app/src/lib/ops-access.ts` (thêm `"unit.title_edit"` vào `HanhDong` và `QUYEN_OPS`)
- Modify: `app/src/app/api/v1/ops/source-groups/route.ts` (nhánh POST `set-title`; nhánh GET `?history=`)
- Modify: `app/src/lib/so-don-vi.ts` (`DonViRow` + câu đọc thêm `title`, `description`, `meta_version`)
- Modify: `app/tests/quyen-bon-vai.test.tsx` (hàng ma trận cho `unit.title_edit`, chỉ khi ma trận liệt khoá bằng tay)
- Create: `app/tests/so-nhom-tieu-de.test.tsx`

**Interfaces:**
- Consumes: cột và bảng của Task 1; `findSourceNames`, `docSourceNameEntriesVoi` (`app/src/lib/mask-source-names.ts`); `isAtLeast`/`BAC_VAI` của `ops-access.ts`.
- Produces:
  - `export async function datTieuDe(body: Record<string, unknown>, getUser: () => Promise<User | null>, opts?: { db?: Pick<Pool, "connect"> }): Promise<{ status: number; body: Record<string, unknown> }>`. Thân yêu cầu `{ unitCode: string, title?: string | null, description?: string | null, expectedVersion: number }`. Khoá vắng nghĩa là giữ nguyên giá trị cũ; chuỗi rỗng sau khi cắt nghĩa là xoá về NULL. Kết quả 200 là `{ ok: true, version, title, description }` hoặc `{ ok: true, unchanged: true, version }`; 409 là `{ error, current: { title, description, meta_version } }`.
  - `export async function docLichSuTieuDe(unitCode: string, db?: Pick<Pool, "query">): Promise<{ version: number; actor: string; at: string; before: TieuDe; after: TieuDe }[] | null>`. Trả `null` khi không có đơn vị (route trả 404).
  - `export type TieuDe = { title: string | null; description: string | null }`.
  - `export const TRAN_TIEU_DE = 120`, `export const TRAN_MO_TA = 2000`.

- [ ] **Step 1: Viết ca đỏ** trong `so-nhom-tieu-de.test.tsx`. Khuôn: `so-nhom.test.tsx` (lược đồ tạm, `dungSauGop` + áp 142, `taoNguoi(sc, vai)` của `helpers/phien-thu`, gọi `POST`/`GET` thật của route). Các ca:
  - `ON19-AC-4`: hai lần sửa trên S03 nhom (mô tả hai dòng); 2 dòng audit; history giảm dần; `original_name` không đổi. Ma trận loại đơn vị 3 phần tử (nhom, vung, market) đều 200. Phụ: history của mã không có → 404.
  - `ON19-AC-5`: ma trận 8 phần tử × 3 assert. Phụ: chuỗi rỗng sẽ xoá; NBSP được cắt (Review Focus 1); hai lời gọi song song cho một 200 + một 409 (Review Focus 2); mã sai hoa thường → 404 (Review Focus 3).
  - `ON19-AC-6`: không cookie → 401; `viewer` → 403; Bearer `OPS_API_TOKEN` → 403; `ops` → 200; `QUYEN_OPS["unit.title_edit"]` deepEqual `{ vai: "ops", bearer: false }`.
  - `ON19-AC-7`: `source_registry` mẫu của lược đồ tạm có `real_name` `Nguonthu Demo` mã `S0X`. Tiêu đề và mô tả chứa tên đều → 400, body có `S0X`, không có `nguonthu` (bỏ qua hoa thường). Đối chứng `Nhóm Ocean Park căn hộ` → 200.
  - `ON19-AC-8`: trigger tạm `BEFORE INSERT ON ops_audit` ném lỗi → 500, sổ và history không đổi; gỡ trigger → 200; `docSoDonVi` có ba khoá mới đúng giá trị.
- [ ] **Step 2: Chạy, kỳ vọng đỏ.** Lệnh `bash db/db-thu.sh oneinvest_suite_on19a --chay-trong bash -c 'cd app && node --import tsx --test tests/so-nhom-tieu-de.test.tsx'`.
- [ ] **Step 3: Thêm khoá quyền** vào `ops-access.ts` (comment một dòng: «ON19 Hỏi-1 30/11: người vận hành sửa tiêu đề, mô tả; như unit.card_decide»).
- [ ] **Step 4: Viết `so-nhom-tieu-de.ts`.** Thứ tự bước theo mục «Ghi» của design doc: chuẩn hoá → tầng A → BEGIN, `SELECT … FOR UPDATE` → so phiên bản → trùng thì ROLLBACK + 200 unchanged → UPDATE `meta_version = meta_version + 1` → INSERT history → INSERT `ops_audit` qua `ghiAuditTrong` (`app/src/lib/audit.ts`) → COMMIT. Lỗi CHECK `23514` → 400; lỗi khác → ROLLBACK + 500.
- [ ] **Step 5: Nối route** (`kiemQuyen(req, "unit.title_edit")` cho POST, `kiemQuyen(req, "ops.read")` cho GET `?history=`) và thêm ba cột vào `docSoDonVi`.
- [ ] **Step 6: Chạy lại, kỳ vọng xanh.** Chạy thêm `executors.test.so_nhom_app`, `executors.test.quyen_bon_vai`, `cd app && npx tsc --noEmit && npm run lint`; kỳ vọng xanh. Nếu ma trận bốn vai không tự liệt khoá mới thì thêm hàng, giữ nguyên ý các ca cũ.
- [ ] **Step 7: Phá thử.** Bốn bản sao thư viện/route, mỗi bản đúng một ca đỏ với thông điệp ghim: bỏ INSERT history · bỏ so `expectedVersion` (kể cả coi thiếu là bỏ qua) · route gọi `kiemQuyen(req, "ops.read")` cho `set-title` · bỏ bước `findSourceNames` · COMMIT trước INSERT audit. Probe `probes/dot-bien-app.mjs` cùng cơ chế Task 1; ghi `probes/dot-bien-app.txt`.
- [ ] **Step 8: Commit** `feat(ops): set-title ghi tiêu đề, mô tả sổ nhóm có lịch sử và audit (ON19)`.

### Task 3: Hồ sơ áp máy thu và probe không lên cloud

**Phục vụ:** E9 · **independent:** false (cần tên tệp 142 của Task 1)

**Files:**
- Create: `_acceptance/so-nhom-tieu-de-mo-ta/ap-may-thu.md`
- Create: `_acceptance/so-nhom-tieu-de-mo-ta/probes/ap.mjs`

**Interfaces:**
- Consumes: `db/migrations/142_so_nhom_tieu_de_mo_ta.sql` (khối `LUI-142`); `CLOUD_ALLOW` export của `pipeline/sync-cloud.mjs` (import thật; chưa export thì đọc qua hàm đang export — không regex chữ).

- [ ] **Step 1: Viết `probes/ap.mjs`.** Kiểm theo `expected` của E9: năm mục, thân không rỗng, một tệp migration 142, cloud không nhắc. Đối chứng tự chạy trên hai bản sao trong thư mục tạm: một bản bỏ mục «Cách lùi», một bản xoá thân «Số chạy thử»; mỗi bản phải ra đúng câu `thiếu mục: Cách lùi` / `mục rỗng: Số chạy thử`. In `ON19-AP OK` khi bản thật đạt và cả hai đối chứng đỏ.
- [ ] **Step 2: Chạy `node _acceptance/so-nhom-tieu-de-mo-ta/probes/ap.mjs`, kỳ vọng đỏ** vì chưa có hồ sơ.
- [ ] **Step 3: Viết `ap-may-thu.md`** gồm năm mục:
  - Lệnh áp: `psql` qua `docker exec -e PGPASSWORD=… one-invest-db psql -h 127.0.0.1`. Lệnh gọi theo TCP, vì socket hỏng xác thực peer (bài học ZC27).
  - Số chạy thử: số đơn vị theo `source_code`/`unit_type` lúc đo chỉ-đọc trên máy thu, kèm lệnh đếm. Kỳ vọng sau áp: mọi dòng `meta_version = 0`, history 0 dòng.
  - Sao lưu trước: `pg_dump -t collection_units -Fc`.
  - Cách lùi: khối `LUI-142`, kèm lời giữ: lùi khi đã có tiêu đề thì mất tiêu đề, nên sao lưu là bản giữ.
  - Lệnh kiểm sau: ba cột, bảng, bốn trigger qua `information_schema`/`pg_trigger`.

  Hồ sơ ghi rõ: áp sau khi PR gộp, từ `main` của checkout chính, theo chữ ký Cổng Bằng chứng; không áp Supabase.
- [ ] **Step 4: Chạy lại, kỳ vọng xanh** (`ON19-AP OK`).
- [ ] **Step 5: Commit** `docs(acceptance): ON19 hồ sơ áp máy thu và probe không lên cloud`.

---

Kết S3: hợp đồng `status: implemented`, đẩy nhánh, báo GS sha40. Mọi eval chấm được trên M5: cụm dùng một lần, không buộc máy thu.
