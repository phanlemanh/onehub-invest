# GT9 bài chỉ có ảnh thành tin S03 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đưa nhãn đọc gộp đã có của bài chỉ có ảnh S03 thành tin trong kho máy thu, qua bộ luật xác định, sau công tắc mặc định tắt.

**Architecture:** Mô-đun `pipeline/lib/bai-anh-thanh-tin.mjs` đọc nhãn, xét điều kiện, ghi sổ dấu vết và trả danh sách bài đã đọc. `transform-zalo.mjs` thêm một khối móc trước bước gom. Công tắc và sổ nằm ở hai bảng chỉ có ở máy thu (migration 119). `sync-cloud` giữ dòng tin đọc từ ảnh ở lại máy thu.

**Tech Stack:** Node `.mjs`, PostgreSQL, `node:test`, DB của riêng lượt qua `db/db-thu.sh`.

**Spec:** `docs/superpowers/specs/2026-11-19-bai-anh-thanh-tin-s03-design.md`, hợp đồng `_acceptance/bai-anh-thanh-tin-s03/contract.md`.

## Global Constraints

- Không gọi model, không gọi mạng, chỉ đọc nhãn `prompt_version = 'dg3-s03-v3'` có `json_ok`.
- Công tắc mặc định tắt. Không bật trên máy thu trong hàng này.
- Móc trong `transform-zalo.mjs` là một khối liền, có chú thích mở và đóng, đặt sau dòng log `loại tin theo nguồn`, trước chú thích `Bước 4`.
- Không sửa `repostKey`, `reconcile_stale_offers`, `main()` của transform.
- Sổ dấu vết không có cột chữ bài, tên, SĐT.
- Mọi test ghi DB chạy trên `oneinvest_suite_*`, không chạy trên `oneinvest`.
- Chữ commit và tài liệu chỉ gọi nguồn bằng mã `S0x`.

## Review Focus

1. Nhãn mới về giữa hai lượt làm một bài đổi kết quả: lượt sau phải cập nhật đúng dòng sổ, không nhân dòng. Test ở Task 2.
2. Bài ảnh có `sender_id` rỗng: dùng SĐT trong nhãn để so trùng, không có cả hai thì ghi `thieu-nguoi-dang` và không thành tin. Test ở Task 2.
3. Giá trong nhãn là chuỗi hoặc số lẻ: chỉ nhận số nguyên dương hữu hạn, còn lại ghi `thieu-gia`. Test ở Task 2.
4. `media_files` không phải mảng hoặc thiếu `sha256`: bài chỉ dùng nhãn riêng của nó, không lỗi cả lượt. Test ở Task 2.
5. Người bán có cả tin chữ lẫn tin ảnh trên cloud: dòng `sellers` vẫn lên vì có tin chữ. Test ở Task 5.

---

### Task 1: Migration 119

**Evals:** E6 · **independent:** false

**Files:**
- Create: `db/migrations/119_s03_image_reads.sql`
- Test: `pipeline/tests/bai-anh-thanh-tin.itest.mjs`

**Interfaces:**
- Produces: bảng `s03_image_read_switch(id boolean PRIMARY KEY DEFAULT true CHECK (id), enabled boolean NOT NULL DEFAULT false, from_date date, changed_by text, changed_at timestamptz NOT NULL DEFAULT now())` có sẵn một dòng tắt.
- Produces: bảng `s03_image_post_reads(post_id text PRIMARY KEY, label_id bigint NOT NULL, label_post_id text NOT NULL, model text NOT NULL, prompt_version text NOT NULL, file_sha256 text[] NOT NULL, rule_version text NOT NULL, outcome text NOT NULL CHECK (outcome IN ('accepted','rejected')), reason text, read_at timestamptz NOT NULL DEFAULT now())`.
- Produces: view `s03_image_offer_ids(offer_id)`: tin S03 sống mà mọi phần tử `post_ids` có dòng `outcome = 'accepted'`.

- [ ] **Step 1:** Viết ca `GT9-AC-6 cột sổ`: danh sách cột bằng đúng danh sách trên, không có cột `text`, `sender_name`, `seller_phone`.
- [ ] **Step 2:** Chạy `bash db/db-thu.sh oneinvest_suite_gt9 --chay node --test --test-name-pattern='^GT9-AC-6' pipeline/tests/bai-anh-thanh-tin.itest.mjs`. Kỳ vọng đỏ vì thiếu bảng.
- [ ] **Step 3:** Tạo migration bằng skill `new-migration`, áp lại được, ghi cách lùi ở đầu tệp.
- [ ] **Step 4:** Chạy lại lệnh ở Step 2. Kỳ vọng xanh.
- [ ] **Step 5:** Commit `feat(db): 119 công tắc và sổ dấu vết bài ảnh S03`.

### Task 2: Mô-đun xét bài ảnh

**Evals:** E3, E4, E5, E6 · **independent:** false

