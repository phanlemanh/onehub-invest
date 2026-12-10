# Áp GT9 lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp **bước A** dưới đây lên **DB máy thu** (`oneinvest` :5433). Bước B (bật công
tắc) và bước C (nạp bù) là hai bước áp RIÊNG theo hợp đồng: mỗi bước cần lời của giám sát lúc chạy (B chỉ sau khi hàng PL20 của
P4 chấm xong và đo xong độ phủ gắn toà), có số chạy thử riêng ở phần 2. Cloud không đổi: hai bảng và view của 119 không nằm
trong danh sách đồng bộ, và `pipeline/sync-cloud.mjs` loại dòng tin đọc từ ảnh khỏi `sale_offers`, `property_offers`,
`offer_price_rank`, `properties`, `sellers` (AC-8).

**Điều kiện lúc áp.** Sau khi PR GT9 gộp và checkout chính đã kéo `main`; GS chạy lệnh và báo số thật cạnh số chạy thử, lệch thì
dừng và báo, không tự sửa cho khớp. Tránh 17:00–18:00Z (lượt đọc gộp đêm ghi `silver_labels`) và tránh lúc lượt nạp S03 15 phút
đang giữ khoá `pipeline/logs/apify-daily.state.lock`. Mọi lượt transform ở bước B, C chạy dưới khoá ấy (khối lệnh dưới tự lấy
khoá, bận thì dừng) để không chồng lượt nạp.

## 1. Lệnh áp

### A. Áp 119 (hai lần — lần hai phải sạch). Không đổi dòng tin nào.

119 tạo `s03_image_read_switch` (một dòng, `enabled = false`), `s03_image_post_reads` (sổ rỗng) và view `s03_image_offer_ids`.
Công tắc tắt thì móc trong transform trả rỗng ngay sau hai câu đọc (AC-1): lượt nạp kế cho ra đúng tập tin như trước.

```bash
cd ~/dev/onehub-invest
for i in 1 2; do
  docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -q \
    < db/migrations/119_s03_image_reads.sql || break
done
```

### B. Bật công tắc từ ngày bật (bước riêng, sau PL20)

`from_date` = ngày Việt Nam của hôm bật: chỉ bài đăng từ 00:00 giờ VN hôm đó trở đi được xét. Lượt transform kế (lượt nạp 15 phút
hoặc lượt chạy tay dưới đây) sinh tin.

```bash
cd ~/dev/onehub-invest
NGAY=$(TZ=Asia/Ho_Chi_Minh date +%F)
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -Atc "
  UPDATE s03_image_read_switch SET enabled = true, from_date = '$NGAY', changed_by = 'GS theo hồ sơ GT9', changed_at = now()
  RETURNING enabled, from_date"                                                       # phải in t|<NGAY>
mkdir pipeline/logs/apify-daily.state.lock && echo "$$ $(date +%s)" > pipeline/logs/apify-daily.state.lock/pid \
  && { node pipeline/transform-zalo.mjs; rc=$?; rm -rf pipeline/logs/apify-daily.state.lock; exit $rc; }
```

### C. Nạp bù (bước riêng, sau một ngày B chạy êm)

Lùi `from_date` về đầu kỳ có nhãn `dg3-s03-v3` (bài đăng sớm nhất có nhãn: 2026-10-21 giờ VN, đo 19/11), rồi chạy một lượt
transform dưới khoá. Không gọi model: chỉ dùng nhãn đã có.

```bash
cd ~/dev/onehub-invest
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -Atc "
  UPDATE s03_image_read_switch SET from_date = '2026-10-21', changed_by = 'GS nạp bù theo hồ sơ GT9', changed_at = now()
  RETURNING enabled, from_date"                                                       # phải in t|2026-10-21
mkdir pipeline/logs/apify-daily.state.lock && echo "$$ $(date +%s)" > pipeline/logs/apify-daily.state.lock/pid \
  && { node pipeline/transform-zalo.mjs; rc=$?; rm -rf pipeline/logs/apify-daily.state.lock; exit $rc; }
```

## 2. Số chạy thử

