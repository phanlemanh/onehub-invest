# NB5 duyệt bổ sung tin theo lô — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Người vận hành soát 75 dòng rồi chấp thuận cả lô số WC hay số phòng ngủ một lần ở Hàng duyệt, và rút được cả lô.

**Architecture:** Migration 195 thêm ba bảng và ba hàm SQL. Điều kiện vào lô nằm ở đúng một hàm SQL; màn hiện lô và lúc chấp thuận cùng gọi hàm ấy. Hai hàm ghi bọc
`apply_enrichment` và `revert_enrichment`, không sửa chúng. Máy chủ rút mẫu, trộn thẻ cài và tự đếm; trình duyệt chỉ gửi dấu Sai theo số dòng.

**Tech Stack:** PostgreSQL, Next.js route (TypeScript strict), ReUI đã cài, Node .mjs + pg, tsx. Không thư viện mới.

**Spec:** `docs/superpowers/specs/2026-12-30-chap-thuan-lo-bo-sung-tin-design.md` · hợp đồng, phép đo, tờ áp: `_acceptance/chap-thuan-lo-bo-sung-tin/`

## Global Constraints

- Không ghi DB máy thu hay cloud trong hàng này. Áp sau khi gộp, theo `ap-may-thu.md`, khi Cổng Bằng chứng đã ký. Ba bảng mới không lên cloud.
- Ca chạm DB chỉ chạy ở M5 qua khe chấm, trên cụm dùng một lần (`db/db-thu.sh … --chay-trong`). Trên Mac mini chỉ chạy ca thuần đã đọc tệp, kèm `DATABASE_URL=postgres://127.0.0.1:1/khong`.
- Không gọi model thật trong lúc viết mã và chấm: mọi ca dùng model giả.
- Cỡ mẫu 75; thẻ cài `max(1, round(0,09 × mẫu))`; cỡ trang 30 dòng; tối đa hai vòng soát.
- Ngưỡng mẫu 75: sai 0–1 và bắt từ 5/7, hay sai 2 và bắt từ 6/7; sai từ 3 thì trả lô. Lô soát hết mọi dòng: chỉ xét thẻ cài, bắt ít nhất 70%.
- Số đo mở lô số WC: từ 30 bài đọc đủ, sai không quá 1 trên 12.
- Trạng thái lô: `pending` · `approved` · `returned` · `withdrawn`. Người làm: `hitl:<users.id>` cho dòng đã soát, `lo:<mã lô>` cho dòng ngoài mẫu.
- Mọi route đòi `review.decide`, không bearer. Phản hồi trước khi chốt không mang khoá hay giá trị nào phân biệt thẻ cài.
- Route gọi là `/api/v1/ops/review/batches`. Chữ trên màn lấy từ `CONTEXT.md`.
- Tệp kiểm và nhật ký chỉ in số đếm và mã lô, không in chữ bài, tên hay số điện thoại.

## Quyết định mới ở bước này

1. **Vòng hai khi còn dưới 75 dòng chưa soát.** Lô 100 dòng chỉ còn 25 dòng mới cho vòng hai, mà 25 dòng sạch chưa đủ chứng 90%. Vòng hai khi ấy soát hết phần còn lại. Đạt thẻ cài thì
   chỉ ghi dòng của vòng hai; dòng vòng một về duyệt từng thẻ, vì người soát đã bỏ sót quá nhiều ở vòng ấy. Lô không còn dòng nào chưa soát thì bị trả ngay, đúng vế lô nhỏ của AC-5.
   Lô còn từ 75 dòng thì theo bảng ngưỡng; dòng vòng một không bị đánh sai ghi bậc model, không ghi bậc người.