**Files:**
- Create: `pipeline/lib/bai-anh-thanh-tin.mjs`
- Test: `pipeline/lib/bai-anh-thanh-tin.test.mjs`

**Interfaces:**
- Produces: `RULE_VERSION = "bai-anh@1"`.
- Produces: `xetNhan(nhan: { listing_intent: string, json_ok: boolean, o: object }): { ok: true, doc: { kind, priceVnd, areaM2, bedrooms, phone, ma: string[] } } | { ok: false, reason: string }`. Hàm thuần.
- Produces: `chonNhanChoBai(bai, nhanBai: Map, nhanBam: Map): { nhan, xungDot: boolean } | null`. Nhãn riêng thắng nhãn qua băm.
- Produces: `trungTinChu(doc, nguoi, baiChu: object[]): boolean`. So người hoặc SĐT, loại tin, giá lệch trong 2%, số phòng không mâu thuẫn, hoặc cùng `repostKey`.
- Produces: `baiAnhThanhBaiDoc(client, { posts, parsed }): Promise<{ parsed: object[], dem: Record<string, number> }>`. Công tắc tắt hoặc thiếu bảng thì trả `{ parsed: [], dem: {} }` và không ghi gì. Lỗi đọc hay ghi thì ném lỗi.

Mã lý do: `nhan-loi`, `khong-phai-tin-rao`, `thieu-loai`, `thieu-gia`, `gia-phi-ly`, `khoang-gia-rong`, `nghi-bang-tinh`, `nghi-tien-giam`, `nhieu-can`, `nhan-xung-dot`, `thieu-nguoi-dang`, `trung-tin-chu`.

- [ ] **Step 1:** Viết ma trận test hàm thuần, mỗi lý do một ca, thêm bốn ca đối chứng thành tin: «giá thu về», «giá TTC», «cắt lỗ 500 triệu, bán 3,2 tỷ», «9,92 tỷ chưa gồm VAT». Thêm các ca của Review Focus 2, 3, 4.
- [ ] **Step 2:** Chạy `cd pipeline && node --test lib/bai-anh-thanh-tin.test.mjs`. Kỳ vọng đỏ.
- [ ] **Step 3:** Viết các hàm theo bảng điều kiện của thiết kế. Biên giá: thuê từ 1 tỷ hoặc dưới 1 triệu, bán trên 100 tỷ hoặc dưới 200 triệu. Khoảng giá rộng khi giá cao hơn giá thấp quá 10%. Bảng tính khi giá không chia hết cho 10.000. Tiền giảm theo `/(?<![\p{L}])(?:cắt(?!\s*lỗ)|tiền giảm|hoàn lại|hỗ trợ)(?![\p{L}])/iu` trên trích dẫn giá.
- [ ] **Step 4:** Chạy lại. Kỳ vọng xanh.
- [ ] **Step 5:** Commit `feat(pipeline): bộ luật xét nhãn bài ảnh S03`.

### Task 3: Móc vào transform

**Evals:** E1, E2, E4, E5, E7 · **independent:** false

**Files:**
- Modify: `pipeline/transform-zalo.mjs` (một khối sau dòng log `loại tin theo nguồn`)
- Test: `pipeline/tests/bai-anh-thanh-tin.itest.mjs`

**Interfaces:**
- Consumes: `baiAnhThanhBaiDoc` của Task 2.

Khối móc:

```js
// <<<GT9 bai-anh-thanh-tin: bài chỉ có ảnh đã đọc vào danh sách trước bước gom; công tắc tắt thì không làm gì.
const baiAnh = await baiAnhThanhBaiDoc(client, { posts, parsed });
parsed.push(...baiAnh.parsed);
// GT9>>>
```

- [ ] **Step 1:** Viết các ca `GT9-AC-1`, `GT9-AC-2`, `GT9-AC-4`, `GT9-AC-5`, `GT9-AC-7` theo khuôn `ca()` của `pipeline/tests/dong-dau-dia-chi.itest.mjs`. AC-1 so từng cột với lượt không có móc. AC-7 có ba ca tiêm lỗi: đọc nhãn, đọc băm, ghi sổ, và biên `from_date` 16:59Z, 17:00Z.
- [ ] **Step 2:** Chạy `bash db/db-thu.sh oneinvest_suite_gt9 --chay node --test --test-concurrency=1 pipeline/tests/bai-anh-thanh-tin.itest.mjs`. Kỳ vọng đỏ.
- [ ] **Step 3:** Thêm khối móc và câu import.
- [ ] **Step 4:** Chạy lại. Kỳ vọng xanh. Chạy thêm `bash db/db-thu.sh oneinvest_suite_gt9 --chay node --test --test-concurrency=1 pipeline/tests/dong-dau-dia-chi.itest.mjs`. Kỳ vọng xanh.
- [ ] **Step 5:** Thử phá từng đột biến trong `expected` của E1, E2, E4, E5, E7 trên bản sao, ghi thông điệp đỏ vào `probes/`.
- [ ] **Step 6:** Commit `feat(pipeline): nối bài ảnh đã đọc vào transform S03 sau công tắc`.

