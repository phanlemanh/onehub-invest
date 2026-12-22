# Áp GT6 đổi giá cùng căn lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Chữ ký Cổng Bằng chứng phủ đúng những gì dưới đây lên DB máy thu (`oneinvest` :5433): **migration 176**, không gì khác. Không bật công tắc
`gom-tin:doi-gia` (Out of scope của hợp đồng: hồ sơ riêng, sau khi GT5 bật), không ghi dữ liệu, không DDL cloud. Công tắc tắt thì lượt nạp S03
chạy như trước (AC-1), nên số tin và giá trên màn không đổi sau khi áp.

Điều kiện: PR đã gộp, checkout chính đã kéo `main`; áp từ `main`, dưới khoá `s4`, ngoài lượt nạp S03 (176 chờ khoá ngắn trên
`sale_offer_records` và `history_transactional`).

## 1. Sao lưu trước

```bash
cd ~/dev/onehub-invest && bash scripts/db-sao-luu.sh
```

Ghi số trước khi áp để so ở mục 5:

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At < _acceptance/doi-gia-cung-can/kiem-sau.sql
```

## 2. Lệnh áp

```bash
cd ~/dev/onehub-invest
P(){ docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -q -At; }
P < db/migrations/176_doi_gia_cung_can.sql
P < db/migrations/176_doi_gia_cung_can.sql   # lần hai phải sạch
```

176 tự dừng với `MOC-176` nếu view `sale_offers` không còn đúng một mệnh đề `FROM sale_offer_records`: dừng và báo, không sửa tay.

## 3. Số chạy thử

Đo ở lượt chấm 5, cây ea3e363eb, trên M5, bản chép DB máy thu có bài mới nhất 2026-12-20T16:56:30Z.

| Đo | Kết quả | Từ đâu |
|---|---|---|
| áp 176 trên bản chép | thoát 0 | E1, E5, E7, E8, E9 |
| lược đồ sau tệp lùi | bằng trước khi áp, 19.969 dòng | E9 |
| công tắc vắng hay tắt | tập tin, giá, lịch sử giá bằng lúc không có GT6 | E1 |

Tham khảo cho hồ sơ bật sau này, KHÔNG xảy ra khi áp (GT5 bật rồi GT6 bật, cùng bản chép): tin S03 đang sống 30.091 → 29.875; 155 tin gộp từ
371 tin; 140 tin có đổi giá, 201 dòng lịch sử mới; cặp tin chỉ khác giá 329 → 0.

## 4. Cách lùi

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < db/migrations/lui/176_doi_gia_cung_can.sql
```

Chạy trong một giao dịch. Khi công tắc chưa từng bật thì lùi rồi áp lại không để lại gì. Đã từng bật thì KHÔNG lùi rồi áp lại: lịch sử giá theo
bài sẽ ghi hai lần (mục đã khai ở `review-findings.md`); hồ sơ bật phải xử lý trước.

Hồ sơ bật còn phải sửa trước khi bật ba vấn đề trong hợp đồng của lượt chấm 5: bài nạp muộn để lại dòng lịch sử giá sai (AC-9); tắt công
tắc sau khi đã bật để lại ba cột tín hiệu cũ và một dòng đổi giá giả (AC-1); bài mới nhất chỉ ghi giá trên mét vuông thì tin giữ giá cũ (AC-4).
Diện tích và giá trên mét vuông của tin tính lại ngay khi GT5 bật, kể cả lúc GT6 tắt: hồ sơ bật GT5 phải đo phần đổi ấy.

## 5. Lệnh kiểm sau

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At < _acceptance/doi-gia-cung-can/kiem-sau.sql
```

Chờ: `cot_tin=3`, `cot_lich_su=1`, `chi_so=1`, `cot_view=3`, `cong_tac_doi_gia_bat=0`, `dong_lich_su_co_khoa_bai=0`; `tin_s03_song` và
`dong_lich_su_gia` bằng số ở mục 1 nếu không có lượt nạp xen giữa. Lượt nạp S03 kế tiếp phải thoát 0 và không in «đổi giá (GT6): BẬT».
Lệch thì dừng và báo, không tự sửa cho khớp.
