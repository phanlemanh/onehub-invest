# TT1 — thước «đăng tới Invest» theo nguồn và theo ngày

Hồ sơ `_acceptance/thuoc-dang-den-invest-theo-nguon/`, hàng TT1 của đợt `tin-tuc-thoi-2411` (`docs/plan/pham-vi-tin-tuc-thoi-2411.md`).
Thước Mạnh chốt 24/11 («Theo đề xuất»): đo từ lúc tin đăng tới lúc hiện trên Invest, theo ngày.

| Nguồn | p50 | p90 |
|---|---|---|
| S03 | ≤ 15′ | ≤ 60′ |
| S06 | ≤ 30′ | ≤ 2 giờ |

## 1. Việc

Một lệnh chỉ đọc chạy trên DB máy thu:

```bash
node scripts/thuoc-dang-den-invest.mjs [--ngay YYYY-MM-DD] [--so-ngay N] [--json]
```

- Lệnh in một bảng: mỗi dòng là một nguồn × một ngày đăng (giờ VN). Mỗi dòng có:
  - số tin;
  - p50 và p90 của «đăng → hiện»;
  - p50 của chặng «đăng → đủ trường hiện»;
  - phán: `xanh`, `đỏ`, `không có số` hoặc `dở ngày`.
- Thoát 0 khi mọi ngày trọn trong cửa sổ đều xanh ở cả S03 và S06. Thoát 1 khi có ít nhất một ô đỏ hoặc một ô không có số.
  Thoát 2 khi không đo được: DB không nối được, không đọc được nhật ký sync, hoặc cờ sai.
- Mặc định cửa sổ là 7 ngày trọn gần nhất cộng hôm nay. Hôm nay in nhãn `dở ngày` và không tính vào mã thoát.
- `--json` in mảng dòng cùng khuôn ra stdout, để hàng sau (TT2, TT3, HT10) đọc bằng máy.
- Đầu ra chỉ mang mã `S03`, `S06` (luật 6). Không in mã tin, tên người bán hay nội dung bài.

## 2. Ba mốc của mỗi tin

Lệnh đo trên đúng tập tin Invest đang hiện: những dòng `sale_offers` thoả điều kiện `VISIBLE` của
`app/src/lib/offers-public.ts`. Ngưỡng giá và loại tin đọc từ hằng số của `app/src/lib/offers-filters.ts`. Phép kiểm ngang hàng
đỏ khi hai bên lệch.

| Mốc | S06 | S03 |
|---|---|---|
| **đăng** | `stg_chotot_ads.list_time` của `list_id = originating_system_key` | `min(stg_zalo_posts.posted_at)` trên `post_ids` |
| **đủ trường hiện** (`san_sang`) | `min(field_assertions.created_at)` của `S06:<list_id>`, tức lượt transform đầu tiên dựng tin | `greatest(min(silver_labels.labeled_at)` nhãn `offer`, `min(field_assertions.created_at)` trên `S03:<post_id>`) |
| **hiện trên Invest** | lượt `sync xong` đầu tiên trong `pipeline/logs/cloud-sync.log` có giờ bắt đầu (mã run) ≥ `san_sang` | như bên trái |

Vì sao chọn cách này:

- Máy thu không có giờ tạo của dòng tin: `sale_offers` không có `created_at`, và `track_commit_timestamp = off`.
- Cloud không ghi giờ một tin lên lần đầu, vì mỗi lượt tráo xoá rồi chép lại toàn bộ.
- Đọc cloud để đo thì phải theo luật cửa sổ, và vẫn không có giờ.
- Còn lại hai nguồn đúng thời gian thật: giờ tạo của dữ kiện trường (`field_assertions`, có từ 27/10) và nhật ký sync.

Giới hạn khai sẵn:

- **S03**: chưa tính khoảng chờ từ lúc gắn nhãn tới lượt transform kế (tối đa một nhịp nạp 15′). Số «hiện» của S03 có thể sớm
  hơn thật một nhịp.