### Task 4: Probe và phép đo trên bản chép

**Evals:** E1–E8, E10, E11 · **independent:** false

**Files:**
- Create: `_acceptance/bai-anh-thanh-tin-s03/probes/db.sh`, `probes/do-may-thu.sh`, `probes/do-may-thu.mjs`, `probes/do-dung.mjs`
- Create: `_acceptance/bai-anh-thanh-tin-s03/mau-do-dung.csv`

- [ ] **Step 1:** `db.sh GT9-AC-<n>` chạy đúng ca của AC, không ca nào khớp thì thoát 1.
- [ ] **Step 2:** `do-may-thu.mjs` đo trên bản chép DB máy thu: tắt rồi bật từ 15/11, đếm tin mới từng ngày 15–18/11, so từng cột tin chữ, đo thời gian, liệt kê số ô số giá tổng hợp đổi quá 2%, đối chứng bỏ bộ chặn.
- [ ] **Step 3:** `do-dung.mjs` chọn 100 tin bằng hạt cố định `gt9-1911`, đọc `mau-do-dung.csv`, tính cận trên Wilson 95%, đỏ khi quá 10% hoặc thiếu dòng.
- [ ] **Step 4:** Đối chiếu 100 tin với ảnh gốc, điền bảng. Bảng để Mạnh soát ở Cổng Bằng chứng.
- [ ] **Step 5:** Commit `test(acceptance): phép đo GT9 trên bản chép và mẫu độ đúng`.

### Task 5: Giữ dòng tin ở máy thu

**Evals:** E8 · **independent:** false

**Files:**
- Modify: `pipeline/sync-cloud.mjs` (`LOCAL_ONLY_ROWS`, `childFilterSql`)
- Modify: `pipeline/sync-cloud.test.mjs`
- Test: `pipeline/tests/bai-anh-thanh-tin.itest.mjs`

**Interfaces:**
- Consumes: view `s03_image_offer_ids` của Task 1.

Bộ lọc áp cho `sale_offers`, `property_offers`, `offer_price_rank`, `properties` (nhà chỉ gắn tin đọc từ ảnh) và `sellers` (người bán chỉ có tin đọc từ ảnh).

- [ ] **Step 1:** Viết ca `GT9-AC-8` chạy câu đọc thật của `localReadSql` trên từng bảng, gồm ca Review Focus 5.
- [ ] **Step 2:** Chạy `bash _acceptance/bai-anh-thanh-tin-s03/probes/db.sh GT9-AC-8`. Kỳ vọng đỏ.
- [ ] **Step 3:** Thêm bộ lọc. Bảng con giữ điều kiện cha sống và thêm điều kiện mới.
- [ ] **Step 4:** Chạy lại và chạy `cd pipeline && node --test sync-cloud.test.mjs`. Kỳ vọng xanh.
- [ ] **Step 5:** Commit `feat(pipeline): tin đọc từ ảnh ở lại máy thu khi đồng bộ cloud`.

### Task 6: Sửa luật 7 và hồ sơ áp

**Evals:** E9, E12 · **independent:** true

**Files:**
- Modify: `AGENTS.md`, `docs/ROADMAP.md`
- Create: `docs/adr/0018-nhan-doc-gop-bai-anh-thanh-tin.md`, `_acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs`, `_acceptance/bai-anh-thanh-tin-s03/ap-may-thu.md`

- [ ] **Step 1:** Viết `luat-7.mjs`: mọi câu của luật 7 trên `origin/main` còn nguyên, phần thêm nằm giữa `<!-- <<<LUAT7-GT9 -->` và `<!-- LUAT7-GT9>>> -->`.
- [ ] **Step 2:** Chạy `node _acceptance/bai-anh-thanh-tin-s03/probes/luat-7.mjs`. Kỳ vọng đỏ vì chưa có khối.
- [ ] **Step 3:** Thêm khối ngoại lệ vào `AGENTS.md`, ROADMAP §1 mục 2, ROADMAP §3 mục 57, viết ADR-0018 nêu lời của Mạnh, mức sai đã chấp nhận và trần 10%.
- [ ] **Step 4:** Chạy lại. Kỳ vọng xanh.
- [ ] **Step 5:** Viết `ap-may-thu.md` đủ năm thứ cho ba bước riêng: áp migration 119, bật công tắc sau khi PL20 đo xong, nạp bù bằng cách lùi `from_date`. Ghi lệnh đo số tin mới trên `/ops/data-flow` sau khi bật.
- [ ] **Step 6:** Commit `docs: mở luật 7 cho đường bài ảnh S03 (ADR-0018)`.
