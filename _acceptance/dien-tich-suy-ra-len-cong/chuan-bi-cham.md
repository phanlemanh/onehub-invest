# GC3 — chuẩn bị vòng chấm đầu (soát tệp, chưa chạy gì chạm DB)

Căn cứ: main `b23448799`. Nhánh sau main đúng một commit (#650); #660 đã nằm trong nhánh. `git merge-tree` không báo xung đột.

## Tệp đụng

| PR | Tệp chung với GC3 | Ảnh hưởng |
|---|---|---|
| #650 | LO-TRINH.html, PRODUCT-MAP.md | bản đồ máy sinh, sinh lại sau khi gộp; không chung tệp mã |
| #660 | hai bản đồ trên, `_acceptance/config.yaml`, `scripts/suite-neu-doi.mjs` | hai bên thêm dòng, đã giải khi gộp main |

HT10 (chưa gộp) cùng sửa `pipeline/sync-cloud.mjs`: hàng gộp sau phải giải xung đột và chạy lại E2, E2b, E11. Khi HT10 vào trước, bảng
`offer_area_band` không có khoá chính trên cloud thì thành bảng tráo trọn riêng: cần xem tệp DDL trước.

## Điều kiện trước khi chạy

1. GC2 đạt vòng 5. GC3 chứa mã GC2: GC2 đổi thì gộp lại rồi mới chấm.
2. M5: bản chép DB máy thu có 121 và 148; DB mẫu của `db-thu --chay` chép từ bản đó.
3. Gộp main tới #650, sinh lại bản đồ.

## Lệnh chạy lẻ, theo thứ tự (dừng ở lệnh đỏ đầu tiên)

1. `gc3_tu_vung` (E10), `gc3_sync` (E2): không cần DB
2. `gc3_test` (E1): ca chiều đỏ vừa sửa, chưa chạy DB lần nào
3. `gc3_sync_pg` (E2b): vừa thêm các tệp cấp quyền, chưa chạy DB lần nào
4. `gc3_app` (E3, E4, E5, E8, E9), trần 30′: chưa chạy DB lần nào
5. Suite `pipeline_that` (E11), trần 75′, rồi các suite còn lại
6. E6 (chụp màn hình, dev server trên bản chép có dải) và E7 (hội đồng đọc chữ)

## Bằng chứng phải chạy lại

GC3 chưa có vòng chấm nào nên không có bằng chứng cũ. Các lượt chạy lẻ của M5 chỉ để dò lỗi, không thay vòng chấm.
