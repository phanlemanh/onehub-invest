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
