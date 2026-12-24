# PB43 số nhà không ra ngoài: kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** API và trang tin trả tên đường không còn số nhà, số ngõ; tên đường tự nó có số vẫn nguyên.

**Architecture:** Một hàm thuần `tenDuong`, hai tệp giống nhau từng byte ở `data-api` và `app`, gọi lúc trả dữ liệu ra. Dữ liệu gốc không đổi.

**Tech Stack:** TypeScript, `node:test` qua `tsx`, DB thử `db/db-thu.sh`, bản chép DB máy thu trên M5.

**Spec:** `docs/superpowers/specs/2026-12-23-so-nha-khong-ra-ngoai-design.md` · hợp đồng `_acceptance/so-nha-khong-ra-ngoai/contract.md` (duyệt 23/12)

## Global Constraints

- Mạnh chọn 23/12: sửa cả API lẫn trang tin; bỏ cả số ngõ, giữ chữ «Ngõ», «Ngách», «Hẻm», «Kiệt».
- Mười ngày được giữ: 3/2, 8/3, 26/3, 30/4, 1/5, 19/5, 27/7, 2/9, 23/9, 22/12; chỉ khi ngày là trọn phần tên của đoạn.
- Số trần ở cuối tên («An Thượng 2») giữ nguyên.
- Tệp được đổi: đúng danh sách AC-10. Không `pipeline/`, `db/migrations/`, `app/src/lib/deals.ts`, `app/src/components/ops/`,
  `_acceptance/config.yaml`.
- Test chạm DB chỉ chạy trên M5 qua khe của đợt; test thuần chạy ở đâu cũng được. Đường nền phải xanh trước Task 1.
- Ví dụ địa chỉ trong test là địa chỉ tự đặt. Tin thật in ra thì che chữ số bằng «•».
- `probes/luat-thu.mjs` là luật thử để đếm, không phải mã thật: chép ý, viết lại sạch, không import nó.

## Review Focus

- Ô rỗng, chỉ khoảng trắng, chỉ dấu câu («.», «,») → `null`, không ném lỗi.
- Chữ gõ tổ hợp dấu rời (NFD) và chữ HOA («HẺM 45 ĐƯỜNG SỐ 7») → cùng kết quả với bản thường, giữ kiểu chữ của tên đường.
- Dấu phẩy thập phân trong bề rộng («hẻm 3,5m Lê Văn Sỹ») → «Hẻm Lê Văn Sỹ», không cắt đôi thành hai đoạn.
- Chữ đứng sát số («Số 12ngõ 45 Láng», «12-Định Công», «1/Võ Thị Sáu») → số vẫn mất.
- Tên một âm tiết ngắn sau gạch chéo («12/ Ao Đôi») → «Ao Đôi», không mất chữ «Ao» (luật thử đang mắc lỗi này).

---

### Task 1: Hàm `tenDuong` và bảng ca

`independent: false` · phục vụ E1, E2, E3, E6

**Files:**
- Create: `data-api/src/lib/ten-duong.ts`, `app/src/lib/ten-duong.ts` (chép nguyên byte)
- Test: `data-api/test/ten-duong.test.ts`, `app/tests/ten-duong-hai-ban.test.ts`
- Create: `_acceptance/so-nha-khong-ra-ngoai/rang/chay.sh` (đối số `thuan`, `hai-ban`)

**Interfaces:**
- Produces: `export function tenDuong(raw: string | null | undefined): string | null`

- [ ] **Step 1:** Viết `ten-duong.test.ts` với bảng `[đầu vào, đầu ra]` viết trước, assert số ô mỗi bảng:
  - `PB43-AC-1 bỏ số nhà` ≥ 24 ô, cộng 10 ô gạch chéo (ngày trong danh sách, ngoài danh sách × một mình, trước tên, sau tên, sau «Đường», sau «Hẻm N»).
  - `PB43-AC-2 tên đường mang số giữ nguyên` ≥ 24 ô đủ 12 họ, cộng ma trận 12 họ × 3 tiền tố (`12 `, `Số 12 `, `Hẻm 12 `) = 36 ô, mỗi ô
    hai assert: hết số của tiền tố, phần tên còn nguyên.
  - `PB43-AC-3 cụm ngõ` 4 loại × 5 chỗ = 20 ô, 4 ô không dấu, 2 ô bề rộng, 5 ô «Lý Thường Kiệt» và «Ngõ Hòa Bình».
  - `PB43 ca biên` năm dòng của Review Focus.
  - Bảng kiểm viết thành hàm nhận `f`, để chiều đỏ chạy cùng bảng với hàm hỏng và khớp thông điệp ghim trong `evals.yaml`.
- [ ] **Step 2:** `bash _acceptance/so-nha-khong-ra-ngoai/rang/chay.sh thuan` → đỏ vì chưa có mô-đun.
- [ ] **Step 3:** Viết `tenDuong` theo thứ tự ở design §4: chuẩn NFC → tách đoạn ở dấu phẩy không nằm giữa hai chữ số → bỏ số nhà → xử cụm
  ngõ → bỏ số nhà lần nữa (số lộ ra sau cụm) → ghép. Phần tên được bảo vệ nhận bằng mẫu 12 họ trên phần còn lại của đoạn, không trên cả ô.
