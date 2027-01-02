# Hồ sơ áp: khoá tin riêng mọi tài khoản S03 (VHZ6)

Bộ canh chạy thẳng từ kho chính, 5 phút một nhịp. Gộp vào `main` rồi kéo về là có hiệu lực ngay ở nhịp kế: không cài, không khởi động lại
gateway, không sửa cấu hình. Vì vậy việc kéo cần lời riêng của Mạnh. Phần Ops có hiệu lực khi dựng lại trang Ops theo lịch thường.

Băm của hai tệp được áp:

- `scripts/zalo-watchdog.sh`: `63168daa29c8b2a87099149db533528d5a70da8f6ac4d56624a22e37020c8122`
- `scripts/lib/khoa-tin-rieng.sh`: `73c407ad1509763e209888cd475397537d0b00c157fb38f873826eae3247157c`

## 1. Lệnh áp

Chỉ làm khi lệnh dưới, chạy từ cây của nhánh này, vừa ra «VHZ6-AC-6 đạt» trong 10 phút trước đó. Không đạt thì KHÔNG kéo, vì nhịp kế sẽ tắt gateway.

```
bash _acceptance/khoa-tin-rieng-tai-khoan-s03/probes/ho-so-ap.sh
```

Rồi giám sát gộp PR và kéo về ngay sau một nhịp «ok»:

```
git -C ~/dev/onehub-invest pull --ff-only origin main
```

## 2. Số chạy thử

Chạy chỉ đọc trên Mac mini lúc 17:40 ngày 02/01/2027: `tin riêng khoá 1/1`, yêu cầu ghép `ok`. Kho có 2 yêu cầu ghép cũ, cả hai ngày 30/12/2026;
nhịp đầu sẽ ghi mốc `2026-12-30T09:23:04.348Z|1` và không đỏ vì chúng.

## 3. Sao lưu trước

Ghi lại trước khi kéo: băm hai tệp đang chạy, commit đang đứng, và bản sao mốc nếu đã có.

```
B=~/.config/onehub/vhz6/truoc-ap; mkdir -p "$B"
git -C ~/dev/onehub-invest rev-parse HEAD > "$B/commit"
shasum -a 256 ~/dev/onehub-invest/scripts/zalo-watchdog.sh > "$B/bam"
cp -R ~/dev/onehub-invest/pipeline/logs/zalo-watchdog-tin-rieng.d "$B/" 2>/dev/null || echo "chưa có mốc" > "$B/moc"
```

## 4. Cách lùi

Một commit hoàn lại hai tệp trên `main`, gộp như thường, rồi kéo về. Bản cũ của bộ canh không đọc thư mục mốc, để nguyên thư mục cũng không sao.
Nếu gateway đã bị tắt oan thì lùi xong mới bật lại, và việc bật lại cần lời của Mạnh.

## 5. Lệnh kiểm sau

Trong hai nhịp đầu sau khi kéo (10 phút):

```
tail -2 ~/dev/onehub-invest/pipeline/logs/zalo-watchdog.log
tail -3 ~/dev/onehub-invest/pipeline/logs/zalo-watchdog-alerts.log
cat ~/dev/onehub-invest/pipeline/logs/zalo-watchdog-tin-rieng.d/moc
```

Đạt khi cả hai dòng ok kết bằng `tin riêng khoá 1/1`, không có dòng cảnh báo mới nào mang `L3c`, mốc đúng như mục 2, và tin S03 vẫn vào
(nhật ký gateway có «post 202» mới). Dòng ok mang `KHÔNG KIỂM` hay `không đọc được kho ghép` là chưa đạt: gateway vẫn chạy, nhưng lớp canh này đang mù.

## Khi đỏ

Bộ canh tắt gateway và ghi một dòng `KILL: L3c: …`. Kênh S03 ngừng thu tới khi người xử xong. Làm đúng thứ tự:

1. Đọc lý do ở dòng cuối của `pipeline/logs/zalo-watchdog-alerts.log`.
2. Lý do nêu «tài khoản thứ n»: ZV xem tài khoản ấy trong cấu hình, đặt khoá tin nhắn riêng là `disabled` hoặc gỡ tài khoản. Việc sửa cấu hình cần lời của Mạnh.
3. Lý do nêu yêu cầu ghép: có người vừa nhận mã ghép từ tài khoản thu. Xem tài khoản nào trả lời và vì sao khoá không chặn, rồi mới sang bước 4.
4. Xử mốc, chỉ khi đã hiểu lý do: `rm -r ~/dev/onehub-invest/pipeline/logs/zalo-watchdog-tin-rieng.d`. Nhịp kế ghi mốc mới từ những gì đang có trong kho.
5. Chạy lại lệnh ở mục 1. Ra «VHZ6-AC-6 đạt» thì mới xin Mạnh bật lại gateway. Bật trước khi xử xong thì nhịp kế lại tắt.
