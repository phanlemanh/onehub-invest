# Áp NG1 lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp những gì dưới đây lên **DB máy thu** (`oneinvest` :5433): migration **151**
(hai bảng `party_activity_stats`, `party_activity_weeks`, chỉ local, không khoá ngoại) và **lượt đầu** của `buocTongHopNguoi`
(`pipeline/lib/tong-hop-nguoi.mjs`) ghi hai bảng từ hai câu `SELECT` của `pipeline/sql/430_party_activity_stats.sql`. Từ đó job đêm
`pipeline/refresh-bait-gap.mjs` tính lại trọn hai bảng sau danh bạ Người, giao dịch riêng, khoá tư vấn `hashtext('tong-hop-nguoi')`.
**Cloud:** không gì lên cloud (NG5 là hàng riêng). Không DDL cloud, không dữ liệu rời máy.

**Điều kiện lúc áp.**

- PR NG1 đã gộp, checkout chính `~/dev/onehub-invest` đã kéo `main`. Mọi lệnh chạy dưới **khoá s4** của máy thu. GS chạy lệnh và
  báo số thật cạnh số chạy thử.
- NG0 đã gộp và đã áp (chuỗi gộp của người S06 có trên DB máy thu) — số chạy thử ở mục 2 phải đo SAU NG0.
- Khung: ngoài giờ ba job đêm gọi `refresh-bait-gap` (chotot-daily, zalo-import-daily, apify-facebook-daily). Lỡ trùng cũng an toàn
  cho phần ghi (khoá tư vấn xếp hàng), nhưng `--doi-chieu` giữ một snapshot REPEATABLE READ tới 60 giây (trần mỗi câu 180 giây):
  không chạy khi lượt nạp S03 đang chạy.
- Gộp code trước khi áp 151 thì mỗi lượt job đêm in một dòng `CHUA-AP-151 tong-hop-nguoi: …` và thoát 0 — vô hại; nên áp trong cùng
  buổi gộp.

## 1. Lệnh áp

Mọi lệnh chạy ở `~/dev/onehub-invest`. `Q` đọc, `P` ghi:

```bash
cd ~/dev/onehub-invest
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest
Q(){ docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "$1"; }
P(){ docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -q; }
```

### 1a. Kiểm điều kiện

```bash
Q "SELECT to_regclass('public.party_activity_stats') IS NULL, to_regclass('public.party_activity_weeks') IS NULL"   # phải t|t
node pipeline/lib/tong-hop-nguoi.mjs --doi-chieu --thu-pha        # phải XANH, thoát 0 — chép đầu ra vào báo cáo, so mục 2
```

`--doi-chieu` không cần hai bảng 151: chỉ đọc `parties`, `party_roles`, `sale_offer_records`, `offer_project`, `registry_aliases`
trong `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY`, luôn ROLLBACK (ca `NG1-AC-9/chua-ap` của itest giữ điều này).

### 1b. Áp 151 (hai lần — lần hai phải sạch)

```bash
P < db/migrations/151_party_activity_stats.sql
P < db/migrations/151_party_activity_stats.sql
Q "SELECT count(*) FROM party_activity_stats"            # phải 0
Q "SELECT count(*) FROM party_activity_weeks"            # phải 0
```

### 1c. Lượt đầu `buocTongHopNguoi`

```bash
node pipeline/lib/tong-hop-nguoi.mjs --thu               # chạy trong giao dịch rồi ROLLBACK — số dòng phải bằng số người cuối của 1a
node pipeline/lib/tong-hop-nguoi.mjs                     # ghi; as_of = ngày VN hôm nay
```

Lệnh in một dòng `tong-hop-nguoi: <N> người cuối · <M> dòng tuần (as_of …, run thn-…)`. Dòng `CHUA-AP-151 …` thay cho dòng ấy
nghĩa là chưa ghi gì: DỪNG và báo. Lỗi giữa chừng thì cả giao dịch lùi, hai bảng giữ như trước lượt.

## 2. Số chạy thử

Đo `node pipeline/lib/tong-hop-nguoi.mjs --doi-chieu --thu-pha` trên DB máy thu, chỉ đọc (ROLLBACK), dưới khoá s4 của P1:
2026-12-06 03:39:03Z–03:39:23Z, mã nhánh `c3b143b1dd761d680b1aa78ac95162aa1388a8db` (gốc main `089f782d`), `as_of` 2026-12-06, sau
khi NG0 áp xong (COMMIT 03:38:22Z). Thoát 0: «XANH — 0 ô lệch; thu-pha đỏ đúng». Cùng khoá, trước đó: itest NG1 31/31 qua
(03:38:51Z–03:39:03Z, DB lượt `oneinvest_suite_ng1`).

| Ô | Số chạy thử (lượt lành) | Lượt phá (`--thu-pha`) |
|---|---|---|
| Người cuối (`parties` status ≠ merged) | 42.644 | 42.644 |
| Dòng câu 430 · dòng đếm độc lập | 42.644 · 42.644 | 42.644 · 42.644 |
| Dòng tuần câu 430 · dòng tuần đếm độc lập | 71.666 · 71.666 | 71.666 · 71.666 |
| Dòng thiếu hai phía | 0 | 0 |
| Ô lệch theo cột | 0 | `contact_level` 13.811 · `potential_score` 13.811 · `potential_evidence.lien_he` 13.811 · `potential_evidence.contact_level` 13.811 |
| Khoá vai sống nối tin | 185.167 / 185.167 (100,000 %) | 185.167 / 185.167 |
| Thời gian | 10,3 s | 9,4 s |

