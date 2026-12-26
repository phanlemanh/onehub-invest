# Giá S01 khi lượt thu không có giá — số đo 21/12/2026

Hàng BT26 «giữ giá S01 khi thu trống» (`giu-gia-s01-khi-thu-trong`), đang ở khối chân trời của `docs/plan/lo-trinh.json`.
Nguồn số: bản chép DB máy thu trên M5 (chép 2026-12-20T19:14:47Z), phiên chỉ đọc. Giá bóc lại từ `stg_abnb_listings` bằng đúng
hàm `extractListing` của `pipeline/transform-airbnb.mjs`. Danh sách căn đã thu lấy từ sổ trạng thái của bộ thu.

## Câu hỏi

`transform-airbnb.mjs` ghi đè `price_listed` bằng giá của bản thu mới nhất, kể cả khi trống. Lượt 13/12 và 20/12 có lịch mà không
có giá. Đã có căn nào mất giá chưa, và lượt tuần kế tiếp có làm mất giá không?

## Kết quả

**Chưa căn nào mất giá.** Không căn nào có giá ở bản thu trước mà trống ở bản thu cuối. 91 căn trống giá của hai lượt ấy (84 và 7) đều là
căn thu lần đầu, nên không có gì để lấy lại. Tổng số căn sống trống giá là 210 (Hà Nội 186, TP.HCM 24).

**Lượt tuần gần như không chạm căn có giá.** Bộ thu tuần bỏ qua căn đã có trong sổ (813 căn Hà Nội); chưa lượt tuần nào thu lại căn cũ.
Lượt duy nhất thu lại là 08/12, theo tệp ID: 100/100 căn, không căn nào mất giá. 100 căn ấy không nằm trong sổ của lượt tuần, nên về
nguyên tắc có thể bị thu lại; 62 căn trong đó có giá. Hai lượt 13/12 và 20/12 không chạm căn nào.

**Đường mất giá thật** là một lượt theo tệp ID mới, hoặc mất sổ đã thu, đúng lúc trang không trả giá.

## Trang thu tuần mất dần ô giá

Số căn có ô `structuredDisplayPrice` trong bản thô:

| Lượt | 08/11 | 15/11 | 22/11 | 29/11 | 06/12 | 13/12 | 20/12 |
|---|---|---|---|---|---|---|---|
| Tuần | 75/75 | 25/50 | 7/32 | 54/54 | 3/28 | 0/101 | 0/7 |
| Theo tệp ID (căn còn sống) | — | — | — | 70/70 | — | 08/12: 70/70 | — |

Ô không có trong bản thô nên bước biến đổi không bóc được. Nguyên nhân chưa rõ, thuộc làn thu. Bộ thu tuần cũng không quay lại căn cũ,
nên giá đang hiện có thể cũ từ 17/10.

## Hướng làm khi mở BT26

1. **Lấy giá từ bản thu gần nhất có giá** trong `stg_abnb_listings`, không dùng `COALESCE` với giá đang có trong bản ghi. Dựng lại từ đầu ra
   cùng kết quả, và biết giá thuộc lần thu nào.
2. **Không lấp đêm mới bằng giá giữ lại.** Đêm chỉ nhận giá của chính bản thu mới nhất; còn lại để trống, có giá mới thì lấp. Chỗ dính
   thật: 32 căn có giá mà chưa có đêm nào. Các tệp 300, 400, 410 dùng `COALESCE(giá đêm, giá niêm yết)`, nên giá giữ lại vẫn vào chỉ số.
   Trang `/listing/[id]` tính đêm trống giá là 0 khi cộng doanh thu; phải xử cùng lúc.
3. **Hạn tuổi 90 ngày, Mạnh chốt ở Cổng Phạm vi.** Hạn dưới khoảng 72 ngày sẽ xoá giá khi thu lại căn của tháng 10. Căn cứ về độ lệch còn
   mỏng: 34 cặp đo cách nhau 9–15 ngày, lệch trung vị 5%, p75 17%, p90 50%.
4. **Ngày của giá.** Không có cột sẵn; `last_seen` sẽ mới hơn giá. Dùng ở máy thu thì suy từ bảng chờ. Hiện trên cổng hay API thì cần
   migration, việc thành T3, và DDL cloud cần lời riêng của Mạnh.
5. **S02 không vào đường này:** chỉ đọc `stg_abnb_listings`.
6. `pipeline/transform-hcmc-simple.mjs` ghi đè giá theo cùng cách, nên vào cùng hàng.