Đo trên bản chép DB máy thu bằng `probes/do-may-thu.sh` (AC-10), vòng chấm 6 trên M5 ở `094f68be7` lúc 2026-12-08T10:28Z —
chính báo cáo hồ sơ đã ký: `evidence/cham-r6/E10-20261208T100712.txt`. Bản chép chỉ giữ bài S03 thu tới mốc
2026-12-01T16:04:57Z (lời Mạnh «GT9 AC-10: A», dòng sổ d-20261208T090553Z-51), công tắc bật từ 2026-11-15. Số ở bước B là
số của lượt đo ấy, không phải dự báo cho ngày bật thật: lượt bật thật đặt `from_date` = ngày bật, nên tổng tin và sổ sẽ khác.

| Bước | Thước | Số chạy thử |
|---|---|---|
| A | số tin S03 sống trước/sau lượt transform kế, `s03_image_post_reads` | bằng nhau · 0 dòng (AC-1, đo ở itest) |
| B | tin mới đọc từ ảnh mỗi ngày (15–18/11, khoá gom hiện hành) | 54 · 70 · 77 · 88 (khoảng hợp đồng 60–95; 15/11 = 54 lệch đúng 10% biên dưới, có lý do: Chủ nhật, ít bài nhất trong bốn ngày, ngày đầu sau mốc) · tin tồn đăng lại ghi riêng 55 · 41 · 20 · 15 |
| B | tổng tin đọc từ ảnh sống trên bản chép (bật từ 15/11, dữ liệu tới 01/12) | 1.198 (đối chứng bỏ bộ chặn: 1.747) |
| B | sổ: accepted / rejected theo lý do | accepted 10.507 · rejected: khong-phai-tin-rao 4.434 · trung-tin-chu 3.447 · thieu-gia 1.425 · nhan-xung-dot 1.204 · thieu-loai 1.167 · nghi-bang-tinh 459 · nhieu-can 388 · khoang-gia-rong 105 · nghi-tien-giam 4 |
| B | tin chữ sống đổi trạng thái hay giá trị | 0 — 9.984 (tắt) → 9.984 (bật), mất 0, cột đổi 0 (AC-10) |
| B | thời gian lượt transform thêm | −20,1 giây theo trung vị (tắt 129,2 · bật 109,1, ba lượt mỗi bên; trần 10 giây) |
| B | ô số giá tổng hợp đổi quá 2% | 0 — `offer_price_rank` 0/752.344 ô (thêm 1.198 dòng, mất 0) · `project_area_band` 0/1.548 · `project_source_baseline` 0/3.635 |
| C | tin mới thêm khi lùi về 2026-10-21 | **chưa đo** — `do-may-thu` chỉ đo bước B từ 15/11; chưa có lượt nào lùi `from_date` về 2026-10-21 trên bản chép (ước ~800 theo phu-ca.md là ước, không phải số chạy thử) |

## 3. Sao lưu trước áp

Trước bước A, và lại trước bước B, trước bước C (mỗi bước khôi phục về đúng thời điểm của nó):

```bash
cd ~/dev/onehub-invest && bash scripts/db-sao-luu.sh          # ra ~/onehub-backups/db/<UTC>/oneinvest.dump + so-dong.tsv + manifest
ls -la ~/onehub-backups/db/ | tail -1                         # thư mục mới, oneinvest.dump khác 0 byte
```

## 4. Cách lùi

Lối thường — không mất lượt nạp nào xen vào:

1. Tắt công tắc: `UPDATE s03_image_read_switch SET enabled = false, changed_by = 'GS lùi GT9', changed_at = now();`
2. Chạy một lượt transform dưới khoá (khối lệnh của bước B, bỏ câu UPDATE). Đối soát cho nghỉ mọi tin chỉ gồm bài ảnh; tin chữ
   giữ nguyên từng cột (AC-7). Bật lại sau này thì tin sống lại đúng mã cũ.
3. Chỉ khi gỡ hẳn 119 (sau bước 1–2):
   `DROP VIEW IF EXISTS s03_image_offer_ids; DROP TABLE IF EXISTS s03_image_post_reads; DROP TABLE IF EXISTS s03_image_read_switch;`
   (mã có móc thấy thiếu bảng thì trả rỗng — AC-1 ca thiếu bảng).

