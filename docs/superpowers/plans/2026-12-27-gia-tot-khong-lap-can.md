# GT19 căn giá tốt không lặp căn: kế hoạch thi công

> **BẢN NHÁP, soạn trước khi có duyệt.** Chưa viết mã. Cổng Phạm vi chưa ký thì ba lựa chọn Hỏi-1, Hỏi-2, Hỏi-3 dưới đây mới là khuyến nghị; Mạnh chọn khác thì sửa bản này trước khi trình Cổng 1.5.
>
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Màn Căn giá tốt của Ops hiện mỗi căn S03 đang bán một dòng dù nhiều người cùng rao, và mở ra thấy đủ từng tin.

**Architecture:** Bước xếp hạng giá tính thêm một mã nhóm cho tin bán S03 mang nhãn, bằng hàm thuần không gọi model, ghi vào một cột mới của `offer_price_rank`. App đổi khoá căn ở một chỗ:
nhà đã nối, rồi mã nhóm, rồi mã tin. Sheet có thêm mục liệt kê các tin của căn.

**Tech Stack:** Node ESM `.mjs`, `node:test`, PostgreSQL, Next.js 16, ReUI, bash cho probe.

**Spec:** `docs/superpowers/specs/2026-12-26-gia-tot-khong-lap-can-design.md` · hợp đồng và phép đo ở `_acceptance/gia-tot-khong-lap-can/{contract.md,evals.yaml}`

## Người dùng thấy gì khác

| Người dùng thấy gì khác | Đụng đâu | Phục vụ tiêu chí |
|---|---|---|
| Một căn nhiều người rao chỉ còn một dòng | `nhom-cung-can.mjs`, `xep-hang-gia.mjs`, migration 189 | AC-1, AC-2, AC-5 (luật gom và chỗ ghi) |
| Dòng ghi số tin và số người rao, mọi con số của màn đếm theo căn | `deals.ts`, `deals-toa.ts`, `deals-grid.tsx` | AC-6 (một căn một dòng) |
| Mở căn ra thấy từng tin, giá và người rao | `deal-cung-can.tsx`, `deal-sheet.tsx`, `actions.ts` | AC-7 (không giấu tin) |
| Gom sai thì trả về như cũ được | `lui-189.sql` | AC-10 (lùi) |

## Global Constraints

- Migration số **189**, giám sát cấp 26/12: `db/migrations/189_ma_nhom_cung_can.sql`, tệp lùi `db/migrations/lui/lui-189.sql`. Chỉ viết sau khi Mạnh duyệt Cổng Phạm vi và Cổng 1.5.
- Không áp lên DB máy thu và không chạm cloud trong vòng này. Cột trên cloud chỉ là tệp chuẩn bị, chạy khi có lời riêng.
- Ngưỡng, chép từ hợp đồng: giá lệch ≤5%, diện tích ≤3%, chữ giống ≥0,8. Hằng số sống ở một chỗ, `NGUONG` của `nhom-cung-can.mjs`.
- Không sửa: `pipeline/sync-cloud.mjs`, `pipeline/lib/dvhc.mjs`, `pipeline/lib/so-bam-cloud.mjs`, `pipeline/transform-zalo.mjs`, `pipeline/sql/42*.sql`, `app/src/lib/offers-public.ts`, hai công tắc gom tin. Chỉ gọi lại hàm có sẵn.
- `maMoi`, `lopMa`, `MA_DAY_DU` của GT6 giữ nguyên từng dòng: khoá gom S03 đang chạy đọc chúng. Mã hàng có bộ đọc riêng trong `nhom-cung-can.mjs`.
- Lệnh chạm DB chạy trên M5 hoặc khi giữ khoá `s4`. Đường nền chạy trên M5 sau khi có duyệt, trước Task 1.
- Kho công khai: test, probe, bảng đọc tay chỉ có chữ bịa, mã bịa, `offer_id` và số đếm.
- UI: nạp skill `reui` rồi `onehub-ui` trước Task 5. Chỉ dùng phần đã cài.

## Review Focus

