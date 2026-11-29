# PL46 — Bài S03 chữ kiểu Unicode đọc NFKC: kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Native) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform S03 đọc mỗi bài qua một chữ đọc NFKC, nên bài in đậm Unicode ra đúng loại, giá, PN, SĐT, phường, loại hình, câu tìm; chữ lưu và khoá gom giữ nguyên.

**Architecture:** Một hàm thuần `chuDocS03(text)` trong `pipeline/transform-zalo.mjs`; `runTransformZalo` tính chữ đọc một lần cho mỗi bài và đưa nó vào mọi hàm diễn giải; `repostKey` vẫn nhận `post` gốc. `nhanh-bai-s03.mjs` bọc cùng hàm ở đầu (Hỏi-1 «Thêm»). Thước hai lượt `do-chu-in-dam.mjs` theo khuôn `do-gia-thue-sai.mjs` của PL44.

**Tech Stack:** Node ESM `.mjs`, `node:test`, `pg`, `db/db-thu.sh` (bản chép DB máy thu, ROLLBACK).

**Spec:** `docs/superpowers/specs/2026-11-29-s03-chu-in-dam-unicode-doc-nham-thue-design.md` + `_acceptance/s03-chu-in-dam-unicode-doc-nham-thue/contract.md` (approved 29/11, Hỏi-1 Thêm · Hỏi-2 ngoài phạm vi · Hỏi-3 mọi trường).

## Global Constraints

- Chữ lưu `stg_zalo_posts.text` không đổi byte nào; chữ hiển thị, ảnh chứng không đổi.
- `parsePost` mặc định, `transform-fb.mjs`, `lib/vlm-anh.mjs`, `lib/eval-classify.mjs`, `lib/yeu-cau.mjs` KHÔNG đổi (AC-6).
- `repostKey(pr, post)` nhận `post.text` gốc ở nhánh `text:` (AC-5).
- Dòng quyết nhánh `if (!parsePost(bai.text ?? "").kind && laYeuCau(bai.text)) return NHANH.yeuCau;` của `nhanh-bai-s03.mjs` giữ NGUYÊN VĂN (ghim DF6-AC-1 của app) — bọc NFKC ở đầu hàm, không sửa dòng ấy.
- Ngưỡng AC-7: tin thuê có ≥1 bài bán chữ kiểu (giá NFKC ≥ 1 tỷ) = 0; tin ORIGAMI bài `68758fbd…` chỉ còn bài thuê; tin S03 sống tăng 40–140; bài chữ kiểu là Yêu cầu 250–330; ba bài ô G không trong tin nào; `offer_id` tin chỉ bài thường đổi ≤ 5; tin rò PL42 và «giá tốt» thuê rò không tăng; in 20 tin mới (hạt giống cố định, SĐT che).
- Không DDL, không migration. Không chạm `collector/**`, `pipeline/collect-*`, `import-*`, `cron/**`.
- `_acceptance/config.yaml` nằm ngoài ranh giới dãy: thêm khoá `pl46_*` chỉ khi GS cho ngoại lệ hẹp như `pl43_*` (Task 5 hỏi trước).
- Test cũ chỉ được thêm ca, không đổi kỳ vọng (AC-8).

## Review Focus

1. Bài trộn chữ kiểu và chữ thường («𝐁𝐀́𝐍 căn 2pn giá 2,15 𝐭𝐲̉») — phải đọc như một câu thường. Ca thêm ở Task 1 (ma trận có câu trộn).
2. Ký tự NFKC đổi trên bài thường («²», «‼», «…», nbsp) — `offer_id` và giá không đổi. Ca ở Task 3 (ba bài thường) và thước Task 4 (≤ 5).
3. Dấu tổ hợp sau chữ đậm («𝐀̀», «𝐄̂») — NFKC phải ghép thành «À», «Ê» để regex có dấu khớp. Ca ở Task 1 (khứ hồi NFKC).
4. Bài in đậm đã nằm trong tin luật cũ (ô D, ô G) — đổi `offer_id` là đúng, phải có trong thước, không tính vào «bài thường đổi». Task 4.
5. `tangLoai` (lát nhãn `s03-loai-tin`, dòng ~646) vẫn đọc chữ gốc: lát nhãn lệch transform ở bài chữ kiểu. Ngoài AC-6 → ghi Known limits ở S4, không sửa. Task 4 in số bài lệch.

