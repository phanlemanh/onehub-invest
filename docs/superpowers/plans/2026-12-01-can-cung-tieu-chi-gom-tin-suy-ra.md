# Kế hoạch CG22 — «Căn cùng tiêu chí» gồm cả tin suy ra

Hồ sơ: `_acceptance/can-cung-tieu-chi-gom-tin-suy-ra/` (T2, Cổng Phạm vi duyệt 01/12). Thiết kế:
`docs/superpowers/specs/2026-12-01-can-cung-tieu-chi-gom-tin-suy-ra-design.md`.

| Task | Files | Verify | Phục vụ | independent |
|---|---|---|---|---|
| 1. getCanCungTieuChi dò coBangSuyRa, truyền suyRa, gắn ganKhoangSuyRa | `app/src/lib/deals.ts` | `cd app && npx tsc --noEmit` | E1–E5 | false |
| 2. Ô giá/m² của Hang in khoảng suy ra | `app/src/components/ops/deal-similar.tsx` | `doc.sh AC-4-ve` (DOM, không DB) | E7, E8 | false |
| 3. Ca AC-1..AC-5 trên fixture CG16, mỗi ca kèm đột biến đỏ có thông điệp ghim | `app/tests/can-cung-tieu-chi-suy-ra.test.tsx` | `doc.sh AC-1` … `AC-5` (DB của riêng lượt — chạy trên M5 hay dưới khoá s4) | E1–E5 | false |
| 4. Ca vẽ ô giá/m² + đột biến | `app/tests/can-cung-tieu-chi-suy-ra-ve.test.tsx` | `doc.sh AC-4-ve` | E7 | false |
| 5. Probe AC-6 trên bản chép DB máy thu, đối chứng `--truoc-hang` | `_acceptance/…/probes/do-may-thu.{sh,mts}` | chạy ở S4 dưới khoá s4 | E6 | false |

Thứ tự: 1 → 2 → 3, 4 → 5. Mọi task đã viết ở lượt S1 (commit 844e1371c); S3 chỉ còn chạy kiểm.
