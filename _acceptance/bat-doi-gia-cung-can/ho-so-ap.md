# Hồ sơ áp GT17 bật đổi giá cùng căn

Áp trong **một buổi, hai chặng**: chặng một bật gom hai tầng, kiểm đúng mới sang chặng hai bật đổi giá. Áp sau khi PR gộp, từ `main` ở checkout chính.

**Trạng thái hồ sơ: số ở mục 5 đo lại lúc 03:25–04:02 ngày 25/12 trên bản chép chụp 03:15 cùng ngày; dùng được cho buổi áp bắt đầu trước 03:15 ngày 26/12. Quá hạn thì chạy lại `probes/dien-tap.sh` và điền lại bảng.**

## 0. Điều kiện trước khi bắt đầu

| Điều kiện | Ai lo |
|---|---|
| Mạnh ký Cổng Bằng chứng GT17 (phủ 176 và cả hai công tắc) | Mạnh |
| Mạnh cho phép **đích danh** việc tạm dừng lượt đẩy cloud trong buổi áp. Không có lời này thì không áp. **Lời cho tối 24/12 đã hết hiệu lực** vì buổi áp dời sang 25/12. **Lời cho 25/12, đã có:** Mạnh gõ 2026-12-24T08:06:50Z «Ba: tạm dừng lượt đẩy cloud tối 25/12 từ khoảng 22:15, nhiều nhất 100 phút: cho phép.»; ZV dừng từ 22:15 khi giám sát ra lời, tự bật lại chậm nhất sau 100 phút, kiểm một lượt đẩy mã 0 | Mạnh |
| Khoá máy thu mang tên `ap-bat-doi-gia-cung-can` | giám sát |
| PR đã gộp, checkout chính đã kéo `main`, `pipeline/` không sửa dở | phiên áp |
| HT89 đã xong: thước của GT5 gom tin hai tầng chạy được trọn và xanh. Chưa xong thì không bật chặng nào | giám sát |
| Bản chép chạy thử lấy trong 24 giờ trước buổi áp | phiên áp |
| Bắt đầu từ 22:15 giờ VN, xong trước 23:50 | phiên áp |

Lượt nạp nhanh chạy 07:00–22:00 mỗi 15 phút, lượt trọn chạy 00:00. Tới 23:50 mà chặng nào chưa kiểm xong thì lùi chặng ấy.

### Lịch buổi tối 25/12

Giám sát chốt mở hay hoãn chậm nhất 21:45. Lịch này chỉ thêm mốc giờ; lệnh và ngưỡng giữ nguyên.

| Lúc | Việc |
|---|---|
| 22:15 | giám sát ra lời «dừng»; phiên áp chạy sao lưu ở mục 1 (khoảng 8 phút) trong lúc ZV chờ lượt đẩy đang chạy xong |
| khoảng 22:35 | ZV dừng xong lịch đẩy và báo. **Chỉ áp 176, bật công tắc và nạp chặng một khi giám sát đã chuyển tin «đã dừng» của ZV** |
| sau khi chặng một XANH | chỉ mở chặng hai khi thời gian còn lại tới mốc lùi đủ cho nạp, kiểm và lùi: ít nhất hai lần thời gian lượt nạp chặng một vừa đo, cộng 10 phút (nạp 8 phút thì phải mở trước 22:59). Không đủ thì dừng ở chặng một, chặng hai để hôm khác |
| **mốc lùi: 23:25 hoặc 70 phút sau lúc dừng thật, mốc nào đến trước** | chặng nào chưa kiểm XANH thì bắt đầu lùi chặng ấy ngay, không sửa tại chỗ |
| 23:50 | hạn chót: đã lùi và kiểm xong |
| kiểm xong chặng cuối, hoặc lùi xong | nhắn giám sát ngay để ra lời «bật», không chờ hết 100 phút |

**Lịch đẩy tự bật ở phút 98 kể từ lúc dừng thật, kể cả khi số chưa kiểm xong.** Khi ấy số chưa kiểm sẽ lên cổng Invest; mốc lùi ở trên đặt ra để việc đó không xảy ra.
Lùi chặng một mất khoảng 10 phút trên M5, máy thu có thể chậm hơn; bước chép DB của `sau-ap.sh` chưa đo trên máy thu.

