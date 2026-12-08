# HT10 cloud-sync-tang-dan-va-tran — thiết kế

Hàng HT10, đợt `tin-tuc-thoi-2411`, mốc **MSV2** (tin lên màn nhanh, hạn 06/12; ROADMAP §3 mục 69 câu 4). Đứng trên TT1 (thước
«đăng → hiện trên Invest», đã máy-thông). Câu giao: «Cloud nhận tin mới trong 1–2′ nhờ đẩy theo updated_at, mỗi lượt có trần thời
gian». Trang đợt (kho tri thức `wiki/dot/tin-tuc-thoi-2411.md`): «cloud đẩy phần mới theo `updated_at` mỗi 1–2′, có trần thời gian;
bảng lớn còn lại giữ nhịp cũ».

## Việc

Lượt `sync-cloud` chỉ chép những dòng đã đổi kể từ lượt trước, xong trong một trần thời gian, và chạy mỗi 2′. Mỗi ngày vẫn có một
lượt chép trọn để đối soát. Bộ che tên nguồn, bộ soát tầng A và leak gate giữ nguyên nghĩa, chạy ở mọi lượt.

## Đo S1 (máy thu 01/12, chỉ đọc)

### Thời gian một lượt hôm nay

Nhật ký `pipeline/logs/cloud-sync.log`, 30/11 13:36Z → 01/12 14:56Z: 34 lượt xong, 4 lượt `SYNC FAIL [stage]` (mgmt 500/401).

| Pha | Giây (thường) | Ghi chú |
|---|---|---|
| catalog | 6–12 | 6 câu qua mgmt |
| gate-pre | 4–5 | quyền anon + cột PII |
| **read** | **657–909** | xem bảng dưới |
| che | 25–66 (có lượt 246) | che mọi ô của mọi bảng (HT26) |
| scan | 30–78 (có lượt 169) | soát tên nguồn mọi ô |
| stage | 213–335 | ~1,15 triệu dòng, ~750 MB, mẻ 1,8 MB × 3 luồng qua mgmt |
| swap | 95–105 | đường pooler (HT47); xoá rồi chép lại 22 bảng |
| gate | 24–29 | leak gate sau tráo |
| **tổng** | **1.069–1.694** | lượt kế bắt đầu sau ~37–40′ (launchd 900 s, không chồng lượt) |

### Pha đọc: 99 % là câu che người bán

Đo lại đúng câu đọc của sync (cùng `selectList`, `localReadSql`, 41 token nguồn), một snapshot chỉ đọc:

| Bước | Giây |
|---|---|
| `sale_offers` (168.590 dòng, có `maskedSourceExpr` trên `seller_name`, `seller_phone`) | **401,4** |
| `countMaskedSeller` (đếm lại số ô bị che chỉ để in cảnh báo) | **360,3** |
| soát S16 | 6,8 |
| 21 bảng còn lại cộng lại | ~5 |

Cùng 22 bảng đọc thô (`row_to_json`, không che) mất ~5 s. Câu che dựng một biểu thức `OR` của mọi biến thể tên nguồn trên chuỗi đã
gập dấu, chạy hai lần trên mỗi dòng tin. Kết quả che hôm nay: 3 tên, 0 số.

### Bảng, khoá, cột thời gian

| Bảng (local) | Kiểu | Dòng | MB JSON | Khoá chính | Cột thời gian |
|---|---|---:|---:|---|---|
| sale_offers | view | 168.590 | 379 | offer_id (qua sale_offer_records) | first_seen, last_seen, retired_at |
| offer_price_rank | bảng | 168.590 | 69 | offer_id | computed_at, run_id (một giá trị cho cả bảng) |
| property_offers | bảng | 157.592 | 25 | property_id, offer_id | linked_at |
| properties | bảng | 134.529 | 119 | id | first_seen, last_seen, created_at |
| nights | bảng | 365.730 | 35 | listing_id, night | — |
| airdna_listings → ref_calib_listings | bảng | 112.428 | 91 | id | captured_at |
| areas | bảng | 3.355 | 17 | id | — |
| sellers | view | 14.402 | 4 | phone_hash | first_seen, last_seen |
| 14 bảng nhỏ | bảng | ≤ 7.312 mỗi bảng | ≤ 2 | có | phần lớn không |