1. Lùi khi app đang chạy: bỏ cột mà app còn nhớ «có cột» thì màn lỗi. App đọc cột bằng `to_jsonb(h) ->> 'same_home_group'`, không dò rồi nhớ (Task 4, ca «bỏ cột giữa chừng»).
2. Mã nhóm đổi giữa hai lượt vì thứ tự đọc: tin vào theo thứ tự khác vẫn phải ra cùng nhóm, cùng mã (Task 1, ca xáo thứ tự).
3. Tin nhỏ nhất của nhóm hết nhãn ở lượt sau: nhóm còn lại nhận mã mới, không giữ mã trỏ vào tin đã rời (Task 3).
4. Lọc theo phường hay đặc điểm làm rơi vài tin của nhóm: số trên dòng đếm trước khi lọc, nên phải luôn bằng số tin liệt kê trong sheet (Task 5, ca lọc).
5. Bài của tin không còn trong kho bài, hay chữ rỗng: tin đứng một mình, không gom vì hai chữ rỗng (Task 1).

---

### Task 1: Luật gom, hàm thuần

Phục vụ E1, E2 · independent: true · verify: `cd pipeline && node --test scripts/nhom-cung-can.test.mjs`

**Files:** Create `pipeline/lib/nhom-cung-can.mjs`, `pipeline/scripts/nhom-cung-can.test.mjs`

**Interfaces:**
- Consumes: `doGiong` (`gom-tin-hai-tang.mjs`), `maMoi`, `lopMa`, `MA_DAY_DU` (`gom-tin-ma.mjs`)
- Produces:
  - `NGUONG = { gia: 0.05, dienTich: 0.03, chu: 0.8 }`
  - `maHang(chu: string): string[]` — một chữ cái và 5–6 chữ số, có hay không có `#`, đứng riêng; trả mã viết hoa
  - `traiNhau(a: TinGom, b: TinGom): string[]` — tên các dấu loại: `ma-can`, `toa`, `truc`, `tang`, `phan-khu`, `huong`, `ma-hang`
  - `cungCan(a: TinGom, b: TinGom): null | "ma-can" | "ma-hang" | "chu"`
  - `gomCungCan(tin: TinGom[]): Map<offerId, maNhom>` — chỉ có tin thuộc nhóm từ hai tin; `maNhom` là `offerId` nhỏ nhất của nhóm
  - `TinGom = { offerId, duAn, phuong, loaiNha, pn, gia, m2, maCan: Set, maHang: Set, toa, truc, tang: Set, phanKhu: Set, huong: Set, chu: string[] }`

- [ ] **Step 1: Viết test đỏ.** Tên ca mở bằng `GT19-AC-1` hay `GT19-AC-2`. Hàm dựng `t(ghiDe)` cho một tin mẫu chữ bịa; hai tin mẫu mặc định trùng dự án, loại nhà, phòng ngủ, giá, diện tích, chữ khác hẳn.
  - AC-1 nhận: chung mã căn `S9.0812` → nhóm; chung mã hàng `#Z12345` → nhóm; chữ giống 0,8 đúng biên → nhóm.
  - AC-1 biên: giá 100 với 95 → nhóm, 100 với 94,9 → không; diện tích 100 với 97 → nhóm, 100 với 96,9 → không; chữ giống 0,79 → không.
  - AC-1 không phải mã hàng: `T122026`, `S9.0812`, đoạn `0912345678`, `2650000000` → `maHang` trả mảng rỗng. Hai mã căn khác lớp vẫn đọc như GT6.
  - AC-1 khác dự án, khác loại nhà → không; cả hai thiếu dự án mà cùng phường → nhóm, khác phường → không.
  - AC-2: mỗi dấu loại hai ca (trái → tách; một bên thiếu → vẫn nhóm), bảy dấu, mười bốn ca.
  - AC-2 bắc cầu, mỗi ca chạy cả sáu thứ tự đưa vào: A trái C về mã căn; phòng ngủ 2, thiếu, 3; phân khu X, thiếu, Y; giá 100, 104, 108; diện tích 100, 102,5, 105. Đòi A và C không chung mã nhóm.
  - Chữ rỗng hai bên → không nhóm. Xáo thứ tự mười tin → `Map` bằng nhau.
