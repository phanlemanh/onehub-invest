# GT7 ngan-bai-da-gop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Ngăn «Bài đã gộp» trong hồ sơ tin S03 (/ops/data-flow) và bảng «Gom tin S03» (/ops/quality).

**Architecture:** Bản chữ gom bằng `normText` của bộ đọc (JS) — đo 01/12: chuẩn hoá bằng SQL lệch 265/3.000 bài thật, nên không dùng
SQL. Ngăn: server action đọc bài của MỘT tin, gom ở máy chủ, che SĐT rồi mới trả. Bảng: `refresh-data-flow.mjs` nạp khoá bản chữ từng bài
vào bảng tạm `flow_s03_ban_chu` của phiên (khuôn DF6 `flow_s03_branch`), `600_data_flow.sql` tính khối `gomTin` khi cờ bật.

**Spec:** `docs/superpowers/specs/2026-12-01-ngan-bai-da-gop-design.md` · `_acceptance/ngan-bai-da-gop/contract.md`.

## Global Constraints

- Chữ bài chỉ ở máy thu, vai Vận hành (`xemNoiDungTin`); che SĐT trước khi rời máy chủ. Không import `pipeline/` từ mã app (test được).
- `normText` của app là bản chép một dòng của `pipeline/lib/norm-text.mjs`; test so hai bản trên 1.000 bài thật.
- Khối `gomTin`: cửa sổ 30 ngày VN, khoá «người» = `sender_name`, tên khớp `source_registry.real_name` → NULL; không chữ bài, SĐT, `sender_id`.
- Câu trên màn (nguyên văn): «Chữ bài chỉ hiện cho vai Vận hành.» · «Bài đã gộp chỉ có ở máy thu.» · «Chưa tính — chờ lượt làm tươi dòng chảy».

## Review Focus

- Tin không có bài trong `stg_zalo_posts` (bài đã dọn) → «0 bài», không lỗi (Task 2).
- Bài trùng `post_id` nhiều bản chụp → lấy bản chụp mới nhất, như 600 (Task 2, 3).
- Chữ rỗng/NULL → một bản chữ rỗng, không văng (Task 2).
- Tên nhóm NULL → «(không tên)» ở bảng, không gộp với nhóm khác (Task 3).
- SĐT dính liền chữ («LH0912345678») → vẫn che (Task 1).

---

### Task 1: `cheSdt` — AC-3 (ma trận)
- Files: Create `app/src/lib/ops/che-sdt.ts`; Test `app/tests/ngan-bai-da-gop.test.tsx`. independent: false. Phục vụ E3.
- Produces: `cheSdt(text: string): string`, `SDT_DO: RegExp` không export (bộ dò độc lập nằm trong test).
- Mẫu: `(?<!\d)(?:\+?84|0)(?:[.\-\s]?\d){8,10}(?!\d)`, giữ đuôi nhóm nghìn như `laDuoiNhomNghin` của bộ đọc.

### Task 2: bản chữ của một tin — AC-1, AC-2, AC-4, AC-5
- Files: Create `app/src/lib/ops/bai-da-gop.ts`, `app/src/app/ops/data-flow/actions.ts`; Modify `record-sheet.tsx`, `data-flow-content.tsx`
  (che `postText`); Test cùng tệp. independent: false. Phục vụ E1, E2, E4, E5.
- Produces: `normText(s)`, `gomBanChu(bai: BaiTho[]): BaiDaGop` (thuần), `docBaiDaGop(offerId, { query, mode, xem }): Promise<BaiDaGop | { khongQuyen } | { cloud }>`,
  action `layBaiDaGop(offerId)`; `BaiDaGop = { nBai, nBanChu, nNhom, banChu: { chu, lan, nhom: string[], soNhom, tu, toi }[], conLai, khoa: { loai, phuong, gia, dienTich, pn } }`.

### Task 3: khối `gomTin` — AC-6
- Files: Create `pipeline/lib/ban-chu-s03.mjs` (`napBanChu(c)`), `pipeline/scripts/gom-tin-600.test.mjs`; Modify `pipeline/refresh-data-flow.mjs`
  (gọi `napBanChu` trong `chayLamTuoi`), `pipeline/sql/600_data_flow.sql` (CTE `gom_*`, khoá `gomTin` khi cờ `oneinvest.flow_ban_chu`).
  independent: false. Phục vụ E6.
- Produces: `facts.gomTin = { ngay: [{ ngay, bai, tin, banChu, baiTin, banChuTin }], nhom: [{ ten, bai, tin, banChu }], nguoi: [...] }`.

### Task 4: bảng trên /ops/quality — AC-7
- Files: Create `app/src/components/ops/quality/gom-tin.tsx`; Modify `app/src/app/ops/quality/page.tsx`, `data-flow-queries.ts` (đọc khối);
  Test cùng tệp app. independent: false. Phục vụ E7.

### Task 5: nhìn — AC-8 (ui-check ở S4); lint + typecheck app.
