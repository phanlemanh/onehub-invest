# HT75 ca thử S06 không trượt thời điểm — thiết kế

## Gốc lỗi (đo 22/12, bản chép ở thư mục tạm, không DB, không launchd)

| Bản ca thử | Ép trễ | W8 | W5 chạy chồng |
|---|---|---|---|
| cũ | không | xanh | xanh |
| cũ | 0,5 s ở bộ thu giả, sau dấu «đã được gọi» | đỏ «143 !== 130», đúng chữ của CI | xanh |
| cũ | 0,5 s ở script, giữa khởi bộ thu và gắn bẫy | đỏ «quá hạn chờ wrapper thoát» | đỏ cùng lý do |
| sửa (nháp) | cả ba kiểu trên | xanh | xanh |

Khi bị ép trễ, ca đối chứng «bỏ KILL» của W8 bản cũ vẫn xanh nhưng vì lý do sai: nó đỏ «143 !== 130» chứ không phải «quá hạn chờ».
Vì vậy ca đối chứng phải ghim chữ, không chỉ ghim kiểu lỗi.

## Cách sửa (chỉ `scripts/thu-so-s06-run.test.mjs`)

1. **Bộ thu giả:** ba nhánh `SHIM_TREO` gắn bẫy trước rồi mới ghi tệp pid; tệp pid thành dấu «sẵn sàng nhận tín hiệu». Đã soát: chỉ
   `donSau` đọc tệp ấy, sau khi ca đã xong.
2. **Bản chép script:** `moiTruong()` vốn đã chép script vào thư mục tạm; nó chèn một lệnh ghi dấu ngay sau hai dòng gắn bẫy TERM rồi INT.
   Mốc là **cả hai dòng liền nhau, đúng thứ tự, đúng một chỗ**: thiếu, thừa hay đảo thứ tự đều ném lỗi gọi tên mốc. Script thật không đổi.
3. **`guiTERM(p)`:** chờ đủ hai dấu (tối đa 30 giây) rồi mới gửi TERM. Đây là chỗ DUY NHẤT trong tệp gọi `kill("SIGTERM")`; W5 chạy
   chồng, W8 (a), W8 (b) đều đi qua nó. Quá hạn chờ dấu hay mất mốc ném lỗi thường, không phải lỗi khẳng định, nên `chungMinhDoi`
   luôn từ chối (nó chỉ nhận `ERR_ASSERTION`).
4. **Lỗi quá hạn nói rõ trạng thái:** «quá hạn chờ wrapper thoát · đã nhận tín hiệu» hay «· chưa nhận tín hiệu», đọc từ nhật ký script.
   Nhờ vậy bản bỏ KILL (đã nhận) không lẫn với trượt khe (chưa nhận).
5. **`chungMinhDoi` ghim chữ** cho cả ba ca của W5 và hai ca của W8.
6. **Ca ép trễ thường trực**, gọi đúng hai hàm kiểm mà W5 và W8 dùng, không chép lại bước kiểm:
   - `W17 ép trễ bộ thu giả`: chậm 0,5 s sau dấu «đã được gọi», trước cả ba nhánh `SHIM_TREO` → W5, W8 (a), W8 (b) xanh. Ca kiểm bộ thu
     giả đã thật sự chậm ở cả ba bước.
   - `W17-đỏ`: bước chờ cũ → W8 đỏ «143 !== 130».
   - `W18 ép trễ script`: chậm 0,5 s trước hai dòng gắn bẫy → ba bước xanh, kiểm script đã thật sự chậm ở cả ba.
   - `W18-đỏ`: bước chờ cũ → W5 và W8 đỏ «quá hạn chờ wrapper thoát · chưa nhận tín hiệu».
   - `W18 mất mốc`: ba bản script (không có dòng bẫy INT · có hai dòng · đảo thứ tự TERM, INT) đều ném lỗi gọi tên mốc.

**Hai ca đỏ không dựa vào giây.** Nếu chúng cũng chờ 0,5 s thì máy CI chậm sẽ làm chính chúng trượt. Ở `W17-đỏ` và `W18-đỏ`, bên bị ép
trễ đứng yên trong khe tới khi có dấu «đã gửi TERM», nên TERM luôn tới đúng khe, máy nhanh hay chậm. Hai ca xanh dùng 0,5 s được, vì bước
chờ mới xanh với mọi độ trễ dưới 30 giây.

**Đường thứ hai ra chữ «143 !== 130».** Script báo 143 khi bộ thu thoát trước nhịp kiểm đầu sau TERM. W8 (a) có bộ thu giả sống thêm 2 giây
sau TERM, nên chỉ dính nếu script đứng yên quá 2 giây ngay lúc đó. `W17-đỏ` kiểm thêm rằng bộ thu giả chưa ghi dấu sẵn sàng, để chứng lỗi
đến từ khe gắn bẫy.

## Lối khác đã loại

- Chờ thêm một khoảng cố định trước khi gửi TERM: chỉ dời ngưỡng trượt, máy chậm hơn vẫn đỏ.
- Chờ dòng chữ đầu của bộ thu giả hiện ra stdout: dòng ấy in trước khi gắn bẫy, và không nói gì về bẫy của script.
- Chạy lại ca khi đỏ: che lỗi thật của script.

## Ngoài phạm vi

Khe thật của script và mã thoát lệch: xem «Out of scope» và «Notes» của hợp đồng.
