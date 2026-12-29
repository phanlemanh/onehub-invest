# Tờ áp — PL22 tin P1 đi thẳng tới Invest

Chạy SAU khi PR gộp, từ checkout chính ở `main`, trên Mac mini. Lệch số thì dừng và báo giám sát, không tự sửa cho khớp. Không bước nào chạy DDL, không migration.

| Bậc | Việc | Lời cần có |
|---|---|---|
| 1 | Gộp PR: công tắc vắng nên lượt nạp vẫn ghi toàn bộ, không đẩy riêng; bốn phần mã mới chạy ngay (kê bên dưới) | chữ ký Cổng Bằng chứng |
| 2 | Lượt nhanh chỉ ghi phần đổi, lịch nạp 5 phút cả ngày đêm (trừ mốc 23:55 và 00:00), ba bước ảnh, giá mồi, hạng giá sang lịch 15 phút | **cần lời riêng của Mạnh** (đổi lịch nạp) |
| 3 | Đẩy riêng tin S03 vừa đổi lên cloud | **cần lời riêng của Mạnh** (ghi dữ liệu cloud theo đường mới) |

Gộp PR không bật gì. **Bốn phần mã chạy ngay từ lượt nạp hay lượt đồng bộ đầu tiên sau gộp**, dù công tắc tắt. Ba phần đầu tính ra dữ liệu tin ở máy thu; phép so trên bài thật của bản chép (E3, E2) phải ra 0 lệch thì mới gộp:

| Phần | Chạm gì | Đã so với mã cũ ở đâu |
|---|---|---|
| Dò phường (`pipeline/lib/do-phuong.mjs`) | `area_id` của tin S03 | E3: mọi bài S03 của bản chép |
| Đọc tên phân khu lúc gom tin (`pipeline/lib/gom-tin-phan-khu.mjs`) | bài nào gom vào tin nào | E3: mọi bài S03 của bản chép |
| Tính dải diện tích (`pipeline/lib/dien-tich-suy-ra.mjs`) | phát biểu dải diện tích, cổng đọc qua `offer_area_band` | E2: so mọi phát biểu của hai cây mã sau từng lượt, gồm hai đầu dải |
| Khoá chung của hai đường lên cloud (`pipeline/sync-cloud.mjs`) | lượt đồng bộ thường chờ khoá tối đa 180 giây; quá thì dừng, `SYNC FAIL [khoa]`, chưa gửi gì | E8 |

**Tắt công tắc không lùi bốn phần này.** Lùi chúng là hoàn lại PR, xem mục «Cách lùi».

Ba điều khác nhìn thấy ngay sau gộp:

- Cảnh báo lượt nạp S03 hỏng mở sau ba lượt liền, trước là hai.
- Trang lượt chạy ở Ops đếm bảy bước cho lượt nạp S03 thay vì sáu: có thêm bước «Đẩy tin mới lên máy chủ», đang là bước rỗng. Lượt nạp cuối của chuỗi sáu bước hiện «đang chạy» tới khi lượt sau mở, rồi thành xong (luật của BT35).
- Thước đăng đến Invest chấm S03 theo p50 10, p90 30 phút, trước là 15 và 60; bảng có thêm cột «kẹt quá 30′» và phần làm giàu in riêng.

Bậc 3 chỉ hỏi khi đồng bộ tăng dần của HT85 đã bật và chạy ổn, kèm số đo của bậc 2.

## Lệnh áp

Bậc 1. Kiểm rằng công tắc vẫn tắt:

```bash
node pipeline/lan-nhanh-s03.mjs xem
```

Bậc 2, chỉ khi có lời riêng của Mạnh, theo đúng thứ tự: bật chế độ nạp, chờ một lượt theo lịch cũ xong và đọc số của nó, rồi mới đổi lịch.

```bash
node pipeline/lan-nhanh-s03.mjs bat --toi nap --ly-do "<lời của Mạnh, giờ>"
```

```bash
grep -E 'LƯỢT NHANH S03 trọn lượt|LƯỢT NHANH S03 xong|BỎ LƯỢT|bỏ lượt|JOB FAIL' pipeline/logs/s03-nap-15phut.log | tail -9
```

Lượt đầu sau khi bật phân xử mọi tin một lần nên dài hơn các lượt sau; đọc số từ lượt thứ hai. Bật vào ban ngày: lượt đầu dài, phải xong trước lượt 00:00.