19/22 bảng không có cột `updated_at` hay tương đương; ba view không có giờ đổi dòng. `offer_price_rank.computed_at` và
`listing_stats.computed_at` mang một giá trị cho cả bảng (tính lại trọn mỗi lượt). Vậy «đẩy theo `updated_at`» không làm được
nguyên văn. Mọi bảng đều có khoá chính.

### Nhịp đổi thật

Chụp băm từng dòng (`md5(row_to_json)`) hai lần cách nhau 15′ (01/12 15:25Z → 15:40Z), chỉ đọc:

| Bảng | Dòng | Đổi, mới hay xoá trong 15′ |
|---|---:|---:|
| sale_offers | 168.590 | 12 |
| sellers | 14.402 | 2 |
| dq_check_results | 6.977 | 2 |
| offer_price_rank, property_offers, properties, nights, listings, areas | 841.889 | 0 |

Một nhịp 15′ đổi 16 trong ~1,15 triệu dòng; lượt hôm nay chép lại cả 1,15 triệu. Riêng ba bảng tính lại trọn (`offer_price_rank`,
`listing_stats`, `market_asset_stats`) mang một cột giờ chung cho cả bảng (`computed_at`, `run_id`, `updated_at`): mỗi lần tính
lại thì mọi dòng đổi băm dù số liệu không đổi (xem §2 bước 4).

Tin mới mỗi giờ (`sale_offers.first_seen`, 01/12): 12–319, trung bình ban ngày ~15–30/giờ.

### Thước TT1 hôm nay (`node scripts/thuoc-dang-den-invest.mjs --so-ngay 3`)

| Nguồn | Ngày | p50 đăng → hiện | p50 đăng → đủ trường | chặng cloud ≈ hiệu |
|---|---|---:|---:|---:|
| S06 | 30/11 | 529′ | 492′ | ~37′ |
| S06 | 29/11 | 592′ | 473′ | — |
| S03 | 30/11 | 667′ | 636′ | ~31′ |

Chặng cloud là phần HT10 rút. Phần lớn độ trễ còn lại nằm ở chặng trước (thu, đọc gộp: TT2, TT3, TT5).

## Thiết kế

### 1. Sổ băm ở máy thu (migration local 153, không vào FILL)

Bảng `cloud_sync_ledger (tbl text, pk text, h bytea, run_id text, PRIMARY KEY (tbl, pk))` chỉ ở máy thu. Mỗi dòng ghi «cloud đang
giữ dòng có khoá `pk` của bảng `tbl` với băm `h`». Băm tính trên chuỗi JSON đã che, đúng cái được gửi.

- Ghi sổ CHỈ sau khi tráo COMMIT thành công. Tráo hỏng thì sổ giữ nguyên: lượt sau gửi lại phần đổi (ghi đè theo khoá, lặp được).
- Không biết tráo đã COMMIT hay chưa (đứt sau khi gửi) → đánh dấu sổ hỏng → lượt sau là lượt trọn.
- Sổ rỗng hay hỏng → lượt trọn (cách tráo hiện nay), rồi ghi sổ từ lượt trọn ấy.

### 2. Lượt tăng dần

1. catalog cloud + gate-pre như nay.
2. Đọc local trong một snapshot `REPEATABLE READ READ ONLY`, không che trong SQL (đọc thô 22 bảng ~5–12 s).
3. Băm từng dòng THÔ (chưa che) theo khoá, so với sổ: dòng mới, dòng đổi băm, khoá vắng ở local (xoá). Che là hàm tất định của dòng
   thô và từ điển nguồn, nên sổ ghi thêm băm của từ điển che (`source_registry` + biến thể); từ điển đổi → sổ hỏng → lượt trọn.
   Cột giờ chung của bảng tính lại trọn (`COT_GIO_CHUNG`: `offer_price_rank.computed_at`, `offer_price_rank.run_id`,
   `listing_stats.computed_at`, `market_asset_stats.updated_at`) không vào băm: tính lại trọn với số liệu không đổi không sinh dòng
   đổi. Trên cloud các cột này mang giá trị của lần dòng được gửi gần nhất, lượt trọn hằng ngày làm mới cả bảng. Không bên đọc nào
   trên cloud đọc bốn cột này (tra `app/src`, `data-api/src` 01/12). Không cập nhật riêng bằng `UPDATE`: role `sync_swap` chỉ có
   UPDATE trên `areas` (migration 139), cấp thêm là DDL cloud.