2. **Tệp số đo của lô số WC** nằm ở `app/src/lib/ops/bathrooms-measurement.json`, không ở hồ sơ: app nạp tĩnh, không dò đường dẫn lúc chạy. Giao kèm là `null`, tức lô số WC đóng.
3. **`--chi-o` lọc đề xuất, không chỉ lọc thẻ:** lời nhắc chỉ hỏi ô số, nên rẻ hơn ước và 28 thẻ thử cũ sẽ đọc lại.
4. **Lô «rút do sai» mở lại bằng chữ ký mới:** mỗi dòng của sổ nấc mang ngày ký; có lần rút do sai sau ngày ấy thì ô đóng.

## Review Focus

- Đề xuất từng được hoàn tác vẫn mang `decided_by = hitl:…`: ghi ngoài mẫu sẽ thành bậc người dù không ai soát. Phải xoá dấu cũ trước khi gọi hàm ghi (Task 2).
- `revert_enrichment` mở lại các đề xuất `superseded` cùng tin, cùng ô. Rút lô phải trả cả chúng về như cũ, không chỉ dòng của lô (Task 2).
- Hai tin chung một bài, mỗi tin một thẻ, cùng nằm trong lô: ghi tin này làm ô tin kia có giá trị. Không được tính dòng thứ hai là «tin đã có giá trị» (Task 2).
- Người soát mở hai tab, lưu trang cũ sau khi lô đã sang vòng hai: phải nhận 409, không ghi đè dấu của vòng mới (Task 5).
- Dòng `evidence.fields` của thẻ không còn khớp bảng đề xuất sau khi chấp thuận: hạng mục «Luật và AI khác nhau» phải tính lại từ đề xuất còn chờ (Task 2).

## Bản đồ tệp

| Tệp | Việc |
|---|---|
| `db/migrations/195_lo_bo_sung_tin.sql`, `db/migrations/lui/195_lo_bo_sung_tin.sql` | ba bảng, ba hàm, lùi |
| `agent/src/enrich/cham-bong/{doc-db,chay,khong-neu}.ts`, `agent/scripts/cham-bong-bo-sung-tin.ts` | ba cờ mới, băm chữ bài, số đo «không nêu» |
| `pipeline/scripts/nap-cham-bong.mjs` | nạp kết quả vào DB |
| `app/src/lib/autonomy-levels.ts`, `app/src/lib/ops/bathrooms-measurement.json` | sổ nấc của Hàng duyệt |
| `app/src/lib/ops/the-cai-loi.ts`, `app/src/lib/ops/review-batch-rules.ts` | thẻ cài, cỡ mẫu, ngưỡng (hàm thuần) |
| `app/src/lib/ops/review-batches.ts`, tám đường ở `app/src/app/api/v1/ops/review/batches/**`, `app/src/lib/api-surface.ts` | máy chủ của lô |
| `app/src/components/ops/review/lo/**`, `review-content.tsx`, `review-queue.tsx` | tab «Theo lô» |
| `pipeline/lib/dong-the-bo-sung-tin.mjs`, `app/src/lib/ops/review-dau-trang.ts`, `scripts/bao-cao-ngay.mjs` | NB12 và số «Đã quyết hôm nay» |
| `app/tests/review-batches*.test.tsx`, `_acceptance/…/rang/do.sh` | phép đo |

Thứ tự: 1 → 2 → 4 → 5 → 6 → 8. Task 3 và 7 độc lập, làm song song được sau Task 1.

---

### Task 1: Lược đồ và điều kiện vào lô

**Files:** Create `db/migrations/195_lo_bo_sung_tin.sql`, `db/migrations/lui/195_lo_bo_sung_tin.sql`, `app/tests/review-batches-db.test.tsx`
**Phục vụ:** E2 · `independent: false`