---

### Task 0: Gộp main có PL44, đo lại bảng phủ ca

**Files:** Modify: `docs/superpowers/specs/2026-11-29-s03-chu-in-dam-unicode-doc-nham-thue-design.md` (bảng phủ ca) · phục vụ: tiền đề AC-7 · independent: false

- [ ] **Step 1:** Chờ `git log origin/main` có commit gộp PL44 (`s03-loc-gia-thue-sai`). Chưa có → dừng, không làm Task 1.
- [ ] **Step 2:** `git merge origin/main` trong worktree PL46; xung đột `_acceptance/config.yaml` giữ cả hai khối (luật GS 29/11).
- [ ] **Step 3:** Chạy `node _acceptance/s03-chu-in-dam-unicode-doc-nham-thue/probes/dem-s1.mjs` (chỉ đọc); cập nhật số ô A–H, trường đổi, ước khoá mới vào design doc. Lệch > 30% so với S1 ở ô A, B, C, D → ghi `fix` vào sổ và báo GS trước Task 1.
- [ ] **Step 4:** Commit `docs(pl46): đo lại bảng phủ ca trên luật PL43 + PL44`.

### Task 1: Chữ đọc NFKC ở transform S03 (AC-1, AC-2, AC-3, AC-4, AC-6)

**Files:**
- Modify: `pipeline/transform-zalo.mjs` (`runTransformZalo` ~929–949; thêm `chuDocS03`, `docBaiS03`)
- Create: `pipeline/scripts/s03-chu-in-dam-unicode.test.mjs`
- phục vụ: E1, E2, E3, E4, E6 · independent: false

**Interfaces — Produces:**
- `export function chuDocS03(text: string|null): string` — `(text ?? "").normalize("NFKC")`.
- `export function docBaiS03(text: string|null, { parse = parsePost, chuDoc = chuDocS03 } = {}): { chu: string, pr: object }` — `chu = chuDoc(text)`, `pr = parse(chu)`; `runTransformZalo` dùng đúng hàm này cho `docBai`.
- `runTransformZalo(client, { …tham số cũ, chuDoc = chuDocS03 })` — tham số mới để thước và itest tiêm luật cũ `(t) => t ?? ""` (khuôn tiêm luật của PL43).
- Trong `runTransformZalo`: `docBai = posts.map((p) => ({ p, ...docBaiS03(p.text, { parse, chuDoc }) }))`; `docLoaiHinh`, `suyLoai`, `chinhLoaiThueTy`, `ganPhuongS03`, `docLoaiHinh` (loaiChu) nhận `chu` thay `p.text`. `repostKey(pr, p)` giữ `p`.

