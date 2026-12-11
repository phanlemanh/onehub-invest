# DA15 kho-thuoc-tinh-du-an Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Dự án, phân khu ghi được 27 trường thành phát biểu có nguồn; chủ đầu tư truyền xuống toà.

**Architecture:** Migration 162 mở `field_assertions` cho khoá `node:<id>`, thêm trigger miền giá trị, rào `asset_nodes.meta`, hai view. Một lệnh
Node truyền chủ đầu tư, mặc định chỉ đếm. Sổ từ vựng và kiểm đêm đi cùng.

**Tech Stack:** PostgreSQL, Node `.mjs`, `node --test`, `db/db-thu.sh`.

**Spec:** `docs/superpowers/specs/2026-12-04-kho-thuoc-tinh-du-an-design.md` · hợp đồng `_acceptance/kho-thuoc-tinh-du-an/contract.md`.

## Global Constraints

- 70 ô được phép (D 26, P 24, T 20). Bảng kỳ vọng trong test viết tay, không đọc từ migration hay sổ.
- Không khai `source_system_name`, `originating_system_name`; nguồn chỉ là mã `S0x`.
- Không DDL, không ghi cloud. Không ghi DB máy thu trước chữ ký Cổng Bằng chứng.
- Test chạm DB chỉ qua `db/db-thu.sh … --chay-trong`, khi giữ `s4`; không chạy lẻ trên Mac mini. Đường nền: hỏi GS trước khi viết mã.
- Test cũ chỉ sửa AXES, NHAN, số đếm ở `pipeline/scripts/vocab.test.mjs`; `pipeline/test-nua.json` chỉ thêm tệp.
- Gộp sau DA14, phanlemanh/onehub-invest#665, CG11.
- Thứ tự đặt tên ca: `KTT-AC-<n>`; mỗi đột biến một ca, tên ca nêu đột biến.

## Review Focus

- Nút nghỉ giữa lúc còn phát biểu sống: view không hiện, dòng không mất (Task 2).
- Hai lượt `--ghi` chạy cùng lúc: không nhân dòng (Task 3).
- `meta` là NULL hay không phải object: rào không nổ (Task 1).
- Vòng lặp `parent_id`: dừng ở 16 nấc, đếm vào «lệch» (Task 3).
- Giá trị chữ chỉ có dấu cách: từ chối (Task 1).

### Task 1: Migration 162 và rào ghi

**Files:** Create `db/migrations/162_kho_thuoc_tinh_du_an.sql`, `pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs`,
`_acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh`. Modify `pipeline/test-nua.json`.

**Produces:** hàm `field_assertions_node_162()`, `asset_nodes_meta_162()`; chỉ mục `field_assertions_node_source_uq`
`(subject_key, field, split_part(rule_id, ':', 1)) WHERE retracted_at IS NULL AND resource_name IN ('Subdivision','Complex') AND method <> 'hitl' AND field <> 'documents_available'`.

- [ ] Viết ca `KTT-AC-1` (70 ô; nút `building` cũ; phân khu dưới phân khu; 4.200.000 m²), `KTT-AC-2` (ô cấm, sai khoá `node:0` `node:012` `node:abc`,
  nút nghỉ, sai loại, hai biên mỗi miền, thiếu mã nguồn), `KTT-AC-3` (danh sách cũ; 100.000 nhận, 100.001 từ chối; áp hai lần), `KTT-AC-7`
  (Ecopark, giá trị khác thì dừng, rào INSERT và UPDATE, bốn bộ đúc S06 S08 S09 S16, chạy lại 026, `meta` NULL). Chạy: đỏ vì chưa có migration.
- [ ] Viết migration theo thứ tự: chốt tiền đề 131 và 113 → ba CHECK → thân `field_assertions_vat_the_082` (giữ luật 131, thêm luật nút) → thân
  `field_assertions_gia_tri_113` (trần chỉ cho `Property`, `Unit`) → trigger 162 → chỉ mục → gỡ `legal_note` kèm `ops_audit` → rào `asset_nodes` →
  `ref_lookup`. Chạy lại an toàn. Chạy test: xanh.
