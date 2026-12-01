# NG1 tong-hop-theo-nguoi — thiết kế

Hàng NG1, đợt `danh-ba-moi-gioi-2811`, mốc MSB. Đường găng NG0 → **NG1** → (NG2 ∥ NG3) → NG7. Căn cứ: ROADMAP §3 mục 66,
bản phạm vi `docs/plan/pham-vi-danh-ba-moi-gioi-2811.md`, đề xuất `research-local/danh-ba-moi-gioi-2811/DE-XUAT.md` §4.1–4.2
(«mọi số trên trang đọc từ một bảng tổng hợp tính sẵn theo người … `party_activity_stats` và bảng tuần»).

## Việc

Mỗi Người cuối (người không ở trạng thái `merged`) có một dòng tổng hợp tính sẵn ở pipeline (luật 10), và một bảng theo tuần.
NG2 (hồ sơ 360) và NG3 (danh sách chế độ Môi giới) chỉ đọc hai bảng này. Không màn, không cloud (cloud là NG5).

## Đo S1 (DB máy thu 01/12, chỉ đọc)

| Chiều | Giá trị | Số | Ai đọc phía sau |
|---|---|---|---|
| Người cuối theo nguồn | S03 · S05 · S06 | 1.764 · 37 · 51.535 (cộng 53.336 active; 6 merged S03) | NG2, NG3 |
| Số tin sống của người | 0 · 1 · 2–4 · 5–19 · 20–99 · 100+ | 14.404 · 24.283 · 8.035 · 4.705 · 1.815 · 48 | NG3 (ẩn 0 tin, xếp) |
| | 0 tin sống mà có tin nghỉ | 46 (S03) | NG2 «tin đã nghỉ» |
| Môi giới (≥ 5 tin sống) | S03 · S06 | 366 · 6.202 | NG3 |
| Trạng thái tin | sống `active` · sống `unknown` · nghỉ | 168.527 · 4 · 699 | NG2 hàng số |
| Khoá tin nhiều người | 1 người · 2–11 người | 168.850 · 77 khoá | đếm cho mọi người cùng khoá |
| Khu (tin sống có người) | có phường · không | 165.308 · 3.399 | NG2 vùng hoạt động, NG3 lọc |
| Số khu của người | 0 · 1 · 2–4 · 5+ | 1.133 · 27.502 · 7.426 · 2.825 | NG3 |
| Hoà khu chính (nhiều phường cùng số tin cao nhất) | — | 3.991 / 37.753 người có khu | NG3 lọc khu chính |
| Dự án (`offer_project` `mot_du_an`) | người có dự án · hoà dự án chính | 4.787 · 447 | NG3 lọc dự án |
| Loại giao dịch | bán · thuê · cả hai | 18.255 · 23.976 người · 3.345 người cả hai | khoảng giá tách theo loại |
| Giá | thiếu · cực trị (thuê 130 tỷ, bán 1.750 nghìn tỷ) | 13 · có | khoảng giá dùng p25–p75, không min/max |
| Loại nhà | 5 loại + `unknown` | `unknown` 663 tin | NG2 chân dung |
| Tuần (giờ VN, theo `first_seen`) | 03/09 → 30/11 | 14 tuần; S03 từ tuần 19/10 | NG2 lịch sử |
| Liên hệ (S06 môi giới) | số xác minh · chỉ số suy · không số | 0 · 5.279 · 923 (sau NG0 xác minh lên ~5.274) | NG3 «Sẵn sàng gọi» |
| Liên hệ (S03 môi giới) | xác minh · chỉ suy · không | 5 · 301 · 60 | NG3 |
| Chuỗi gộp | người merged trỏ về người cuối | 6 hôm nay; ~13,7 nghìn sau NG0 | mọi bên |
| Thị trường không tin | 29 / 34 | 0 dòng | NG3 rỗng có lời |

Ngoài phạm vi, vì: gộp liên nguồn (NG0 OOS); Zalo (NG4, EN3 chưa chạy); trạng thái tiếp cận (NG7); trọng số khu/dự án đợt mời (NG3,
tính lúc lọc — mục 66 câu 2 cấm gắn khu cố định vào dữ liệu).

## Thiết kế

### Người cuối và nối tin

- Người cuối = `parties.status <> 'merged'`. Tin của người cuối = tin mọi người trong chuỗi `merged_into` dẫn về nó (cùng định nghĩa
  `cuoi` trong `probes/dem-doc-lap.sql` của NG0). Một dòng tổng hợp mỗi người cuối, kể cả người 0 tin (NG3 cần đếm và ẩn).
- Vai sống: `party_roles.retracted_at IS NULL`; tin: `sale_offer_records` theo `source || ':' || originating_system_key = subject_key`
  (gồm tin nghỉ, để đếm «đã nghỉ»). Khoá tin của nhiều người: đếm cho mỗi người (không chia).

### Bảng `party_activity_stats` (một dòng / người cuối)

