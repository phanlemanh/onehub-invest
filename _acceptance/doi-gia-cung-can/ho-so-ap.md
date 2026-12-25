# Hồ sơ áp GT6 đổi giá cùng căn: gộp xong KHÔNG áp gì

Giám sát phán ngày 2026-12-23: hoãn áp migration 176 tới hàng bật công tắc. Chữ ký Cổng Bằng chứng GT6 **không phủ** việc áp 176.

- Sau khi PR gộp: không chạy lệnh nào trên DB máy thu. Không áp 176, không bật `gom-tin:doi-gia`, không ghi dữ liệu, không DDL cloud.
- 176 áp cùng hàng bật, sau khi ba lỗi ở mục 6 đã sửa và có bằng chứng, theo chữ ký riêng của hàng đó.
- Lý do: thiếu 176 thì mã tự bỏ qua GT6 dù ai ghi dòng công tắc, nên hoãn áp là rào thật. Công tắc đang tắt nên hoãn không mất gì: ngoài
  `transform-zalo`, không mã chạy nào đọc bốn cột của 176.

Số tin và giá trên màn không đổi sau khi gộp. Mục 1 tới 5 dưới đây để dành cho hàng bật dùng lại; số chạy thử phải đo lại trên mã của hàng ấy.

Điều kiện khi áp: checkout chính đã kéo `main`; áp từ `main`, dưới khoá `s4`, ngoài lượt nạp S03 (176 chờ khoá ngắn trên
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

## 5. Lệnh kiểm sau

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At < _acceptance/doi-gia-cung-can/kiem-sau.sql
```

Chờ: `cot_tin=3`, `cot_lich_su=1`, `chi_so=1`, `cot_view=3`, `cong_tac_doi_gia_bat=0`, `dong_lich_su_co_khoa_bai=0`; `tin_s03_song` và
`dong_lich_su_gia` bằng số ở mục 1 nếu không có lượt nạp xen giữa. Lượt nạp S03 kế tiếp phải thoát 0 và không in «đổi giá (GT6): BẬT».
Lệch thì dừng và báo, không tự sửa cho khớp.

## 6. Chưa được bật `gom-tin:doi-gia`

Không ai được bật công tắc này trên máy thu tới khi hàng bật có bằng chứng đã sửa cả ba lỗi của lượt chấm 5. Khi công tắc bật, ba tiêu chí
này chưa đạt trọn:

| Lỗi | Tiêu chí | Hàng bật phải chứng |
|---|---|---|
| Bài nạp muộn chen giữa để lại dòng lịch sử giá sai hay dư | AC-9 | dòng `price_change` có khoá bài bằng đúng chuỗi dựng lại từ bài, kể cả sau bài muộn |
| Tắt sau khi đã bật để lại ba cột tín hiệu cũ và một dòng đổi giá giả | AC-1 | bật rồi tắt cho cùng tin, giá, tín hiệu, lịch sử như chưa từng bật |
| Bài mới nhất chỉ ghi giá trên mét vuông thì tin giữ giá cũ | AC-4 | giá mới không mất: hoặc thành giá hiện hành, hoặc bài đứng thành tin riêng |

Ai bật được: bất kỳ ai ghi được vào DB máy thu. Công tắc là một dòng `ops_audit` (`action = 'gom-tin:doi-gia'`, `detail.bat = true`, dòng
mới nhất thắng); không có lệnh hay màn nào kiểm điều kiện trước khi ghi.

Cái gì chặn, đọc từ mã (`pipeline/transform-zalo.mjs`, `pipeline/lib/lich-su-gia.mjs`):

1. `gom-tin:hai-tang` (GT5) chưa bật thì dòng này không có tác dụng. Đọc `ops_audit` máy thu ngày 2026-12-23 (giờ VN): 0 dòng của cả hai công tắc.
2. Migration 176 chưa áp thì lượt nạp in «chưa áp 176 — bỏ đổi giá (GT6) ở lượt này» và chạy như tắt.

Chốt 2 giữ được vì 176 hoãn áp. Áp 176 xong thì chốt 2 mất, chỉ còn chốt 1: khi đó bật GT5 mà đã có sẵn dòng `gom-tin:doi-gia` bật thì GT6 chạy ngay: hồ sơ bật GT5 phải
kiểm số dòng ấy bằng 0 trước khi bật.

Diện tích và giá trên mét vuông của tin tính lại ngay khi GT5 bật, kể cả lúc GT6 tắt. Gộp PR không đổi số nào vì GT5 đang tắt; hồ
sơ bật GT5 phải đo phần đổi ấy.
