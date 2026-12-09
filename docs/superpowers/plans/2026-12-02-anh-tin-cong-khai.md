# AC1 Ảnh đầu công khai của tin — vòng 1 nền — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (tuần tự — M5
> tải cao). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng phần nền cho ảnh đầu công khai của tin: migration `media_public` (lên cloud) + sổ kiểm `media_anh_kiem` (máy thu),
lệnh dựng ảnh thu nhỏ không siêu dữ liệu, cổng ảnh bằng model chỉ LOẠI (giấy tờ, lộ dấu nguồn), bộ đẩy hai đích, sync và lệnh
đo. Chấm trên ảnh dựng giả ở M5; mẫu 200 ảnh S03 thật chạy ở Mac mini dưới khoá s4.

**Architecture:** Migration 157. `pipeline/lib/anh-cong-khai.mjs` giữ phần thuần (thu nhỏ bằng `sharp`, tên ngẫu nhiên, khoá công
khai, luật chọn ảnh, ánh xạ kết quả cổng). `agent/src/agents/cong-anh.ts` gọi model với câu hỏi hẹp (dùng lại khung model của
`vlm-anh-s03.ts`). `pipeline/anh-cong-khai.mjs` là lệnh dựng (chọn → thu nhỏ → cổng → đẩy → ghi ánh xạ). Bộ đẩy
`thu-muc` | `supabase` sau một giao diện. `pipeline/scripts/do-anh-cong-khai.mjs` đo, chỉ đọc.

**Tech Stack:** PostgreSQL 16, Node `.mjs` + `node:test`, `sharp`, agent TS (Vercel AI SDK, gateway có sẵn), DB của riêng lượt.

**Spec:** `docs/superpowers/specs/2026-12-02-anh-tin-cong-khai-design.md` + `_acceptance/anh-tin-cong-khai/contract.md`
(AC-1…AC-9, Mạnh duyệt 02/12) + `evals.yaml` (E1–E9b).

## Global Constraints

- Migration số **157** (GS cấp 02/12): `db/migrations/157_media_public.sql` + `db/migrations/lui/157_media_public.sql`. Khuôn
  `media_public` đúng PB4 (đã ký): bảy cột + `created_at`.
- Hỏi-1 (Mạnh 02/12): đích `supabase` là Supabase Storage thùng công khai; lượt đầu chỉ S03; chạy SAU Cổng Bằng chứng. Vòng này
  viết bộ đẩy và tệp DDL, KHÔNG đặt thùng, KHÔNG áp DDL, KHÔNG đẩy ảnh thật lên cloud.
- Hỏi-2: tải ảnh S06 là việc ZT (LL đã giao, nấc 1.000) — không trong kế hoạch này; khi có tệp, lệnh dựng đọc được ngay.
- Hỏi-3: cổng chỉ LOẠI ảnh lộ dấu, không che. Hỏi-5: `media_anh_kiem` chỉ máy thu, không vào `FILL`.
- Hỏi-4: sửa chữ luật 6 cho mặt API — GS giao làm ở S3 trên nhánh này (Task 8), một đoạn sửa đổi mỗi chỗ, không đổi chữ khác.
- Luật 7: model chỉ gate, kèm audit (`media_anh_kiem`: model, run_id, quote); đóng khi lỗi. Chỉ ba model được phép (Haiku,
  DeepSeek V4.1 Flash, GLM-5.3 Flash); thân gửi model chỉ có ảnh thu nhỏ + câu hỏi cố định.
- Không bao giờ: URL nguồn, tên miền nguồn, khoá tin, sha nội dung trong `media_public` hay tên tệp; không xoá ảnh gốc (luật 1).
- Trên M5 chỉ test thuần một tệp, concurrency 1, khi `uptime` ≤ 8; itest, suite, đo để lượt S4. E8 chạy Mac mini dưới s4 (GS xếp).

## Review Focus

1. Ảnh CMYK hay 16-bit, ảnh xoay theo EXIF Orientation — xoay đúng rồi mới bỏ siêu dữ liệu; ca ở Task 2.
2. Hai tin chung ảnh nhưng một tin nghỉ — chỉ tin đang chào có dòng; ca ở Task 4.
3. Model trả JSON đúng khuôn nhưng thêm trường lạ, hay `true` dạng chuỗi — sai khuôn → `loi_model`; ca ở Task 3.
4. Đẩy thành công mà ghi DB lỗi — tệp mồ côi trong đích được đếm ở lệnh đo, lượt sau không đẩy lại tệp thứ hai; ca ở Task 4.
5. Đường tệp có ký tự lạ hay symlink ra ngoài gốc kho thô — từ chối như `../`; ca ở Task 4.

---

### Task 1: Migration 157 + từ vựng