- [ ] **Step 1: Viết test đỏ** trong `s03-chu-in-dam-unicode.test.mjs`:
  - `kieu(s, ho)` đổi A–Z, a–z, 0–9 sang năm họ (đậm có chân U+1D400/1D41A/1D7CE, đậm không chân U+1D5D4/1D5EE/1D7EC, nghiêng U+1D434/1D44E (h → U+210E), chữ số đậm, toàn khổ U+FF21/FF41/FF10), giữ dấu tổ hợp bằng cách NFD câu trước khi đổi.
  - Mười câu thường: «HÀNG BÁN 1PN+ GIÁ BÁN: 2,15 tỷ BTP» · «Bán studio giá 2 tỷ 150» · «CHO THUÊ căn 2PN 2WC giá 8tr» · «CHO THUÊ studio giá 5tr8» · «2PN2WC full 9tr» · «Studio full 6tr ở liền» · «LH 0912 345 678 cho thuê 7tr» · «KHÁCH CẦN 1PN+ / FULL / 8TR / KHU BS ORI» · «KHÁCH EM / CẦN 2PN+ / ORI / 7TR5 -8TR» · câu trộn «BÁN căn 2pn giá 2,15 tỷ» (chỉ chữ in hoa đổi kiểu).
  - Khứ hồi: `assert.equal(kieu(c,h).normalize("NFKC"), c.normalize("NFC"), "kiểu chưa đổi ký tự: <h> × <c>")` và `assert.notEqual(kieu(c,h), c)`.
  - Ma trận 50 ô: `kind`, `priceVnd`, `bedrooms`, `phones`, nhánh Yêu cầu (`suyLoai(pr, chu, …).nguon === "yeu-cau"`) của `docBaiS03(kieu(c,h))` bằng của `docBaiS03(c)`; thông điệp `"<h> × <c>"`.
  - AC-2 ghim: hai bài bán in đậm (chữ đúng contract) → `kind === "sale"`, `priceVnd === 2_150_000_000`; `parsePost(kieu)` (chữ gốc) → `kind !== "sale" || priceVnd == null` (chiều đỏ của lỗi).
  - AC-3: «𝐂𝐇𝐎 𝐓𝐇𝐔𝐄̂ - ORI - Căn 2PN 2WC - 𝐆𝐢𝐚́ 𝟴𝘁𝗿» → `rent_lt` 8 000 000 PN 2; «𝐂𝐇𝐎 𝐓𝐇𝐔𝐄̂ - Căn Studio - 𝐆𝐢𝐚́ 5tr8» → `rent_lt` 5 800 000 PN 0; chữ gốc không ra loại.
  - AC-4: hai câu tìm → nguồn `yeu-cau`; đối chứng «𝐂𝐇𝐎 𝐓𝐇𝐔𝐄̂ … nhận khách 1 nữ» → `rent_lt`.
  - AC-6: với bộ 50 bản kiểu, `parsePost` mặc định, `parsePost` gọi từ `transform-fb.mjs`/`vlm-anh`/`eval-classify` (import hàm đọc của từng tệp), `laYeuCau` của `yeu-cau.mjs` cho kết quả bằng `parsePost(kieu)` gốc (ghim «trước PL46»); thông điệp gọi tên đường gọi.
- [ ] **Step 2:** `node --test pipeline/scripts/s03-chu-in-dam-unicode.test.mjs` → FAIL «docBaiS03 is not a function».
- [ ] **Step 3:** Thêm `chuDocS03`, `docBaiS03`; sửa `runTransformZalo` như Interfaces. Không đụng `parsePost`, `repostKey`, `tangLoai`.
- [ ] **Step 4:** Test xanh. Lượt phá thử (MEASURE-BIRTH): đổi `chuDocS03` thành `(t) => t ?? ""` → ma trận đỏ gọi tên ô «<kiểu> × <câu>»; đổi `kieu` thành đồng nhất → đỏ «kiểu chưa đổi ký tự»; đưa `.normalize("NFKC")` vào đầu `parsePost` → ca AC-6 đỏ gọi tên đường gọi. Hoàn lại cả ba.
- [ ] **Step 5:** Commit `fix(pipeline): PL46 transform S03 đọc NFKC cho mọi trường diễn giải (s03-chu-in-dam-unicode-doc-nham-thue)`.

### Task 2: Nhánh bài trên Ops đọc NFKC (AC-9, Hỏi-1 «Thêm»)

**Files:** Modify: `pipeline/lib/nhanh-bai-s03.mjs` (`nhanhCuaBai`) · Test: thêm ca vào `pipeline/scripts/s03-chu-in-dam-unicode.test.mjs` · phục vụ: E12 · independent: true (với Task 3, Task 4; phụ thuộc Task 1)

