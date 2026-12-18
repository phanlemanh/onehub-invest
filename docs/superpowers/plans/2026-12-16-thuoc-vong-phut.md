# BT22 thước vòng phút — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Native). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Lệnh chỉ đọc in theo ngày vào máy (giờ VN) p50, p90 của bốn chặng và đầu cuối «bài S03 vào máy → tin đã làm giàu có
trên API», tin chưa xong ở lại mẫu.

**Architecture:** SQL 461 trả MỐC THÔ của từng tin (một câu) và dãy giờ phát biểu S03 (câu thứ hai) trong một giao dịch READ
ONLY; JS kẹp mốc, chọn lượt sync (hàm TT1), chia nhóm, tính phân vị có kiểm duyệt, phán, in. Dùng lại TT1 (`docLuotSync`,
`chonLuotHien`, `docCo`, `cuaSo`, `ngayVN`, `docHangSoVisible`, `moClient`) và vị từ `childFilterSql`/`locTinAnh` của
`pipeline/sync-cloud.mjs`.

**Tech Stack:** Node 24 ESM `.mjs`, `pg` (mượn từ `app/`), `node:test`, `db/db-thu.sh --chay-trong`.

**Spec:** `docs/superpowers/specs/2026-12-16-thuoc-vong-phut-design.md` · hợp đồng `_acceptance/thuoc-vong-phut/contract.md` ·
evals `_acceptance/thuoc-vong-phut/evals.yaml`.

## Global Constraints

- Chỉ đọc: mọi câu đi trong `BEGIN READ ONLY` + `SET LOCAL statement_timeout = 300000`; không bảng tạm.
- Đích chốt ở Cổng Phạm vi (Hỏi-1): đầu cuối p50 ≤ 10′, p90 ≤ 30′, biên bằng đích là xanh; ngân sách chặng 3′·3′·2′·2′ chỉ in.
- Hỏi-2: M1 = `captured_at` của bài sớm nhất; tên chặng «thu», «nạp và thành tin», «model đọc», «lên cloud».
- Đầu ra chỉ mã `S03`; không offer_id, post_id, tên/SĐT người bán, chữ bài, tên nhóm.
- `PROMPT_VERSION` đọc từ `agent/src/enrich/doc-gop-s03/prompt.ts` bằng regex (tệp TS nhập `.js` nên Node không nạp thẳng được) —
  đọc nguồn, không chép hằng số.
- Thoát 0/1/2 như TT1; lỗi thoát 2 in đúng một dòng stderr `thuoc-vong-phut: <lý do>`, stdout rỗng.
- Không sửa TT1, `sync-cloud.mjs`, lịch chạy, bộ thu.

## Review Focus

1. Ngày không có tin nào trong mẫu → `không có số`, không chia cho 0 (phân vị trên mảng rỗng trả null) — test E6.
2. Tin mà mọi phát biểu S03 đều trước L và không có lượt transform nào sau L → `chưa đọc`, không lấy T từ quá khứ — E2.
3. Nhật ký sync có lượt mà mọi lượt đều trước M3 → `chờ lên cloud`, không ném lỗi — E4.
4. `s03_image_offer_ids` vắng (DB chưa áp 119) → `locTinAnh` trả `coAnh: false`, mẫu không lọc ảnh, `không lên API` = 0 — E5.
5. Giờ chạy sát nửa đêm giờ VN → «hôm nay» theo giờ VN, không UTC — E6 (THUOC_VONG_PHUT_LUC 23:59 / 00:01).

---

### Task 1: SQL mốc thô + lõi thuần JS

**Files:**
- Create: `pipeline/sql/461_thuoc-vong-phut.sql`
- Create: `scripts/thuoc-vong-phut/thuoc-vong-phut.mjs`
- Test: `scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs` (E6 + lõi thuần)

**Interfaces — Produces:**
- `DICH = {p50:10, p90:30}`, `NGAN_SACH = [3,3,2,2]`, `CHANG = ["thu","nạp và thành tin","model đọc","lên cloud"]`,
  `NHOM = {chuaThanhTin, chuaDoc, choCloud, xong}`.