**Interfaces — Produces:**
- `enrichment_shadow_reads(run_id, proposal_id, offer_id, field, proposed_value, outcome, value_1, value_2, quote, basis, model_1, model_2, prompt_version, text_sha256, read_at)`, khoá chính `(proposal_id, prompt_version)`; `outcome` ∈ `khop` · `bo_trong` · `lech_hai_lan` · `bac_dong_thuan`.
- `enrichment_batches(batch_id text, field, prompt_version, status, autonomy_level = 2, round 1|2, sample_size, seeded_count, wrong_count, seeded_caught, reviewed_pages int[], opened_by, opened_at, closed_by, closed_at, decided_by, decided_at, withdrawn_by, withdrawn_at, withdraw_reason_kind 'wrong'|'other', withdraw_note)`. Chỉ mục duy nhất: mỗi `(field, prompt_version)` một lô `pending`.
- `enrichment_batch_rows(batch_id, row_key, round, n, proposal_id, offer_id, post_ids, field, value, in_sample, is_seeded, shown_value, quote, basis, flagged_by, flagged_at, result, result_reason, before jsonb)`. Không khoá ngoại sang đề xuất.
- `enrichment_batch_eligibility(p_field text, p_prompt_version text) RETURNS TABLE(proposal_id bigint, offer_id text, value text, reason text)`: một dòng cho mỗi đề xuất `queued` của ô; `reason` rỗng là đủ điều kiện. Thứ tự lý do cố định: `chua-doc` · `bai-doi-chu` · `bo-trong` · `lech-hai-lan` · `bac-dong-thuan` · `tin-da-co-gia-tri` · `tin-chung-bai-da-co-gia-tri` · `gia-tri-khac-tren-the` · `gia-tri-khac-tin-chung-bai` · `tung-bi-danh-sai` · `tung-o-lo-tra` · `tung-o-lo-rut`.

- [ ] **Step 1: Viết ca đỏ** `NB5-AC-2 điều kiện vào lô`: gieo ma trận ở E2, kỳ vọng viết tay `Map<proposal_id, reason | null>`; `assert.deepEqual(thuc, kyVong)`; tổng số dòng hàm trả bằng câu đếm độc lập `SELECT count(*) FROM enrichment_proposals WHERE status='queued' AND field=$1`. Mỗi điều kiện có một bản sao hàm bỏ đúng điều kiện ấy, phép so phải đỏ.
- [ ] **Step 2: Chạy, thấy đỏ** vì thiếu hàm `enrichment_batch_eligibility`.
- [ ] **Step 3: Viết migration và tệp lùi.** Chữ bài là `stg_zalo_posts.text` của bài mới nhất trong `post_ids` (đúng câu `CAU_THE` của NB1), băm `encode(sha256(convert_to(text,'UTF8')),'hex')`. Tin chung bài lấy bằng `offers_chung_chu_the`. Lịch sử đánh sai khớp theo `post_ids && …`, ô và giá trị; lịch sử lô trả, lô rút khớp thêm `prompt_version`.
- [ ] **Step 4: Chạy, thấy xanh.** Ca thứ hai: áp 195 hai lần không lỗi; chạy tệp lùi thì ba bảng, ba hàm mất, băm `enrichment_proposals` và `review_queue` không đổi.
- [ ] **Step 5: Commit** `feat(db): NB5 bảng lô và điều kiện vào lô`

### Task 2: Hàm chấp thuận và hàm rút

**Files:** Modify `db/migrations/195_lo_bo_sung_tin.sql` (chưa áp ở đâu) · Test `app/tests/review-batches-db.test.tsx`
**Phục vụ:** E6, E8 · `independent: false`

**Interfaces — Produces:**
- `approve_enrichment_batch(p_batch text, p_user text) RETURNS jsonb`: `{written_fact, written_observed, left_wrong, skipped: [{proposal_id, reason}], cards_closed}`. Ném lỗi khi lô không `pending` hay chưa `closed_at`.
- `withdraw_enrichment_batch(p_batch text, p_user text, p_kind text, p_note text) RETURNS jsonb`: `{restored, kept: [{proposal_id, reason}], already}`; `reason` ∈ `nguoi-sua-sau` · `da-gop` · `da-chuyen-tin`.