### Tạm dừng lượt đẩy cloud

- **Vì sao:** lượt đẩy chạy mỗi 15 phút. Không dừng thì số chưa kiểm có thể lên cổng Invest.
- **Dừng bao lâu:** từ trước lượt nạp chặng một tới khi kiểm xong chặng cuối hoặc lùi xong, nhiều nhất khoảng 100 phút. Trong lúc ấy cổng Invest giữ số cũ.
- **Ai dừng, ai bật lại:** phiên vận hành máy thu (ZV), theo lời giao của điều phối liên làn. Phiên áp không tự chạm lịch.
- **Kiểm đã dừng:** `launchctl list | grep "com.oneinvest.cloud-sync$"` không ra dòng nào, và không còn tiến trình `sync-cloud.mjs`.
- **Kiểm đã bật lại:** lệnh trên ra lại một dòng, và một lượt đẩy bắt đầu sau giờ bật lại kết thúc mã 0 (`JOB STEP [cloud-sync] bước sync-cloud mã 0` trong `pipeline/logs/cloud-sync.log`).
- Bật lại là việc bắt buộc kể cả khi buổi áp hỏng giữa chừng.

## 1. Sao lưu trước

```bash
cd ~/dev/onehub-invest && bash scripts/db-sao-luu.sh
```

Thoát 0 mới đi tiếp. Bản này có cả bảng phát biểu. Chép thêm danh sách phát biểu dự án và số phòng ngủ đang sống ra một tệp riêng, để tra nhanh khi cần:

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -c "COPY (SELECT * FROM field_assertions WHERE retracted_at IS NULL AND subject_key LIKE 'S03:%' AND field IN ('project_node_id', 'bedrooms') ORDER BY id) TO STDOUT CSV HEADER" > "$HOME/onehub-backups/gt17-phat-bieu-truoc.csv"
```

Ghi giờ bắt đầu và số lúc chưa bật (mục 4, lệnh kiểm). Giờ này dùng cho mọi lần kiểm của buổi áp:

```bash
date -u +%Y-%m-%dT%H:%M:%SZ | tee "$HOME/onehub-backups/gt17-gio-bat-dau.txt"
```

## 2. Chặng một: gom hai tầng

Trước mỗi lượt nạp và mỗi lần kiểm, lệnh này phải in «rảnh», tức không lượt nạp S03 nào đang chạy:

```bash
[ -e pipeline/logs/apify-daily.state.lock ] && echo "đang có lượt nạp, chờ" || echo "rảnh"
```

Lệnh kiểm ở mục 4 cũng tự từ chối khi một lượt nạp đang ghi (báo «DANGNAP», thoát khác 0).

**Lệnh áp**, từng lệnh một, lệnh nào thoát khác 0 thì dừng:

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -q -At < db/migrations/176_doi_gia_cung_can.sql
```

```bash
node pipeline/cong-tac-gom-tin.mjs hai-tang bat --ly-do "GT17 chặng một, Mạnh ký Cổng Bằng chứng"
```

```bash
bash scripts/zalo-import-daily.sh --luot-nhanh 2>&1 | tee "$HOME/onehub-backups/gt17-chang-mot.log"
```

```bash
bash _acceptance/bat-doi-gia-cung-can/probes/kiem-luot.sh "$HOME/onehub-backups/gt17-chang-mot.log" chang-mot
```

Lệnh thứ hai phải in «XANH». Mã thoát 0 của lượt nạp và dòng «gom hai tầng: BẬT» chưa đủ: ở chế độ nhanh, bước đụng khoá thì lùi trọn, in «BỎ LƯỢT» rồi vẫn thoát 0. Ra «ĐỎ»
thì lượt ấy chưa tính: chờ rảnh rồi chạy lại cả hai lệnh, chưa kiểm số.

**Số chạy thử:** cột «chặng một» của bảng ở mục 5. **Kiểm sau:** mục 4.

**Cách lùi chặng một:**