- [ ] **Step 2: Chạy, thấy đỏ.** Expected: FAIL, `Cannot find module` `nhom-cung-can.mjs`.
- [ ] **Step 3: Viết hàm.** Sắp tin theo `offerId` trước khi xét để không phụ thuộc thứ tự. Cặp xét theo thứ tự: mã trước, rồi chữ giống giảm dần, rồi cặp mã tin. Nhập hai nhóm khi mọi cặp giữa chúng có `traiNhau` rỗng
  và hợp loại nhà, phòng ngủ, giá, diện tích. `T` theo sau là tháng và năm bị loại khỏi mã hàng.
- [ ] **Step 4: Chạy, thấy xanh.** Expected: PASS, 0 fail.
- [ ] **Step 5: Chiều đỏ.** Trong test, dựng bản sao của tệp rồi thay một dòng: bỏ từng dấu nhận (3), dời từng biên (3), bỏ từng dấu loại (7), thay `every` bằng `some` khi nhập nhóm (1), bỏ bộ lọc tháng năm (1). Mỗi bản đỏ đúng ca của nó, ghim tên ca.
- [ ] **Step 6: Commit** `feat(pipeline): GT19 luật nhận tin cùng căn (gia-tot-khong-lap-can)`

### Task 2: Migration 189 và tệp lùi

Phục vụ E11, E12 · independent: true · verify: áp hai lần rồi lùi hai lần trên DB lượt M5

**Files:** Create `db/migrations/189_ma_nhom_cung_can.sql`, `db/migrations/lui/lui-189.sql`, `docs/ops/cloud-schema-catchup-<ngày>-ma-nhom-cung-can.sql`; Modify `pipeline/mappings.yaml` (khai trường mới theo sáu điều kiện của ADR-0011)

**Interfaces:** Produces cột `offer_price_rank.same_home_group text NULL`

- [ ] **Step 1:** Tra RESO DD 2.1 tìm trường cho nhóm tin cùng căn, ghi kết quả vào chú thích đầu tệp. Có trường khớp thì đổi tên cột theo trường ấy ở cả bản kế hoạch này.
- [ ] **Step 2:** `ALTER TABLE offer_price_rank ADD COLUMN IF NOT EXISTS same_home_group text`, kèm `COMMENT ON COLUMN` nói rõ: không phải Gắn căn, NULL khi đứng một mình. Lùi: `DROP COLUMN IF EXISTS`. Tệp cloud: đúng một lệnh `ADD COLUMN`, đầu tệp ghi «chỉ chạy khi có lời riêng của Mạnh».
- [ ] **Step 3:** Trên DB lượt M5: áp 189 hai lần, `lui-189.sql` hai lần, áp lại. Expected: không lỗi, cột có, mất, có. `node pipeline/vocab.mjs --check` → thoát 0.
- [ ] **Step 4: Commit** `feat(db): GT19 cột mã nhóm tin cùng căn, migration 189 (gia-tot-khong-lap-can)`

### Task 3: Bước xếp hạng ghi mã nhóm

Phục vụ E5, E10, E11 · independent: false (cần Task 1, 2) · verify: `bash db/db-thu.sh oneinvest_suite_gt19_xep --chay node --test pipeline/tests/nhom-cung-can.itest.mjs`

**Files:** Modify `pipeline/xep-hang-gia.mjs`; Create `pipeline/lib/doc-tin-cung-can.mjs`, `pipeline/tests/nhom-cung-can.itest.mjs`

**Interfaces:**
- Consumes: `gomCungCan`, `maHang` của Task 1; `gatSo`, `docBaiS03` của `transform-zalo.mjs`; `docTuDienPhanKhu`, `tapPhanKhu`; `offer_project`, `offer_building`, `offer_unit`, `stg_zalo_posts`
- Produces: `docTinCungCan(c): Promise<TinGom[]>` — tin bán S03 có `nhan` trong `offer_price_rank`; `xepHangGia` trả thêm `nhomCungCan: { tin, nhom } | null`

