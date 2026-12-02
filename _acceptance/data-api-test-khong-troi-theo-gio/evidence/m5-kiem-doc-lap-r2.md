# PB23 vòng 2 — kiểm độc lập của chấm-1 trên M5 (30/11)

Đỉnh chấm: 63a9106bd2fa1308c226a394600e6d8dc2b33f8c. Mọi lượt chạy trên DB thử `oneinvest_suite_pb23g` (`db/db-thu.sh --chay`, chép từ
bản mẫu, xoá khi xong), tệp test lấy từ bản chép chỉ-đọc (`git archive`) của từng phiên bản:
`r2` = tệp ở 63a9106bd (vòng 2) · `r1` = tệp ở 46dacbb1b (vòng 1, câu đếm dải theo `now()`) · `do` = tệp ở nền main 14a852d3f (chưa có ca đóng băng).
Lệnh test: `cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/listings-tham-so.test.ts`.

**Đồng hồ giả.** Postgres không giả được `now()`, nên mốc giờ h được dựng bằng cách dời `last_seen` của mọi tin `sale_offers` lùi h giờ
trên DB thử trước khi chạy test — tương đương chạy test lúc `now() + h` trên bản chép (cột «sát mốc» = số tin trong 10 phút đầu cửa sổ
45 ngày ở mốc đó).

## A. 24 mốc giờ, dữ liệu thật

```
r2 h=0 rc=0 giay=26 [sát mốc (10 phút đầu cửa sổ) 1] [PB20-DB dời 87 tin] do=
do h=0 rc=0 giay=22 [sát mốc (10 phút đầu cửa sổ) 1] [] do=
r2 h=1 rc=0 giay=95 [sát mốc (10 phút đầu cửa sổ) 3] [PB20-DB dời 37 tin] do=
do h=1 rc=0 giay=102 [sát mốc (10 phút đầu cửa sổ) 3] [] do=
r2 h=2 rc=0 giay=23 [sát mốc (10 phút đầu cửa sổ) 2] [PB20-DB dời 25 tin] do=
do h=2 rc=0 giay=18 [sát mốc (10 phút đầu cửa sổ) 2] [] do=
r2 h=3 rc=0 giay=27 [sát mốc (10 phút đầu cửa sổ) 3] [PB20-DB dời 17 tin] do=
do h=3 rc=0 giay=17 [sát mốc (10 phút đầu cửa sổ) 3] [] do=
r2 h=4 rc=0 giay=18 [sát mốc (10 phút đầu cửa sổ) 0] [PB20-DB dời 42 tin] do=
do h=4 rc=0 giay=22 [sát mốc (10 phút đầu cửa sổ) 0] [] do=
r2 h=5 rc=0 giay=21 [sát mốc (10 phút đầu cửa sổ) 0] [PB20-DB dời 124 tin] do=
do h=5 rc=0 giay=18 [sát mốc (10 phút đầu cửa sổ) 0] [] do=
r2 h=6 rc=0 giay=25 [sát mốc (10 phút đầu cửa sổ) 0] [PB20-DB dời 218 tin] do=
do h=6 rc=0 giay=26 [sát mốc (10 phút đầu cửa sổ) 0] [] do=
r2 h=7 rc=0 giay=32 [sát mốc (10 phút đầu cửa sổ) 1] [PB20-DB dời 317 tin] do=
do h=7 rc=0 giay=19 [sát mốc (10 phút đầu cửa sổ) 1] [] do=
r2 h=8 rc=0 giay=19 [sát mốc (10 phút đầu cửa sổ) 0] [PB20-DB dời 450 tin] do=
do h=8 rc=0 giay=19 [sát mốc (10 phút đầu cửa sổ) 0] [] do=
r2 h=9 rc=0 giay=24 [sát mốc (10 phút đầu cửa sổ) 0] [PB20-DB dời 547 tin] do=
do h=9 rc=0 giay=17 [sát mốc (10 phút đầu cửa sổ) 1] [] do=
r2 h=10 rc=0 giay=29 [sát mốc (10 phút đầu cửa sổ) 11] [PB20-DB dời 580 tin] do=
do h=10 rc=0 giay=28 [sát mốc (10 phút đầu cửa sổ) 11] [] do=
r2 h=11 rc=0 giay=29 [sát mốc (10 phút đầu cửa sổ) 18] [PB20-DB dời 543 tin] do=
do h=11 rc=0 giay=28 [sát mốc (10 phút đầu cửa sổ) 18] [] do=
r2 h=12 rc=0 giay=22 [sát mốc (10 phút đầu cửa sổ) 24] [PB20-DB dời 510 tin] do=
do h=12 rc=0 giay=17 [sát mốc (10 phút đầu cửa sổ) 23] [] do=
r2 h=13 rc=0 giay=18 [sát mốc (10 phút đầu cửa sổ) 22] [PB20-DB dời 484 tin] do=
do h=13 rc=0 giay=20 [sát mốc (10 phút đầu cửa sổ) 22] [] do=
r2 h=14 rc=0 giay=26 [sát mốc (10 phút đầu cửa sổ) 14] [PB20-DB dời 374 tin] do=
do h=14 rc=0 giay=19 [sát mốc (10 phút đầu cửa sổ) 14] [] do=
r2 h=15 rc=0 giay=18 [sát mốc (10 phút đầu cửa sổ) 11] [PB20-DB dời 303 tin] do=
do h=15 rc=0 giay=17 [sát mốc (10 phút đầu cửa sổ) 11] [] do=
r2 h=16 rc=0 giay=18 [sát mốc (10 phút đầu cửa sổ) 12] [PB20-DB dời 286 tin] do=
do h=16 rc=0 giay=15 [sát mốc (10 phút đầu cửa sổ) 12] [] do=
r2 h=17 rc=0 giay=17 [sát mốc (10 phút đầu cửa sổ) 10] [PB20-DB dời 271 tin] do=
do h=17 rc=0 giay=15 [sát mốc (10 phút đầu cửa sổ) 11] [] do=
r2 h=18 rc=0 giay=16 [sát mốc (10 phút đầu cửa sổ) 9] [PB20-DB dời 222 tin] do=
do h=18 rc=0 giay=15 [sát mốc (10 phút đầu cửa sổ) 10] [] do=
r2 h=19 rc=0 giay=19 [sát mốc (10 phút đầu cửa sổ) 8] [PB20-DB dời 175 tin] do=
do h=19 rc=0 giay=16 [sát mốc (10 phút đầu cửa sổ) 8] [] do=
r2 h=20 rc=0 giay=18 [sát mốc (10 phút đầu cửa sổ) 5] [PB20-DB dời 150 tin] do=
do h=20 rc=0 giay=17 [sát mốc (10 phút đầu cửa sổ) 5] [] do=
r2 h=21 rc=0 giay=18 [sát mốc (10 phút đầu cửa sổ) 6] [PB20-DB dời 135 tin] do=
do h=21 rc=0 giay=16 [sát mốc (10 phút đầu cửa sổ) 8] [] do=
r2 h=22 rc=0 giay=19 [sát mốc (10 phút đầu cửa sổ) 10] [PB20-DB dời 98 tin] do=
do h=22 rc=0 giay=16 [sát mốc (10 phút đầu cửa sổ) 10] [] do=
r2 h=23 rc=0 giay=17 [sát mốc (10 phút đầu cửa sổ) 6] [PB20-DB dời 67 tin] do=
do h=23 rc=0 giay=15 [sát mốc (10 phút đầu cửa sổ) 6] [] do=
```

