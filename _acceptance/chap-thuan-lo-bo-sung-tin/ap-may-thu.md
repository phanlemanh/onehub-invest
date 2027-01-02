# Tờ áp máy thu — NB5 duyệt bổ sung tin theo lô (nháp ở Cổng Phạm vi)

Chạy SAU khi PR gộp, từ checkout chính ở `main`, đúng thứ tự, khi giữ khoá `s4`. Chữ ký Cổng Bằng chứng phủ đúng những gì ghi ở đây. Lệch số thì dừng và báo.
Không chạm cloud. Lô đầu tiên do người bấm trên Ops, không nằm trong tờ này.

| Bước | Việc | Ước giữ khoá |
|---|---|---|
| 1 | Sao lưu bốn bảng | dưới 1 phút (chạy thử 8 giây) |
| 2 | Migration 195 rồi 198 | dưới 1 phút |
| 3 | Một lượt đọc hai lần | khoảng 30–40 phút |
| 4 | Nạp kết quả, đếm lô | dưới 1 phút (ước, chưa đo trên kết quả đọc thật) |
| 5 | NB9 đóng thẻ trùng, chạy thật | dưới 1 phút (lượt `--thu` dưới 1 giây) |

NB9 đứng cuối vì nó đóng 47 dòng phòng ngủ trùng giá trị đang có, là nguồn sinh thẻ cài cho lô phòng ngủ.

## Căn cứ của bước 3

Lượt thử 22/11 đọc 30 thẻ: 60 lời gọi, 3,2 phút, 0,0312 USD, 3 lời gọi lỗi. Lời gọi chạy lần lượt, không song song. Đếm lại 02/01 bằng `--dem` trên bản chép DB
máy thu: 278 thẻ, 288 đề xuất của hai ô số, 556 lời gọi: khoảng 30 phút, tối đa 0,54 USD, chưa kể 36 bài đo «không nêu» của lượt soát 24/11 (thêm tới 72 lời gọi, 4 phút, 0,04 USD). Đếm lại lần nữa ngay trước khi xin khung.

## Bước 1 — Sao lưu trước

`pg_dump` bốn bảng `review_queue`, `enrichment_proposals`, `field_assertions`, `ops_audit` vào `~/.oneinvest/sao-luu/`:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -Fc -t review_queue -t enrichment_proposals -t field_assertions -t ops_audit > ~/.oneinvest/sao-luu/nb5-$(date +%Y%m%dT%H%M).dump
```

Số chạy thử trên bản chép (02/01): 144 MB, 8 giây. Kiểm sau: `pg_restore -l` liệt đủ bốn bảng.

## Bước 2 — Migration 195 rồi 198

```bash
{ echo 'BEGIN;'; sed -E '/^(BEGIN|COMMIT);$/d' db/migrations/195_lo_bo_sung_tin.sql db/migrations/198_rut_lo_du_can_va_tin_chung.sql; echo 'COMMIT;'; } \
  | docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -q
```

Hai tệp áp trong một giao dịch, nên không lúc nào máy thu chỉ có hàm rút lô cũ của 195. Tệp 198 chỉ thay thân hàm ấy, không thêm bảng hay cột. Số chạy thử trên bản chép (02/01): áp hai lần, mỗi lần dưới 1 giây, ba bảng rỗng, năm hàm; lùi chạy sạch · Lùi: `db/migrations/lui/lui-195.sql` (lùi cả hai tệp: bỏ ba bảng, năm hàm; đề xuất và thẻ không mất; rút hết lô đã chấp thuận trước khi lùi) · Kiểm sau:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT (SELECT count(*) FROM enrichment_shadow_reads) + (SELECT count(*) FROM enrichment_batches) + (SELECT count(*) FROM enrichment_batch_rows), (SELECT count(*) FROM pg_proc WHERE proname LIKE 'enrichment_batch_%' OR proname IN ('approve_enrichment_batch', 'withdraw_enrichment_batch')), (SELECT count(*) FROM pg_proc WHERE proname = 'withdraw_enrichment_batch' AND prosrc LIKE '%tin-chung-con-giu%')"
bash _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh AC-8
```

Dòng đầu phải ra `0|5|1`. Dòng sau chạy các ca rút lô, gồm năm ca của bản soát 02/01, trên một cụm dùng một lần, không chạm DB máy thu.

## Bước 3 — Một lượt đọc hai lần

```bash
cd agent && npx tsx scripts/cham-bong-bo-sung-tin.ts chay --che-do ap --chi-o bathrooms,bedrooms --kem-khong-neu bathrooms --tran 1
```

Hai cờ `--chi-o`, `--kem-khong-neu` và cờ đếm `--dem` là mã mới của hàng này. Trần của lượt 1 USD, nằm trong trần chung 20 USD mỗi ngày; chạm trần thì dừng, chạy lại chỉ gọi phần còn
thiếu. Model: Haiku và DeepSeek V4.1 Flash. Lượt chỉ ghi sổ `ai_calls` và tệp trong `state/cham-bong-bo-sung-tin/`; không sửa tin, đề xuất hay thẻ, nên không cần lùi.

Kiểm sau: số lời gọi trong tệp bằng số dòng `ai_calls` của mã lượt; số bài «không nêu» mà hai lần đọc cùng ra một số: ghi ở `so-do-khong-neu.json` của lượt.
Đọc đủ từ 30 bài và sai không quá 1 trên 12 (3 trên 36) thì lô số WC mở.
Quá thì lô số WC để đóng và báo Mạnh. Mở lô số WC cần một PR nhỏ đưa tệp số đo vào kho.

## Bước 4 — Nạp kết quả

```bash
node pipeline/scripts/nap-cham-bong.mjs --thu
node pipeline/scripts/nap-cham-bong.mjs --that
```

Số chạy thử: chưa có được, vì cần kết quả đọc thật của bước 3; `--thu` in số trước khi ghi · Lùi: xoá dòng của mã lượt trong `enrichment_shadow_reads` · Kiểm sau: mở Hàng duyệt, tab Theo lô; tổng trong lô cộng ngoài lô bằng số đề xuất đang chờ.

## Bước 5 — NB9 đóng thẻ trùng

```bash
node pipeline/scripts/dong-the-bo-sung-tin.mjs --thu
node pipeline/scripts/dong-the-bo-sung-tin.mjs --that
```

Hồ sơ gốc: `_acceptance/dong-the-bo-sung-tin-theo-luat/` (đã ký 27/11, lượt thật bị giữ tới khi có điều kiện của NB12). Số chạy thử trên bản chép (02/01): 886 thẻ chờ; đóng 243 thẻ, 258 đề xuất ra
`skipped`; 114 thẻ không còn đề xuất để nguyên; còn chờ 643. 145 thẻ chờ còn đối chiếu chưa xét, không thẻ nào trong số ấy bị đóng.
Lùi: `--lui <tệp>` với tệp lùi lượt thật in ra. Kiểm sau: số thẻ chờ bằng số `--thu` in trước đó.
