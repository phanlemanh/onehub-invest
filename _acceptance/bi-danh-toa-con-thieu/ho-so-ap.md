# Áp DA75 lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng của hồ sơ này kèm lời áp **lượt gắn toà theo luật mới** lên DB máy thu (`oneinvest` :5433). Luật mới gồm:

- Smart City vào phạm vi luật gắn;
- hệ dự án con: Masteri Waterfront → Ocean Park 1, Lumière Evergreen → Smart City;
- chặn đơn vị «m2», «m3» giống tên toà.

Ghi ở `field_assertions` của bốn `rule_id` PL20 (`ghep-toa-cot`, `ghep-toa-cot-chuan`, `ghep-toa-chu-model`, `ghep-toa-model`).
Không migration, không DDL, không lệnh ghi cloud nào trong lượt áp.

**Nơi áp.** Mọi lệnh dưới chạy ở cây và DB này. Diễn tập đọc hai dòng này để nhận ra rồi thay chúng bằng cây và DB của lượt
(`ho-so-ap.mjs`, hàm `noiAp`); thiếu dòng thì diễn tập dừng:

- Cây: `~/dev/onehub-invest`
- DB máy thu: `postgres://oneinvest:oneinvest@localhost:5433/oneinvest`

Vì sao hai dòng này nằm ở hồ sơ, không ở mã (ghi cho người chấm vòng 3): bộ soát DT-AC-7 (`scripts/db-thu.test.mjs`, «không tệp nào
trong đồ thị import của test tự trỏ DB chung») bắt hằng chuỗi DB máy thu từng viết cứng ở `ho-so-ap.mjs`. Hằng ấy không dùng để
nối DB, chỉ để nhận ra rồi thay chuỗi trong lệnh hồ sơ. GS 04/12 chọn: hồ sơ là nguồn duy nhất của chuỗi, mã đọc nó qua `noiAp`;
không ghép chuỗi cho lọt khuôn bộ soát, không thêm ngoại lệ vào bộ soát. Ý của DT-AC-7 vẫn giữ: `ho-so-ap.mjs` không mở kết nối
DB (test BDT-8b soát mã nguồn), lệnh còn sót chuỗi máy thu sau khi thay thì bị từ chối, thiếu dòng khai thì ném, không có giá trị
mặc định.

**Cloud (Mạnh đọc trước khi ký).** Kết quả gắn toà đi theo `offer_registry_link` lên cloud ở lượt đồng bộ kế tiếp, vì bảng này nằm
trong danh sách đồng bộ có sẵn. Bảng đã có trên cloud: nhật ký `cloud-sync` trước 02:23 ngày 04/12 (giờ VN) ghi 25.776 dòng. Số tin
mới gắn toà lên cloud: khoảng 320. Dòng này cần lời riêng của Mạnh; chưa có lời thì không gộp. Phía cloud không có bước lùi riêng:
lùi ở máy thu xong, lượt đồng bộ kế nạp lại trọn bảng.

