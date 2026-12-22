# HT69 chặn tin ảnh lên cloud — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dòng con và ảnh công khai của tin S03 đọc từ bài chỉ có ảnh («tin ảnh») ở lại máy thu, và bảng thêm sau này không lặp lại lỗ này.

**Architecture:** Luật «tin ảnh» chỉ sống ở `pipeline/sync-cloud.mjs` (`IMAGE_ONLY_ROWS`, `locTinAnh`). Bộ dựng ảnh, thước và lô mẫu lấy điều kiện từ một hàm mới cạnh đó. Lệnh dọn thùng là tệp riêng, mặc định chỉ đếm.

**Tech Stack:** Node `.mjs`, `node:test`, `pg`, PostGIS trong cụm dùng một lần (`db/db-thu.sh --chay-trong`).

**Spec:** `docs/superpowers/specs/2026-12-21-chan-tin-anh-len-cloud-design.md` · hợp đồng `_acceptance/chan-tin-anh-len-cloud/contract.md`

## Global Constraints

- Không lệnh nào trong lúc làm và chấm đọc, đếm, ghi hay xoá trên cloud. Lệnh dọn chỉ chạy với thùng giả hoặc đích `thu-muc`.
- Không ai chạy lệnh dựng ảnh công khai thật tới khi HT69 xong.
- Test chạm DB chỉ chạy trên M5, hoặc trên Mac mini khi giữ khoá `s4`. Trên Mac mini không giữ khoá thì chỉ chạy test thuần gọi đích danh.
- Không sửa `sync-cloud-gan-tin.test.mjs`, `sync-cloud-tang-dan-pg.test.mjs`, kỳ vọng của `scripts/anh-cong-khai.itest.mjs`, và chuỗi vị từ `IMAGE_ONLY_ROWS.sale_offers` (test `thuoc-vong-phut` đột biến đúng chuỗi ấy).
- Không migration. Chỉ in số đếm: không mã tin, URL, chữ bài.
- Mỗi phép đo mới có cặp hai chiều trên cùng dữ liệu thử; chiều đỏ ghim thông điệp.
- Lấy `main` bằng merge. Gộp sau NG5 (NG5 cũng sửa `sync-cloud.mjs`, `test-nua.json`).

## Review Focus

1. Tin ảnh có thêm bài chữ sau khi dòng ảnh đã bị dọn: phải được dựng ảnh mới như tin thường (Task 5).
2. Ảnh có trước vòng của tin ảnh (199 dòng máy thu) làm tỉ lệ «tin có ảnh» vượt mẫu số: tử số cũng phải bỏ tin ảnh (Task 3).
3. Lệnh dọn chạy khi sổ băm đồng bộ hỏng hoặc rỗng: coi là chưa biết và từ chối, không coi là đã sạch (Task 5).
4. Lệnh dọn đứt giữa chừng rồi chạy lại: tệp đã mất trên thùng (trả «không thấy») tính là xong, không làm hỏng lượt (Task 5).
5. Tin nghỉ mà còn dòng ảnh: lệnh dọn không đụng, vì view chỉ có tin sống (Task 5).

---

### Task 1: Bộ lọc hai bảng và phép soát không cần DB

Phục vụ E1, E2, E11. `independent: false`.

**Files:** Modify `pipeline/sync-cloud.mjs` (khối `IMAGE_ONLY_ROWS`), `pipeline/sync-cloud.test.mjs`.

**Interfaces — Produces** (trong `sync-cloud.mjs`):
- `IMAGE_ONLY_ROWS.offer_area_band` = `"offer_id" NOT IN (TIN_ANH)`; `IMAGE_ONLY_ROWS.media_public` = `"resource_record_key" NOT IN (TIN_ANH)`.
- `NGOAI_LE_TIN_ANH: Readonly<Record<string,string>>` — bảng → lý do; rỗng (Hỏi-1 «loại»).
- `bangConThieuLocTinAnh(o?: { con?, loc?, fill?, ngoaiLe? }): string[]` — tên bảng con của `sale_offers` trong `fill` mà mục lọc thiếu, rỗng, hoặc không bằng `"<cột con đã khai>" NOT IN (SELECT "offer_id" FROM "s03_image_offer_ids")`.

