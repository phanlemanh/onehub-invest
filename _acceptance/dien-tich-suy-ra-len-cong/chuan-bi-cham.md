# GC3 — chuẩn bị vòng chấm đầu (soát tệp, chưa chạy gì chạm DB)

Căn cứ: main `b23448799`. Nhánh sau main đúng một commit (#650); #660 đã nằm trong nhánh. `git merge-tree` không báo xung đột.

## Tệp đụng

| PR | Tệp chung với GC3 | Ảnh hưởng |
|---|---|---|
| #650 | LO-TRINH.html, PRODUCT-MAP.md | bản đồ máy sinh, sinh lại sau khi gộp; không chung tệp mã |
| #660 | hai bản đồ trên, `_acceptance/config.yaml`, `scripts/suite-neu-doi.mjs` | hai bên thêm dòng, đã giải khi gộp main |

HT10 (chưa gộp) cùng sửa `pipeline/sync-cloud.mjs`: hàng gộp sau phải giải xung đột và chạy lại E2, E2b, E11. Tệp DDL
khai `offer_id` là khoá chính, nên theo HT10 bảng `offer_area_band` đi đường tăng dần, không phải tráo trọn riêng.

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

## Bổ sung 2026-12-03T22:53Z

Phần trên soát theo main `b23448799`; main nay ở `be9fc94cd` (có migration 159). Chỉ gộp main và GC2 một lần, ngay trước vòng chấm.

### Cách giải hai xung đột khi gộp main

- `app/src/components/listing/offer-body.tsx`, hai dòng import: `{ MUC_DAI_VI, fmtCompact, fmtInt }` từ `@/lib/format`;
  `{ OFFER_BLOCK_LABEL, OFFER_SUBZONE_LABEL, getOfferComps, type PublicOfferDetail }` từ `@/lib/offers-public`.
- `pipeline/transform-zalo.mjs`: giữ cả hai khối try/catch độc lập, `buocDienTichSuyRa` (GC2) trước, `buocNguyenVan` (PL37) sau,
  mỗi khối đủ dấu đóng của mình.
- Sau đó gộp GC2, sinh lại hai bản đồ, chạy lại các bộ lẻ.

### E6 trên M5

1. `bash pipeline/scripts/gc3-ui-db.sh dung`: chép DB nguồn sang `oneinvest_suite_gc3ui_e6`, áp 154 và 158, ghi dải ở bản chép. DB nền không bị ghi.
2. Cổng 3456 phải rảnh. Mở bằng `preview_start` tên `app-3456-gc3ui`, không chạy dev server bằng Bash.
3. Không có cờ env: GC3 bật khi bảng `offer_area_band` có mặt, tắt khi vắng. App nhớ kết quả dò 5 phút, nên dựng DB trước rồi mới mở server.
4. Chụp xong: `preview_stop`, rồi `bash pipeline/scripts/gc3-ui-db.sh don`.

Trước khi ghi dải và trước khi mở server, lệnh nối bằng đúng DATABASE_URL sẽ dùng và đòi `current_database()` = `oneinvest_suite_gc3ui_e6`;
sai hay không nối được thì thoát 5. `app-3456-gc3ui` gọi chế độ `dev` nên cũng qua bước này. GS phán: bộ thử chạy trên M5 cùng lượt lẻ
sau gộp main; s4-args do phiên chấm sinh ngay sau gộp; không gọi script này trên Mac mini.

Đã thử: trên máy thu lệnh dừng ở mã 3, trước mọi lời gọi docker. Chưa chạy: `dung` và `don` trên M5, `gc3-ui-db.test.mjs`.

### s4-args (sinh lại sau khi gộp main, vì mang sha và giờ; chưa chạy)

`s4-args.mjs --slug dien-tich-suy-ra-len-cong --root "$PWD" --round 1 --no-carry --diff-base origin/main --out <tệp>`
(tệp ở `feature-loop/2.37.0/scripts/`).
