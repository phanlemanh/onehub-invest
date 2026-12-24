# Trần chung tiền model và giá model Gateway — thiết kế

Hồ sơ `_acceptance/tran-chung-tien-model`, hàng HT87 `trần chung tiền model` và PL31b `giá model Gateway`. Hạng T3 (migration 183, sửa
`pipeline/push-ops-facts.mjs`).

## Vấn đề

Mạnh duyệt 23/12 lúc 17:30 giờ Việt Nam, «Duyệt trần chung»: 20 USD mỗi ngày, 500 USD mỗi tháng cho mọi việc dùng model, chạy cả ngày.
Kho hiện chỉ có trần theo lượt hay theo việc. Không chỗ nào cộng tiền của mọi việc theo ngày và tháng.

Hai lỗ nằm dưới trần ấy:

- Bảng `ai_model_prices` chỉ có một dòng giá 0, đơn vị đồng. Trang «Cuộc gọi AI» ghi «chưa có giá» cho mọi lời gọi có tiền thật.
- Cửa gọi model của BT9 chỉ phủ hai lệnh. Đọc gộp S03 (hơn 99% tiền) và các đường khác gọi nhà cung cấp thẳng, chỉ gặp nhau ở sổ `ai_calls`.
  Sổ ấy ghi SAU lời gọi, và ghi hỏng thì lời gọi vẫn tính là xong. Cộng từ sổ ấy thì có thể cộng thiếu.

## Số đo (bản chép DB máy thu trên M5, 23/12, chỉ đọc; `rang/do-nen.mjs`)

| Số | Giá trị |
|---|---|
| Lời gọi trong sổ, 30/10–23/12 | 176.015 |
| Tiền tháng 11 · tháng 12 tới 23/12 | 91,12 · 126,56 USD |
| Ngày thường · ngày cao nhất (18/12) | 4,5–6,7 · 10,84 USD |
| Lời không có token, tức không tính được tiền | 9.091; mọi lời đều lỗi; lời gần nhất 19/11 |
| — trong đó đọc gộp hỏng loạt vì hết tiền ví, tới 15/11 | 9.020 |
| Lời đắt nhất · token vào lớn nhất một lời | 0,00307 USD · 12.255 |
| Phút có hai việc cùng gọi, 30 ngày | 26 trên 4.257 |
| Cộng một ngày · một tháng từ sổ | 6 · 43 mili giây |

Giá đã đối chiếu 23/12 với trang giá Anthropic và danh mục công khai của Vercel AI Gateway: ba model trong tệp cấu hình đúng, tính bằng USD.
Một điểm kho chưa biết: Haiku 5.5 đắt gấp năm khi lời nhắc quá 100.000 token (0,50 và 2,50 USD). Chưa lời nào của kho tới mức đó.

## Cách làm: giữ chỗ trước, chốt tiền sau

Mọi lời gọi thật đi qua một lớp mới `agent/src/runtime/tran-chung.ts`:

1. **Giữ chỗ.** Trước khi gửi, ghi một dòng vào bảng mới `ai_spend` với tiền ở mức cao nhất của lời ấy. Việc cộng và ghi nằm trong một giao
   dịch có khoá, nên hai tiến trình không cùng lọt qua chỗ trống cuối.
2. **Gọi.** Dòng giữ chỗ chưa ghi được thì không gọi.
3. **Chốt.** Sau lời gọi, thay mức giữ bằng tiền thật. Không chốt được thì mức giữ ở lại và vẫn tính vào trần.

Tổng của ngày là tiền đã chốt cộng mức còn giữ. Vì mức giữ là cận trên, tổng không bao giờ thấp hơn tiền thật.

Bộ gọi của hai nhà cung cấp hôm nay tự gửi lại tối đa hai lần mà không báo. Lớp này tắt việc ấy và tự gửi lại: mỗi lần gửi là một lần giữ chỗ và
một lần chốt riêng. Nhờ vậy lần đầu quá giờ rồi lần sau thành công vẫn cộng đủ cả hai.

### Lời gọi không biết tiền thì tính thế nào

| Ca | Tính |
|---|---|
| Gateway báo tiền của lời gọi | số Gateway báo |
| Có đủ token | token × giá, theo bậc 100.000 token |
| Nhà cung cấp trả lỗi HTTP (402, 401, 429, 5xx) | 0 USD |
| Không nhận được trả lời: quá giờ, đứt mạng sau khi đã nối | mức giữ, cho từng lần gửi |
| Chưa nối được tới máy chủ: tên miền, cổng, mạng (thêm 24/12 sau khi soát) | 0 USD, vẫn gửi lại |
| Có trả lời nhưng thiếu token | mức giữ |
| Tiến trình chết giữa chừng, hay chốt không ghi được | mức giữ |
| Model không có giá, bảng `ai_spend` thiếu, DB không nối được | không gọi |
| DB chớp (đứt nối, câu quá 10 giây) | thử lại sau 1 giây rồi 5 giây; vẫn hỏng thì không gọi |

Lỗi HTTP tính 0 vì số đo: 9.020 lời hỏng tháng 11 đều do hết tiền ví. Tính mức giữ cho chúng thì một đêm ví cạn sẽ tự khoá trần của cả ngày.

### Thứ tự dừng

Ba nhóm việc, khai ở `agent/config/tran-chung.json`: đọc lần một (`doc-gop-s03`) · việc khác · đọc lần hai và phân xử. Mỗi nhóm phải chừa phần
chưa dùng của nhóm đứng trên nó: 10 USD cho đọc lần một, 2 USD cho việc khác.