```bash
node pipeline/cong-tac-gom-tin.mjs hai-tang tat --ly-do "GT17 lùi chặng một"
```

```bash
bash scripts/zalo-import-daily.sh --luot-nhanh 2>&1 | tee "$HOME/onehub-backups/gt17-lui.log"
```

```bash
bash _acceptance/bat-doi-gia-cung-can/probes/kiem-luot.sh "$HOME/onehub-backups/gt17-lui.log" tat
```

176 để nguyên: khi công tắc tắt thì không gì đọc bốn cột của nó.

## 3. Chặng hai: đổi giá

Chỉ làm khi chặng một kiểm đúng.

```bash
date -u +%Y-%m-%dT%H:%M:%SZ | tee "$HOME/onehub-backups/gt17-gio-chang-hai.txt"
```

```bash
node pipeline/cong-tac-gom-tin.mjs doi-gia bat --ly-do "GT17 chặng hai, Mạnh ký Cổng Bằng chứng"
```

```bash
bash scripts/zalo-import-daily.sh --luot-nhanh 2>&1 | tee "$HOME/onehub-backups/gt17-chang-hai.log"
```

```bash
bash _acceptance/bat-doi-gia-cung-can/probes/kiem-luot.sh "$HOME/onehub-backups/gt17-chang-hai.log" chang-hai
```

Lệnh thứ hai phải in «XANH», như chặng một. **Số chạy thử:** cột «chặng hai» của bảng ở mục 5. **Kiểm sau:** mục 4.

**Cách lùi chặng hai**, về đúng chặng một; lịch sử giá theo bài mà công tắc đã ghi bị xoá, lượt bật sau dựng lại từ bài:

```bash
node pipeline/cong-tac-gom-tin.mjs doi-gia tat --ly-do "GT17 lùi chặng hai"
```

```bash
bash scripts/zalo-import-daily.sh --luot-nhanh 2>&1 | tee "$HOME/onehub-backups/gt17-lui-hai.log"
```

```bash
bash _acceptance/bat-doi-gia-cung-can/probes/kiem-luot.sh "$HOME/onehub-backups/gt17-lui-hai.log" chang-mot
```

**Lùi cả hai:** chạy hai lệnh tắt, `doi-gia` trước rồi `hai-tang`, rồi đúng một lượt nạp và lệnh xét nhật ký của mục 2 (`tat`). Bỏ sót lệnh tắt `doi-gia` thì số vẫn lùi đúng, nhưng lần sau
lệnh bật `hai-tang` từ chối cho tới khi tắt nó.

### Lùi không trả lại những gì

Lùi trả đúng loại, giá, giá/m², diện tích, độ tin cậy của mọi tin. Phường, dự án, số phòng ngủ có thể khác ở vài tin (trần đã duyệt: 10 tin mỗi trường, Căn giá tốt
lệch 2%), vì lượt nạp lúc bật đã ghi phát biểu mới. Trả trọn bảng phát biểu đòi vượt rào «chỉ thêm, không sửa» của bảng ấy: **chữ ký của hồ sơ này không phủ việc đó**,
cần lời riêng của Mạnh. Bản sao lưu ở mục 1 đủ dữ liệu để làm khi có lời.

## 4. Lệnh kiểm

