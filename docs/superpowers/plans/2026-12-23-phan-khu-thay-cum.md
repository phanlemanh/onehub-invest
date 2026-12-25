# DA83 trả ra phân khu thay cụm — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang dự án, trang tin, `subzoneCount` và `complexName` chỉ trả tên phân khu có tên riêng.

**Architecture:** Một luật thuần viết ba bản (app TS, data-api TS, pipeline mjs), một test chạy cả ba trên cùng bảng ca. Bốn chỗ trả ra gọi luật ấy; SQL chỉ đọc nút, không mang luật. Không migration, không ghi danh bạ.

**Tech Stack:** Next.js 16, Hono, Node `.mjs`, `node:test` + tsx, PostGIS của riêng lượt trên M5.

**Spec:** `docs/superpowers/specs/2026-12-23-phan-khu-thay-cum-design.md` · hợp đồng `_acceptance/phan-khu-thay-cum/contract.md` (Mạnh duyệt 23/12, nhận cả bốn khuyến nghị)

## Global Constraints

- **Chia hai đợt** (giám sát giao 24/12). Đợt đầu, làm trước PB42 gán dự án cho toà treo sâu: Task 1 và Task 3. Đợt sau, khi PB42 đã vào `main`:
  Task 2, Task 4, Task 5, vì PB42 sửa `lam-tuoi-so-du-an.mjs`, `du-an-gan-nhat.ts`, `properties.ts` và `tham-chieu.ts`; đọc lại bốn tệp ấy trước.
- Danh sách đúng là `rang/ten-da-duyet.json`: 13, 12, 8, 8, 11 tên cho dự án 1, 2, 3, 4, 16. Không script nào sinh lại tệp này.
- Tên dạng mã: `/^[A-Z]{1,2}\d{1,2}$/i`. Loại hàng: `TMDV`, `TMDV<số>`, `Parking zone`, `Nhà để xe`, `Technopark`. Không xét `meta.s09_cum`.
- Hai tên chỉ gộp khi y hệt, khác nhau tối đa ở hoa thường và khoảng trắng. Rainbow cạnh The Rainbow, Ktown cạnh The K-town: giữ cả hai.
- Không sửa `db/**`, `app/src/components/**`, `app/src/app/**`. Không câu ghi nào vào `asset_nodes`.
- Ca chạm DB chỉ chạy trên M5 trong DB của riêng lượt. Trên Mac mini chỉ chạy ca thuần, `tsc`, `eslint`.

## Review Focus

- Tin gắn toà không lấy phân khu từ Danh bạ (view 148 chỉ cấp nút cho mức vùng) → dòng «Phân khu» của tin ấy phải y như trước. (Task 3)
- Nút `building` của Grand Park: trang tin vẫn in tên nút (494 tin), `complexName` vẫn rỗng. (Task 3, Task 4)
- `getPublicProject` lọc thêm tên trùng từ điển tên nguồn sau khi lấy danh sách → số trong sổ có thể lớn hơn số tên trên trang; E5 so hai số ấy, lệch thì dừng và báo. (Task 2)
- Dự án không có nút `subzone` nào: giữ giá trị cuối, rỗng vẫn rỗng, 0 vẫn 0; ghi 0 thay cho rỗng làm hàng trăm dòng sổ đổi giờ và đối tác tải lại cả danh sách. (Task 2)
- Dự án có nút `subzone` nhưng luật bỏ hết: số là 0, không phải giá trị cũ. (Task 2)

### Task 1: luật và ba bản chép

**Files:** Create `pipeline/lib/phan-khu-tra-ra.mjs`, `app/src/lib/phan-khu-tra-ra.ts`, `data-api/src/lib/phan-khu-tra-ra.ts` · Test `pipeline/lib/phan-khu-tra-ra.test.mjs`, `_acceptance/phan-khu-thay-cum/rang/ba-ban.test.mjs`

**Interfaces:** Cả ba bản xuất cùng hai hàm, `Nut = { id, name, aliases, node_type, parent_id, nghi }`:
- `tenPhanKhuCuaDuAn(nut: Nut[]): string[]` — nhận mọi nút dưới một dự án, trả tên đã bỏ trùng, xếp theo tiếng Việt.
- `phanKhuCuaNut(id: number, nut: Nut[]): string | null` — leo từ nút qua cụm tới phân khu có tên; loại hàng, nút nghỉ, bí danh của cụm, hết đường → `null`.