Lùi bước C mà giữ B: đặt lại `from_date` về ngày bật của B rồi chạy một lượt transform — tin chỉ gồm bài trước mốc nghỉ.

Lối cuối: `pg_restore` bản sao lưu của bước — mất mọi lượt nạp sau thời điểm sao lưu.

## 5. Lệnh kiểm sau áp

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "
  SELECT (SELECT enabled::text || '|' || coalesce(from_date::text, '-') FROM s03_image_read_switch),
         (SELECT count(*) FROM s03_image_post_reads),
         (SELECT count(*) FROM s03_image_post_reads WHERE outcome = 'accepted'),
         (SELECT count(*) FROM s03_image_offer_ids)"
# A: f|-|0|0|0 · B, C: t|<from_date>|<n sổ>|<n nhận>|<n tin> — so cạnh số chạy thử phần 2
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "
  SELECT reason, count(*) FROM s03_image_post_reads GROUP BY 1 ORDER BY 2 DESC"         # phân bố lý do chặn
```

Đồng bộ cloud không có lệnh chạy khô; việc tin đọc từ ảnh không rời máy được chứng ở AC-8 (câu đọc thật của `sync-cloud`).

Ô tin mới S03 trên `/ops/data-flow` (giám sát xem trên màn): sau B tăng khoảng 60–95 tin mỗi ngày thu bình thường.

## 6. Áp thật trên DB máy thu

### Bước A — 2026-12-08 19:33–19:42Z

Từ `main` `d990555ff`, dưới s4 và khoá `apify-daily.state.lock`. Sao lưu `~/onehub-backups/db/20261208T193356Z` (manifest khớp).
Áp hai lần rc=0, rc=0 (lần hai chỉ NOTICE). Kiểm phần 5: `false|-|0|0|0`. Tin S03, S05, S06 trước bằng sau. Trước bước B, sổ và
view kiểm lại vẫn `false|-|0|0|0`.

### Bước B — 2026-12-08 23:12–23:17Z, lần đo nhiễm

Từ `main` `4c8d0fc94`, dưới s4 và khoá nạp. Sao lưu `~/onehub-backups/db/20261208T230314Z` (82/82 tệp khớp băm). UPDATE in
`t|2026-12-09`; `transform-zalo` rc=0, 4′09″. Phần 5: `true|2026-12-09|2|0|0` (2 bài loại vì nhãn xung đột).

| Thước | Thật | Chạy thử |
|---|---|---|
| tin ảnh mới mỗi ngày | 0 (công tắc bật từ 09/12 giờ VN, mới khoảng 6 giờ bài, 2 bài có nhãn) | 54 · 70 · 77 · 88 |
| tin ảnh sống | 0 | 1.198 |
| accepted | 0 | 10.507 |
| tin chữ đổi | 0 — 11.951 → 11.955, mất 0, cột đổi 0 | 0 |
| ô giá đổi quá 2% | `offer_price_rank` 1.240 ô trên 1.046 dòng, 902 dòng mới · `project_area_band` 0 · `project_source_baseline` 1 | 0 · 0 · 0 |

Lần đo này nhiễm: `transform-chotot` (S06) chạy cùng lúc từ khoảng 23:12Z. Ở `offer_price_rank`, 1.039 trên 1.046 dòng đổi và 898 trên
902 dòng mới là tin S06; ô lệch ở `project_source_baseline` là số tin S06 của một nhóm tăng 30 → 31. Tin ảnh bằng 0 nên kho tin
khi bật giống hệt khi tắt.

Phán của giám sát (2026-12-08 khoảng 23:20Z), nguyên văn:

> GS phán GT9 bước B: GIỮ công tắc bật, không lùi lúc này. Lý do: bước B ra 0 tin ảnh nên nội dung tin rao bật giống hệt tắt. Phần
> lệch ô giá đến từ S06 chạy chồng (1.039/1.046 dòng đổi, 898/902 dòng mới, ô baseline S06 n 30→31). Lùi theo phần 4 không đảo được
> phần đó, chỉ tốn s4 và một lượt transform. Luật «ô giá >2% → lùi» nhắm ảnh hưởng của B, mà lượt đo này bị nhiễm nên không phán được.
> Điều kiện: (1) Trong lượt đo này, quy 7 dòng đổi và 4 dòng mới không phải S06 về nguồn: phải đều là tin chữ S03 (bài thu sau
> 19:00Z), 0 dòng nào từ đường ảnh. Có dòng từ đường ảnh thì báo ngay. (2) Đo lại sạch ở lượt transform S03 kế mà không chồng S06
> (soát pgrep transform-chotot trước). Đo: tin ảnh/ngày, tin ảnh sống, accepted, ô giá >2% chỉ tính phần do tin ảnh gây ra (xếp hạng
> có và không có tin ảnh, trong giao dịch rồi ROLLBACK). Ô >2% do tin ảnh ≠ 0 thì lùi theo phần 4 (GS cho trước, dưới s4) rồi báo.
> (3) Ghi lần đo nhiễm và phán này vào ap-may-thu.md cùng lần ghi số đo lại sạch. Bước C vẫn chưa cho.

Điều kiện (1), đo ngay sau phán: `s03_image_offer_ids` = 0 và sổ không trỏ tin nào, nên 0 trên 11 dòng S03 đến từ đường ảnh. Bốn
dòng mới đều là tin chữ S03: hai tin bán từ bài thu 20:03–20:04Z; hai tin thuê từ bài thu 17:06–17:27Z, tức trước 19:00Z, được lượt
B đưa vào tin sống. Bảy dòng đổi là tin chữ S03 cũ, giá không đổi; hạng đổi vì nhóm so lớn thêm (một nhóm n 5 → 7, hai dòng ở
nhóm lớn có S06).

### Bước B — đo lại sạch 2026-12-10 04:58Z

Dưới s4 và khoá nạp, sau khi soát không có `transform-zalo` hay `transform-chotot` nào chạy. Đo trên DB máy thu bằng mã `main`
đang chạy: mọi ghi nằm trong một giao dịch rồi ROLLBACK. Xếp hạng giá (`xepHangGia`) chạy hai lần trong giao dịch: một lần với
tin ảnh, một lần sau khi bỏ 242 tin ảnh (cùng các dòng ảnh, `media` 297, trỏ tới chúng). Ô so là ô có ở cả hai lần.

| Thước | Thật | Chạy thử |
|---|---|---|
| công tắc | `true`, từ 2026-12-09 | — |
| tin ảnh theo ngày đăng (giờ VN) | 09/12: 238 · 10/12 (tới 11:58 giờ VN): 4 | 54 · 70 · 77 · 88 (khoảng 60–95) |
| tin ảnh sống | 242 (view 242) | 1.198 trên 17 ngày |
| sổ: accepted / tổng | 1.715 / 2.833 | 10.507 trên 17 ngày |
| sổ: rejected theo lý do | trung-tin-chu 392 · nhan-xung-dot 255 · khong-phai-tin-rao 182 · thieu-gia 120 · thieu-loai 66 · nhieu-can 56 · nghi-bang-tinh 42 · khoang-gia-rong 5 | xem phần 2 |
| ô giá đổi quá 2% chỉ do tin ảnh | **0** — `offer_price_rank` 0/791.116 ô (thêm 242 dòng, đều là tin ảnh; mất 0) · `project_area_band` 0/1.572 · `project_source_baseline` 0/3.725 | 0 · 0 · 0 |

Ô giá do tin ảnh bằng 0 nên không lùi; công tắc giữ bật. Lệch so chạy thử: ngày 09/12 ra 238 tin ảnh, gấp khoảng 2,5 lần mức trên
của khoảng 60–95. Số bài nhận thành tin trong khoảng một ngày rưỡi (1.715) cũng gấp khoảng 2,8 lần mức trung bình mỗi ngày của lượt
chạy thử (10.507 trên 17 ngày, khoảng 620 mỗi ngày), nên lượng bài S03 có nhãn mỗi ngày đã lớn hơn lúc đo thử. Khoảng 60–95 là tiêu
chí của hợp đồng; hồ sơ này không đổi nó.

Bước C chưa có lời cho.