- [ ] **Step 1: Viết ca đỏ** `NB5-AC-6 chấp thuận` theo E6: lô 100, mẫu 75, 2 sai, 5 đổi giữa chừng → `written_fact + written_observed = 93`, `skipped.length = 5`, 2 dòng sai còn `queued`; dòng mẫu `method='hitl'`, `evidence_tier='fact'`; dòng ngoài mẫu `method` ∈ `e1_rule`, `e2_llm`; 0 phát biểu sống của đề xuất bị bỏ qua; lỗi ở dòng 60 thì băm bốn bảng không đổi. Thêm ba ca ở Review Focus: `decided_by` cũ là `hitl:`, hai tin chung bài cùng trong lô, thẻ còn cặp luật và AI khác nhau.
- [ ] **Step 2: Viết ca đỏ** `NB5-AC-8 rút lô` theo E8, chạy cả thân 063 lẫn 066: băm ô của tin, tin chung bài, căn, trọn dòng đề xuất (gồm các đề xuất `superseded` cùng tin cùng ô) và trọn dòng thẻ trước và sau bằng nhau; rút lần hai `already = true`, 0 thay đổi.
- [ ] **Step 3: Viết hai hàm.** Thứ tự khoá: dòng lô → tin chung bài theo `offer_id` → đề xuất theo `id` → thẻ theo `id`. Chấp thuận: gọi lại `enrichment_batch_eligibility` một lần trước khi ghi, chụp `before`, đặt `decided_by = NULL`, gọi `apply_enrichment` hai lần (`hitl:<người>` rồi `lo:<mã>`), rút phát biểu của đề xuất ra `skipped`, rồi dựng lại `evidence.fields`, `title` của thẻ từ đề xuất còn chờ. Thẻ đóng `approved` khi hết đề xuất chờ và `evidence.doi_chieu` rỗng; `decided_by` là mã người nếu thẻ có dòng mẫu, không thì `lo:<mã>`. Rút: gọi `revert_enrichment`, rồi trả `before`; ô của căn chỉ trả khi không tin sống nào khác mang số ấy.
- [ ] **Step 4: Chạy, thấy xanh.** Chiều đỏ: ba bản sao ở E6 và một bản sao ở E8 đỏ đúng thông điệp.
- [ ] **Step 5: Commit** `feat(db): NB5 chấp thuận và rút lô trong một giao dịch`

### Task 3: Đọc hai lần cho ô số, số đo «không nêu», nạp kết quả

**Files:** Modify `agent/src/enrich/cham-bong/{doc-db,chay}.ts`, `agent/scripts/cham-bong-bo-sung-tin.ts` · Create `agent/src/enrich/cham-bong/khong-neu.ts`, `pipeline/scripts/nap-cham-bong.mjs` · Test `agent/tests/cham-bong-lo.test.ts`, `pipeline/scripts/nap-cham-bong.itest.mjs`
**Phục vụ:** E1 · `independent: true` sau Task 1

**Interfaces — Produces:**
- `docThe(truy, chiO?: OCham[])`: chỉ giữ đề xuất của các ô ấy; thẻ hết đề xuất thì bỏ. `TheCham` và hai loại dòng kết quả thêm `text_sha256`; dòng `doc` thêm `prompt_version`.
- `docBaiKhongNeu(truy, o: "bathrooms"): Promise<TheCham[]>`: bài có `eval_labels.not_stated` ở ô ấy do người lưu, và có đề xuất số WC trên tin của bài. Kết quả ghi `khong-neu.jsonl` riêng và `so-do-khong-neu.json`: `{field, run_id, prompt_version, read, wrong, failed}`.
- CLI: `--chi-o a,b` · `--kem-khong-neu bathrooms` · `--dem` (in số thẻ, số bài, số lời gọi ước, không gọi model).
- `nap-cham-bong.mjs --thu|--that [--luot <run_id>]`: in `nạp`, `bỏ: bai-doi-chu · da-quyet · thieu-lan-doc · dong-hong`, `tổng`; `--thu` lùi giao dịch.