- [ ] Đột biến E1, E2, E3, E7: mỗi cái đỏ đúng ca. Commit.

### Task 2: Hai view

**Files:** Modify migration 162, tệp test.
**Produces:** `v_node_attributes(node_id, node_type, field, value, conflict, n_sources, evidence_tier, assertion_ids)`;
`v_project_attributes(node_id, node_type, <27 trường trừ building_id>)` một dòng mỗi nút đang dùng.

- [ ] Viết ca `KTT-AC-4` theo E4: tám ca, hai nguồn cùng giá trị, nguồn đổi giá trị, giấy tờ, năm cặp so, cặp toạ độ, mọi hoán vị thứ tự; nút nghỉ
  còn phát biểu. Chạy: đỏ.
- [ ] Viết hàm `assertion_compare_key(p_field text, p_value text) returns text` IMMUTABLE theo quy tắc §4 và hai view. Chạy: xanh.
- [ ] Bốn đột biến E4. Commit.

### Task 3: Truyền chủ đầu tư

**Files:** Create `pipeline/lib/ke-thua-chu-dau-tu.mjs`, `pipeline/ke-thua-chu-dau-tu.mjs`.
**Produces:** `tinhKeThua({toa, nut, giaTri, rieng, dangSong}) → {ghi:[], rut:[{id, lyDo}], lech:[], mauThuan:[]}` (hàm thuần);
`chay({client, ghi}) → số đếm`; CLI `--ghi`.

- [ ] Viết ca thuần cho `tinhKeThua` (bảy ca toà, tám kiểu thay đổi, vòng `parent_id`), ca DB `KTT-AC-5`, `KTT-AC-6` (gồm hai lượt cùng lúc, đích
  ngoài máy với cổng nghe giả). Chạy: đỏ.
- [ ] Viết lệnh: kiểm host là localhost trước khi nối; một giao dịch; khoá tư vấn `pg_advisory_xact_lock`; rút trước, ghi sau. Chạy: xanh.
- [ ] Đột biến E5, E6. Commit.

### Task 4: Sổ từ vựng và kiểm đêm

**Files:** Modify `pipeline/mappings.yaml`, `pipeline/dq-enum-vocab.mjs`, `pipeline/scripts/vocab.test.mjs`, `CONTEXT.md`; sinh lại ba tệp từ vựng.
**Produces:** bảy trục mới `project_scale, sales_status, land_use_term, delivery_standard, development_status, common_interest,
documents_available`; `KIEM_TRUONG_NOI` (trường → resource được phép) trong `dq-enum-vocab.mjs`.

- [ ] Viết ca `KTT-AC-8` (đối chiếu `discovery/dd-2.1-trich.json`, sáu dấu cho mỗi extension, mã trigger bằng mã sổ, ba dòng hỏng chèn thẳng). Đỏ.
- [ ] Sửa sổ; chạy lệnh sinh từ vựng; thêm kiểm đêm; cập nhật AXES, NHAN, số đếm. Chạy `vocab --check`, `--check-db`, test: xanh.
- [ ] Đột biến E8. Commit.

### Task 5: Hồ sơ áp và chạy thử

**Files:** Create `_acceptance/kho-thuoc-tinh-du-an/ap-may-thu/{ho-so-ap.md,lui-162.sql,kiem-sau.sql}`, `probes/ap-thu-ban-chep.sh`; khoá executor
trong `_acceptance/config.yaml` nếu evals cần.

- [ ] Viết `lui-162.sql` theo thứ tự §7 thiết kế; hồ sơ đủ năm thứ, nêu dòng Ecopark sẽ đổi ở cloud lượt sync kế.
- [ ] Viết probe E9 (từ chối tên DB không phải bản chép; băm trước, sau; lùi hai lần). Chạy trên bản chép khi giữ `s4`.
- [ ] Chạy E10 khi giữ `s4`. Cập nhật ROADMAP §2, contract sang `implemented`. Commit, đẩy.