- Đọc lần hai chừa cho cả hai nhóm trên, nên dừng trước: tối đa 8 USD một ngày.
- Việc khác chừa cho đọc lần một: cộng với đọc lần hai, tối đa 10 USD một ngày.
- Đọc lần một không chừa cho ai, dùng tới đủ 20 USD, nên dừng sau cùng.

Phần chừa giữ tới hết ngày, kể cả khi đọc lần một xong sớm: bài mới còn tới cả ngày, và TT2 đọc gộp S03 liên tục sẽ dùng phần ấy. Đổi lại, một ngày đọc
lần một chỉ tốn 5,7 USD thì tổng dừng ở khoảng 15,7 USD. Ba con số 10, 2, 8 lấy từ đề xuất kèm lời duyệt trần, giám sát chốt; sửa bằng một tệp cấu hình.

Trần tháng dùng cùng luật: phần chừa nhân số ngày còn lại của tháng, gồm hôm nay. Ngày và tháng theo lịch, giờ Việt Nam. Việc chưa khai nhóm
thuộc «việc khác». Trần theo lượt hay theo việc đang có vẫn giữ, bên trong trần chung.

### Bảng giá (PL31b)

`ai_model_prices` đổi đơn vị sang USD trên một triệu token, thêm bậc giá trên 100.000 token, và có dòng cho đúng các khoá mà `ai_calls.model`
đang mang. Lệnh `agent/scripts/dong-bo-gia.ts` chép giá từ tệp cấu hình sang bảng. Khi tệp và bảng lệch nhau, lớp trần lấy giá cao hơn và in
một dòng cảnh báo, không dừng đêm đọc.

### Báo và màn

- Bộ đẩy cảnh báo có sẵn thêm hai điều kiện: tới 80% trần ngày hay tháng; có lời bị từ chối vì trần.
- Trang «Cuộc gọi AI» đổi đơn vị sang USD, thêm hai số «Hôm nay … / 20 USD» và «Tháng này … / 500 USD». Khối `aiCalls` của bản tin máy thu mang
  thêm các số ấy lên cổng Ops trên máy chủ: chỉ số tổng, không thêm bảng nào lên cloud.

### Hàm và đầu ra cho việc khác dùng

Tên chốt sớm vì TT2 đọc gộp S03 liên tục sẽ đọc trần từ đây. Tất cả ở `agent/src/runtime/tran-chung.ts`.

| Hàm | Làm gì |
|---|---|
| `goiCoTran({viec, model, uocUsd, soLanGui}, goi)` | giữ chỗ, gọi, chốt, tự gửi lại tối đa `soLanGui` lần; đường gọi nào cũng qua đây |
| `docTranChung(client, luc?)` | chỉ đọc: `{ngay, ngayUsd, ngayTran, thang, thangUsd, thangTran, conLai: {doc_lan_mot, viec_khac, doc_lan_hai}}`, tiền bằng USD |

Bị chặn thì `goiCoTran` ném `LoiHetTranChung` trước khi gửi, mang `lop: "het-tran-chung"`, `ky: "ngay" | "thang"`, `nhom`, `daChiUsd`, `tranUsd`,
`moLaiLuc` (đầu kỳ sau, giờ ISO). Không xét được trần thì ném `LoiTranKhongDocDuoc` với `lyDo` là một trong `khong-noi-duoc-db`,
`thieu-migration-183`, `khong-co-gia`, `ngoai-may-thu`. Lệnh `doc-gop-s03 hang-ngay` gặp loại đầu thì thoát 3 như hôm nay, loại sau thoát 7. Cả hai
dừng trọn lượt ở lời đầu tiên, không ghi thêm dòng `ai_calls`.

## Lối khác đã xét

- **Cộng từ `ai_calls` sau lời gọi.** Bỏ: ghi sổ hỏng thì mất tiền khỏi phép cộng, và hai tiến trình cùng thấy chỗ trống cuối.
- **Chỉ chặn ở cửa của BT9.** Bỏ: chưa tới 1% tiền đi qua đó.
- **Dựa vào trần chi của Anthropic và Vercel.** Bỏ: hai ví riêng, không cộng được với nhau và không biết việc nào dừng trước.
- **Chia cứng 10/8/2.** Bỏ: ngày 18/12 đọc lần một tốn 10,03 USD, chia cứng thì dừng dù còn gần 10 USD.

## Ngoài máy thu

Tổng chỉ đúng khi mọi lời gọi có tiền ghi vào một DB. Máy M5 và DB dùng một lần có bảng `ai_spend` riêng, nên ở đó lớp trần từ chối mọi lời
gọi tới nhà cung cấp thật. Máy thu nhận ra bằng hai điều cùng lúc: vai `may-thu` trong tệp vai của máy, và DB mang tên `oneinvest`; M5 cũng có DB tên ấy
nên chỉ xét tên là không đủ. Thiếu tệp vai thì từ chối. Máy chủ giả ở địa chỉ nội bộ vẫn gọi được, để test chạy.
Lượt lấy mẫu ảnh đang ghi sổ vào DB của lượt: tiền của nó vẫn ghi vào DB máy thu qua biến riêng `AI_SPEND_DATABASE_URL`.

## Áp lên máy thu

Migration 183 áp ngay sau khi gộp, ban ngày, trước lượt đọc 00:00. Giữa lúc kéo mã và lúc áp, mọi lời gọi model bị từ chối kèm tên migration
thiếu, và lượt đọc dừng ngay ở lời đầu. Vì vậy chỉ gộp khi áp được trong cùng ngày. Migration nạp lại tiền tháng hiện tại từ `ai_calls` để trần tháng không đếm từ 0. Lùi: `db/migrations/lui/183_*.sql` và trả mã về bản cũ.
