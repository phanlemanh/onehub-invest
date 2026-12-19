# HT64 sync không kẹt vì dải — ba lệnh đo trên M5, 2026-12-11

Nguồn: M5.chấm-1 (U1 gửi ba lệnh, GS xếp lượt). Sha đã chạy: `171ad7a5fd1f67e0a579a124e95b0e9b18039f47`. Cây `cham1-ht64` ở trạng thái detached.

Ba lệnh chạy tuần tự sau làn DA13, mỗi lệnh có trần. Giờ lấy từ nhật ký `tong.txt`.

`/dev/shm` của container DB chung (64 MB) được đo 20 s một lần trong suốt đợt:
- Đỉnh: 9,6 MB (15 %), lúc 12:01:58Z, trong lệnh 3.
- Riêng lệnh 1 không cần đo: lệnh này chạy trên cụm PostGIS dùng một lần, không dùng DB chung.

## Lệnh 1 — itest trong cụm dùng một lần: ĐỎ, treo tới trần

```
bash db/db-thu.sh oneinvest_suite_ht64 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra-so.itest.mjs pipeline/tests/dien-tich-suy-ra.itest.mjs
```

- **Thời gian:** bắt đầu 11:44:14Z. Trần 900 s bị chạm, tiến trình bị cắt bằng SIGTERM theo cây tiến trình, rc=143, xong 11:59:14Z. Cụm `one-invest-db-thu-*` đã được dọn.
- **Kết quả:** tests 10, pass 7, fail 1, cancelled 2.
  - Bảy ca xanh: HT64-AC-0, AC-1/mot-dong, AC-1/kho-va-khong-doi, AC-1/rollback, AC-4/dau-cuoi, AC-7/dong-log, AC-2/dau-cuoi.
  - Ca đỏ nằm ở hook `after()` của `pipeline/tests/dien-tich-suy-ra-so.itest.mjs`, dòng 63–68:
    ```
    error: field_assertions: rút phải có lý do, id 1   (code P0001)
    ```
- **Cách đọc:**
  - Câu `UPDATE field_assertions SET retracted_at = now() …` trong `after()` không ghi lý do rút. Trigger của bảng chặn câu này.
  - Vì `after()` ném lỗi, `c.end()` không bao giờ chạy. Client pg còn mở, nên tiến trình node không thoát. Tệp itest thứ hai bị huỷ.
  - Đây là cùng kiểu treo của lần đo trước: phiên DB rảnh giữ câu UPDATE `'S03:ht64p%'`.

## Lệnh 2 — đếm màn trên bản chép DB máy thu: ĐỎ do bàn đo M5

```
bash pipeline/scripts/dien-tich-suy-ra-db.sh dem-man
```

- **Thời gian:** rc=1, 79 s, xong 12:00:33Z.
- **Các bước:**
  - Chép `oneinvest_may_thu` sang DB lượt, rồi áp 154.
  - `ô bị chặn (dưới ngưỡng 80 %): rent_lt:toa 145/185 (duoi-nguong)`
  - `chèn 27527, rút 0 (0); dải sống theo mức: trục 2, toà 1144, phân khu 30861`
  - Rồi lỗi: `lỗi relation "offer_area_band" does not exist`
- **Cách đọc:**
  - DB máy thu chép sang M5 lúc 2026-12-09T02:07Z không có view `offer_area_band` (migration 158, vào main 02/12). Cũng thiếu đối tượng của 159, 169, 170 và 171.
  - Script chỉ áp 154 rồi đọc view, nên đỏ ở bước đếm. Đây là chỗ hụt của bàn đo M5, không phải phép đo của nhánh.
  - Số «đếm màn» chưa có. Cần đo lại ở nơi DB có 158, hoặc có lời cho phép áp 158 lên DB lượt.

## Lệnh 3 — thử ngược + chiều đỏ: XANH

```
bash pipeline/scripts/dien-tich-suy-ra-db.sh thu-nguoc
```

- **Thời gian:** rc=0, 111 s, xong 12:02:24Z.
- **Kết quả:**
  - Thử ngược: dải p10–p90, ≥ 5 mẫu, ngưỡng 80 % theo loại và mức, ≥ 30 tin. Dưới ngưỡng: `rent_lt: 309/392`; `rent_lt · toa: 145/185`.
  - Lượt ghi chặn ô `rent_lt:toa 145/185`. `chèn 27527, rút 0`. Dải sống: trục 2, toà 1144, phân khu 30861. «mọi ô đang phát đạt ngưỡng».
  - Chiều đỏ cố ý (ghi không chặn):
    - `chèn 5110, rút 5005 (dtsr: dải đổi 5005)`. Dải sống: trục 2, toà 6254, phân khu 25856.
    - Phát: rent_lt phân khu 1858 tin, toà 528 tin, trục 1 tin; sale phân khu 328 tin, toà 118 tin, trục 1 tin.
    - Bị nêu: `ô đang phát mà dưới ngưỡng — rent_lt:toa (528 tin)`. Dòng kết: «chiều đỏ đỏ đúng».

## Nhật ký trên M5

- `~/onehub-nhat-ky/sau-da13-1211/tong.txt`
- `~/onehub-nhat-ky/sau-da13-1211/shm.tsv`
- `~/onehub-nhat-ky/sau-da13-1211/ht64-1.log`, `ht64-2.log`, `ht64-3.log`

---

# Lượt 2 — hai lệnh đo lại tại `cad2c1cdad937383c7dc85c0748d343216731885` (M5, 2026-12-11)