- **Giờ bắt đầu lượt sync**: lấy giờ bắt đầu, không lấy giờ đọc bảng. Lượt bắt đầu trước lúc tin sẵn sàng vài giây bị bỏ qua, nên số
  «hiện» có thể muộn hơn thật một nhịp sync (~37′). Hai sai lệch ngược chiều nhau, và đều nhỏ hơn thước p90.
- **Tin chưa hiện**: tin đã đăng mà chưa đạt `VISIBLE` không vào phép đo. Lệnh in số này riêng (`chưa hiện`) để người đọc biết mẫu
  bị cắt. Với S03 khoảng 2.400 bài/ngày được gắn nhãn `offer` nhưng chỉ khoảng 100 tin/ngày hiện, vì thiếu giá, diện tích hay khu.
- **HT10** sẽ đổi cách đẩy cloud sang tăng dần. Khi đó mốc «hiện» phải đọc nguồn mới. Sổ có dòng `revisit`.

## 3. Số nền hôm nay (DB máy thu, đọc lúc 30/11 ~05:00 VN, chỉ đọc)

Phút, «đăng → hiện» theo ngày đăng:

| Ngày | S03 n | S03 p50 | S03 p90 | S06 n | S06 p50 | S06 p90 |
|---|---|---|---|---|---|---|
| 22/11 | 61 | 713 | 4.115 | 2.174 | 515 | 973 |
| 23/11 | 61 | 3.089 | 3.411 | 3.065 | 533 | 982 |
| 24/11 | 76 | 801 | 1.099 | 2.188 | 1.084 | 1.608 |
| 25/11 | 94 | 799 | 1.081 | 3.648 | 570 | 987 |
| 26/11 | 111 | 796 | 984 | 3.452 | 514 | 973 |
| 27/11 | 93 | 679 | 941 | 3.244 | 484 | 959 |
| 28/11 | 74 | 893 | 1.379 | 2.510 | 491 | 958 |
| 29/11 (dở) | 45 | 806 | 1.030 | 1.013 | 503 | 1.021 |

So với thước, cả hai nguồn đều đỏ mọi ngày:

- S03: p50 khoảng 13 giờ, thước 15′. Phần lớn nằm ở chặng tới «đủ trường», tức lượt đọc gộp đêm.
- S06: p50 khoảng 8,5 giờ, thước 30′. Chặng «đăng → đủ trường» chiếm khoảng 7,5 giờ, nên chỗ nghẽn là lượt nạp và transform, không phải
  bước thu. Thu đuôi S06 đã đo p50 12′.

Trong 615 tin S03 và 21.294 tin S06 của 10 ngày qua, không ca nào có mốc sau đứng trước mốc trước (đếm `hien < dang`, `san_sang < dang`).

## 4. Bảng phủ ca

Số trong ô đếm từ DB máy thu, 10 ngày gần nhất.