4. Che CHỈ dòng sẽ gửi: hai cột người bán của `sale_offers` dùng một hàm JS đúng nghĩa `maskedSourceExpr` (biến thể ≥ 4 ký tự trúng
   ở mọi chỗ, ngắn hơn phải đứng riêng một từ, cụm nhiều từ so khi bỏ dấu phân tách → NULL cả giá trị); mọi ô khác che bằng
   `cheDong` như HT26. Đếm ô bị che lấy từ chính bước này; bỏ câu `countMaskedSeller`.
5. Soát tên nguồn, S16 trên **dòng sẽ gửi**; chặn tụt tính trên số xoá (xoá > 50 % số dòng sổ của bảng → dừng như nay).
6. Nạp staging chỉ dòng đổi + danh sách khoá xoá.
7. Tráo trong một giao dịch, thân tráo gói trong MỘT khối `DO` để `statement_timeout` tính trên cả thân (Postgres tính trần theo
   từng câu khi một lời gọi chứa nhiều câu) (cùng khoá tư vấn `74210231`, cùng `sync_stage.swaps` chống lượt cũ đè lượt mới): theo thứ tự FK, xoá
   khoá vắng và khoá đổi (con trước cha), rồi chèn dòng đổi (cha trước con). Bảng giữ-chỗ (bị bảng ngoài FILL tham chiếu) dùng
   `ON CONFLICT … DO UPDATE` như nay, không xoá rồi chèn.
8. Ghi sổ ngay sau COMMIT (cloud đã giữ dòng). Leak gate sau tráo như nay.

Bảng con theo cha sống (`CHILD_OF_LIVE`) giữ nguyên nghĩa: tin nghỉ rời view → khoá vắng → xoá ở cloud cùng các dòng con.

### 3. Lượt trọn đối soát (Hỏi-4)

Khuyến nghị, chờ Mạnh chốt ở Cổng Phạm vi: mọi bảng đi tăng dần, cộng một lượt trọn mỗi ngày; cloud có thể lệch máy thu tối đa
24 giờ ở dòng mà lượt tăng dần không thấy (sửa tay trên cloud, sổ lệch ngầm). Lối khác theo nguyên văn trang đợt: chỉ nhóm tin
(`sale_offers`, `sellers`, `property_offers`, `offer_price_rank`, `properties`) đi tăng dần mỗi 2′, bảng lớn còn lại giữ lượt trọn
nhịp cũ ~15′; đổi lại mỗi lượt trọn vẫn ~400 s và hai đường chạy song song cần khoá chung.


Một lượt trọn mỗi ngày (giờ thấp điểm, khoá `CLOUD_SYNC_TRON_GIO`, mặc định 03:00 giờ VN) và mỗi khi sổ rỗng hay hỏng: chính
đường tráo hiện nay (xoá rồi chép lại), rồi dựng lại sổ. Lượt trọn cũng dùng che bằng JS, nên rơi từ ~1.150 s xuống ~400 s.

### 4. Trần thời gian

Ngân sách lượt tăng dần (số S1 cho pha cố định, ước cho pha mới):

| Pha | Ngân sách (s) | Căn cứ |
|---|---:|---|
| catalog + gate-pre | 17 | đo 11–17 |
| đọc thô + băm + so sổ | 25 | đọc thô 5–12, băm ~1,15 triệu dòng |
| che + soát dòng gửi | 3 | vài chục dòng |
| stage | 10 | vài trăm KB qua mgmt |
| tráo (pooler) | 20 | xoá, chèn vài chục dòng |
| **tới COMMIT** | **75 ≤ trần 100** | |
| leak gate sau COMMIT | 30 | đo 24–29; trần riêng 45 s |
| **cả lượt** | **105 ≤ 120 (nhịp)** | |