- [ ] **Step 1: Viết ca đỏ** theo E1: 8 đề xuất và một dòng cụt, tệp vào do `chay()` sinh với model giả; số nạp và số bỏ đúng bằng số tính tay; nạp lần hai thêm 0 dòng. Số đo: 40 bài gieo → `{read: 38, wrong: 3, failed: 2}`, bài không có thẻ không vào bảng nạp. Lượt bị ngắt giữa chừng chạy lại không gọi lại cặp đã đọc.
- [ ] **Step 2: Chạy, thấy đỏ** vì thiếu cờ và tệp nạp.
- [ ] **Step 3: Viết.** Hai cờ dùng chung `kho.jsonl`, sổ `ai_calls` và trần tiền đang có; không đổi lời nhắc hay model.
- [ ] **Step 4: Chạy, thấy xanh**, và mọi ca NB1 cũ còn xanh khi không có cờ mới.
- [ ] **Step 5: Commit** `feat(enrich): NB5 đọc hai lần riêng ô số, đo bài không nêu, nạp vào DB`

### Task 4: Luật thuần: sổ nấc, cỡ mẫu, thẻ cài, ngưỡng

**Files:** Modify `app/src/lib/autonomy-levels.ts` · Create `app/src/lib/ops/review-batch-rules.ts`, `app/src/lib/ops/the-cai-loi.ts`, `app/src/lib/ops/bathrooms-measurement.json` · Test `app/tests/review-batches-rules.test.tsx` (thuần, không DB)
**Phục vụ:** E2, E4, E5 · `independent: true`

**Interfaces — Produces:**
- `REVIEW_LEVEL_2_CELLS: readonly { field: "bathrooms" | "bedrooms"; signedAt: string; needsMeasurement: boolean }[]`, hai dòng ký `2027-01-02`. Không đụng `LEVEL_2_CELLS`.
- `cellOpen(cell, measurement, promptVersion, lastWrongWithdrawalAt): { open: true } | { open: false; reason: "chua-ky" | "chua-do" | "do-khong-dat" | "khac-phien-ban" | "rut-do-sai" }`
- `seededCount(sample: number): number` · `batchVerdict({ sample, full, wrong, seeded, caught, round }): "pass" | "again" | "returned"`
- `seedRow(row: { value: string; quote: string; basis: string }): { shownValue: string; quote: string; basis: string } | null`: số cộng hay trừ một, không dưới 1; câu trích giữ nguyên; `null` khi căn cứ không mang đúng một lần số ấy.

- [ ] **Step 1: Viết ca đỏ:** `seededCount` của 75, 40, 8, 1 ra 7, 4, 1, 1. `batchVerdict` mẫu 75 đủ 16 ô của bảng ở thiết kế mục 5; `full` với 4 thẻ cài: bắt 3 đạt, bắt 2 không đạt; vòng hai thiếu ra `returned`. `cellOpen`: 3/36 và 4/48 mở, 4/36 và 5/48 `do-khong-dat`, 2/29 `chua-do`, `null` `chua-do`.
- [ ] **Step 2: Chạy, thấy đỏ.** `cd app && DATABASE_URL=postgres://127.0.0.1:1/khong node --import tsx --test tests/review-batches-rules.test.tsx`
- [ ] **Step 3: Viết ba tệp, chạy lại, thấy xanh.**
- [ ] **Step 4: Commit** `feat(ops): NB5 luật mẫu, thẻ cài và ngưỡng của lô`

### Task 5: Máy chủ của lô

**Files:** Create `app/src/lib/ops/review-batches.ts`, các route dưới `app/src/app/api/v1/ops/review/batches/` · Modify `app/src/lib/api-surface.ts` · Test `app/tests/review-batches.test.tsx`
**Phục vụ:** E3, E4, E5, E7, E10 · `independent: false`