| Chiều | Giá trị | Số thật | Ai đọc đầu ra phía sau |
|---|---|---|---|
| nguồn | S03 | 615 tin hiện | TT2 (đọc gộp liên tục), GS bảng tải |
| nguồn | S06 | 21.294 tin hiện | TT3, TT5, HT10 |
| nguồn | S01, S02, S05, S08 | S05 có 30 tin, cũ từ 21/10 | ngoài phạm vi: thước chỉ chốt cho S03 và S06 |
| ngày | trọn ngày | 7/ngày cửa sổ | mã thoát |
| ngày | hôm nay (dở) | 1 | in nhãn, không tính vào mã thoát |
| ngày | không tin nào | 0 ca hôm nay | `không có số`, đỏ (bat_khi: «có số S03 và S06») |
| S03 số `post_ids` của tin | 1 bài · ≥ 2 bài (album gộp) | 296 · 658 tin (10 ngày, đủ giá, diện tích, khu) | mốc đăng = min `posted_at`, mốc đủ trường = min trên mọi bài |
| S03 nhãn offer trên một bài | 1 · ≥ 2 | 0 bài có ≥ 2 nhãn offer (10 ngày) | lấy nhãn sớm nhất |
| mốc san_sang | có | 615/615 S03, 21.294/21.294 S06 | — |
| mốc san_sang | vắng | 0 hôm nay | đếm riêng `thiếu mốc`, không vào phân vị |
| mốc hiện | có lượt sync sau | 615 / 21.294 | — |
| mốc hiện | chưa có lượt sync sau | 0 hôm nay (có thể có trong nhịp đầu ngày) | đếm `chờ sync`, không vào phân vị |
| lượt sync | `sync xong` | 2.007 dòng có giờ trong log; mã run là giờ UTC (khớp dòng «sync bắt đầu … Z») | — |
| lượt sync | `SYNC FAIL` | có trong log | không tính là hiện |
| lượt sync | dòng `sync xong:` đời cũ không có giờ | 22 dòng đầu log, trước 23/10 | bỏ qua |
| S06 «đăng → vào máy» | `captured_at` của stg là lần thu **cuối** | 20.182/21.294 tin có `san_sang` trước `captured_at` | ngoài phạm vi: không in chặng này |
| thước | so p50, p90 với ngưỡng | ngưỡng của §1 | phán `xanh`/`đỏ` |

## 5. Thiết kế

- `pipeline/sql/460_thuoc-do-tre.sql` là một câu SELECT có tham số:
  - `$1`: mảng lượt sync `[bat_dau, xong]` dạng JSON;
  - `$2`, `$3`: từ ngày, tới ngày (giờ VN);
  - `$4…`: ngưỡng giá của `VISIBLE`.

  Câu trả về một dòng cho mỗi nguồn × ngày, gồm `n`, các phân vị và các số đếm `thiếu mốc`, `chờ sync`. Tệp không nằm trong lượt chạy
  `4xx` nào: không runner nào duyệt `pipeline/sql/*.sql`, đã kiểm bằng `grep`.
- `scripts/thuoc-dang-den-invest.mjs` lo phần còn lại:
  - đọc nhật ký sync (`CLOUD_SYNC_LOG`, mặc định `pipeline/logs/cloud-sync.log` của checkout chính) và chỉ lấy dòng
    `sync xong <ISO> (run <YYYYMMDDHHMMSS>-…)`;
  - chạy câu SQL trong giao dịch `READ ONLY` với `statement_timeout`;
  - so ngưỡng, in bảng hoặc JSON, đặt mã thoát.

  Phần đọc log và phần phán là hàm thuần, xuất ra cho test. `pg` mượn từ `app/` như `check-freshness.mjs` (bẫy 6).
- Hằng số `VISIBLE` không chép tay: lệnh đọc `offers-filters.ts` bằng regex. Test ngang hàng đọc chính tệp ấy. Đổi ngưỡng ở app mà
  không đổi lệnh thì test đỏ.
- Đo hiệu năng: câu nền mất 11,5 s trên DB máy thu khi nối theo `list_id = osk::bigint` và các index một phần của
  `field_assertions`. Đặt `statement_timeout` 300 s.

## 6. Ngoài phạm vi

- **Lịch chạy hằng ngày**. Có ba đường, đều không mở được trong vòng này:
  - plist launchd mới cần lời Mạnh;
  - `scripts/*-daily.sh` thuộc làn ZCode;
  - `cloud-sync.sh` là T3.

  Vòng này giao lệnh và một dòng gợi ý cho GS. GS giao ZV gắn lệnh vào lượt đêm có sẵn.
- Không đẩy số lên `ops_heartbeat`, không vẽ lên `/ops`.
- Không đo S01, S02, S05, S08.
- Không làm nhanh đường ống. Đó là TT2, TT3, HT10.