- Lượt tăng dần: trần mặc định 100 s tính tới COMMIT (`CLOUD_SYNC_TRAN_GIAY`), lượt trọn: 1.500 s (`CLOUD_SYNC_TRAN_TRON_GIAY`).
- Quá trần trước khi tráo → dừng, dọn staging, `SYNC FAIL [tran]`. Quá trần trong tráo → `statement_timeout` của giao dịch tráo
  (đặt bằng phần trần còn lại) làm Postgres lùi; ghi `cloud-sync-swap.json` kết cục `qua-tran` để `push-ops-facts` đưa lên `/ops`.
- Leak gate sau COMMIT có trần riêng 45 s; quá trần thì `SYNC FAIL [gate]` như leak gate đỏ (dữ liệu đã COMMIT, sổ vẫn ghi vì
  cloud đã giữ dòng).
- Mã thoát 1, dòng `JOB FAIL [cloud-sync] bước sync-cloud` như mọi lỗi.

### 4b. Lệnh đo nhịp

`node scripts/do-nhip-cloud-sync.mjs [--gio 24]` đọc nhật ký sync, in theo kiểu lượt: số lượt, p50/p90 thời lượng, p50/p90 khoảng
cách giữa hai lượt xong liên tiếp, số `SYNC FAIL` theo pha. Thoát 1 khi p50 khoảng cách lượt tăng dần > 2′ hoặc p90 thời lượng >
trần. Đây là lệnh kiểm sau của hồ sơ áp; ngưỡng 2′ chỉ đạt được khi có lời Hỏi-2.

### 5. Nhịp

- `scripts/cloud-sync.sh` chạy `sync-cloud` mỗi lần được gọi. Bốn bước phụ (`ha-bung-het-han`, `refresh-data-flow`,
  `push-ops-facts`, khối bước đo) giữ nhịp 15′ bằng dấu thời gian như khối bước đo hiện có.
- Nhịp 2′ cần đổi `StartInterval` của `com.oneinvest.cloud-sync` từ 900 xuống 120 và nạp lại plist — **cần lời riêng của Mạnh**
  (khởi động lại dịch vụ nền). Không có lời ấy, mã vẫn gộp được: mỗi lượt 15′ chỉ còn ~1′ thay vì ~19′.

### 6. Lùi

`CLOUD_SYNC_KIEU=tron` (biến môi trường của plist hay `cloud-sync.sh`) cho mọi lượt chạy đường trọn như hôm nay, chỉ khác che bằng JS.
Lùi trọn mã: revert PR; bảng sổ local để nguyên không hại (không ai đọc).

### 7. Giữ nguyên

- Dòng nhật ký `sync xong <ISO> (run <YYYYMMDDHHMMSS>-<hex>)…` — TT1 đọc mốc «hiện» từ đây. Thêm `kieu tang-dan|tron` sau phần
  hiện có, không đổi phần đầu.
- Mọi bộ chặn: `kiemBangDay` (S16), quyền anon, cột PII, soát tên nguồn fail-closed, leak gate sau tráo, chặn tụt.
- Không DDL cloud: dùng `sync_stage.rows`, `sync_stage.swaps` và các bảng có sẵn; role `sync_swap` đã có quyền xoá, chèn.

## Ngoài phạm vi, vì

- Giảm chặng trước cloud (thu, đọc gộp, transform): TT2, TT3, TT5, TT6.
- Đổi đường nạp staging sang pooler: stage còn vài trăm KB mỗi lượt tăng dần; để sau nếu đo thấy cần.
- Đổi trang `/ops` hiện nhịp cloud-sync: nhãn «mỗi 15 phút» ở `push-ops-facts.mjs` đổi theo nhịp thật cùng lượt nạp plist.