- [ ] **Step 1: Test đỏ,** dựng bằng `gia-tot-du-an-fixture.itest.mjs`:
  - ba tin cùng mã hàng của hai người → ba dòng mang mã nhỏ nhất; tin đứng một mình → NULL; tin thuê và tin S06 → NULL.
  - chạy hai lượt → 0 mã đổi. Tin nhỏ nhất mất nhãn → hai tin còn lại mang mã mới, không dòng nào trỏ vào tin đã rời.
  - DB chưa có cột → thoát như cũ, một dòng `xep-hang-gia: chưa áp 189 — bỏ nhóm cùng căn`.
  - `gomNhom` ném lỗi (tham số chỉ cho ca đột biến, như `sauXoa`) → mọi cột hạng bằng lượt không gom, cột nhóm NULL, một dòng cảnh báo, không ném ra ngoài.
- [ ] **Step 2: Chạy, thấy đỏ.** Expected: FAIL ở ca đầu, `same_home_group` NULL thay vì mã.
- [ ] **Step 3: Viết.** Sau câu 420/422 và trước `COMMIT`, trong `SAVEPOINT nhom_cung_can` riêng: dò cột theo `search_path`, đọc tin, gom, một câu `UPDATE … FROM unnest($1::text[], $2::text[])`. Lỗi thì `ROLLBACK TO SAVEPOINT`, in cảnh báo, đi tiếp. In số tin, số nhóm, số mili giây.
- [ ] **Step 4: Chạy, thấy xanh,** kèm test cũ của bước xếp hạng. Expected: PASS, 0 fail.
- [ ] **Step 5: Chiều đỏ.** Bản sao bỏ `SAVEPOINT` → ca ném lỗi đỏ vì bảng hạng mất dòng.
- [ ] **Step 6: Commit** `feat(pipeline): GT19 bước xếp hạng ghi mã nhóm cùng căn (gia-tot-khong-lap-can)`

### Task 4: Khoá căn của màn

Phục vụ E6, E11 · independent: false (cần Task 2) · verify: lệnh của E6

**Files:** Modify `app/src/lib/deals.ts` (khoá căn ở dòng 128–134, 595, 800–804), `app/src/lib/deals-toa.ts:59`, `app/src/lib/deals-chi-tiet.ts`, `app/src/components/ops/deals-grid.tsx:76`, `CONTEXT.md`; Create `app/tests/deals-nhom-cung-can.test.tsx`

**Interfaces:**
- Produces: `COT_NHOM = (h: string) => \`to_jsonb(${h}) ->> 'same_home_group'\``; `can_key = coalesce(pk.pid, <COT_NHOM>, offer_id)` ở mọi câu; cột `so_nguoi`; `DealChiTiet.soNguoi?: number` (chỉ có khi căn là nhóm S03)
- Người rao đếm bằng `coalesce(seller_phone_hash, NULLIF(seller_ref, ''), offer_id)`, cùng khoá người của `DEAL_GROUP` ở cổng Invest.

- [ ] **Step 1: Test đỏ,** theo khuôn `deals-so-can.test.tsx`: nhóm ba tin hai người → một dòng, đại diện là tin thấy sau cùng, `soTin` 3, `soNguoi` 2. Với cùng DB: tổng, bốn tab, từng ô lọc, cây vị trí, «Căn cùng tiêu chí», danh sách theo toà, `trangCuaCan` cùng đếm một căn. Căn S06 hai tin → `soTin` 2, không có `soNguoi`.
  Bỏ cột giữa chừng, cùng tiến trình app → ba dòng, không lỗi. Hai chế độ `cloud` true và false.
- [ ] **Step 2: Chạy, thấy đỏ.** Expected: FAIL, 3 dòng thay vì 1.
- [ ] **Step 3: Viết.** Nhánh «Giá tốt · suy ra» không có `h` nên giữ khoá cũ. `deals-toa.ts` đọc bảng hạng cấp toà, phải nối thêm `offer_price_rank` theo `offer_id` để lấy mã nhóm.
- [ ] **Step 4: Chữ trên dòng:** «3 tin · 2 người rao»; một người thì chỉ «3 tin». Thêm thuật ngữ «Tin cùng căn» vào `CONTEXT.md`, `_Avoid_`: tin trùng, tin lặp, gắn căn.
- [ ] **Step 5: Chạy, thấy xanh,** kèm mọi `app/tests/deals-*.test.tsx`, `npx tsc --noEmit`, lint. Expected: 0 fail.
- [ ] **Step 6: Chiều đỏ.** Từng câu một trở về khoá cũ trong bản sao → đỏ, ghim tên câu.
- [ ] **Step 7: Đo tốc độ** câu nhẹ của danh sách trước và sau trên bản chép ở M5, năm lượt mỗi bên. Chậm hơn 20% thì đổi cách đọc cột trước khi đi tiếp.
- [ ] **Step 8: Commit** `feat(app): GT19 mỗi căn S03 một dòng trên Căn giá tốt (gia-tot-khong-lap-can)`

