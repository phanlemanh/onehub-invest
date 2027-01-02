# Tờ áp máy thu — NB5 duyệt bổ sung tin theo lô (nháp ở Cổng Phạm vi)

Chạy SAU khi PR gộp, từ checkout chính ở `main`, đúng thứ tự, khi giữ khoá `s4`. Chữ ký Cổng Bằng chứng phủ đúng những gì ghi ở đây. Lệch số thì dừng và báo.
Ô `___` điền ở vòng chấm, trước khi xin ký. Không chạm cloud. Lô đầu tiên do người bấm trên Ops, không nằm trong tờ này.

| Bước | Việc | Ước giữ khoá |
|---|---|---|
| 1 | Sao lưu bốn bảng | ___ |
| 2 | Migration 195 | dưới 1 phút |
| 3 | Một lượt đọc hai lần | khoảng 30–40 phút |
| 4 | Nạp kết quả, đếm lô | ___ |
| 5 | NB9 đóng thẻ trùng, chạy thật | ___ |

NB9 đứng cuối vì nó đóng 47 dòng phòng ngủ trùng giá trị đang có, là nguồn sinh thẻ cài cho lô phòng ngủ.

## Căn cứ của bước 3

Lượt thử 22/11 đọc 30 thẻ: 60 lời gọi, 3,2 phút, 0,0312 USD, 3 lời gọi lỗi. Lời gọi chạy lần lượt, không song song. Thẻ có ô số: 237–304 (24/11, tuỳ hai ô nằm chung thẻ hay
không), cộng 36 bài đo, thành 546–680 lời gọi: 29–36 phút, 0,28–0,35 USD. Đọc hết 817 thẻ còn đề xuất (24/11) thì khoảng 90 phút và 0,9 USD. Số thẻ hôm nay chưa
đếm; đếm lại bằng `--dem` trước khi xin khung.

## Bước 1 — Sao lưu trước

`pg_dump` bốn bảng `review_queue`, `enrichment_proposals`, `field_assertions`, `ops_audit` vào `~/.oneinvest/sao-luu/`. Lệnh và cỡ: ___

## Bước 2 — Migration 195

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/195_lo_bo_sung_tin.sql
```

Số chạy thử: ___ · Lùi: `db/migrations/lui/lui-195.sql` (bỏ ba bảng, năm hàm; đề xuất và thẻ không mất; rút hết lô đã chấp thuận trước khi lùi) · Kiểm sau: ba bảng rỗng, năm hàm có mặt.

## Bước 3 — Một lượt đọc hai lần

```bash
cd agent && npx tsx scripts/cham-bong-bo-sung-tin.ts chay --che-do ap --chi-o bathrooms,bedrooms --kem-khong-neu bathrooms --tran 1
```

Hai cờ `--chi-o`, `--kem-khong-neu` và cờ đếm `--dem` là mã mới của hàng này. Trần của lượt 1 USD, nằm trong trần chung 20 USD mỗi ngày; chạm trần thì dừng, chạy lại chỉ gọi phần còn
thiếu. Model: Haiku và DeepSeek V4.1 Flash. Lượt chỉ ghi sổ `ai_calls` và tệp trong `state/cham-bong-bo-sung-tin/`; không sửa tin, đề xuất hay thẻ, nên không cần lùi.

Kiểm sau: số lời gọi trong tệp bằng số dòng `ai_calls` của mã lượt; số bài «không nêu» mà hai lần đọc cùng ra một số: ___ trên 36. Không quá 1 trên 12 (3 trên 36) thì lô số WC mở.
Quá thì lô số WC để đóng và báo Mạnh. Mở lô số WC cần một PR nhỏ đưa tệp số đo vào kho.

## Bước 4 — Nạp kết quả

```bash
node pipeline/scripts/nap-cham-bong.mjs --thu
node pipeline/scripts/nap-cham-bong.mjs --that
```

Số chạy thử: ___ · Lùi: xoá dòng của mã lượt trong `enrichment_shadow_reads` · Kiểm sau: mở Hàng duyệt, tab Theo lô; tổng trong lô cộng ngoài lô bằng số đề xuất đang chờ.

## Bước 5 — NB9 đóng thẻ trùng

```bash
node pipeline/scripts/dong-the-bo-sung-tin.mjs --thu
node pipeline/scripts/dong-the-bo-sung-tin.mjs --that
```

Hồ sơ gốc: `_acceptance/dong-the-bo-sung-tin-theo-luat/` (đã ký 27/11, lượt thật bị giữ tới khi có điều kiện của NB12). Số chạy thử: ___; giữ lại vì đối chiếu: ___ (9 ngày 27/11).
Lùi: `--lui <tệp>` với tệp lùi lượt thật in ra. Kiểm sau: số thẻ chờ bằng số `--thu` in trước đó.
