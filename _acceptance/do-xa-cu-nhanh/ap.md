# Tờ áp — HT98 dò xã cũ nhanh hơn

**Gộp là áp.** Bộ nạp S03 chạy mã ở `main` của checkout chính, nên lượt nạp 15 phút kế sau khi kéo main dùng ngay hàm mới. Không migration, không DDL cloud, không khởi động lại dịch vụ.
**Thời điểm:** chỉ gộp SAU khi buổi áp GT17 bật đổi giá cùng căn đã xong và lượt nạp sau đó sạch, vì buổi diễn tập của việc ấy chạy trên mã cũ. Lời cần có: chữ ký Cổng Bằng chứng. Không cần khoá `s4`: các lệnh dưới chỉ đọc DB.

## 1. Lệnh áp

Chạy mục 3 trước. Rồi gộp PR và kéo main như mọi PR (giám sát làm):

```bash
git -C ~/dev/onehub-invest pull --ff-only origin main
```

## 2. Số chạy thử

Trên bản chép DB máy thu ở M5, ngày 25/12, đầu ra gốc ở `discovery/chay-thu-2512.txt`:

- Chạy cả hai hàm ở mọi lần dò thật: 351044 lần gọi, không lệch lần nào, không bài nào ra xã qua tên cũ.
- Mọi chữ bài với tên xã cũ của 34 thị trường: 7648028 cặp, 170 cặp ra xã, không lệch cặp nào.
- Dựng tin bằng hàm cũ rồi hàm mới: 19665 tin và 259941 bài có phát biểu bằng nhau từng trường.
- Cả bước dựng tin: 280,8 giây còn 159,7 giây, bớt 121,1 giây. Lượt đo nháp cùng ngày bớt 83 giây; phần bớt tuỳ tải máy, nên trên máy thu chỉ chờ từ 60 giây.

## 3. Sao lưu trước

Không dữ liệu nào bị xoá hay ghi thêm vì hàng này, nên bản sao lưu là ảnh chụp khu vực của mọi tin S03. Chụp ngay trước khi kéo main, không chụp sau: main đã về máy thì lệnh kiểm ở mục 5 không còn mốc trước để so và sẽ thoát 2. Lệnh chụp không ghi đè tệp đã có; muốn chụp lại trước khi kéo main thì đổi tên tệp cũ.

```bash
mkdir -p ~/.oneinvest/sao-luu && node _acceptance/do-xa-cu-nhanh/probes/sau-gop.mjs chup --out ~/.oneinvest/sao-luu/ht98-khu-vuc-truoc.json
```

Lệnh này nằm ở nhánh của hàng cho tới khi gộp, nên chạy nó từ worktree của hàng.

Ghi lại trung vị giây của bước dựng tin, tính các lượt sau khi áp GT17 bật đổi giá cùng căn (đổi 60 thành số lượt thật có từ lúc ấy):

```bash
/usr/bin/grep -h "bước transform-zalo mã 0" ~/dev/onehub-invest/pipeline/logs/s03-nap-15phut.log | tail -60 | sed -E 's/.* giây ([0-9]+) .*/\1/' | sort -n | awk '{a[NR]=$1} END {print NR " lượt, trung vị " a[int((NR+1)/2)] " giây"}'
```

## 4. Cách lùi

Mở PR hoàn lại đúng commit gộp, gộp rồi kéo main. Lượt nạp kế tính lại khu vực của mọi tin S03 bằng hàm cũ, không phải sửa tay dòng nào:

```bash
git revert -m 1 <commit gộp>
```

## 5. Lệnh kiểm sau

Sau lượt nạp đầu tiên bằng mã mới, chạy từ checkout chính:

```bash
node _acceptance/do-xa-cu-nhanh/probes/sau-gop.mjs so --truoc ~/.oneinvest/sao-luu/ht98-khu-vuc-truoc.json \
  --nhat-ky $HOME/dev/onehub-invest/pipeline/logs/s03-nap-15phut.log,$HOME/dev/onehub-invest/pipeline/logs/zalo-import.log --ma ~/dev/onehub-invest/pipeline/lib/dvhc.mjs
```

Lệnh lấy giờ sửa của tệp `--ma` làm lúc mã mới về máy, và chỉ tính lượt dựng tin bắt đầu sau lúc ấy. Nó chạy cả hai hàm trên chữ của mọi bài thuộc tin đổi khu vực, bài rời tin và bài mới thu. Bài cũ của tin không đổi khu vực thì không soi lại: chữ của chúng đã chạy qua cả hai hàm ở mục 2.

Bộ nạp 15 phút chỉ chạy từ 7:00 tới 22:00, còn lượt 0:00 ghi nhật ký riêng, nên lệnh đọc cả hai tệp. Kéo main sau 22:00 thì lượt đầu bằng mã mới là lượt 0:00.

- **Mức dừng:** thoát 1, in «LÙI» kèm mã tin, nghĩa là hai hàm trả khác nhau trên chữ của một bài vừa soi. Lùi theo mục 4 và báo giám sát.
- Thoát 0 thì đạt. Dòng «do việc khác» lớn hơn 0 là tin đổi vì lý do khác (bài mới, thẻ nhóm, danh bạ), không lùi.
- Thoát 2 là chưa đo được, chưa kết luận. Gặp câu «chưa có lượt dựng tin nào bắt đầu sau lúc mã mới về máy» thì chờ lượt nạp kế rồi chạy lại; gặp «main chưa được kéo về» thì kéo main; câu khác thì báo giám sát.

Sau 60 lượt nạp, chạy lại câu trung vị ở mục 3. Bớt từ 60 giây là đạt mức chờ; ít hơn thì báo là trượt mức chờ, không lùi vì lý do ấy.