**Công cụ.** `sao-luu-lui.mjs` thuộc PR riêng (`sao-luu-lui-gan-toa`, phanlemanh/onehub-invest#669), gộp TRƯỚC PR này. Nhờ vậy main
có nó cả trước khi gộp lẫn sau khi hoàn lại DA75. Diễn tập lấy lệnh từ chính tệp này và chạy ở ba cây tương ứng.

**Điều kiện.** PR DA75 đã gộp và checkout chính `~/dev/onehub-invest` đã kéo `main`. Từ lúc đó, bước gắn (`buocGhepToa`) tự chạy
cuối lượt nạp S03 kế tiếp (mỗi 15 phút, 07:00–22:00 giờ VN), nên **gộp chính là áp**. Sao lưu ở mục 3 phải chạy TRƯỚC khi gộp.

## 1. Lệnh áp

Mọi lệnh chạy ở `~/dev/onehub-invest`. Gộp PR, kéo `main`, rồi hoặc chờ lượt nạp S03 kế, hoặc chạy tay ngoài giờ nạp:

```bash
cd ~/dev/onehub-invest/pipeline && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node --input-type=module -e "import pg from 'pg'; import { buocGhepToa } from './lib/ghep-tin-danh-muc-ghi.mjs'; const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect(); await buocGhepToa(c); await c.end();"
```

Lệnh in một dòng `ghep-toa: <gắn>/<tổng> tin gắn · … · chèn N · rút M`. Lượt khác đang ghi thì in `JOB WARN [ghep-toa] lượt khác đang
ghi`; khi đó chạy lại sau.

## 2. Số chạy thử

Chạy khô trên DB máy thu 30/11 bằng `node pipeline/scripts/bi-danh-toa/do-that.mjs --chi-doc`, phiên chỉ đọc:

| Ô | Trước | Sau |
|---|---:|---:|
| Smart City gắn toà | 0 | 133 |
| Ocean Park 1 gắn toà | 1.483 | 1.671 |
| Grand Park gắn toà · gắn vùng | 2.018 · 1.385 | 2.018 · 1.385 |
| Tin OP1 ghi H2 gắn toà H2 | 0 | 79 |
| Tin đổi toà · rời toà · rời vùng | — | 0 · 2 · 0 |
| Tin mới gắn toà | — | 323 |

Chạy lại 03/12 trên bản chép DB máy thu ở M5 (`oneinvest_may_thu`, chụp 02/12 khoảng 12:10Z; mã 80fe4081c), đạt mọi ngưỡng:

| Ô | Trước | Sau |
|---|---:|---:|
| Smart City gắn toà | 0 | 137 |
| Ocean Park 1 gắn toà | 1.560 | 1.757 |
| Grand Park gắn toà · gắn vùng | 2.138 · 1.439 | 2.138 · 1.439 |
| Tin OP1 ghi H2 gắn toà H2 (trên tổng tin ghi H2) | 0 | 83/105 |
| Tin đổi toà · rời toà · rời vùng | — | 0 · 2 · 0 |
| Tin mới gắn toà | — | 336 |

Chạy lại 04/12 trên bản chép DB máy thu mới ở M5 (`oneinvest_may_thu`, chụp 04/12 12:35Z, sau GT8; M5.PB23 bước 0 vòng chấm 3,
14:38–14:39Z, mã b4269639c, chỉ đọc, ĐẠT). Số «sau» của lượt này:

| Ô | Sau |
|---|---:|
| Smart City gắn toà (trên tổng tin) | 122/363 = 33,6% |
| Ocean Park 1 gắn toà | 1.842 |
| Grand Park gắn toà | 2.137 |
| Tin OP1 ghi H2 gắn toà H2 | 91 |
| Tin đổi toà · rời toà · rời vùng | 0 · 2 · 0 |
| Tin mới gắn toà | 337 |

Số máy đọc của lượt chạy thử 04/12 trên (diễn tập so từng số với số vừa đo, lệch quá 2% thì đỏ; đo lại trên bản chép mới thì thay cả
khối). Khối trước đó là số của bản chép 02/12 12:10Z (bảng thứ hai ở trên):

```json
{"vinhomes-ocean-park-1.toa": 1842, "vinhomes-grand-park.toa": 2137, "vinhomes-smart-city.toa": 122, "vinhomes-smart-city.tin": 363, "h2.gan": 91, "doi_toa": 0, "roi_toa": 2, "roi_vung": 0, "moi_toa": 337}
```

**Đo trên DB máy thu 03/12, sau GT8, chỉ đọc (đo theo ngưỡng cũ: chưa đạt).** Smart City 0 → 119 trên 352 tin (lúc ấy cần ≥ 130; bản chép 02/12 là 137 trên
502). OP1 1.548 → 1.746, GP 2.103 → 2.107, đổi toà 0, rời toà 3 (chạm trần 3), rời vùng 0, mới gắn toà 324. Mạnh 03/12 đổi ngưỡng sang ≥ 27% số tin: 119/352 = 33,8%, đạt.

Vì sao Smart City còn 352 tin: dựng lại tập lúc 02/12 12:10Z trên DB máy thu ra đúng 502 tin. 150 tin rời nhóm, cả 150 nghỉ ở lượt
nạp 02/12 17:10Z và mọi bài của tin mang nhãn GT8: rổ hàng 147, quảng cáo 2, bài tìm 1; không rõ 0; tin mới vào 0.
Gốc ngưỡng: 130 = khoảng 2% dưới 133 của lượt chạy khô 30/11 trên 478 tin (130/478 = 27,2%); 70/77 đặt dưới 74/77 của cùng lượt.

Ô H2 đổi mẫu số theo thời điểm đo. Hai số đứng cạnh nhau, Mạnh 03/12 chốt AC-6 đọc là số đếm, ít nhất 70 tin:

| Lúc đo | Gắn H2 / tin ghi H2 | Tỉ lệ | Không gắn |
|---|---:|---:|---|
| Bản chép M5 02/12 12:10Z, trước khi luật GT8 (bỏ tin quảng cáo) chạy ở máy thu | 83/105 | 79% | 22, lý do chưa tách trên bản chép ấy |
| DB máy thu 03/12, sau GT8, chỉ đọc | 81/92 | 88% | 11, cả 11 là `chu-nhieu-toa` (bài nêu H2 cùng toà khác) |

Lượt nạp 02/12 17:10Z cho nghỉ 17 tin S03 căn hộ có chữ H2; 15 trong đó nêu từ hai toà H/M trở lên (đếm mọi dự án).

Số dòng chèn và rút của lượt áp: lấy từ diễn tập trên bản chép (`ap-may-thu/dien-tap.sh`), ghi ở bảng dưới khi chạy dưới khoá s4.

| Diễn tập | Chèn | Rút | Lệch tập sau lùi |
|---|---:|---:|---:|
| 03/12, M5, mã 80fe4081c (áp và lùi đạt; lệnh đỏ ở bước cấy dòng thử sau đó) | 5.096 | 2 | 0 |
| 03/12, M5, mã 3ea5861db (ĐẠT trọn lệnh, 88 giây; GS chuyển, bản in chỉ ở M5; bản chép chụp 02/12 12:10Z, trước GT8) | 5.096 | 2 | 0 |

## 3. Sao lưu trước

Chạy TRƯỚC khi gộp, sát lúc gộp, chỉ đọc. Bản sao lưu là tập dòng sống của bốn `rule_id`, ghi kèm tên DB:

```bash
cd ~/dev/onehub-invest && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --sao-luu ~/onehub-backups/truoc-da75.json
```

Ngày 03/12 lúc diễn tập: 69.577 dòng (`ghep-toa-cot` 66.319 · `ghep-toa-cot-chuan` 1.808 · `ghep-toa-chu-model` 1.450 ·
`ghep-toa-model` 0). Ngày 30/11 lúc chạy thử: 65.054 dòng (`ghep-toa-cot` 61.944 · `ghep-toa-cot-chuan` 1.742 · `ghep-toa-chu-model` 1.368 ·
`ghep-toa-model` 0).

## 4. Cách lùi

1. Hoàn lại PR DA75 trên GitHub (gộp PR revert), rồi kéo `main` ở checkout chính. Lượt nạp S03 kế chạy luật cũ và tự rút các dòng do
   luật mới ghi. Kiểm mã đã hoàn lại:

   ```bash
   cd ~/dev/onehub-invest && if grep -rq DU_AN_GAN pipeline/lib; then echo "mã chưa hoàn lại"; false; else echo "mã đã hoàn lại"; fi
   ```

2. Cần về ngay, không chờ lượt nạp: ghi lại đúng tập trong bản sao lưu. Lệnh từ chối tệp của DB khác (thoát 4) và in số lệch sau
   lùi; lệch khác 0 thì thoát 1:

   ```bash
   cd ~/dev/onehub-invest && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --lui ~/onehub-backups/truoc-da75.json
   ```

   Chỉ chạy bước 2 sau khi bước 1 in «mã đã hoàn lại», không thì lượt nạp kế áp lại luật mới.

   `--lui` trả về đúng tập trong bản sao lưu, nên dòng do lượt gắn khác ghi SAU lúc sao lưu cũng bị rút. Vì vậy sao lưu phải làm sát
   lúc áp, và sau khi lùi phải chạy lại lượt gắn (lệnh mục 1) để ghi lại các dòng ấy theo luật cũ.

## 5. Lệnh kiểm sau

Sau lượt nạp S03 đầu tiên kể từ khi gộp:

```bash
cd ~/dev/onehub-invest && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node pipeline/scripts/bi-danh-toa/do-that.mjs --chi-doc
```

Sau khi áp, `offer_building` đã mang luật mới nên «trước» bằng «sau». Đọc dòng «toà … → …» của từng dự án cạnh bảng mục 2: Smart
City ≥ 27% (bản chép 04/12: 122/363 = 33,6%), OP1 ≈ 1.842, H2 ≈ 91 (AC-6: ít nhất 70), rời toà 2, mới gắn 337 — số của lượt chạy thử
04/12 ở mục 2; lúc áp số thật đã trôi theo các lượt nạp sau bản chép. Lệch quá 2% thì dừng và báo, không tự sửa cho khớp.
