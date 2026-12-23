# Hồ sơ áp GT17 bật đổi giá cùng căn

Áp trong **một buổi, hai chặng**: chặng một bật gom hai tầng, kiểm đúng mới sang chặng hai bật đổi giá. Áp sau khi PR gộp, từ `main` ở checkout chính.

**Trạng thái hồ sơ: các ô «chờ đo» điền từ lượt đo trên bản chép mới. Còn một ô «chờ đo» thì chữ ký không phủ việc áp.**

## 0. Điều kiện trước khi bắt đầu

| Điều kiện | Ai lo |
|---|---|
| Mạnh ký Cổng Bằng chứng GT17 (phủ 176 và cả hai công tắc) | Mạnh |
| Mạnh cho phép **đích danh** việc tạm dừng lượt đẩy cloud trong buổi áp. Không có lời này thì không áp | Mạnh |
| Khoá máy thu mang tên `ap-bat-doi-gia-cung-can` | giám sát |
| PR đã gộp, checkout chính đã kéo `main`, `pipeline/` không sửa dở | phiên áp |
| Bản chép chạy thử lấy trong 24 giờ trước buổi áp | phiên áp |
| Bắt đầu từ 22:15 giờ VN, xong trước 23:50 | phiên áp |

Lượt nạp nhanh chạy 07:00–22:00 mỗi 15 phút, lượt trọn chạy 00:00. Tới 23:50 mà chặng nào chưa kiểm xong thì lùi chặng ấy.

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
- Dòng `SO` so với bảng ở mục 5. Lệch quá 2%: dừng, không sang chặng kế, báo.

**Sau chặng hai**, đếm thêm bằng bộ đo độc lập trên một bản chép của DB vừa áp:

```bash
bash _acceptance/bat-doi-gia-cung-can/probes/sau-ap.sh "$(cat "$HOME/onehub-backups/gt17-gio-chang-hai.txt")"
```

Lệnh chép DB ra một DB thử, đếm rồi xoá nó. Phải in «XANH»: 0 cặp tin chỉ khác giá, lịch sử giá khớp số lần giá đổi đếm từ chữ bài. Dòng «CỔNG» là số tin hiện trên cổng Invest, so với bảng ở
mục 5 theo cùng ngưỡng 2%. Ra «ĐỎ» hoặc lệch quá 2% thì lùi chặng hai. Lượt đẩy cloud chỉ được bật lại sau bước này.

## 5. Số chạy thử

| Số | Đọc ở buổi áp bằng | Bản 20/12 Mạnh đã xem | Bản chép mới: chưa bật | chặng một | chặng hai |
|---|---|---|---|---|---|
| tin S03 sống | `tin_s03_song`, mục 4 | 16.451 → 20.432 → 20.216 | chờ đo | chờ đo | chờ đo |
| tin từ hai bài trở lên | `tin_tu_hai_bai`, mục 4 | 12.105 → 14.592 → chưa ghi | chờ đo | chờ đo | chờ đo |
| tin bán S03 trên Căn giá tốt | `can_gia_tot_s03`, mục 4 | 622 → 655 → 647 | chờ đo | chờ đo | chờ đo |
| tin S03 thấy được trên cổng Invest | dòng «CỔNG», `sau-ap.sh` | 3.611 → 3.785 → 3.731 | chờ đo | chờ đo | chờ đo |
| tin có đổi giá trong lịch sử | `tin_co_doi_gia`, mục 4 | 0 → 0 → 140 | chờ đo | chờ đo | chờ đo |
| dòng lịch sử giá | `dong_lich_su_gia`, mục 4 | chưa ghi | chờ đo | chờ đo | chờ đo |
| cặp tin chỉ khác giá | `sau-ap.sh` | 329 → 0 ở chặng hai | chờ đo | chờ đo | chờ đo |
| bài chỉ ghi giá/m² đứng riêng (Hỏi-3) | dòng «đổi giá (GT6): BẬT» của nhật ký | xem hợp đồng | chờ đo | chờ đo | chờ đo |

Giờ bài mới nhất của bản chép, mã cây và máy đo: chờ đo. Thời gian từng bước (sao lưu, 176, một lượt nạp, kiểm): chờ đo ở buổi diễn tập.
