# Thiết kế — sổ nhóm lưu tiêu đề chuẩn hoá và mô tả đặc trưng (ON19 `so-nhom-tieu-de-mo-ta`)

Hàng ON19, nền của QD1a–QD1c (Mạnh 24/10). Quyết build: Mạnh «Build cả bốn» 2026-11-10T13:15:48Z (sổ luật đợt dot0-cam-mau
dòng 892). Hạng T3: chạm `db/migrations/**` và `app/src/app/api/v1/ops/**`. Đứng trên PL12 (`so-nhom-mot-noi`, đã gộp): thêm
trường vào đúng sổ `collection_units`, không dựng sổ thứ hai. ON20 (màn sửa, lệnh `unit.update_meta` từ cloud) đứng sau.

## Bối cảnh trên main (71ba3d83b)

- `collection_units` (048): `unit_code` máy cấp và khoá; `original_name` lấy từ `name` lúc chèn nhưng KHÔNG được khoá sau
  chèn — trigger `collection_units_khoa_ma` chỉ khoá `unit_code`, `unit_type`. `name` của S03 là chữ giữ chỗ dùng chung;
  `note` đã có người dùng (`pipeline/khai-so-nhom.mjs` ghi thẻ `[ma] …`). Không có cột tiêu đề hay mô tả.
- View `source_groups` (048) liệt cột cũ cố định: thêm cột vào bảng không đổi view.
- Ghi sổ hôm nay: action `set-meta` của `app/src/app/api/v1/ops/source-groups/route.ts` → `khaiDonVi` (`app/src/lib/so-don-vi.ts`):
  `SELECT … FOR UPDATE`, UPDATE, `ops_audit` cùng giao dịch; quyền qua `kiemQuyen(req, "unit.update_meta")` (admin, không bearer).
- Khuôn lịch sử có sẵn: thẻ địa chỉ nhóm (108) — `version` trên bảng chính + bảng `*_history (before, after jsonb)`, ghi cùng
  giao dịch, lệch `version` → 409 (`app/src/lib/the-dia-chi-nhom.ts`). Khuôn chặn sửa/xoá bằng trigger: 079, 059.
- Sổ, thẻ nhóm không lên cloud (`pipeline/sync-cloud.mjs` CLOUD_ALLOW, `push-ops-facts.mjs` không nhắc).
- RM2 (mục đích nhóm bán/thuê/cả hai, «giao cùng ON19») đã có chỗ: ô `purpose` của thẻ địa chỉ nhóm (108, TG1). Vòng này
  không thêm cột mục đích.

## Phương án

**Lưu (migration 142 — số GS giữ chỗ trong `SO-MIGRATION.md`).**
- `collection_units` thêm `title text`, `description text`, `meta_version integer NOT NULL DEFAULT 0`. CHECK có tên:
  `collection_units_title_chk` (NULL, hoặc đã cắt khoảng trắng hai đầu và dài 1–120 ký tự),
  `collection_units_description_chk` (NULL, hoặc đã cắt và dài 1–2000). Không đụng `name`, `note`, view `source_groups`.
- Bảng `collection_unit_meta_history (id bigserial, unit_code text NOT NULL, version int NOT NULL, actor text NOT NULL,
  at timestamptz NOT NULL DEFAULT now(), before jsonb NOT NULL, after jsonb NOT NULL, UNIQUE (unit_code, version))` — mỗi lần
  sửa một dòng, `before`/`after` mang `{title, description}`. Chỉ thêm: trigger chặn UPDATE, DELETE (dòng) và TRUNCATE (câu).
- Trigger `collection_units_khoa_ten_goc` (BEFORE UPDATE OF original_name): `OLD.original_name` khác NULL mà giá trị mới khác
  → ném lỗi nêu tên trigger. NULL → giá trị vẫn được (048 chạy lại phần lấp).
- Migration áp lại được (IF NOT EXISTS, DROP TRIGGER IF EXISTS); chỉ máy thu, không Supabase.

**Ghi (route ops có audit).** Action `set-title` trên route `source-groups`, thân `{ unitCode, title, description,
expectedVersion }`. Thư viện mới `app/src/lib/so-nhom-tieu-de.ts`:
1. Quyền `kiemQuyen(req, "unit.title_edit")` — hành động mới trong `QUYEN_OPS` (Hỏi-1: vai tối thiểu), `bearer: false`.
   Không phiên → 401; vai thấp hơn hay bearer máy → 403.