| Cột | Nghĩa |
|---|---|
| `party_key` PK, `source` | người cuối |
| `n_offers_active`, `n_offers_unknown`, `n_offers_retired` | tin sống `offer_status='active'` · sống trạng thái khác · tin nghỉ |
| `n_sale_active`, `n_rent_active` | tin sống theo `kind` |
| `n_offers_new_30d` | tin có `first_seen` trong 30 ngày trước mốc lượt |
| `first_seen`, `last_seen` | min/max trên mọi tin của người |
| `main_area_id`, `main_area_offers`, `n_areas` | phường nhiều tin sống nhất; hoà → `last_seen` mới nhất, rồi `area_id` nhỏ nhất |
| `main_project_node_id`, `main_project_offers`, `n_projects` | như trên với `offer_project.status='mot_du_an'` |
| `sale_price_p25/p50/p75`, `rent_price_p25/p50/p75` | phân vị `price_vnd` tin sống theo loại; thiếu tin → NULL (Hỏi-2: phân vị nào) |
| `active_weeks_13` | số tuần (giờ VN) trong 13 tuần trước mốc có ≥ 1 tin mới |
| `contact_level` | `xac_minh` (bí danh `sdt` sống qua chuỗi) · `suy_ra` (chỉ tin mang số) · `khong` |
| `potential_score`, `potential_evidence` | phát biểu suy luận (dưới) |
| `as_of`, `run_id` | mốc lượt (ngày VN) và lượt |

Nghĩa chốt (gap-probe #4): «tin sống» = `retired_at IS NULL` (gồm `offer_status` `active` và `unknown`) cho `n_sale_active`,
`n_rent_active`, phân vị giá, khu chính, dự án chính; riêng `n_offers_active` chỉ `offer_status = 'active'`. `as_of` là một ngày VN;
«30 ngày» = `first_seen` theo ngày VN trong `(as_of − 30, as_of]`; «13 tuần» = tuần VN chứa `as_of` và 12 tuần trước nó.

Ba trạng thái thiếu dữ liệu: NULL = «chưa biết» (không khu, không dự án, không giá), `0` = «không có». NG2/NG3 đọc theo luật này.

### Bảng `party_activity_weeks`

`(party_key, week_start)` PK, `n_new_offers`, `n_new_sale`, `n_new_rent`; tuần = `date_trunc('week', first_seen AT TIME ZONE
'Asia/Ho_Chi_Minh')`; chỉ tuần có tin mới (thưa).

### Điểm tiềm năng (phát biểu suy luận, luật `tiem-nang-v1`) — Hỏi-1 ở Cổng Phạm vi

- `hoat_dong` = 0,5·min(1, `n_offers_new_30d`/10) + 0,5·`active_weeks_13`/13.
- `lien_he` = 1 (`xac_minh`) · 0,5 (`suy_ra`) · 0 (`khong`).
- `potential_score` = round(0,6·`hoat_dong` + 0,4·`lien_he`, 3), trong [0, 1].
- `potential_evidence` = `{"luat":"tiem-nang-v1","evidence_tier":"inferred","method":"e1_rule","hoat_dong":…,"lien_he":…,
  "n_offers_new_30d":…,"active_weeks_13":…,"contact_level":…}` — NG2 hiện lời giải thích từ đây.
- Không thành phần khu/dự án: «độ trùng khu đội đang cần» là trọng số của từng đợt mời, NG3 nhân lúc lọc (mục 66 câu 2).

### Đường chạy

- `pipeline/sql/430_party_activity_stats.sql`: hai câu `SELECT` thuần (tham số `$1` = mốc lượt), không ghi.
- `pipeline/lib/tong-hop-nguoi.mjs`: `buocTongHopNguoi(c, { asOf, runId })` — một giao dịch, khoá tư vấn `hashtext('tong-hop-nguoi')`,
  `DELETE` trọn hai bảng rồi `INSERT … SELECT` từ 430 (như `xep-hang-gia`); DB chưa áp migration thì in `CHUA-AP-<NNN>`, không ghi;
  trả số dòng.
- Gọi: `pipeline/refresh-bait-gap.mjs` `main()` sau `buocDem` (Người đã commit), giao dịch riêng như `buocVatTheDem`; lỗi thì
  job đỏ gọi tên bước, không lùi Người.
- Migration `db/migrations/<NNN>_party_activity_stats.sql` (số do GS cấp): hai bảng, chỉ local, không FK tới `parties` (bảng tính lại
  trọn mỗi lượt).
- CLI: `node pipeline/lib/tong-hop-nguoi.mjs [--thu] [--doi-chieu [--bang] [--thu-pha]]` — `--thu` ROLLBACK; `--doi-chieu` chỉ đọc:
  so `SELECT` của 430 với đếm độc lập trên toàn DB, in số ô lệch, và neo số dòng vào số người cuối đếm thẳng từ `parties`, tỉ lệ khoá
  vai nối được tin ≥ 99,5 % (S1: 168.927 / 168.927); `--bang` so thêm hai bảng ĐÃ GHI (`party_activity_stats`, `party_activity_weeks`)
  với đếm độc lập — lệnh kiểm sau khi áp; `--thu-pha` chạy thêm đột biến bỏ chuỗi gộp, phải đỏ.

### Đếm độc lập

`_acceptance/tong-hop-theo-nguoi/probes/dem-doc-lap.sql`: viết lại từ đầu (không gọi 430), mỗi người cuối một dòng các cột đếm,
phân vị, khu/dự án chính, tuần, mức liên hệ; và một phần riêng đếm theo (người, tuần) cho `party_activity_weeks`. Phép so: `FULL JOIN` theo `party_key`, đếm ô lệch theo cột; phải 0 trên toàn DB máy thu.

### Chạy lại

Cùng dữ liệu và cùng `as_of` → hai lượt cho cùng mọi cột trừ `run_id` (băm theo `party_key` thứ tự). Cửa sổ 30 ngày, 13 tuần tính từ
`as_of`, không từ `now()`.

### Hạng

Lộ trình ghi T2; máy suy **T3** vì chạm `db/migrations/**` (`_acceptance/config.yaml` `t3_paths`) → có Cổng 1.5. Không DDL cloud,
không dữ liệu rời máy.