### Task 5: Mục «Tin cùng căn» trong sheet

Phục vụ E8, E9, E7 · independent: false (cần Task 4) · verify: lệnh của E8

**Files:** Create `app/src/components/ops/deal-cung-can.tsx`, `app/tests/deals-tin-cung-can.test.tsx`; Modify `app/src/lib/deals.ts`, `app/src/app/ops/deals/actions.ts`, `app/src/components/ops/deal-sheet.tsx`

**Interfaces:**
- `getTinCungCan(offerId: string): Promise<{ nguon: "nhom" | "nha"; tin: TinCungCan[] } | null>` ở `deals.ts`; `null` khi căn có một tin
- `layTinCungCan(offerId: string)` ở `actions.ts`, cùng hàng rào phiên, vai và kiểm đầu vào như `layCanCungTieuChi`
- `TinCungCan = { offerId, priceVnd, lastSeen, sellerName: string | null, dangXem: boolean }`

- [ ] **Step 1: Test đỏ:** nhóm ba tin → ba dòng, giá tăng dần, đúng một `dangXem`; vai không xem liên hệ → `sellerName` null ở dữ liệu trả về, không chỉ ẩn trên màn; căn một tin → không có mục; căn S06 hai tin → hai dòng, không có câu «Máy gom theo mã hoặc chữ bài giống nhau»;
  đọc lỗi → «Chưa tải được các tin cùng căn» và nút «Thử lại», bấm thì đọc lại; đang lọc theo hướng làm rơi một tin → dòng vẫn ghi «3 tin» và sheet vẫn liệt kê ba; phiên không có quyền Ops → ném lỗi.
- [ ] **Step 2: Chạy, thấy đỏ.** Expected: FAIL, không thấy `getTinCungCan`.
- [ ] **Step 3: Viết.** Mục đứng trong tab «Chi tiết», sau phần giá. Danh sách dùng phần đã cài theo khuôn `deal-similar.tsx`; tải bằng `Skeleton` ba dòng. Bấm một tin mở `/ops/deals/<offerId>`.
- [ ] **Step 4: Chạy, thấy xanh.** Tự soát bằng danh sách kiểm của skill `reui` trên tệp đã đổi.
- [ ] **Step 5: Nhìn thật** ở 1440 và 375, nền sáng và tối, bằng `ui-capture` có đặt `DATABASE_URL` của DB lượt.
- [ ] **Step 6: Commit** `feat(app): GT19 mục Tin cùng căn trong sheet (gia-tot-khong-lap-can)`

### Task 6: Phép đo trên bản chép DB máy thu

Phục vụ E3, E5, E10, E11, E12 · independent: false (cần Task 1–4) · verify: `bash _acceptance/gia-tot-khong-lap-can/probes/chay.sh dem-that+khong-dung ghi-hai-lan+lui thieu-cot`

**Files:** Create `_acceptance/gia-tot-khong-lap-can/probes/{khung.sh,chay.sh,dem-that.sh,dem-man.mjs,kiem-nhom.mjs,ghi-hai-lan.sh,khong-dung.sh,thieu-cot.sh,lui.sh}`