Bản vòng 2: 24/24 xanh. Bản main (không đóng băng) cũng 24/24 xanh trên dữ liệu thật — dữ liệu tự nhiên của bản chép không đủ dày quanh mốc
để làm hiện chiều đỏ, nên chiều đỏ đo bằng hai phép cấy dưới.

## B. Đúng finding AC-1 vòng 1 (câu kiểm «dải còn 0 tin» theo `now()` trôi)

Cấy 6000 tin ngay NGOÀI dải đóng băng: `last_seen = now() - 45 ngày + 6 giờ + n × 10 ms` (n = 1…6000, tức 60 giây đầu sau mép dải),
rồi chạy test. Ba lượt mỗi bản:

```
r1 h=0 rc=1 giay=19 [sát mốc (10 phút đầu cửa sổ) 30] [PB20-DB dời 113 tin] do=✖ PB20-DB đóng băng dải sát mốc 45 ngày;
r2 h=0 rc=0 giay=20 [sát mốc (10 phút đầu cửa sổ) 30] [PB20-DB dời 114 tin] do=
r1 h=0 rc=1 giay=20 [sát mốc (10 phút đầu cửa sổ) 31] [PB20-DB dời 113 tin] do=✖ PB20-DB đóng băng dải sát mốc 45 ngày;
r2 h=0 rc=0 giay=20 [sát mốc (10 phút đầu cửa sổ) 32] [PB20-DB dời 113 tin] do=
r1 h=0 rc=1 giay=18 [sát mốc (10 phút đầu cửa sổ) 33] [PB20-DB dời 111 tin] do=✖ PB20-DB đóng băng dải sát mốc 45 ngày;
r2 h=0 rc=0 giay=19 [sát mốc (10 phút đầu cửa sổ) 33] [PB20-DB dời 110 tin] do=
```

Thông điệp đỏ của r1 (lượt 1):

```
  PB20 đóng băng mốc 45 ngày hỏng: 60 tin còn sát mốc
```

r1 đỏ 3/3 đúng chỗ finding chỉ ra (tin ngay ngoài dải lọt vào cửa sổ đếm theo `now()` trôi); r2 xanh 3/3 — câu đếm gắn mốc đã chốt.
(Lượt cấy đầu với 1500 tin bắt đầu từ mép + 2 giây cho r1 xanh 3/3: cửa sổ trôi của r1 chỉ rộng cỡ nửa giây — ghi lại cho đủ.)

## C. Chiều đỏ của «bỏ đóng băng» là thật

Cấy 1200 tin sát mốc bằng `probes/cay-moc.mjs` của hàng (100 ms một tin từ mốc 45 ngày), rồi chạy bản main và bản vòng 2:

```
do h=0 rc=1 giay=15 [sát mốc (10 phút đầu cửa sổ) 32] [] do=✖ PB20-AC-2 minBelowMedianPct ở biên;
r2 h=0 rc=0 giay=24 [sát mốc (10 phút đầu cửa sổ) 32] [PB20-DB dời 1273 tin] do=
```

Bản main đỏ ở PB20-AC-2; bản vòng 2 xanh, ca đóng băng dời 1273 tin.