Nguồn × liên hệ × môi giới, lượt lành (số người; «môi giới» = người có ≥ 5 tin sống; ô — là nhóm không in):

| Nguồn | Liên hệ | Môi giới | Khác |
|---|---|---|---|
| S03 | xac_minh | 5 | 739 |
| S03 | suy_ra | 302 | 485 |
| S03 | khong | 56 | 278 |
| S05 | xac_minh | — | 21 |
| S05 | suy_ra | — | 16 |
| S06 | xac_minh | 5.500 | 8.310 |
| S06 | suy_ra | 5 | 7 |
| S06 | khong | 1.049 | 25.871 |

Lượt phá bỏ chuỗi gộp: 13.811 người tụt từ `xac_minh` về `suy_ra` (13.808 ở S06, 3 ở S03); số S06 khớp đúng số người NG0
vừa gộp (13.808), nên phép đo nhìn thấy chuỗi gộp. Nhật ký đầy đủ ở ghi chú chung của đợt, tệp `P1-ng1-t3-doi-chieu-20261206T0339Z.txt`.

Tham chiếu, KHÔNG phải số chạy thử: bảng phủ ca của `contract.md` đếm ngày 01/12, trước NG0 (người cuối S03 · S05 · S06 =
1.764 · 37 · 51.535; khoá vai nối tin 168.927 / 168.927 theo design doc). Sau NG0 số người cuối S06 giảm khoảng 13,7 nghìn.

Lúc áp, số dòng lượt đầu (mục 1c) phải bằng số người cuối đo ở 1a trong cùng buổi; lệch thì DỪNG và báo, không tự sửa cho khớp.

## 3. Sao lưu trước áp

Hai bảng chưa có trên DB máy thu, nên bản sao lưu lược đồ của hai tên phải **rỗng** (không có `CREATE TABLE`) — đó là trạng thái
lùi về. Lượt đầu chỉ ghi hai bảng mới, không sửa bảng nào khác.

```bash
mkdir -p ~/onehub-backups/db
F=~/onehub-backups/db/truoc-151-ng1-$(date -u +%Y%m%dT%H%M%SZ).sql
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost --schema-only \
  -t public.party_activity_stats -t public.party_activity_weeks oneinvest > "$F"
grep -c 'CREATE TABLE' "$F"                                       # phải 0 — rỗng là đúng
Q "SELECT count(*) FROM parties WHERE status <> 'merged'"         # ghi lại — đối chiếu với mục 1c
```

## 4. Cách lùi

**Cần lời Mạnh lúc lùi** (xoá bảng). Dữ liệu hai bảng là số tính lại được trọn từ `parties`, `party_roles`, `sale_offer_records`,
`offer_project`, `registry_aliases` — mất bảng không mất dữ liệu gốc.

```bash
Q "DROP TABLE IF EXISTS party_activity_stats, party_activity_weeks"
Q "SELECT to_regclass('public.party_activity_stats') IS NULL, to_regclass('public.party_activity_weeks') IS NULL"   # phải t|t
```

Rồi bỏ lời gọi trong job đêm bằng một PR: trong `pipeline/refresh-bait-gap.mjs` xoá `import { buocTongHopNguoi } …`, tham số
`tongHop = buocTongHopNguoi` của `main()` và khối `try { await tongHop(c) } catch …` sau `await dem(c)`. Trong lúc chờ PR đó, job đêm
thấy thiếu bảng thì chỉ in `CHUA-AP-151 …`, không ghi, thoát 0 (ca `NG1-AC-7/chua-ap`) — lùi không làm job đỏ.

Không bảng nào khác đọc hai bảng này ở hàng NG1 (NG2, NG3 chưa gộp), nên lùi không kéo theo màn nào.

## 5. Lệnh kiểm sau

```bash
node pipeline/lib/tong-hop-nguoi.mjs --doi-chieu --bang          # phải XANH, thoát 0: hai bảng đã ghi so đếm độc lập, 0 ô lệch
node pipeline/lib/tong-hop-nguoi.mjs --doi-chieu --thu-pha       # phải XANH như mục 1a (câu 430 lành, bản bỏ chuỗi gộp đỏ đúng)
Q "SELECT (SELECT count(*) FROM party_activity_stats) = (SELECT count(*) FROM parties WHERE status <> 'merged')"   # phải t
Q "SELECT count(DISTINCT as_of), count(DISTINCT run_id) FROM party_activity_stats"                               # phải 1|1
Q "SELECT contact_level, count(*) FROM party_activity_stats GROUP BY 1 ORDER BY 1"                               # so bảng in mục 2
```

`--bang` lấy mốc `as_of` từ cột của bảng (bảng mang hơn một mốc thì thoát 1, đòi `--as-of`). Sau lượt job đêm kế tiếp: log có dòng
`tong-hop-nguoi: <N> người cuối · …`, không có dòng `tong-hop-nguoi: <lỗi>`; chạy lại `--doi-chieu --bang` vẫn XANH.