**Files:** Create `db/migrations/157_media_public.sql`, `db/migrations/lui/157_media_public.sql`; Modify `pipeline/mappings.yaml`
(trục `media_check_result` với sáu mã `ket_qua` + `label_vi`; `media_public` khai lên cloud, không mang URL), tệp sinh của
`pipeline/vocab.mjs`; Create `pipeline/scripts/anh-cong-khai.itest.mjs` (ca AC-1).

- [ ] Ca AC-1 viết trước: áp hai lần không đổi; CHECK nguồn `^S[0-9]{2}$`, `object_key` `^[A-Za-z0-9_-]{8,128}\.webp$`, UNIQUE;
      năm chuỗi xấu (`/`, `:`, `..`, `?`, `.jpg`) và mã `chotot` bị từ chối nêu ràng buộc; CHECK `ket_qua` sáu giá trị; lùi về đúng
      schema trước (so `pg_dump --schema-only`).
- [ ] Viết migration + lùi; `mappings.yaml`; `node pipeline/vocab.mjs` sinh lại.
- [ ] Commit `feat(db): AC1 migration 157 media_public, media_anh_kiem`.

Verify: `node pipeline/vocab.mjs --check` (M5, thuần). Phục vụ E1, E9, E9b. independent: false.

### Task 2: Lõi thuần — ảnh thu nhỏ, tên, khoá

**Files:** Modify `pipeline/package.json` (+ `sharp`); Create `pipeline/lib/anh-cong-khai.mjs`, `pipeline/lib/anh-cong-khai.test.mjs`.

**Interfaces — Produces:** `thuNho(buffer) → { webp, width, height } | { loi: 'qua_nho' | 'loi_doc' }` (cạnh dài 480, giữ tỉ lệ,
xoay theo EXIF rồi bỏ toàn bộ siêu dữ liệu, cạnh ngắn < 200 → `qua_nho`); `tenTep() → '<22 base64url>.webp'`;
`khoaCongKhai() → '<22 base64url>'`.

- [ ] Ca AC-3 viết trước trên ảnh dựng giả trong test (JPEG 1600×1200 có EXIF GPS, dọc 900×1600, PNG trong suốt, 150×150, tệp
      hỏng): kích thước ±1 px, đọc lại `sharp(…).metadata()` không còn exif/xmp/icc; 1.000 tên không trùng, không chứa khoá
      tin/sha/mảnh URL; chiều đỏ: bỏ bước xoá siêu dữ liệu → ca nêu «GPS còn».
- [ ] Viết hàm cho xanh. Cài `sharp` (`npm install` ở `pipeline/`, M5 — báo GS nếu bị chặn mạng).
- [ ] Commit `feat(pipeline): AC1 ảnh thu nhỏ WebP không siêu dữ liệu, tên ngẫu nhiên`.

Verify: `node --test pipeline/lib/anh-cong-khai.test.mjs` (M5, thuần). Phục vụ E3. independent: false (T3 thêm ca cùng tệp test).

### Task 3: Cổng ảnh (model chỉ loại)

**Files:** Create `agent/src/agents/cong-anh.ts` (câu hỏi cố định → `{giay_to: boolean, lo_nguon: boolean, quote: string}`,
model từ cấu hình, chặn model ngoài ba model được phép TRƯỚC khi gọi); Modify `pipeline/lib/anh-cong-khai.mjs` (`ketQuaCong(tra)`
ánh xạ sang `ket_qua`, sai khuôn/lỗi → `loi_model`), `pipeline/lib/anh-cong-khai.test.mjs` (ca AC-4 với model giả).

- [ ] Ca AC-4 viết trước: sáu đáp model giả → đúng `ket_qua`; dòng sổ có model, run_id, quote; thân gửi chỉ có ảnh + câu hỏi
      (assert không có chữ bài, khoá tin, URL); model lạ bị từ chối trước khi gọi; chiều đỏ: đổi «đóng khi lỗi» thành mở → ca đỏ.
- [ ] Viết mã; `cd agent && npx tsc --noEmit`.
- [ ] Commit `feat(agent): AC1 cổng ảnh công khai chỉ loại giấy tờ, lộ nguồn`.

Verify: `node --test pipeline/lib/anh-cong-khai.test.mjs` + `cd agent && npx tsc --noEmit` (M5, tải ≤ 8). Phục vụ E4. independent: false.

### Task 4: Lệnh dựng — chọn, đẩy, ghi ánh xạ

