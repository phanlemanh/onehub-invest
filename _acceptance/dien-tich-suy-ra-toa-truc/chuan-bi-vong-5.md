# GC2 — chuẩn bị vòng 5 (soát tệp, chưa chạy gì chạm DB)

Căn cứ: main `b23448799`. Nhánh sau main đúng một commit (#650); #660 đã nằm trong nhánh. `git merge-tree` không báo xung đột.

## Tệp đụng

| PR | Tệp chung với GC2 | Ảnh hưởng |
|---|---|---|
| #650 | LO-TRINH.html, PRODUCT-MAP.md | bản đồ máy sinh, sinh lại sau khi gộp; không chung tệp mã |
| #660 | hai bản đồ trên, `_acceptance/config.yaml`, `scripts/suite-neu-doi.mjs` | hai bên thêm dòng, đã giải khi gộp main |

## Điều kiện trước khi chạy

1. M5 đã áp 121 trên bản chép DB máy thu. Thiếu 121 thì `dien-tich-suy-ra-db.sh` vẫn chạy (nhóm ghi «vang»), nhưng phép so
   `offer_inferred_price_range` không chứng gì.
2. Gộp main tới #650, sinh lại bản đồ, rồi chạy lẻ trên đúng sha đó.

## Lệnh chạy lẻ, theo thứ tự (dừng ở lệnh đỏ đầu tiên)

1. `gc2_vocab` (E9)
2. `gc2_test` (E1, E2, E4, E5, E7, E8): chờ 12 ca, 0 bỏ qua, chạy hai lần
3. `gc2_khong_doi` (E3), trần 45′
4. `gc2_thu_nguoc` (E6), trần 30′
5. Suite `pipeline_that` (E10), trần 75′, rồi các suite còn lại của `feature_loop.suite_keys`

## Bằng chứng phải chạy lại

Mọi eval E1–E10: sha mới so với vòng 4 (`700b8fc54`) đổi test, `pipeline/lib/dien-tich-suy-ra.mjs` (đọc `v_unit_thuoc_tinh`) và cả phần
main. Không bằng chứng nào của vòng 4 dùng lại được. Thời lượng thử ngược (7,9 s ở `17dabb99`) đo lại trên sha cuối.