**Lịch mới.** Lượt nạp nhanh chạy 5 phút một lần, cả ngày đêm, **trừ mốc 23:55 và 00:00**. Lượt 00:00 chỉ chờ khoá nạp 5 phút rồi thoát; gặp một lượt nhanh dài hơn thế thì mất cả đêm đối soát, đọc gộp và làm giàu.
Lịch `s03-nhip-15` chạy `scripts/s03-nhip-15.sh` ở phút 7, 22, 37, 52 mỗi giờ.

**Đổi lịch đi bằng một PR riêng**, soạn xong và xanh CI TRƯỚC khi xin lời của Mạnh cho bậc 2. PR ấy có bốn chỗ: tệp lịch mẫu `pipeline/cron/com.oneinvest.s03-nap-15phut.plist` sửa sang nhịp mới, tệp lịch mẫu của `s03-nhip-15`, một dòng trong bảng job của
bộ đẩy cảnh báo (`scripts/lib/canh-bao/job.mjs`), một dòng trong sổ lượt chạy (`pipeline/so-luot-chay/job-theo-lich.mjs`). Hai tệp lịch mẫu do làn thu soạn. Ca `HT93-AC-1` ghim bảng job đúng 19 dòng, nên thêm dòng là đổi phép đo đã ký: nêu cùng lúc xin lời. Có lời của Mạnh thì làn thu cài hai lịch trên máy thu, rồi gộp PR ấy ngay: khai `s03-nhip-15` trước khi cài thì bộ nạp sổ báo «lịch vắng». Gộp xong kiểm bằng
`node pipeline/so-luot-chay/nap.mjs --phu`: không lịch nào lạ, không lịch nào thiếu.

Bật bậc 2 mà chưa cài lịch 15 phút thì ảnh, giá mồi, hạng giá chỉ chạy ở lượt 00:00: không để qua một giờ.

Bậc 3, chỉ khi có lời riêng của Mạnh. Lệnh tự từ chối khi đồng bộ tăng dần đang tắt:

```bash
node pipeline/lan-nhanh-s03.mjs bat --toi day --ly-do "<lời của Mạnh, giờ>"
```

**Số phải đo ở lượt bật đầu, và mức dừng của từng số.** Chạm mức dừng thì tắt ngay theo mục «Cách lùi», rồi báo giám sát.

| Số | Bậc | Đọc ở đâu | Mức dừng |
|---|---|---|---|
| Giây mỗi lượt nhanh trên máy thu, từ lúc nạp tới hết bước đẩy | 2, 3 | dòng `LƯỢT NHANH S03 trọn lượt` | quá 240 giây ở hai lượt liền |
| Số tin khác lúc đối soát đêm | 2, 3 | dòng `ĐỐI SOÁT ĐÊM S03` | từ 1 tin ở hai đêm liền |
| Lượt bị bỏ vì đụng khoá | 2, 3 | dòng `BỎ LƯỢT` (khoá DB), `bỏ lượt (khoá` (khoá nạp) | quá một phần tư số lượt trong một ngày |
| Số tin rút một lượt đẩy | 3 | dòng `ĐẨY RIÊNG S03 xong`; lượt không gửi in `đẩy riêng nhường: phải rút` | quá 100 thì lượt ấy tự không gửi; hai lượt như thế trong một ngày là dừng |
| Dự trữ đọc ghi đĩa của cloud | 3 | bảng theo dõi của nhà cung cấp cloud | dưới 30% |
| Phút từ lúc bài vào máy tới lúc tin hiện | 3 | lệnh thước ở mục «Lệnh kiểm sau» | sau 24 giờ vẫn p50 quá 10 hay p90 quá 30: không giữ là đạt, tìm nguyên nhân trước |

**Hai giới hạn khi đọc các số này**

- Đối soát đêm chỉ so tin ở máy thu. Tin lệch trên cloud do lượt đồng bộ thường sửa, và phép so cloud nằm ở E5, không chạy hằng đêm.
- «Hiện» của một tin tính từ lượt đẩy đầu tiên bắt đầu sau khi tin đủ trường. Tin sửa giá sau đó không tính lại.

## Số chạy thử

Đo trên M5 ngày 29/12/2026, bản mã `0cdbd69d2` (lượt chấm vòng 2), bản chép DB máy thu 590.007 bài S03, ba lượt mỗi lượt khoảng 200 bài, tải máy 2 tới 4 trên 18 nhân. Đẩy vào một DB đóng vai cloud.