- [ ] Viết test đỏ: `HT69-AC-1 câu đọc hai bảng` (2 bảng × có/không view, so nguyên câu WHERE), `HT69-AC-1 chiều đỏ: bỏ từng mục` (bản sao bằng `banSaoMoDun`), `HT69-AC-2 mọi bảng con của tin có bộ lọc` (tập soát bằng đúng năm tên: `media_public, offer_area_band, offer_price_rank, offer_registry_link, property_offers`), `HT69-AC-2 chiều đỏ` (bỏ từng bảng, mục rỗng, sai cột, bảng con mới; mỗi ca trả đúng một tên), `HT69-AC-2 nằm trong npm test`.
- [ ] Chạy `node --test pipeline/sync-cloud.test.mjs`: đỏ, nêu `media_public`, `offer_area_band`.
- [ ] Thêm hai mục và hàm soát. Danh sách khoá cứng ở ca `GT9-AC-8 câu đọc` dài thêm đúng hai tên này.
- [ ] Chạy lại lệnh trên và `node --test --test-name-pattern=VT1-AC-4/chot-tin-anh pipeline/sync-cloud-gan-tin.test.mjs`: xanh cả hai.
- [ ] Commit `fix(pipeline): lọc tin ảnh ở media_public, offer_area_band`.

### Task 2: Quét lược đồ tìm bảng mang mã tin

Phục vụ E4. `independent: false` (dùng Task 1).

**Files:** Create `pipeline/scripts/tin-anh-luoc-do.test.mjs`. Modify `pipeline/test-nua.json` (nửa `a`).

- [ ] Viết `quetBangMangMaTin(client, fill): Promise<string[]>` ngay trong tệp test: bảng thuộc `fill` có cột tên `offer_id` hoặc `resource_record_key`, hợp với bảng có khoá ngoại tới `sale_offer_records`.
- [ ] Ca `HT69-AC-4 quét lược đồ`: tập tìm được bằng đúng sáu tên (`sale_offers` và năm bảng con); trừ `sale_offers` thì bằng tập con của `sale_offers` trong `CHILD_OF_LIVE`.
- [ ] Hai ca `HT69-AC-4 chiều đỏ`: trong `BEGIN … ROLLBACK`, cấy `ht69_cay_ten (offer_id text)` rồi `ht69_cay_fk (ma text REFERENCES sale_offer_records (offer_id))`; mỗi ca lệch đúng tên bảng cấy.
- [ ] Ca `HT69-AC-4 nằm trong npm test`: khuôn `scripts/*.test.mjs` của `package.json` và `test-nua.json` phủ tệp này.
- [ ] Trên M5: `cd pipeline && bash ../db/db-thu.sh oneinvest_suite_ht69l --chay-trong node --test scripts/tin-anh-luoc-do.test.mjs`. Trên máy nào cũng được: `node --test pipeline/scripts/chia-nua.test.mjs` xanh. Commit.

### Task 3: Bộ dựng ảnh, thước và lô mẫu bỏ qua tin ảnh

Phục vụ E5, E6, E7, E10. `independent: false`.

**Files:** Modify `pipeline/sync-cloud.mjs`, `pipeline/anh-cong-khai.mjs`, `pipeline/scripts/do-anh-cong-khai.mjs`, `pipeline/lib/anh-cong-khai-mau.mjs`. Create `pipeline/tests/tin-anh-len-cloud.itest.mjs`, `pipeline/tests/fixtures/tin-anh-thu.mjs`.

**Interfaces — Produces:**
- `sync-cloud.mjs`: `dieuKienTinAnh(local): Promise<{ laTinAnh: (cot: string) => string }>` — gọi `locTinAnh` (ném khi có sổ mà thiếu view); trả biểu thức SQL boolean dựng từ `IMAGE_ONLY_ROWS.sale_offers`; chưa áp 119 thì trả `"false"`.
- `dungAnhCongKhai` trả thêm `tin_anh: number` (tin ảnh sống bị bỏ qua, theo nguồn và `offerIds` của lượt).
- `doAnh`: mỗi dòng `bang` thêm `tin_anh`. `tin` giữ nghĩa cũ «tin đang chào»; `da_xet`, `cong_khai`, `co_tep`, `ly_do` bỏ tin ảnh; `ti_le = cong_khai / (tin - tin_anh)`. Bảng in thêm cột «tin đọc từ ảnh».
- `anh-cong-khai-mau.mjs`: `chonMau(client, { hat, n }): Promise<{ ids: string[], tinAnh: number }>`, tách từ câu chọn của `chayMau`.
- `tin-anh-thu.mjs`: `gieoTinAnh(c, id)`, `gieoTinThuong(c, id)`, `themBaiChu(c, id)`, `gieoAnh(c, offerId, local)`. Tin ảnh ghi qua `sale_offer_records` cùng `s03_image_post_reads` (`outcome = 'accepted'`), để view 119 thật nhận ra.

