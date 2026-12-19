# Lời áp — va-nhap-ghep-luu-dang-tra-loi

Lượt ghi dữ liệu lên DB máy thu (`oneinvest`, container `one-invest-db`), đi cùng chữ ký Cổng Bằng chứng. Áp SAU khi PR gộp,
từ checkout chính ở `main` (`~/dev/onehub-invest`), dưới khoá `s4` ngắn của đợt (báo GS một dòng trước khi xin).

Ghi gì: `eval_label_items.draft` của các thẻ lát `hai-khu-ghep` đang trống, không trùng, không có nhãn người; và một dòng
`ai_calls` (`viec = 'label-nhap-ghep'`) cho mỗi lời gọi model. Không ghi `eval_labels`, không đổi thẻ đã có nháp hay có nhãn người.

## 1. Sao lưu trước

```bash
mkdir -p ~/onehub-backups/db
TS=$(date -u +%Y%m%dT%H%M%SZ)
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d oneinvest -c \
  "\copy (SELECT item_id, draft IS NULL AS trong, draft FROM eval_label_items WHERE lat = 'hai-khu-ghep' ORDER BY item_id) TO STDOUT WITH CSV HEADER" \
  > ~/onehub-backups/db/truoc-va-nhap-ghep-$TS.csv
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d oneinvest -At -c \
  "SELECT coalesce(max(id),0) FROM ai_calls" > ~/onehub-backups/db/truoc-va-nhap-ghep-$TS.ai-calls-max-id
```

Kiểm tệp: 375 dòng dữ liệu (+1 dòng đầu), 143 dòng `trong = t` (117 thẻ gắn được + 26 thẻ trùng, số đo 01/12; thẻ trùng không được
gọi nên không đổi).

## 2. Số chạy thử (lượt `--thu` của S3, chỉ đọc)

Lấy từ `evidence/chan-doan.md`, cột «Sau (trần 8000)», lệnh đã vá sha 9602a33a2, 01/12: **117 lời gọi, 117 dạng `object`, 0 lỗi**
(trước, trần 600: 34 object, 82 cắt ở max_tokens, 1 không ngoặc). Kỳ vọng lượt áp: «gọi 117 · ghi 117» (model không tất định —
lệch vài thẻ là bình thường; ghi dưới 108 thì ô màn dưới 340/349: dừng và báo).

## 3. Lệnh áp

```bash
cd ~/dev/onehub-invest && git log -1 --format=%H   # phải là main có commit gộp của hàng
cd pipeline && node --env-file=../.env label-nhap-ghep.mjs --lat hai-khu-ghep \
  --ghi-dang ~/onehub-backups/db/dang-va-nhap-ghep-$TS.jsonl
```

Lệnh in «gọi N · ghi M» và dòng «dạng trả lời: …». Chi phí ước: khoảng 0,08 USD (Haiku 5.5; lượt thử 362.946 token vào, 85.282 ra).

## 4. Lệnh kiểm sau

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d oneinvest -At -c "
SELECT 'co_nhap', count(*) FILTER (WHERE draft IS NOT NULL AND (ghep->>'trung_voi') IS NULL),
       'tong_gan_duoc', count(*) FILTER (WHERE (ghep->>'trung_voi') IS NULL)
  FROM eval_label_items WHERE lat = 'hai-khu-ghep';
SELECT 'ai_calls', count(*), count(*) FILTER (WHERE ok), count(*) FILTER (WHERE NOT ok)
  FROM ai_calls WHERE viec = 'label-nhap-ghep' AND id > $(cat ~/onehub-backups/db/truoc-va-nhap-ghep-$TS.ai-calls-max-id);"
```

Ô màn `/ops/labels` lát hai-khu-ghep (thẻ gắn được, không tính 26 thẻ trùng): có nháp **232/349 → ≥ 340/349**. Số `ai_calls`
mới = số «gọi» lệnh in. Báo số thật cạnh số chạy thử; lệch thì dừng và báo, không tự sửa cho khớp.

## 5. Cách lùi

Đặt lại `draft = NULL` đúng các thẻ trống trước áp (theo tệp sao lưu), trừ thẻ đã có nhãn người lúc lùi:

```bash
grep -E '^[0-9]+,t,' ~/onehub-backups/db/truoc-va-nhap-ghep-$TS.csv | cut -d, -f1 | paste -sd, - > /tmp/va-nhap-ghep-ids
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d oneinvest -c "
UPDATE eval_label_items SET draft = NULL
 WHERE lat = 'hai-khu-ghep' AND item_id IN ($(cat /tmp/va-nhap-ghep-ids))
   AND NOT EXISTS (SELECT 1 FROM eval_labels l WHERE l.item_id = eval_label_items.item_id);"
```

Dòng `ai_calls` là sổ chi phí đã xảy ra — không xoá khi lùi.