**Interfaces:**
- Consumes: ba hàm SQL (Task 1, 2), luật thuần (Task 4), `kiemQuyen`, `ghiAuditTrong`, `trongGiaoDich`, `loadReviewMedia`.
- Produces, mỗi đường một dòng ở `api-surface.ts`, `mode: "ops-session"`:

| Đường | Trả |
|---|---|
| `GET batches` | `{ open: LoMo[], decided: LoDaQuyet[], outside: { reason, label, count }[], total }` |
| `POST batches` `{ field }` | `201 { batchId }`; đã có lô `pending` thì `200` cùng mã |
| `GET batches/[id]` | `{ field, status, round, size, pages, reviewedPages, rows: { n, page, value, quote, basis, flagged }[], result? }`; `result` chỉ có sau khi chốt |
| `GET batches/[id]/rows/[n]/post` | `{ text, images }`, không giá trị, không mã đề xuất |
| `PUT batches/[id]/pages/[page]` `{ round, flagged: number[] }` | `204`; sai vòng hay đã chốt thì `409` |
| `POST batches/[id]/close` `{ round }` | `{ verdict, wrong, seeded, caught }`; bắt thiếu thì không nêu dòng sót |
| `POST batches/[id]/approve` | kết quả của hàm SQL |
| `POST batches/[id]/withdraw` `{ kind, note }` | kết quả của hàm SQL |

- [ ] **Step 1: Viết ca đỏ** `NB5-AC-3`, `-4`, `-5`, `-7`, `-10` theo E3, E4, E5, E7, E10, gọi route thật với phiên thật (khuôn `app/tests/xuat-xu-nhan.test.tsx`). Thêm ca hai tab ở Review Focus, và ca lô 100: vòng hai lấy 25 dòng, đạt thì chỉ ghi dòng vòng hai, 75 dòng vòng một còn `queued`.
- [ ] **Step 2: Chạy, thấy đỏ.**
- [ ] **Step 3: Viết `review-batches.ts` và route.** Rút mẫu bằng `crypto.randomInt`, ghi mọi dòng cùng giao dịch mở lô, rồi mới trả lời. Thẻ cài lấy từ đề xuất đủ điều kiện ngoài mẫu; thiếu thì lấy đề xuất `khop` có lý do `tin-da-co-gia-tri`; vẫn thiếu thì `409 khong-co-nguon-the-cai`, không tạo lô. Mỗi thao tác một dòng `ops_audit` `review.batch.<open|recheck|close|approve|return|withdraw>` cùng giao dịch, đủ khoá ở AC-7.
- [ ] **Step 4: Chạy, thấy xanh**, cùng mọi chiều đỏ của năm phép đo.
- [ ] **Step 5: Commit** `feat(ops): NB5 mở, soát, chốt, chấp thuận và rút lô`

### Task 6: Tab «Theo lô»

**Files:** Create `app/src/components/ops/review/lo/{lo-tabs,cac-lo,soat-lo,ket-qua-soat,bai-goc-sheet,use-lo}.tsx` (mỗi tệp dưới 200 dòng) · Modify `review-content.tsx`, `review-queue.tsx`, `CONTEXT.md` · Test `app/tests/review-batches-ui.test.tsx`
**Phục vụ:** E3, E11 · `independent: false`

**Interfaces — Consumes:** tám đường của Task 5. **Produces:** `?view=batches` trên `/ops/review?category=fill`; tab chỉ hiện ở hạng mục «Bổ sung tin».