Chạy trước khi áp, sau chặng một, sau chặng hai và sau mỗi lần lùi:

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -v ON_ERROR_STOP=1 -v tu="'$(cat "$HOME/onehub-backups/gt17-gio-bat-dau.txt")'" < _acceptance/bat-doi-gia-cung-can/kiem-sau.sql
```

- Dòng `BATBIEN` phải bằng 0. Khác 0: lùi chặng vừa áp, báo Mạnh, không sửa tay cho khớp.
- Dòng `SO` so với số mong đợi tính theo mục 5. Lệch quá 2%: dừng, không sang chặng kế, báo.

**Sau chặng hai**, đếm thêm bằng bộ đo độc lập trên một bản chép của DB vừa áp:

```bash
bash _acceptance/bat-doi-gia-cung-can/probes/sau-ap.sh "$(cat "$HOME/onehub-backups/gt17-gio-chang-hai.txt")"
```

Lệnh chép DB ra một DB thử, đếm rồi xoá nó. Phải in «XANH»: 0 cặp tin chỉ khác giá, lịch sử giá khớp số lần giá đổi đếm từ chữ bài. Dòng «CỔNG» là số tin hiện trên cổng Invest, so với số mong đợi ở
mục 5 theo cùng ngưỡng 2%. Ra «ĐỎ» hoặc lệch quá 2% thì lùi chặng hai. Lượt đẩy cloud chỉ được bật lại sau bước này.

## 5. Số chạy thử

Số đo 25/12, dùng cho buổi áp:

| Số | Đọc ở buổi áp bằng | Bản chép lúc chụp | Nạp một lượt, chưa bật | chặng một | chặng hai |
|---|---|---|---|---|---|
| tin S03 sống | `tin_s03_song`, mục 4 | 17.874 | 17.934 | 22.503 | 22.248 |
| tin từ hai bài trở lên | `tin_tu_hai_bai`, mục 4 | 13.201 | 13.236 | 16.091 | 15.923 |
| tin bán S03 trên Căn giá tốt | `can_gia_tot_s03`, mục 4 | 677 | 677 | 708 | 699 |
| tin S03 thấy được trên cổng Invest | dòng «CỔNG», `sau-ap.sh` | 5.854 | 5.868 | 6.333 | 6.253 |
| tin có đổi giá trong lịch sử | `tin_co_doi_gia`, mục 4 | 0 | 0 | 0 | 167 |
| dòng lịch sử giá | `dong_lich_su_gia`, mục 4 | 227 | 227 | 229 | 468 |
| cặp tin chỉ khác giá | `sau-ap.sh` | 247 | không đo | 392 | 0 |
| bài chỉ ghi giá/m² đứng riêng (Hỏi-3) | dòng «đổi giá (GT6): BẬT» của nhật ký | không áp dụng | không áp dụng | không áp dụng | 0 |

Đo ngày 25/12 trên máy M5 bằng `probes/dien-tap.sh`, mã `main` `1f4b312d6`, bản chép có bài S03 mới nhất lúc 23:59 giờ VN ngày 24/12; ra «XANH», mọi `BATBIEN` bằng 0 ở cả sáu lần kiểm, sáu chiều đỏ đều bị bắt.
Cột «nạp một lượt, chưa bật» là một lượt đối chứng riêng trên cùng bản chép: lúc chụp còn 60 tin chỉ có ảnh chưa nạp, nên cột này mới là gốc đúng để tính hệ số.

Số đo 23/12, giữ để so:

| Số | Đọc ở buổi áp bằng | Bản 20/12 Mạnh đã xem | Bản chép mới: chưa bật | chặng một | chặng hai |
|---|---|---|---|---|---|
| tin S03 sống | `tin_s03_song`, mục 4 | 16.451 → 20.432 → 20.216 | 17.377 | 21.698 | 21.459 |
| tin từ hai bài trở lên | `tin_tu_hai_bai`, mục 4 | 12.105 → 14.592 → chưa ghi | 12.798 | 15.510 | 15.351 |
| tin bán S03 trên Căn giá tốt | `can_gia_tot_s03`, mục 4 | 622 → 655 → 647 | 651 | 691 | 679 |
| tin S03 thấy được trên cổng Invest | dòng «CỔNG», `sau-ap.sh` | 3.611 → 3.785 → 3.731 | 5.734 | 6.181 | 6.105 |
| tin có đổi giá trong lịch sử | `tin_co_doi_gia`, mục 4 | 0 → 0 → 140 | 0 | 0 | 154 |
| dòng lịch sử giá | `dong_lich_su_gia`, mục 4 | chưa ghi | 227 | 229 | 450 |
| cặp tin chỉ khác giá | `sau-ap.sh` | 329 → 0 ở chặng hai | 229 | 370 | 0 |
| bài chỉ ghi giá/m² đứng riêng (Hỏi-3) | dòng «đổi giá (GT6): BẬT» của nhật ký | xem hợp đồng | không áp dụng | không áp dụng | 0 |

Đo ngày 23/12 trên máy M5 bằng `probes/dien-tap.sh`, mã cây `17229ec02`, bản chép DB máy thu có bài S03 mới nhất lúc 13:44 giờ VN ngày 23/12. Buổi áp chạy trên DB mới hơn, nên số lúc chưa bật
sẽ khác cả hai bảng. **Số mong đợi = số lúc chưa bật đo ngay trước buổi áp × hệ số dưới đây**, rồi mới xét ngưỡng 2%:

| Số | Hệ số chặng một | Hệ số chặng hai | Hệ số 23/12 (chặng một, hai) | Lệch so 23/12 |
|---|---|---|---|---|
| tin S03 sống | 1,2548 | 1,2406 | 1,2487 · 1,2349 | +0,5% · +0,5% |
| tin từ hai bài trở lên | 1,2157 | 1,2030 | 1,2119 · 1,1995 | +0,3% · +0,3% |
| tin bán S03 trên Căn giá tốt | 1,0458 | 1,0325 | 1,0614 · 1,0430 | −1,5% · −1,0% |

Tin hiện trên cổng Invest không đo được trước khi áp mà không chép DB, nên số mong đợi là tin S03 sống sau chặng hai × 0,2811 (23/12: 0,2845, lệch −1,2%). Tin có đổi giá và dòng lịch sử giá là số nhỏ, tăng theo
bài mới: không xét 2%, mà xét bằng `lich_su_lech=0` và lệnh `sau-ap.sh` ra «XANH».

**Thước của GT5 gom tin hai tầng, chạy thử trên mã GT17 (24/12, M5):** `cong-tac.sh` không chạy được trọn. Chỗ cấy lỗi thứ hai của nó neo vào nguyên một dòng `import` mà PR 842 (GT6) đã đổi; `duong-noi.sh` gọi
`cong-tac.sh` nên đỏ theo. Hỏng từ khi PR 842 vào `main`, không do GT17; giám sát xếp việc sửa vào HT89. Bằng chứng GT5 không ghim lại ở đây vì lưới trước khi gộp không đòi.

| Phép của GT5 | Kết quả trên mã GT17 |
|---|---|
| công tắc vắng, công tắc tắt | 17.377 tin, 0 `offer_id` lệch, thành phần tin giống hệt |
| cấy lỗi thứ nhất (đọc dòng công tắc cũ nhất) | bị bắt |
| phân khu | 117 trên 117 tin tách đúng; chiều đỏ chưa chạy xong |
| `ham-gom.sh` | xanh |
| cấy lỗi thứ hai, công tắc bật trong `cong-tac.sh`, `duong-noi.sh`, `thuoc.sh`, `dang-bai.sh` | chưa có kết quả |

**Lùi, diễn tập lại 25/12:**

| Lùi | Kết quả |
|---|---|
| chặng hai về chặng một | 22.503 tin, 16.091 tin từ hai bài, Căn giá tốt 708, cổng Invest 6.333: bằng đúng số chặng một; 239 dòng lịch sử đã ghi được xoá hết |
| chặng một về lúc chưa bật | 17.934 tin, 13.236 tin từ hai bài, Căn giá tốt 677: bằng đúng lượt đối chứng không bật gì; cổng Invest 5.869 (đối chứng: 5.868); còn 229 dòng lịch sử giá thay cho 227 |

**Lùi đã diễn tập trên bản chép 23/12:**

| Lùi | Kết quả |
|---|---|
| chặng hai về chặng một | 21.698 tin, cùng tập bài, 0 tin khác giá; 3 tin khác số phòng ngủ; Căn giá tốt 690 (chặng một: 691); 221 dòng lịch sử đã ghi được xoá hết |
| chặng một về lúc chưa bật | 17.377 tin, cùng tập bài, 0 tin khác giá; 4 tin khác khu, 4 tin khác dự án; Căn giá tốt 651, như lúc chưa bật; cổng Invest 5.735 (lúc chưa bật: 5.734) |
| tắt thẳng cả hai từ chặng hai | 17.377 tin, 0 tin khác giá; 4 tin khác khu, 4 khác dự án, 2 khác số phòng ngủ; Căn giá tốt 651 |

Sau khi lùi chặng một còn 229 dòng lịch sử giá thay cho 227: hai dòng này do lượt nạp thường ghi, không mang khoá bài.

**Thời gian trên M5:** 176 dưới 1 giây; lượt nạp kèm các bước sau nạp 7–8 phút mỗi chặng; lệnh kiểm vài giây, có lần 27 giây; ba phép đếm của `sau-ap.sh` 23 giây, chưa kể bước chép DB. Lùi chặng hai
khoảng 7 phút, lùi chặng một khoảng 10 phút. Sao lưu trên máy thu mất khoảng 8 phút ở lượt 10/12 (5,5 GB).

**Thời gian đo lại 25/12 và ước cho máy thu.** Lượt nạp nhanh thật trên máy thu, 14 lượt cuối ngày 24/12: 6,8–10 phút, thường khoảng 7,7 phút; cùng dữ liệu ấy M5 nạp 5,7 phút khi chưa bật. Cột ước lấy số M5 nhân 1,35.

| Bước | M5, 25/12 | Ước trên máy thu |
|---|---|---|
| 176 | dưới 1 giây | dưới 1 phút |
| chặng một: nạp và các bước sau nạp | 5,6 phút | 7,5 phút |
| chặng hai: nạp và các bước sau nạp | 5,8 phút | 8 phút |
| lệnh kiểm | 1–3 giây, có lần 27 giây | dưới 1 phút |
| ba phép đếm của `sau-ap.sh`, chưa kể chép DB | 21 giây | dưới 1 phút |
| lùi chặng hai | 6,1 phút | 8,5 phút |
| lùi chặng một | khoảng 9,5 phút | 13 phút |
| `sau-ap.sh` trọn: chép DB rồi đếm | chép 2,2 phút + đếm 21 giây | 3,5 phút — **CHƯA ĐO trên máy thu** |

Bước chép đo riêng trên M5 lúc 04:11 ngày 25/12, đúng đường `db-thu.sh` mà `sau-ap.sh` dùng trên máy thu, nguồn 9,3 GB: đọc và nạp 114 giây, `VACUUM ANALYZE` 13 giây, `ANALYZE` 5 giây. Máy thu có thể chậm hơn hệ số 1,35,
nên lịch dưới đây dành cho `sau-ap.sh` 10 phút, khoảng ba lần số ước.

**Mốc giờ, tính với lúc dừng thật 22:35 và mốc lùi 23:25** (cụ thể hoá luật mở chặng hai ở lịch trên, không đổi luật):

| Mốc | Giờ |
|---|---|
| chặng một kiểm xong, nếu nạp như thường | khoảng 22:45 |
| chặng hai kiểm xong, nếu nạp như thường | khoảng 22:55 |
| `sau-ap.sh` xong theo số ước | khoảng 22:59, còn dư 26 phút tới mốc lùi |
| **muộn nhất phải bắt đầu `sau-ap.sh`** | **23:15**; tới giờ ấy chưa bắt đầu được thì lùi chặng hai |
| lùi từ 23:25 | xong khoảng 23:40 nếu nạp như thường, khoảng 23:47 nếu máy bận bằng ngưỡng dưới đây |

**Lượt nạp chặng một quá 12 phút thì dừng ở chặng một, chặng hai để hôm khác.** Cách tính: nạp bắt đầu 22:36, kiểm 1 phút, phần còn lại tới 23:25 phải đủ hai lần thời gian nạp cộng 10 phút, tức 48 − N ≥ 2N + 10.
Dừng thật muộn hơn 22:35 thì cứ muộn 3 phút, ngưỡng bớt 1 phút. Trong 179 lượt nạp nhanh có trong nhật ký máy thu tới 24/12, thường mất 8,2 phút, một phần mười số lượt quá 10,6 phút, dài nhất 26,4 phút
(riêng bước nạp 22 phút); lượt 15:19 ngày 24/12 có bước nạp gần 17 phút. Vì vậy buổi áp cần máy thu không chạy việc nặng khác.
