# Lời áp — ro-quang-cao-ngoai-so-tin (GT8)

Áp sau khi PR gộp, từ `main`. Hàng này không có migration và không có lượt ghi dữ liệu tay: thay đổi tới DB máy thu qua lượt
transform-zalo đêm kế tiếp (tin rổ hàng, quảng cáo không còn được sinh nên nghỉ `het_trong_luot` theo PL14, không xoá), rồi lên cloud
qua sync-cloud như mọi đêm.

## 1. Lệnh áp

Không chạy tay. Lượt đêm của launchd chạy `pipeline/transform-zalo.mjs` từ checkout chính (`~/dev/onehub-invest`, nhánh `main`), sau
đó `refresh-data-flow.mjs pipeline/sql/600_data_flow.sql` và `xep-hang-gia.mjs`. Điều kiện: checkout chính đã
`git pull --ff-only origin main` tới commit gộp của PR.

## 2. Số chạy thử

Lấy từ `evidence/chay-thu.md` (E4 `--ghi-evidence`, hai lượt nền `2fedfce9e` / nhánh trên bản chép DB máy thu, chỉ số đếm): tin S03 sống
trước → sau, tin rời tách theo nhãn `ro`, `quang-cao`, `tim`, bài thêm vào Yêu cầu. Số thật sau lượt đêm đặt cạnh số này; lệch quá 10% thì
dừng và báo, không tự sửa cho khớp.

## 3. Sao lưu trước

Trước lượt đêm đầu tiên sau gộp, trên máy thu:

```bash
pg_dump "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" -t sale_offer_records -Fc -f ~/backups/gt8-sale_offer_records-$(date +%Y%m%d).dump
```

## 4. Cách lùi

Lùi mã (`git revert <commit gộp>` qua PR, theo luật làn merge), rồi chạy lại transform S03 trên máy thu (lượt đêm kế, hay
`node pipeline/transform-zalo.mjs` từ `main` đã lùi). Tin rổ hàng, quảng cáo được sinh lại từ chính bài cũ nên tin nghỉ sống lại
(`retired_at` về NULL theo PL14). Bản dump ở bước 3 chỉ dùng khi lượt chạy lại không đưa tin về đủ.

## 5. Lệnh kiểm sau

Sau lượt đêm đầu tiên, đo bốn ô màn (chỉ đọc). Thước `do-ro-quang-cao-db.mjs` chỉ chạy trên DB thử nên không dùng ở bước này.

| Ô màn | Trước | Sau | Cách đọc |
|---|---|---|---|
| Tin S03 công khai (Bán, Cho thuê) | số «tin S03 sống» nền ở `chay-thu.md` | giảm đúng phần tin rời ở `chay-thu.md` (±10%) | `SELECT count(*) FROM sale_offers WHERE source = 'S03'` và đếm qua `VISIBLE` của `app/src/lib/offers-public.ts` |
| Tin S03 trong Căn giá tốt | — | 0 tin mà mọi bài nguồn là rổ hàng, quảng cáo | `offer_price_rank` nối `sale_offers` nguồn S03, nhãn bài theo `nhanBaiS03` |
| Tin S03 trong API listings | — | cùng số với ô đầu (API đọc view `sale_offers`) | đếm tin nguồn S03 trả về từ `/api/v1/listings` trên cloud sau sync |
| «Rổ hàng, quảng cáo» trên `/ops/data-flow` | không có nút | nút có số khác 0 theo ngày | mở `/ops/data-flow` (tài khoản ops), Sankey và «Chặng theo ngày» |
