# Kế hoạch: PB42 gán dự án cho toà treo sâu (du-an-cho-toa-treo-sau)

Thiết kế: `docs/superpowers/specs/2026-12-22-du-an-cho-toa-treo-sau-design.md`. Hợp đồng: `_acceptance/du-an-cho-toa-treo-sau/`.

PB41 (đường tìm dự án cho Inventory) chưa vào main. Giám sát chốt 22/12: làm trước phần dựng được trên main, phần buộc mã PB41
làm sau khi PB41 gộp (lấy main bằng merge vào nhánh này).

## Phần A — dựng trên main (xong ở commit kế)

| Bước | Tệp | Tiêu chí |
|---|---|---|
| A1. Luật «dự án gần toà nhất» một chỗ viết: CTE leo `parent_id`, dừng ở `project` đầu, `subzone` đầu là phân khu, trần 10 bước, chặn vòng | `data-api/src/lib/du-an-gan-nhat.ts` | AC-1, AC-2, AC-4 |
| A2. `phanTuToa` đọc dự án, phân khu từ A1; `toaCuaDuAn` là hệ quả ngược của cùng câu | `data-api/src/routes/properties.ts` | AC-1, AC-3 |
| A3. Test route trên DB giống cloud: cụm (UPI, ?project=, căn), nút building, lọc cha/con, tổng, hồi quy, biên 10/11 bước, cây hỏng | `data-api/test/toa-treo-sau.test.ts` | AC-1–AC-4 (E4, E5, E6) |
| A4. Câu chép luật hai cấp trong test đọc cũ đổi sang câu A1 (danh sách đóng của E10) | `data-api/test/dong-ba-route.test.ts` | AC-4 (E10) |

Chạy: `bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh api` trên M5 (DB của riêng lượt). Trên Mac mini chỉ typecheck.

## Phần B — sau khi PB41 vào main

| Bước | Tệp | Tiêu chí |
|---|---|---|
| B1. Hàm thuần `duAnCuaNut(id, theoMa)` cùng luật A1; `docDauVao` gom toà theo nó | `pipeline/lam-tuoi-so-du-an.mjs` (+ `.test.mjs`: `^PB42-luat/`, `^PB42-so/`, `^PB42-doi/`) | AC-4, AC-5, AC-8 (E1–E3) |
| B2. Test đối chiếu hai đường trên sáu hình dạng đường leo; chiều đỏ khi một bên dùng luật hai cấp | `data-api/test/toa-treo-sau.test.ts` (`^PB42-hai-duong/`) | AC-6 (E7) |
| B3. Đếm độc lập leo cây bằng SQL riêng; dựng sổ cũ bằng luật hai cấp khi thiếu; assert tập dòng đổi = {1, 16} | `pipeline/scripts/dem-so-du-an.mjs` | AC-7, AC-8 (E8, E12) |
| B4. Lược đồ chiếu dựng từ bản chép thật + công bố sổ, gọi route | `data-api/test/toa-treo-sau-that.test.ts` (`^PB42-chieu-that/`) | AC-7 (E13) |
| B5. Không sửa: câu luật hai cấp trong `projects.test.ts`, `pipeline/tests/so-du-an.itest.mjs` chạy trên cây không có toà treo sâu nên vẫn đúng, giữ nguyên làm ca hồi quy; `routes/projects.ts` của PB41 đọc sổ, không còn luật hai cấp | — | AC-4, AC-6 (E10) |
| B6. Chữ `subdivisionName`, `complexName` («dự án gần toà nhất», «phân khu của dự án ấy, không phải cụm»), nhật ký phiên bản 0.3.1 | `data-api/src/contract/property.ts`, `data-api/src/docs/tham-chieu.ts` | AC-9 (E9) |

## Chấm

Toàn bộ eval DB chạy trên M5 theo lượt giám sát xếp (`rang/chay.sh api | hai-duong | that | chieu-that | hoi-quy`). Trên Mac mini:
`npm run typecheck` của data-api và test thuần của pipeline (E1–E3, không chạm DB).