- [ ] Viết các ca `HT69-AC-5 …`, `HT69-AC-6 …`, `HT69-AC-7 …` đúng tên và số trong `evals.yaml`. Đếm lời gọi model, tệp, dòng `media_public`, `media_anh_kiem`. Bản sao hai tầng cho `HT69-AC-6 một luật`: sao `sync-cloud.mjs` có đột biến, rồi sao bộ dựng trỏ import vào bản đó.
- [ ] Chạy trên M5 (lệnh ở Task 4): đỏ, nêu mã tin thử.
- [ ] Viết mã. `dieuKienTinAnh` chạy trước mọi lời gọi model, tệp, dòng ghi. Câu chọn tin và câu đếm `tin_nghi` giữ nguyên phần còn lại.
- [ ] Chạy lại: xanh. Chạy `act_db` của `_acceptance/config.yaml`: xanh, không sửa kỳ vọng nào. Commit.

### Task 4: Đồng bộ trọn lượt vào cloud giả

Phục vụ E3. `independent: false`.

**Files:** Modify `pipeline/tests/tin-anh-len-cloud.itest.mjs`, `_acceptance/config.yaml`. Create `pipeline/tests/fixtures/cloud-gia-pg.mjs`.

**Interfaces — Produces:** `moCloudGia({ sys, localDb, fill }): Promise<{ exec, client, dong(): Promise<void> }>` — DB Postgres thật thứ hai, chép từ DB lượt, view trong `fill` đổi thành bảng có khoá chính. Tự đứng riêng, không sửa bộ đồ thử của HT10 vì NG5 đang sửa cùng vùng.

- [ ] Khoá `ht69_db` đổi `--chay` thành `--chay-trong`: cụm dùng một lần dựng từ migration, tạo được DB thứ hai và không chép DB chung. Tên khoá, tên ca và kỳ vọng giữ nguyên.
- [ ] Ca `HT69-AC-3 cloud giả mất dòng tin ảnh`, kiểu `tron` và `tang-dan`: nạp sẵn 4 dòng (tin ảnh, tin thường × `media_public`, `offer_area_band`), chạy `syncOnce` với `fill: ["areas", "sale_offers", "media_public", "offer_area_band"]`, đọc lại còn đúng 2 dòng, so từng cột. Kiểu `tang-dan` có sổ băm khớp 4 dòng ấy.
- [ ] Ca `HT69-AC-3 thêm bài chữ thì lên lại`; ca `HT69-AC-3 chiều đỏ: bỏ hai mục` nêu cả hai tên bảng.
- [ ] Trên M5: `bash db/db-thu.sh oneinvest_suite_ht69 --chay-trong node --test --test-concurrency=1 pipeline/tests/tin-anh-len-cloud.itest.mjs`: xanh, 0 skip. Commit.

### Task 5: Lệnh dọn ảnh của tin ảnh

Phục vụ E9. `independent: false`.

**Files:** Create `pipeline/scripts/don-anh-tin-anh.mjs`. Modify `pipeline/lib/day-anh.mjs`, `pipeline/tests/tin-anh-len-cloud.itest.mjs`.

**Interfaces — Produces:**
- `taoDich(...)` trả thêm `xoa(objectKey): Promise<"xoa"|"khong_co">`; đích supabase coi trả lời «không thấy» là `khong_co`, lỗi khác thì ném.
- `demNhom(client): Promise<{ rieng: string[], chung: string[], dong: number }>` — tệp chỉ của tin ảnh; tệp dùng chung; số dòng `media_public` của tin ảnh.
- `donAnhTinAnh(client, { dich, thuMucSaoLuu, loi, tiep }): Promise<{ dong: number, xoa: number, khongCo: number, conLai: number, saoLuu: string }>`.

**Thứ tự cố định:** kiểm ba cửa → ghi sao lưu và đọc lại khớp → một giao dịch: gỡ `media_anh_kiem.public_media_key`, xoá dòng `media_public` của mọi tin ảnh → xoá từng tệp nhóm riêng trên thùng. Dòng ánh xạ mất trước tệp, nên không tin nào mới trỏ được vào tệp sắp mất.

**Ba cửa, thiếu một là ném trước mọi thay đổi:** (a) có cờ `--loi-manh "<câu>"`; (b) thư mục sao lưu ghi được và nằm ngoài kho git; (c) sổ băm `cloud_sync_ledger` không hỏng, có dòng `media_public`, và không còn dòng nào của tin ảnh. Cửa (c) đọc ở máy thu, không đọc cloud.

- [ ] Viết các ca `HT69-AC-9 …` đúng tên trong `evals.yaml`, thùng giả ghi thứ tự lời gọi. Thêm ca: sổ băm hỏng, sổ rỗng thì từ chối; tin nghỉ còn dòng ảnh thì giữ; tin ảnh thêm bài chữ sau dọn thì được dựng ảnh mới.
- [ ] Chạy trên M5: đỏ. Viết lệnh; không cờ thì chỉ in ba số đếm. Chạy lại: xanh.
- [ ] `--tiep <tệp sao lưu>`: xoá nốt tệp còn lại, bỏ qua tệp mà một dòng `media_public` đang trỏ tới. Commit.