- [x] Viết bảng ca chín ô (E1) và ba bẫy `cum-ten-rieng`, `r1-khong-dau`, `ten-gan-giong`; chạy: đỏ vì thiếu tệp
- [x] Viết bản pipeline; E1 xanh; hai bản sao sai (xét theo dấu cụm, gộp bỏ «The») đỏ đúng thông điệp
- [x] Chép sang app và data-api; E2 chạy 85 nút của `evidence/do-nen.json` cộng ca dựng; ba bản sao thiếu `Technopark` lần lượt đỏ và gọi tên bản lệch
- [x] `tsc` app, data-api sạch; commit

### Task 2: sổ dự án

**Files:** Modify `pipeline/lam-tuoi-so-du-an.mjs` (`moTa`, dòng `subzone_count`) · Test `pipeline/lam-tuoi-so-du-an.test.mjs`

**Interfaces:** Consumes `tenPhanKhuCuaDuAn`. `nut` của `docDauVao` đã có đủ cột, kể cả `aliases`, `nghi`; không thêm câu đọc.

- [x] Viết năm ca `DA83-so/` theo E3; chạy: đỏ
- [x] Gom nút theo dự án một lần ngoài `moTa`; có nút `subzone` thì số là độ dài danh sách, không thì `giuCuoi("subzone_count")`
- [x] E3 xanh, ca PB41 và PB42 cùng tệp còn xanh; commit

### Task 3: trang dự án và trang tin

**Files:** Modify `app/src/lib/projects-public.ts` (`subzonesOf`), `app/src/lib/offers-public.ts` (`postAndRegistryNames`) · Test `app/tests/phan-khu-thay-cum.test.tsx`

**Interfaces:** Consumes hai hàm của bản app. `subzonesOf` đọc thêm `id, aliases, parent_id, node_type`, `meta.nghi`. `postAndRegistryNames` đọc `n.id, n.node_type`; nút `subzone` thì đọc mọi nút dưới dự án của nó rồi gọi `phanKhuCuaNut`; nút `building` giữ `n.name`.

- [x] Viết sáu tin cấy của E7(a) và danh sách tên của E4 trên lược đồ tạm (`app/tests/phan-khu-thay-cum.test.tsx`)
- [x] Chạy tệp ấy trên M5: xanh với mã mới; câu cũ đỏ, in «Phân khu: S1, chờ Phân khu: The Sapphire»
- [x] Sửa hai hàm; `tsc`, `eslint` sạch; commit

### Task 4: API và tài liệu

**Files:** Modify `data-api/src/lib/du-an-gan-nhat.ts`, `data-api/src/routes/properties.ts`, `data-api/src/contract/project.ts`, `data-api/src/docs/tham-chieu.ts` · Test `data-api/test/phan-khu-thay-cum.test.ts`

**Interfaces:** Consumes `phanKhuCuaNut` của bản data-api. Câu PB42 trả thêm mã nút vùng của toà; route đọc các nút dưới dự án của những toà ấy bằng một câu, không một câu mỗi toà. `projectId`, `subdivisionName` không đổi.

- [x] Viết ca E6(a): toà ở TMDV, Parking zone, Nhà để xe, Technopark, R1 → `complexName` rỗng; phân khu tên riêng giữ nguyên; cả hai lối gọi
- [x] Viết ca E5 cho `/v1/projects`: sổ 13, hồ sơ 25 → 13
- [x] Sửa câu, route, mô tả `subzoneCount` («không gồm cụm»); thêm mục nhật ký nối sau phiên bản PB42 đặt, tăng `API_VERSION` theo lệ của tệp
- [x] E8 xanh trên Mac mini (không DB); commit

### Task 5: răng của hồ sơ và số thật

**Files:** Create `_acceptance/phan-khu-thay-cum/rang/chay.sh` cùng tệp đo cho `that`, `api`, `tin`, `khong-cham`

- [x] `chay.sh` theo khuôn PB42: chín chế độ `luat ba-ban so that api tin tai-lieu khong-cham hoi-quy`, chế độ lạ thoát 2, mỗi chế độ khai số ca tối thiểu; `that` phục vụ cả E4 lẫn E5
- [x] Mỗi chế độ có chiều đỏ đúng thông điệp ghi ở `evals.yaml`
- [ ] Xin khe M5, chạy trọn các chế độ có DB; số lệch hợp đồng thì dừng và báo giám sát
- [ ] Contract `status: implemented`; commit; sang lượt chấm

## Phủ tiêu chí

AC-1 → Task 3, 5 · AC-2, AC-3 → Task 1 · AC-4 → Task 2, 4, 5 · AC-5, AC-7 → Task 4 · AC-6 → Task 3, 5 · AC-8 → Task 5

Các task phụ thuộc nhau qua Task 1 và chung một bản luật nên làm tuần tự trong phiên, không tách worktree.