- [ ] **Step 4:** Chạy lại `thuan` → xanh. Chép tệp sang `app`, viết `ten-duong-hai-ban.test.ts` (sha256 bằng nhau, chiều đỏ trên bản chép tạm),
  chạy `chay.sh hai-ban` → xanh. `cd data-api && npm run typecheck` → thoát 0.
- [ ] **Step 5:** Commit `feat(data-api): PB43 số nhà không ra ngoài — hàm tên đường`.

### Task 2: API trả tên đường đã bỏ số

`independent: true` sau Task 1 · phục vụ E4, E8, E10

**Files:**
- Modify: `data-api/src/routes/listings.ts:146`, `data-api/src/contract/listing.ts:45`, `data-api/README.md:114`
- Test: `data-api/test/ten-duong-route.test.ts`, thêm `api`, `hop-dong` vào `rang/chay.sh`

**Interfaces:**
- Consumes: `tenDuong` từ `../lib/ten-duong.js`

- [ ] **Step 1:** Test route: năm tin cấy (`45 Phan Thử` · `Số 45 Đường Phan Thử` · `Hẻm 45 Phan Thử` · `45` · `3 Tháng 2`) × bốn đường (danh sách,
  chi tiết, `minBelowMedianPct=0`, `project=<nút>`) = 20 ô; mọi khoá khác bằng phần tử dựng bằng `phanTu` với hàm trả nguyên ô. Dựng dữ
  liệu theo khuôn `data-api/test/truong-vi-tri.test.ts`.
- [ ] **Step 2:** Test hợp đồng: mô tả `streetName` trong `/openapi.json` và dòng README nói bỏ số nhà, số ngõ, có thể `null`.
- [ ] **Step 3:** Chạy `chay.sh hop-dong` → đỏ; `chay.sh api` → đỏ (M5).
- [ ] **Step 4:** Sửa: `streetName: tenDuong(r.duong as string | null)`; `why`: «tên đường trên tin, đã bỏ số nhà và số ngõ; null khi ô chỉ có số»; README
  tách `streetName` thành dòng riêng bằng tiếng Anh cùng nghĩa.
- [ ] **Step 5:** Hai lệnh trên → xanh. Commit `feat(data-api): PB43 số nhà không ra ngoài — streetName`.

### Task 3: Trang tin hiện tên đường đã bỏ số

`independent: true` sau Task 1 · phục vụ E5

**Files:**
- Modify: `app/src/lib/offers-public.ts:230-231,290`
- Test: `app/tests/ten-duong-trang-tin.test.tsx`, thêm `app` vào `rang/chay.sh`

**Interfaces:**
- Consumes: `tenDuong` từ `@/lib/ten-duong`

- [ ] **Step 1:** Test cùng năm tin × bốn đường (danh sách, chi tiết, khối tin trang dự án, route `/api/v1/listings`) = 20 ô; HTML thẻ và trang
  chi tiết không có số `45`; tin `null` không có dòng «Đường»; `getDeals` vẫn trả `street_raw`. Dựng theo khuôn `app/tests/tin-rao-cong-khai.test.tsx`.
- [ ] **Step 2:** `chay.sh app` → đỏ (M5).
- [ ] **Step 3:** Xoá `streetOf`, gọi `cheDinhDanh(tenDuong(r.street_raw), entries)`.
- [ ] **Step 4:** `chay.sh app` và `app/tests/tin-rao-cong-khai.test.tsx` → xanh; `cd app && npx tsc --noEmit` → thoát 0.
- [ ] **Step 5:** Commit `feat(app): PB43 số nhà không ra ngoài — trang tin`.

### Task 4: Đo trên dữ liệu thật và soát phạm vi

`independent: false` · phục vụ E7, E9, E11

**Files:**
- Create trong `_acceptance/so-nha-khong-ra-ngoai/probes/`: `so-that.mts`, `chon-tin.mjs`, `pham-vi.mjs`

**Interfaces:**
- Consumes: `tenDuong` của cả hai gói; `docTin()`, `mocDb()` của `probes/doc-ban-chep.mjs`

- [ ] **Step 1:** `so-that.mts` với bộ dò viết riêng, không import mẫu của `ten-duong.ts`; in các dòng E7 đòi; hai chiều đỏ của E7 chạy cùng dữ liệu.
- [ ] **Step 2:** `chon-tin.mjs` in ba mã tin A, B, C đang hiện; `pham-vi.mjs` theo khuôn `_acceptance/data-api-truong-vi-tri/probes/pham-vi.mjs`.
- [ ] **Step 3:** Chạy `so-that.mts` trên M5. Tin còn sót > 30 hay có chữ bị mất → thêm hình dạng ấy vào bảng của Task 1 trước, rồi mới sửa hàm.
- [ ] **Step 4:** `node …/pham-vi.mjs` → `PHAM VI PASS`. Bốn bộ quét của đợt với `CI=true` → xanh.
- [ ] **Step 5:** Commit `test(acceptance): PB43 số nhà không ra ngoài — đo trên dữ liệu thật`.