**Files:** Create `pipeline/anh-cong-khai.mjs` (chọn tin đang chào S03/S06 chưa có dòng; tối đa 3 ảnh mỗi tin; ảnh trùng nội dung
một lần gọi; xét lại `loi_model` và ảnh `cong_khai` chưa có khoá; đẩy thành công → ghi `media_public` + `public_media_key` cùng
giao dịch), `pipeline/lib/day-anh.mjs` (giao diện `day(tep, objectKey)`; đích `thu-muc`; đích `supabase` đọc biến môi trường
thùng, thiếu → thoát khác 0 nêu tên biến, không in giá trị); itest ca AC-2, AC-5.

- [ ] Ma trận AC-2 viết trước (ảnh đầu có tệp · ảnh hai có tệp · bốn ảnh ba đầu bị loại · tin nghỉ · hai tin chung ảnh · `../`)
      + ma trận AC-5 (năm ảnh, đích lỗi lần ba, lượt hai đích lành, lượt ba không đổi, khoá công khai ≠ khoá/băm nguồn) + chiều đỏ
      (gán `media.media_key` → ca nêu tên cột) + Review Focus 2, 4, 5.
- [ ] Viết lệnh và bộ đẩy.
- [ ] Commit `feat(pipeline): AC1 lệnh dựng ảnh công khai, bộ đẩy thư mục và Supabase`.

Verify: lượt S4 (`act_db`). Phục vụ E2, E5. independent: false.

### Task 5: Lên cloud

**Files:** Modify `pipeline/sync-cloud.mjs` (`media_public` vào `FILL`, bảy cột + `created_at`), `pipeline/sync-cloud.test.mjs`;
Create `docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql` (chỉ tạo `media_public` và ràng buộc).

- [ ] Ca AC-6: ma trận cột; `media`, `media_anh_kiem` không lên; chiều đỏ: thêm `media_anh_kiem` vào `FILL` → ca canh bảng cấm đỏ.
- [ ] Commit `feat(pipeline): AC1 media_public lên cloud, tệp DDL catch-up`.

Verify: `node --test pipeline/sync-cloud.test.mjs` (M5, thuần). Phục vụ E6. independent: true.

### Task 6: Lệnh đo

**Files:** Create `pipeline/scripts/do-anh-cong-khai.mjs` (chỉ đọc; nguồn × kind; tập host rút lúc chạy từ `media.media_url`,
không in host); itest ca AC-7.

- [ ] Ca AC-7: số in bằng câu đếm độc lập (lệch 0); dòng cấy host bị CHECK chặn; bộ quét host đếm đúng 3/3 trên ba chuỗi cấy
      ngoài DB; số chuỗi mang host trong `media_public` = 0.
- [ ] Commit `feat(pipeline): AC1 lệnh đo ảnh công khai`.

Verify: lượt S4 (`act_db`). Phục vụ E7. independent: false.

### Task 7: Mẫu thật (chuẩn bị, chạy ở S4)

**Files:** Modify `pipeline/anh-cong-khai.mjs` (`--ban-chep --mau 200 --hat <số> --nguon S03 --dich thu-muc`; trang soát mẫu
HTML ghi ra ngoài kho, chỉ máy thu, nhóm theo `ket_qua`).

- [ ] Viết cờ và trang soát mẫu; không chạy ở M5 (M5 không có kho thô).
- [ ] Commit `feat(pipeline): AC1 lượt mẫu 200 ảnh trên bản chép và trang soát`.

Verify: lượt S4 trên Mac mini dưới s4 (`act_mau`, GS xếp); người soát ghi `_acceptance/anh-tin-cong-khai/evidence/soat-mau.md`
(chỉ số). Phục vụ E8, E8b. independent: false.

### Task 8: Chữ luật 6 cho mặt API (Hỏi-4)

**Files:** Modify `AGENTS.md` (luật 6), `docs/adr/0007-*.md`, `docs/ROADMAP.md` §3.

- [ ] Mỗi chỗ một đoạn sửa đổi theo khuôn có sẵn ở đó: mặt API (PB4) được trả URL ảnh thu nhỏ trong thùng, cùng điều kiện qua
      cổng ảnh như cổng Invest; kèm nguyên văn lời Mạnh «có, sửa luật 6 cho mặt API», ngày 02/12, mã AC1. Không đổi chữ nào khác.
- [ ] Commit `docs(rules): AC1 luật 6 — mặt API trả ảnh thu nhỏ qua cổng ảnh (Mạnh 02/12)`.

Verify: `git diff --stat` chỉ ba tệp, chỉ dòng thêm. Phục vụ AC-9 (bối cảnh), lời giao GS. independent: true.

## Sau S3

Contract → `implemented`; GS xếp lượt S4: M5 chạy E1–E7, E9b (ảnh giả); Mac mini chạy E8 dưới s4; người soát ghi `soat-mau.md`.
Hồ sơ áp sau Cổng Bằng chứng: migration 157 trên máy thu, DDL + thùng Supabase (Hỏi-1), lượt đầu S03.