Nguồn: M5.chấm-1, GS chuyển sau khi U1 sửa hai lệnh đỏ của lượt 1. Lệnh 3 không chạy lại.
- Chạy ghép với làn ghim lại AC2 và E2/E3/E4 của HT50, trên container DB đã dựng lại với `/dev/shm` 2 GB.
- `/dev/shm` của DB chung đo 20 s một lần: đỉnh 10,9 MB, lúc 13:57:51Z. Tải 1′ đỉnh 8,61.

## Lệnh 1 — itest trong cụm dùng một lần: ĐỎ (7 ca, đều ở tệp GC2, đỏ sẵn trên main)

```
bash db/db-thu.sh oneinvest_suite_ht64 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra-so.itest.mjs pipeline/tests/dien-tich-suy-ra.itest.mjs
```

- **Thời gian:** rc=1, 9 s (13:56:10Z → 13:56:19Z). Không treo; cụm dùng một lần đã dọn.
- **Kết quả:** tests 19, pass 12, fail 7, cancelled 0.
- `dien-tich-suy-ra-so.itest.mjs` (HT64): **7/7 xanh**. Gồm HT64-AC-0, AC-1/mot-dong, AC-1/kho-va-khong-doi, AC-1/rollback, AC-4/dau-cuoi, AC-7/dong-log, AC-2/dau-cuoi. Lỗi `after()` của lượt 1 đã hết.
- `dien-tich-suy-ra.itest.mjs` (GC2): pass 5, fail 7.
  - Ca đầu đỏ, GC2-AC-5/trigger: `error: cannot drop column value_low of table field_assertions because other objects depend on it` (code 2BP01). Bước lùi 154 không bỏ được cột vì view `offer_area_band` (158) dựa vào nó.
  - Sáu ca sau đỏ dây chuyền:
    - GC2-AC-7/danh-muc, GC2-AC-6/thu-nguoc-db, GC2-rao-rong, GC2-AC-6/lui-muc, GC2-AC-6/chan-that: `current transaction is aborted` (25P02).
    - GC2-AC-8/luot-nap: AssertionError.
- **Đối chứng trên main** (`43cc713b5`, cây tạm của M5.chấm-1, cùng lệnh, chỉ tệp GC2): rc=1, tests 12, pass 5, fail 7, cùng lỗi 2BP01.
- **Cách đọc:** đỏ của tệp GC2 có sẵn trên main, không do nhánh HT64 gây ra. Nhánh không đổi tệp này.

## Lệnh 2 — đếm màn trên bản chép DB máy thu: XANH

```
bash pipeline/scripts/dien-tich-suy-ra-db.sh dem-man
```

- **Thời gian:** rc=0, 114 s (13:56:19Z → 13:58:13Z).
- **Các bước:**
  - Nguồn chép `oneinvest_may_thu` (từ vai-may), chép sang DB dùng một lần `oneinvest_p2_ht64_dm`, rồi áp 154.
  - `bản chép thiếu view offer_area_band — áp 158 + 168 lên oneinvest_p2_ht64_dm xong`. Chỉ ghi vào DB dùng một lần; DB đã xoá khi xong, DB nguồn không bị chạm.
- **Kết quả:**
  - `ô bị chặn (dưới ngưỡng 80 %): rent_lt:toa 145/185 (duoi-nguong)`
  - `chèn 27527, rút 0 (0)`. Dải sống theo mức: trục 2, toà 1144, phân khu 30861.
  - **Đếm màn:** `thuê dài hạn S03 trên danh sách công khai: có số 659 · có dải 1512 · tổng 2171`
  - Chiều đỏ cố ý:
    - Không chặn: có dải 1533, tổng 2192.
    - Bỏ vế dải: có dải 0, tổng 659.
    - Kết: «chiều đỏ đỏ đúng».

## Nhật ký trên M5

- `~/onehub-nhat-ky/ht64-cad2c1cd/tong.txt`, `shm.tsv`, `ht64-1.log`, `ht64-2.log`
- `~/onehub-nhat-ky/ht64-cad2c1cd/gc2-tren-main.log` (đối chứng trên main)

---

# Lượt 3 — lệnh 1 đo lại tại `11e0da49a9ed7bff57a5d9d86775d313587920bb` (M5, 2026-12-11)

Nguồn: M5.chấm-1, GS chuyển sau khi U1 sửa bước dọn ở ca GC2-AC-5 (gỡ view `offer_area_band` trước khi lùi 154, áp lại 158 sau). Lệnh 2 và lệnh 3 không chạy lại.
- Chạy ghép với làn ghim lại AC2 và vòng 4 HT50. Tải 1′ lúc khởi 2,74; kết nối DB chung 9/100.

## Lệnh 1 — itest trong cụm dùng một lần: XANH

```
bash db/db-thu.sh oneinvest_suite_ht64 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra-so.itest.mjs pipeline/tests/dien-tich-suy-ra.itest.mjs
```

- **Thời gian:** rc=0, 7 s (khởi 15:09:57Z); dựng cụm + migration 6 s.
- **Kết quả:** tests 19, pass 19, fail 0, cancelled 0, skipped 0.
- `dien-tich-suy-ra-so.itest.mjs` (HT64): **7/7 xanh**, như lượt 2.
- `dien-tich-suy-ra.itest.mjs` (GC2): **12/12 xanh**. Lượt 2 đỏ 7 ca vì 2BP01.
  - GC2-AC-5/trigger xanh: bước lùi 154 bỏ được cột `value_low`.
  - Sáu ca từng đỏ dây chuyền (GC2-AC-7/danh-muc, GC2-AC-8/luot-nap, GC2-AC-6/thu-nguoc-db, GC2-rao-rong, GC2-AC-6/lui-muc, GC2-AC-6/chan-that) đều xanh.
- **Dòng kết:** `ℹ duration_ms 1252.130458`

## Nhật ký trên M5

- `~/onehub-nhat-ky/ht64-11e0da49/tong.txt`, `ht64-1.log`