- `docPromptVersion(goc?) → string` (thoát 2 khi không đọc được).
- `gioChay(env=process.env) → Date` (THUOC_VONG_PHUT_LUC hoặc now).
- `kepMoc({m0,m1,m2,m3}, luot) → {moc:[M0..M4 kẹp, null khi chưa tới], tho:{…}, nhom, kep:[bool×4]}` — M4 = `chonLuotHien(luot, M3*)`.xong.
- `phanVi(daToi: number[], chuaToiTuoi: number[], q) → {so:number}|{chuaToi:number}|null` — sắp đã tới trước, chưa tới sau;
  hạng `percentile_cont` trên cả mẫu; rơi vào phần chưa tới trả `{chuaToi: min(chuaToiTuoi)}`.
- `tongNgay(tins, luc) → dòng ngày` ({ngay, n, chang:[{p50,p90,kep}]×4, dauCuoi:{p50,p90}, nhom:{…}, lechTong, tbDauCuoi, tbTongChang, khongLenApi}).
- `phan(dong, laHomNay)`, `maThoat(dongs)`, `inBang(dongs)`, `doVongPhut(client, {ngays, luot, luc, promptVersion})`.

- [ ] Viết 461: câu 1 trả `offer_id, ngay, m0, m1, m2, m3a, m3l` cho tin S03 trong `sale_offers` loại `$kind_sale/$kind_rent_lt`
  qua vị từ sync (`/*LOC_SYNC*/` thay bằng `childFilterSql`), ngày M0 trong `[$tu,$den]`, `first_seen ≥ $tu`; cột
  `khong_len_api` đếm tin bị vị từ loại. Câu 2 (`-- @cau moc-transform`) trả giờ phát biểu S03 ≥ `$tu − 3 ngày`.
- [ ] Viết test E6 (27 ca phán + biên + nửa đêm + JSON + 4 ca CLI lỗi) và lõi (phân vị ma trận, kẹp) → đỏ.
- [ ] Viết lõi; `node --test scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs` xanh; phá-thử chiều đỏ ghim «dở ngày không tính»,
  «không đo được».
- [ ] Commit `feat(scripts): BT22 thước vòng phút — lệnh đo và lõi (thuoc-vong-phut)`.

### Task 2: Đồ thử DB (E1–E5, E7)

**Files:** Create `scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs`.

**Interfaces — Consumes:** Task 1 toàn bộ; `chotDbThu`; nhật ký `scripts/fixtures/thuoc-dang-den/cloud-sync-trich.txt` dời giờ;
nhãn ghi qua `SQL_GHI_DOC` + `dongNhan` của `agent/src/enrich/doc-gop-s03/chay.ts` (chạy `agent/node_modules/.bin/tsx`, in JSON
tham số, test chèn); per-tin 460 bằng bản vá chiếu tối thiểu (thêm `offer_id`, câu cuối trả tin) — vá phải khớp đúng một chỗ.

- [ ] Ca `E1 ` (hai ngày, tin hai bài, đáp án tính tay) + chiều đỏ «chặng 1 p50 <ngày>».
- [ ] Ca `E2 ` (ngang hàng 460; ma trận M3; M4 bằng giây; SYNC FAIL) + chiều đỏ «nhãn khác đọc gộp», «lệch TT1 san_sang».
- [ ] Ca `E3 ` (đảo chặng 2, 3; lệch tổng 0; trung bình) + chiều đỏ «lệch tổng».
- [ ] Ca `E4 ` (bốn nhóm; ma trận 5×4×2 có THUOC_VONG_PHUT_LUC) + chiều đỏ «rơi khỏi mẫu».
- [ ] Ca `E5 ` (so tập với vị từ sync; không lên API) + chiều đỏ «vị từ sync-cloud».
- [ ] Ca `E7 ` (không lộ; READ ONLY; cloud chết + log chép nguyên) + chiều đỏ «lộ mã tin», «nạp vị từ chạy sync».
- [ ] `bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs` xanh.
- [ ] Commit.

### Task 3: E8 trên máy thu + tài liệu

**Files:** Create `scripts/thuoc-vong-phut/that.mjs`; Modify `docs/ROADMAP.md` (§2 as-built, §4 trạng thái).

- [ ] `that.mjs`: chạy lệnh mặc định `--json`, tự phán năm điều của AC-8, đếm nhãn độc lập; thiếu DB máy thu → thoát 2 có tên
  «chờ máy thu». Chiều đỏ `--so-ngay 0` → «thiếu ngày trọn».
- [ ] Ô chờ có tên trong hồ sơ: bảng phủ ca và E8 chạy ở Mac mini.
- [ ] Commit; hợp đồng sang `implemented`; S4.
