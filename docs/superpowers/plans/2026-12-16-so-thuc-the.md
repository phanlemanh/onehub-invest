# BT2 sổ thực thể — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sổ YAML máy đọc 12 thực thể lõi + lệnh kiểm đỏ khi sổ lệch DB dựng từ migration, `CONTEXT.md` hay `docs/adr/`.

**Architecture:** Hàm thuần ở `pipeline/so-thuc-the/lib.mjs` (đọc sổ, kiểm tĩnh, kiểm lược đồ trên một `pg.Client`), vỏ CLI
`kiem.mjs` (rào DB, mã thoát), vỏ thứ hai `kiem-khoi-to-chuc.mjs` (diff `CONTEXT.md` và phạm vi tệp, hàm thuần + git). Test
`kiem.test.mjs` cấy sai trên bản sao của chính sổ thật và chạy trên DB lượt mà `db-thu.sh` trỏ sẵn.

**Tech Stack:** Node ESM, `pg`, `yaml` (đã có trong `pipeline/package.json`), `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-16-so-thuc-the-design.md` · hợp đồng `_acceptance/so-thuc-the/contract.md` (đã duyệt
16/12) · `_acceptance/so-thuc-the/evals.yaml`.

## Global Constraints

- Sổ chỉ được kiểm: không sinh kiểu, migration hay tài liệu; không tệp dưới `db/migrations/` (AC-10).
- `CONTEXT.md` chỉ thêm đúng một khối `**Tổ chức**:` (AC-8); sổ trỏ nhãn, không chép nghĩa.
- Lệnh kiểm chỉ đọc; `DATABASE_URL` vắng → mã 2; chỉ nhận DB `oneinvest_suite_*` hoặc mọi tên khi `CI=true` (AC-6).
- Mọi dòng lệch: `so-thuc-the: <id>[.<quan hệ>]: <điều sai>`; mã 0 sạch · 1 lệch · 2 không kiểm được.
- Tài liệu chỉ mã nguồn `S0x`.

## Review Focus

1. Sổ YAML hỏng cú pháp hay không phải danh sách → mã 2 «không đọc được sổ», không ném ngăn xếp (ca `AC-2/so-hong`).
2. `reso` là chuỗi con của tên khác (`Property` trong `UniversalPropertySubId`) → đỏ (so nguyên từ, ca AC-5).
3. Cột khoá chỉ có unique index một phần (`WHERE …`) không tính là UNIQUE → đỏ (`areas.admin_code`, ca AC-3).
4. Khoá ngoại nhiều cột hay trỏ đúng bảng khác cột → đỏ (ca AC-4 bảng tạm).
5. DB phụ tên bị rào nhưng `CI=true` kế thừa từ `db-thu.sh` → tiến trình con của ca rào phải xoá `CI` (ca AC-6).

---

### Task 1: Sổ và lệnh kiểm (`lib.mjs`, `kiem.mjs`, `so-thuc-the.yaml`) — phục vụ E1, E2, E3, E4, E5, E5b, E6 · independent: false

**Files:** Create `pipeline/so-thuc-the/{so-thuc-the.yaml,lib.mjs,kiem.mjs}`.

**Interfaces (Produces):**
- `LOI: string[]` — 12 id lõi.
- `docSo(tep: string): object[]` — ném `LoiSo` khi không đọc được.
- `kiemTinh(so: object[], { goc: string }): string[]` — dòng lệch (không tiền tố `so-thuc-the: `).
- `kiemDb(so: object[], client: pg.Client): Promise<{ loi: string[], chiToiBang: number }>`.
- `demQuanHe(so): number`.
- CLI: `node kiem.mjs [--so <tệp>] [--chi-tinh]`.

- [ ] Viết sổ 12 mục theo bảng của design (cột thật đã đọc trên cụm dùng một lần 16/12).
- [ ] `kiemTinh`: khuôn mục (bảng `TRUONG_BAT_BUOC` xuất ra cho test), kiểu cho phép, id trùng, thiếu lõi, thuật ngữ (nhãn `^\*\*…\*\*:`),
  RESO nguyên từ trong dòng `RESO:` của khối, ADR có tệp, đích quan hệ có, trường phát biểu thuộc `enums.assertion_field`, tài liệu tệp
  có và chứa khoá.
- [ ] `kiemDb`: bảng/view có; cột có; khoá là PK hoặc UNIQUE đơn cột (ràng buộc hoặc unique index không vị từ); `loc.gia_tri` trong
  CHECK của `loc.cot`; cột `qua` có; `khoa_ngoai` → FK một cột từ `qua` tới bảng giữ + khoá của đích; `mang_khoa` → `data_type = ARRAY`.
- [ ] `kiem.mjs`: rào DB theo Global Constraints; in tổng kết `12 thực thể có định nghĩa máy đọc · <n> quan hệ (<k> chỉ kiểm tới bảng) · 0 lệch`.
- [ ] Verify: `node pipeline/so-thuc-the/kiem.mjs --chi-tinh` mã 0 (sau Task 3), `bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node pipeline/so-thuc-the/kiem.mjs` mã 0.

### Task 2: Lệnh kiểm khối «Tổ chức» và phạm vi (`kiem-khoi-to-chuc.mjs`) — phục vụ E8, E10 · independent: true

**Interfaces (Produces):** `kiemKhoiToChuc(diffU0: string): string[]`, `kiemPhamVi(tep: string[], tepMoi: string[]): string[]`,
`CHO_PHEP: RegExp[]`; CLI `--context` | `--pham-vi`.

- [ ] Hàm thuần trên chuỗi `git diff -U0` và danh sách tệp; vỏ gọi `git merge-base HEAD origin/main`.
- [ ] Thông điệp ghim: «thiếu _Avoid_», «dòng thêm ngoài khối Tổ chức», «có dòng bị xoá hay sửa», «khối Tổ chức thêm <n> lần»,
  «tệp ngoài phạm vi: <tệp>».

### Task 3: Khối «Tổ chức» trong `CONTEXT.md` — phục vụ E8, E8b · independent: true

- [ ] Thêm một khối ngay sau «Danh bạ người»: định nghĩa, `- Code:` + `RESO: … BuilderName`, `_Avoid_`, nói hiện trạng `builder_name`.
- [ ] Verify: `node --test pipeline/scripts/vocab.test.mjs` xanh; `node pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs --context` mã 0.

### Task 4: Test và xếp vào bộ pipeline — phục vụ E2–E8, E10, E7, E7b · independent: false (cần Task 1–3)

**Files:** Create `pipeline/so-thuc-the/kiem.test.mjs`; Modify `pipeline/test-nua.json` (nửa `a`), `pipeline/package.json` (mẫu `'so-thuc-the/*.test.mjs'`).

- [ ] Ca dương trên sổ thật, ma trận AC-2 sinh từ `TRUONG_BAT_BUOC` × {vắng, rỗng} có assert đếm, ca AC-3/AC-4/AC-5/AC-6/AC-8/AC-10 với chuỗi
  ghim nguyên văn của `evals.yaml`, ca giới hạn «chỉ kiểm tới bảng».
- [ ] Verify: `bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node --test --test-concurrency=1 pipeline/so-thuc-the/kiem.test.mjs`
  xanh; `node --test pipeline/scripts/chia-nua.test.mjs` xanh; phá thử một chuỗi ghim thấy đỏ.