**Interfaces — Consumes:** `chuDocS03` từ Task 1.

- [ ] **Step 1: Test đỏ** — với 50 bản kiểu: `nhanhCuaBai({post_id, text: kieu}, new Set())` bằng nhánh transform (`"yeu-cau"` khi `!docBaiS03(kieu).pr.kind && laYeuCau(chuDocS03(kieu))`, còn lại `null`); ca ghim: đọc tệp, assert chứa nguyên văn dòng quyết nhánh của merge-base.
- [ ] **Step 2:** Chạy → FAIL ở câu tìm in đậm.
- [ ] **Step 3:** Đầu `nhanhCuaBai`: `bai = { ...bai, text: chuDocS03(bai.text) };` — import `chuDocS03` từ `../transform-zalo.mjs`. `laChiAnh` nhận chữ đã NFKC (không đổi kết quả với bài chỉ ảnh).
- [ ] **Step 4:** Xanh; phá thử bỏ dòng bọc → đỏ gọi tên câu tìm. `cd app && npm run test:lint-rules` không đụng; chạy test DF6 của app nếu có (`grep -rl DF6-AC-1 app/`).
- [ ] **Step 5:** Commit `fix(pipeline): PL46 nhánh bài S03 trên Ops đọc NFKC như transform`.

### Task 3: Ca DB thử — bài thường, chữ lưu, khoá gom (AC-5)

**Files:** Create: `pipeline/scripts/s03-chu-in-dam-unicode.itest.mjs` (khuôn `s03-loc-gia-thue-sai.itest.mjs`) · phục vụ: E5 · independent: true

- [ ] **Step 1: Viết ca `PL46-AC-5`**: BEGIN; chèn nhóm thử + bài: bán in đậm, thuê in đậm, câu tìm in đậm, ba bài thường («65m²», «‼», «…»; một bài không `sender_id`, không SĐT để đi nhánh `text:`), một tin thuê thường. Pha 1 `runTransformZalo(c, { parse: (t) => parsePost(t) })` với chữ gốc — tiêm luật cũ qua tham số mới `{ chuDoc: (t) => t ?? "" }` của `runTransformZalo` (thêm tham số, mặc định `chuDocS03`). Pha 2 luật PL46 hai lần. ROLLBACK.
  - Assert pha 1: bài bán in đậm ra thuê (chiều đỏ gọi tên bài). Pha 2: bán in đậm `sale` giá tỷ; thuê in đậm `rent_lt`; câu tìm không trong `sale_offers`; ba bài thường giữ `offer_id`, `kind`, `price_vnd` của pha 1; in `"nhánh khoá: text:"` cho bài không SĐT; `md5(text)` của `stg_zalo_posts` trước = sau; lần chạy hai: số dòng đổi 0.
- [ ] **Step 2:** `cd pipeline && bash ../db/db-thu.sh oneinvest_suite_pl46 --chay node --test --test-name-pattern 'PL46-AC-5' scripts/s03-chu-in-dam-unicode.itest.mjs` (cần khoá theo luật máy thu — chạy ở M5 qua GS nếu Mac mini không cấp).
- [ ] **Step 3:** Phá thử: `repostKey` băm `chuDocS03(post.text)` → ca đỏ gọi tên bài thường đổi `offer_id`. Hoàn lại.
- [ ] **Step 4:** Commit `test(pipeline): PL46 ca DB thử AC-5`.

### Task 4: Thước hai lượt `do-chu-in-dam.mjs --kiem` (AC-7)

**Files:** Create: `pipeline/scripts/do-chu-in-dam.mjs`, `pipeline/scripts/do-chu-in-dam.test.mjs` (khuôn `do-gia-thue-sai.mjs`) · phục vụ: E7 · independent: true