| Phép đo | Trung vị | Trần |
|---|---|---|
| Từ lúc nạp tới lúc tin sẵn sàng | 92,6 giây | 120 giây |
| Cả lượt gồm đẩy và soát sau ghi | 101,2 giây | 180 giây |
| Mã trước vòng, cùng máy | 228,3 giây | |

- Tin, phát biểu, lịch sử giá, tin trên cổng sau ba lượt: 0 khác so với ghi trọn.
- Máy thu chậm hơn M5 nhiều nên đừng lấy số trên làm dự báo. 182 lượt nạp nhanh của máy thu ngày 26–28/12, mã cũ (phiên liên làn đọc nhật ký): cả lượt trung vị 431 giây, p90 557, lâu nhất 1.132; riêng bước dựng tin trung vị 297, p90 402, lâu nhất 863. Mức dừng 240 giây giữ nguyên.
- Hai lần đo trước, ngày 27/12: 106,2 giây ở bản mã `5d4db48b2`, tải 7 tới 10; và 125,3 giây khi máy có bốn làn chạy, quá trần. Số đổi theo tải máy; điều kiện từng lần ở `discovery/do-nhap-2712.txt`.
- Nhánh lấy thêm mã từ main thì đo lại và thay các số này trước khi trình.

## Sao lưu trước

- Công tắc là dòng mới trong sổ `ops_audit`; bật hay tắt đều chỉ thêm dòng, không sửa dòng cũ.
- Kho tin ở máy thu: bản sao lưu đêm của máy thu phải xong trong 24 giờ trước bậc 2. Lượt 00:00 ghi lại toàn bộ tin S03 từ bài gốc, nên tin lượt nhanh ghi sai được sửa trong đêm.
- Cloud: là bản chép của máy thu, dựng lại được bằng một lượt chép trọn. Trước bậc 3, lượt đồng bộ thường gần nhất phải là lượt xong.
- Hai tệp lịch đang cài: làn thu giữ bản cũ trước khi thay.

## Cách lùi

**Lùi bậc 2, bậc 3** bằng công tắc:

```bash
node pipeline/lan-nhanh-s03.mjs tat --ly-do "<vì sao>"
```

Từ lượt nạp kế mọi thứ về cách cũ: dựng tin ghi toàn bộ, đủ ba bước ảnh, giá mồi, hạng giá trong lượt; không còn đẩy riêng. Lượt đồng bộ thường kế đưa cloud về đúng máy thu, không cần chép trọn. Chỉ muốn thôi đẩy cloud mà giữ nạp nhanh:

```bash
node pipeline/lan-nhanh-s03.mjs bat --toi nap --ly-do "<vì sao>"
```

Tắt xong thì trả lịch nạp về 15 phút, gỡ lịch `s03-nhip-15` (làn thu): dựng tin toàn bộ mất lâu hơn 5 phút nên giữ lịch 5 phút là lượt nào cũng gặp lượt trước. Lịch `s03-nhip-15` còn cài mà công tắc tắt thì tự thoát, không làm gì.

**Lùi bậc 1** khi phường, cách gom hay dải diện tích sai sau gộp: tắt công tắc nếu đang bật, giám sát gộp một PR hoàn lại PR này, kéo `main` về checkout chính. Lượt nạp S03 kế tính lại mọi tin từ bài gốc bằng mã cũ, nên không phải sửa dữ liệu bằng tay; lượt đồng bộ kế đưa cloud theo.

## Lệnh kiểm sau

```bash
node pipeline/lan-nhanh-s03.mjs xem
```

```bash
grep -E 'LƯỢT NHANH S03 trọn lượt|ĐẨY RIÊNG S03 xong|đẩy riêng nhường: |ĐẨY RIÊNG HỎNG|BỎ LƯỢT|bỏ lượt|JOB FAIL' pipeline/logs/s03-nap-15phut.log | tail -15
```

```bash
node scripts/thuoc-dang-den-invest.mjs --so-ngay 7
```

Ba cảnh báo tự mở ở kho nhận cảnh báo: ba lượt nạp hỏng liền, mọi lượt suốt một giờ quá 240 giây tính cả bước đẩy, đối soát đêm có tin khác. Bảng việc cần làm ở `docs/ops/canh-bao-day.md`, mục «Job hỏng».