### Task 6: Thước trên bản chép máy thu

Phục vụ E8. `independent: false` (dùng Task 1).

**Files:** Create `pipeline/scripts/do-tin-anh-len-cloud.mjs`.

- [ ] CLI `--db <tên>`; giao dịch `REPEATABLE READ READ ONLY`. Mỗi bảng in: dòng trước (`localReadSql` với `coAnh: false`), dòng sau (`localReadSql` với kết quả `locTinAnh`), dòng tin ảnh đếm độc lập từ `s03_image_post_reads` (không nhắc view), còn sót, tin thường mất.
- [ ] Thoát 0 khi còn sót 0, mất 0, trước − sau = dòng tin ảnh. Thoát 1 khi lệch, nêu bảng. Thoát 3 «không đo được» khi `media_public` không có dòng tin ảnh nào.
- [ ] Trên M5 với `oneinvest_may_thu`: `media_public` 7.823 → 7.624, `offer_area_band` 581 → 581 (mốc 20/12). Chạy bằng bản sao bỏ mục `media_public`: thoát 1. Commit.

### Task 7: Tài liệu và khép vòng

`independent: false`.

**Files:** Modify `docs/adr/0018-nhan-doc-gop-bai-anh-thanh-tin.md` (mục 6: thêm hai bảng con và bộ dựng ảnh), `docs/ROADMAP.md` (§2 as-built). Create `_acceptance/chan-tin-anh-len-cloud/ap.md`.

- [ ] `ap.md` có bốn bước theo thứ tự, mỗi bước ghi lệnh, sao lưu, cách lùi, lệnh kiểm: (1) trước khi gộp, đo lại bằng Task 6 trên DB máy thu thật dưới khoá `s4`; (2) sau gộp, lượt đồng bộ kế loại 199 dòng; (3) một lượt đếm chỉ đọc trên cloud; (4) lệnh dọn 193 tệp, **chờ một lời riêng của Mạnh**.
- [ ] Chạy `/verify pipeline` phần thuần, `node scripts/product-map.mjs --root .`, `bash scripts/pre-merge-check.sh . --base origin/main`. Commit, đẩy, hợp đồng sang `implemented`, xin khe `s4` rồi chấm.

## Vòng 2 — sửa sau Cổng Bằng chứng (21/12, Mạnh «Trả lại sửa»)

### Task 8: AC-4 chạy thật trên CI

**Files:** Modify `.github/workflows/ci-test.yml` (job `pipeline`), `pipeline/scripts/tin-anh-luoc-do.test.mjs`, `docs/adr/0018-…` dòng 33.

- [x] Ca `HT69-AC-4 chạy thật trên CI`: ma trận `cheDoQuet(env)` bốn ô và soát job `pipeline` (biến `LUOC_DO_DATABASE_URL` trỏ `oneinvest_suite_*`, bước chép DB sau `ci-db-init`, trước `npm test`). Đỏ trước khi sửa job.
- [x] Job `pipeline`: tạo `oneinvest_suite_luoc_do` rỗng rồi áp migration bằng `ci-db-init.mjs` (chép TEMPLATE bị từ chối vì DB mẫu còn phiên khác), sau bước dựng DB; biến cấp job. Trên CI thiếu DB thì ba ca quét đỏ.
- [x] Đẩy nhánh; log job `pipeline` trên GitHub có ba ca quét ok, không `# SKIP` (job 157228346993, đầu `9f685eed3`, 22/12).

### Task 9: AC-10 lệnh dọn theo đích và trả lời của thùng

**Files:** Modify `pipeline/scripts/don-anh-tin-anh.mjs`, `pipeline/lib/day-anh.mjs`. Create `pipeline/scripts/don-anh-tin-anh.test.mjs` (nhận ca đích xoá của AC-9 từ `pipeline/lib/anh-cong-khai.test.mjs`, tệp ấy về đúng bản main).

- [x] Ma trận viết trước, đỏ trước khi sửa: đích × DB bốn ô cộng `oneinvest_may_thu`; trả lời xoá mười ba ô.
- [x] Rào đích theo DB một câu hỏi tên DB; `xoa()` chỉ nhận thân JSON `not_found`/`NoSuchKey`, không nói thùng.
- [ ] S4 vòng 2 trên M5 dưới khoá `s4`, sau khi Mạnh duyệt lại Cổng Phạm vi.