- [ ] **Step 1: Khung.** Dựng DB lượt từ bản chép máy thu trên M5, tên `oneinvest_suite_gt19_*`, dọn ở `trap EXIT`, từ chối chạy khi máy không phải M5. Tối đa hai DB cùng lúc. Theo khuôn `probes/khung.sh`, `chay.sh` của GT17, chép và sửa, không gọi chéo hồ sơ.
- [ ] **Step 2: `kiem-nhom.mjs`,** phép đếm viết riêng: đọc cột nhóm và các trường gốc bằng SQL, **không** nhập `nhom-cung-can.mjs`. Kiểm mọi cặp trong nhóm ở bảy dấu, loại nhà, dự án, phòng ngủ, giá, diện tích. Cặp trái thì thoát 1, in hai `offer_id` và tên dấu.
- [ ] **Step 3: `dem-man.mjs`** chạy đúng câu của màn, in: tin, dòng, tỉ lệ, nhóm, cỡ nhóm, số người, tin có mã hàng, số mã, nhóm lớn nhất theo mã, dòng còn lặp ước tính trong 100 dòng đầu. Tỉ lệ ngoài 72,6–78,6% → thoát 1.
- [ ] **Step 4:** Năm lệnh còn lại đúng chữ `expected` của E5, E10, E11, E12, mỗi lệnh một chiều đỏ trên cùng bản chép.
- [ ] **Step 5: Chạy trọn một lượt.** Expected: năm dòng `XANH`, mỗi dòng kèm số. Quá 60 phút thì khởi tách khỏi phiên.
- [ ] **Step 6: Commit** `test(acceptance): GT19 phép đo trên bản chép (gia-tot-khong-lap-can)`

### Task 7: Đọc tay mọi nhóm

Phục vụ E4 · independent: false (cần Task 6) · verify: `node _acceptance/gia-tot-khong-lap-can/probes/doc-tay.mjs --kiem`

**Files:** Create `_acceptance/gia-tot-khong-lap-can/probes/doc-tay.mjs`, `_acceptance/gia-tot-khong-lap-can/doc-tay.tsv`

- [ ] **Step 1: Viết `--kiem` trước,** với hai chiều ở biên: 94 nhóm có 3 nhóm sai → đạt, 4 nhóm sai → thoát 1; bớt một tin → thoát 1; hai danh tính trùng → thoát 1.
- [ ] **Step 2: Xuất bài đọc** từ DB lượt của Task 6 ra thư mục tạm, quyền 600, ngoài kho; xoá khi đọc xong.
- [ ] **Step 3: Hai trợ lý đọc độc lập,** mỗi người một thứ tự nhóm khác nhau, không thấy mức chữ giống, dấu nhận hay kết quả của nhau. Trả «cùng căn», «khác căn» hoặc «chưa chắc» cho từng tin so với tin đại diện.
- [ ] **Step 4: Chạy `--kiem`.** Vượt 10% → dừng, hỏi Mạnh có lùi về chỉ gom theo mã không; không tự đổi ngưỡng.
- [ ] **Step 5: Commit** `docs(acceptance): GT19 bảng đọc tay các nhóm (gia-tot-khong-lap-can)`

### Task 8: Hồ sơ áp

Phục vụ Cổng Bằng chứng · independent: false (cần Task 6, 7) · verify: đọc lại, đủ năm mục

**Files:** Create `_acceptance/gia-tot-khong-lap-can/ho-so-ap.md`; Modify `pipeline/CLAUDE.md`

- [ ] **Step 1:** Đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước (`pg_dump` bảng `offer_price_rank`), cách lùi, lệnh kiểm sau. Ghi rõ xoá trắng cột chỉ giữ được tới lượt xếp hạng kế.
- [ ] **Step 2:** Tách riêng việc cần lời riêng của Mạnh: thêm cột trên Supabase. Nêu thứ tự: áp máy thu, xem một lượt, rồi mới cloud; và trong lúc cloud chưa có cột thì mỗi lượt đẩy in một dòng «lệch schema», không phải lỗi.
- [ ] **Step 3:** Thêm một dòng vào `pipeline/CLAUDE.md` nói bước xếp hạng ghi mã nhóm. ROADMAP §2, §4 cập nhật sau khi áp, bằng số thật.
- [ ] **Step 4: Commit** `docs(acceptance): GT19 hồ sơ áp (gia-tot-khong-lap-can)`

## Thứ tự và máy

Task 1 và Task 2 làm trước, không phụ thuộc nhau. Rồi 3 và 4, rồi 5, 6, 7, 8. Test thuần của Task 1 chạy được trên Mac mini; mọi thứ còn lại chạm DB nên chạy trên M5.