2. Chuẩn hoá: cắt khoảng trắng hai đầu, gộp chuỗi rỗng thành NULL (xoá); quá 120/2000 ký tự → 400; thiếu `unitCode` hay
   `expectedVersion` không phải số nguyên ≥ 0 → 400.
3. Chặn tên nguồn thật (tầng A): `findSourceNames` của `app/src/lib/mask-source-names.ts` trên tiêu đề và mô tả với danh sách
   `docSourceNameEntriesVoi` → có chỗ khớp thì 400, câu lỗi chỉ nêu mã nguồn S0x, không lặp lại chữ đã gõ.
4. Một giao dịch: `SELECT … FOR UPDATE` (404 khi không có), `meta_version <> expectedVersion` → 409 kèm bản hiện tại; giá trị
   mới bằng giá trị cũ → 200 `unchanged: true`, không thêm phiên bản, không audit; còn lại UPDATE (`meta_version + 1`), một
   dòng history, một dòng `ops_audit` (action `unit.update_meta`, detail `{thao_tac:"set-title", unit_code, version, from, to}`),
   COMMIT. Bất kỳ bước nào ném → ROLLBACK, không bảng nào đổi.

**Đọc.** `docSoDonVi` trả thêm `title`, `description`, `meta_version`. Route GET `?history=<unitCode>` (quyền `ops.read`) trả
mọi phiên bản mới trước cũ `{version, actor, at, before, after}` — «bản trước còn đọc được». Tên gốc vẫn là
`original_name`, không ai ghi đè.

**Máy thu, không cloud.** Không đổi CLOUD_ALLOW, `push-ops-facts`. Tiêu đề, mô tả là tầng C (tên nhóm tầng C, ON1) nên lên
cloud được, nhưng đưa lên là lời riêng — đi cùng ON20/TV11. Hồ sơ áp DB máy thu `_acceptance/so-nhom-tieu-de-mo-ta/ap-may-thu.md`
đủ năm thứ.

## Lựa chọn đã loại

- Ghi tiêu đề vào `name` hay `note`: `name` S03 là chữ giữ chỗ dùng chung, `note` đã có người ghi → đè dữ liệu.
- Một bảng sổ thứ hai cho tiêu đề: trái ghi chú hàng («thêm trường vào đúng một sổ») và lời GS.
- Lịch sử chỉ trong `ops_audit.detail`: audit không có khoá theo đơn vị và không chặn xoá; «bản trước» cần đọc theo đơn vị.
- Dùng lại khoá quyền `unit.update_meta` (admin): xem Hỏi-1.

## Câu chỉ người biết

- **Hỏi-1 — ai được sửa tiêu đề, mô tả.** Khuyến nghị: vai `ops` trở lên (khoá mới `unit.title_edit`), như tiền lệ thẻ
  địa chỉ nhóm (`unit.card_decide`, Hỏi-1 TG1 16/11) và ON20 ghi vai «Người vận hành». Lối khác: giữ admin như `set-meta`
  — người vận hành không tự sửa được, mọi tiêu đề qua quản trị viên.
- **Hỏi-2 — đơn vị nào có tiêu đề.** Khuyến nghị: mọi đơn vị của sổ (nhóm S03, S05, vùng S06, market S02) — cột chung, không
  thêm luật. Lối khác: chỉ đơn vị loại `nhom` — route trả 400 cho vùng/market, đổi sau phải sửa route.

## Ngoài phạm vi

Màn sửa và nút «Gợi ý» (ON20); quy ước tiêu đề chuẩn (ON20 đề xuất ở Cổng Phạm vi của nó); bộ áp lệnh `unit.update_meta` từ
cloud (TV4/ON20); đưa tiêu đề, mô tả lên cloud; agent đọc mô tả (QD1c, hàng sau); mục đích bán/thuê (đã ở thẻ địa chỉ nhóm).

## Đo

- Ca DB (`pipeline/scripts/so-nhom-tieu-de.itest.mjs`, cụm dùng một lần `db/db-thu.sh --chay-trong`): migration hai lần,
  CHECK, khoá tên gốc, chỉ thêm của history, view cũ không đổi.
- Ca route (`app/tests/so-nhom-tieu-de.test.tsx`, cụm dùng một lần): sửa hai lần → hai dòng audit + hai phiên bản; 401/403;
  409; 400; chặn tên nguồn; giao dịch cuốn lại khi audit hỏng.
- Hồi quy: `so_nhom`, `so_nhom_app`, `quyen_bon_vai`.
- Mỗi phép đo mới có cặp hai chiều trên cùng fixture (MEASURE-BIRTH).