**Interfaces — Produces:**
- `export const NGUONG = Object.freeze({ thueCoBaiBanKieuTran: 0, tinTangTu: 40, tinTangDen: 140, yeuCauTu: 250, yeuCauDen: 330, oGTran: 0, offerThuongDoiTran: 5, mau: 20 })`
- `export const HAT_GIONG = "pl46-chu-in-dam"`; `TEP_MAU = .acceptance-runs/s03-chu-in-dam-unicode-doc-nham-thue/mau-tin-moi.md`.
- `export function kiemNguong(so: { truoc, sau }): string[]` — trả tên ngưỡng vượt; `[]` = đạt. So rò PL42 và «giá tốt» thuê rò: `sau ≤ truoc`.
- `export function coKieuChu(text): boolean` — có ký tự U+1D400–1D7FF hoặc U+FF01–FF5E.

- [ ] **Step 1: Test đỏ** (`do-chu-in-dam.test.mjs`) trên một tệp số mẫu: vượt từng ngưỡng → `kiemNguong` trả đúng tên; thiếu trường → ném lỗi gọi tên trường; mẫu thiếu mục → lỗi.
- [ ] **Step 2:** Viết thước: chỉ chạy trên DB `oneinvest_*` (db-thu), BEGIN; lượt «trước» `runTransformZalo(c, { chuDoc: (t) => t ?? "" })` + 420; đếm; lượt «sau» mặc định + 420; đếm; ROLLBACK. Ô: tin thuê có ≥1 bài bán chữ kiểu (giá `parsePost(chuDocS03(text)).priceVnd ≥ 1e9` và `kind === "sale"`), tin ORIGAMI chứa bài `68758fbd…`, tin S03 sống, bài chữ kiểu là Yêu cầu, ba bài ô G, `offer_id` của tin chỉ bài thường đổi, tin rò (gọi hàm đếm của `do-yeu-cau-lot-tin.mjs`), «giá tốt» thuê rò, số bài chữ kiểu mà `tangLoai` lệch transform (chỉ in). In 20 tin mới, SĐT che. Thoát 1 gọi tên ngưỡng.
- [ ] **Step 3:** Test xanh; phá thử: đặt `tinTangDen: 0` trong bản chép → thoát 1 «tinTangDen».
- [ ] **Step 4:** Commit `test(pipeline): PL46 thước hai lượt do-chu-in-dam`.

### Task 5: Khoá lệnh trong config + hồi quy (AC-8)

**Files:** Modify: `_acceptance/config.yaml` (CHỈ sau khi GS cho ngoại lệ hẹp) · phục vụ: E1–E12 · independent: false

- [ ] **Step 1:** Hỏi GS ngoại lệ `_acceptance/config.yaml` cho năm khoá `pl46_*` (như `pl43_*`).
- [ ] **Step 2:** Thêm `test.pl46_unit`, `test.pl46_nhanh` (cùng tệp test), `test.pl46_ac5` (khuôn `pl44_ac5`, DB `oneinvest_suite_pl46`), `test.pl46_hoi_quy` (khuôn `pl44_hoi_quy`: `git diff <merge-base> -- <test cũ + s03-loc-gia-thue-sai.test.mjs + doc-so-m2-bi-sot test> | grep -q "^-[^-]" && exit 1; node --test …`), `script.pl46_do_that` (khuôn `pl44_do_that`, DB `oneinvest_suite_pl46_that`).
- [ ] **Step 3:** `node --test pipeline/scripts/s03-chu-in-dam-unicode.test.mjs` và lệnh `pl46_hoi_quy` xanh; `cd pipeline && npx tsc --noEmit` không áp (mjs) — chạy `/verify` cho pipeline.
- [ ] **Step 4:** Sàn thiết kế cuối S3 (khối DESIGN-FLOOR-S3), contract → `implemented`, đẩy nhánh, báo GS sha40 để chạy S4 + đường nền trên M5.