- [ ] **Step 1:** Nạp skill `reui` rồi `onehub-ui`, viết kế hoạch bảy dòng theo `reuse-plan.md` đã có. Thêm thuật ngữ «Lô duyệt», «Soát lô», «Rút lô», «Ngoài lô» vào `CONTEXT.md` cùng commit.
- [ ] **Step 2: Viết ca đỏ:** trang dựng từ phản hồi thật có đủ mọi dòng của mẫu (bảng mặc định 10 dòng phải đỏ «màn thiếu dòng»); HTML không có dấu phân biệt thẻ cài; mỗi trạng thái `ST-*` ở thiết kế dựng được; mất mạng lúc lưu trang thì dấu còn và có Thử lại.
- [ ] **Step 3: Dựng theo bản mẫu** `_acceptance/…/ban-mau/`. Ở 375 dùng cột hẹp, nút Sai trong khung. Phím: J, K đổi dòng, S đánh Sai, Enter xong trang.
- [ ] **Step 4:** `cd app && npx tsc --noEmit && npm run lint`, chạy ca, thấy xanh; chụp hai khổ, hai chế độ sáng tối, so với `evidence/design-pass/`.
- [ ] **Step 5: Commit** `feat(ops): NB5 màn soát và chấp thuận theo lô`

### Task 7: NB12 và số «Đã quyết hôm nay»

**Files:** Modify `pipeline/lib/dong-the-bo-sung-tin.mjs`, `app/src/lib/ops/review-dau-trang.ts:12`, `scripts/bao-cao-ngay.mjs:38` · Test `pipeline/scripts/dong-the-bo-sung-tin.test.mjs`
**Phục vụ:** E7, E9 · `independent: true`

- [ ] **Step 1: Viết ca đỏ** theo E9: 12 thẻ nhóm hai, 3 mang đối chiếu, 1 mang mảng rỗng → đóng 9, câu đếm độc lập ra 9.
- [ ] **Step 2:** Thêm vào câu phân nhóm và `SQL_DEM_DOC_LAP` điều kiện `evidence->'doi_chieu'` khác mảng rỗng thì không thuộc nhóm hai. Hai câu viết riêng, không dùng chung đoạn.
- [ ] **Step 3:** Thêm `'lo:%'` vào cả hai bản chép của `THE_NGUOI_QUYET_SQL`; ca so chuỗi của NB9 giữ xanh.
- [ ] **Step 4: Commit** `feat(pipeline): NB12 lượt đóng thẻ trùng giữ thẻ còn đối chiếu`

### Task 8: Phép đo, tờ áp, rà cuối

**Files:** Create `_acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh` · Modify `ap-may-thu.md`, thiết kế mục 8 (chỗ đặt tệp số đo)
**Phục vụ:** E1–E11 · `independent: false`

- [ ] **Step 1:** `do.sh AC-<1–10>` theo khuôn NB2: cụm dùng một lần, lọc ca theo tên `NB5-AC-n`, không ca nào chạy thì thoát 3, đối số sai thoát 2. AC-1 chạy cả phần agent lẫn pipeline; AC-3 chạy cả phần máy chủ lẫn phần màn.
- [ ] **Step 2:** Mỗi phép đo in giờ chạy; phép nào quá 5 phút thì tách tệp để chạy song song ở hai khe.
- [ ] **Step 3:** Trong khe M5, trên bản chép DB máy thu: `--dem` và `nap-cham-bong --thu`, migration 195 và NB9 `--thu` trong DB của lượt; điền các ô `___` của tờ áp, ghi giờ bản chép.
- [ ] **Step 4:** `/verify`, `pre-merge-check --base origin/main`, đặt hợp đồng `implemented`, vào vòng chấm.

## Tự soát

- Phủ hợp đồng: AC-1 Task 3 · AC-2 Task 1, 4 · AC-3, 4, 5, 7, 10 Task 5, 6 · AC-6, 8 Task 2 · AC-9 Task 7. Năm dòng Review Focus đều có ca ở task nêu cạnh.
- Ngoài kế hoạch: quyết theo nhóm đề xuất lệch (NB14), thẻ cài loại trích thiếu (NB7), duyệt từ xa (TV13).
