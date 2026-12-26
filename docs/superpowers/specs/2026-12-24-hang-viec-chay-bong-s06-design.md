# BT7 hàng việc chạy bóng cho S06 — thiết kế

Hồ sơ: `_acceptance/hang-viec-chay-bong-s06/`. Căn cứ: ADR-0020 điều 1 và 3, `docs/plan/pham-vi-nen-ba-tang-1512.md` hàng BT7, BT8.

## 1. Việc này là gì

Lệnh hằng ngày của S06 (`scripts/` tệp bọc 05:30 và 14:00) nối liền ba đoạn: thu, nạp từng vùng, năm bước chế biến. BT8 sẽ cắt đôi: thu dừng ở «đã ghi
snapshot», phần sau do hàng việc khởi. BT7 chứng minh trước rằng hàng việc quyết đúng: nó nhìn snapshot mới, ghi vào DB «sẽ chạy những bước nào, theo thứ
tự nào», rồi so với việc lệnh cũ đã làm thật. **Nó không chạy bước nào và không đổi lệnh hằng ngày.**

## 2. Số đo trước khi thiết kế (24/12/2026, máy thu)

Đếm từ log của lệnh hằng ngày và 746 manifest, gom thành 354 đợt thu. Sổ lượt chạy khớp log này 365 trên 365 dòng lúc 03:07 cùng ngày, nên không hỏi DB. Sổ
không ghi bước nạp từng vùng, vì tệp bọc không in `JOB STEP` cho bước ấy; thứ tự nạp chỉ log có.

| Dạng | Số lần thật | Ai đọc phía sau |
|---|---|---|
| Lượt trong log, nạp đủ các vùng có snapshot, đúng thứ tự vùng | 115 trên 116 | quyết định «chạy», đối chiếu «khớp» |
| Lượt trong log, thu xong mà không nạp vùng nào (đêm 22/10, DB chết) | 1 trên 116 | quyết định «chạy», đối chiếu «lệch: nạp hỏng» |
| Lượt có vùng trong danh sách mà không ra snapshot (vùng thứ sáu, bật từ 18/11, luôn 0 tin) | 72 trên 116 | luật chờ, §3 |
| Lượt có sổ, đủ năm bước chế biến, mọi mã 0 | 73 trên 73 | đối chiếu bước chế biến |
| Lượt có sổ, thiếu bước | 0 trên 73 | ca cấy, chưa có ca thật |
| Lượt có sổ, lỗi giữa | 0 trên 73 | ca cấy, chưa có ca thật |
| Hai lượt của lệnh hằng ngày chồng nhau | 0; launchd không mở lượt thứ hai khi lượt đầu còn chạy | ca cấy, chưa có ca thật; báo cáo mã 1, gọi tên cả hai lượt, có thể đếm thừa một lượt |
| Khung giờ lịch không có snapshot mới | 0 từ 12/11 tới 23/12 | báo cáo đếm số lượt trong log, không đếm số đợt |
| Đợt thu tay, không có trong log (ba đợt đủ vùng, một đợt chỉ có vùng đầu) | 4 | quyết định «chạy», đối chiếu «lệch: ngoài lịch» |
| Đợt chỉ có một vùng, không phải vùng đầu danh sách (thu thử 24–25/11, một lượt lọc vùng) | 234 | quyết định «bỏ qua» |
| Vùng có lỗi khi thu | 0 | ca cấy, chưa có ca thật |

Danh sách vùng đã đổi ba lần: hai vùng ở 10 lượt, ba vùng ở 24 lượt, năm vùng ở 10 lượt, sáu vùng ở 72 lượt.

Bốn điều quyết định cách làm:

- **Mọi snapshot của một lượt thu mang cùng `startedAt` trong manifest.** Đó là khoá gom đợt.
- **`coverage.notes` cộng dồn theo thứ tự vùng, kể cả vùng lỗi.** Bộ thu ghi một dòng cho mỗi mục của mỗi vùng dù mục ấy lỗi hay 0 tin
  (tệp thu của S06, dòng 225); chỉ khi bị nguồn chặn (403, 429) thì vùng đang thu mới thiếu dòng, và lúc ấy cả lượt dừng. Nên dãy vùng của một đợt là các vùng
  trong `notes` cộng vùng của chính snapshot; dãy ấy là đoạn đầu danh sách vùng ở cả 120 đợt chạy trọn danh sách hay thu tay, và không phải ở cả 234 đợt kia.
- **Vùng 0 tin thì không có snapshot.** Đợi «vùng cuối danh sách» sẽ đợi mãi: đó là ca của 72 lượt gần nhất.
- **Hai vùng liền nhau cách nhau nhiều nhất 24,9 phút.** Thấy snapshot đầu tiên chưa đủ để quyết.

## 3. Luật

`pipeline/hang-viec/`, thuần hàm trừ hai tệp cuối:

| Tệp | Việc |
|---|---|
| `chuoi.mjs` | khai một chuỗi: S06, lịch `s06-ngay`, loại snapshot (ghi băm), năm bước chế biến lấy từ `pipeline/so-luot-chay/job.mjs`, không chép lại |
| `dot.mjs` | đọc manifest, gom thành đợt theo `startedAt` |
| `quyet.mjs` | (đợt, danh sách vùng đang chạy, vùng thường có dữ liệu, giờ hiện tại) → chờ, bỏ qua kèm lý do, hoặc chạy kèm dãy bước |
| `doi-chieu.mjs` | (quyết định, đoạn log của lượt, dòng sổ) → chưa đóng, khớp, hoặc lệch kèm lý do có dấu vết |
| `bong.mjs` | lệnh: một nhịp (mặc định), `--thu`, `--phat-lai`, `--bao-cao`, `--dat-moc` |

**Mốc đo.** Nhịp đầu tiên ghi mốc bật vào DB rồi thôi. Từ đó bóng chỉ xét đợt có `startedAt` sau mốc; đợt cũ và đợt đang thu dở lúc bật không bao giờ thành dòng. Gom
trọn đợt trước rồi mới cắt theo `startedAt`, nên không có đợt bị cắt đôi. Phải đo lại thì `--dat-moc "<lý do>"` ghi mốc mới; mốc cũ và số của nó vẫn còn và báo cáo vẫn in.

**Quyết định của một đợt:**

1. Thư mục chưa có `manifest.json`: chưa phải snapshot, không tính. Bộ thu ghi manifest sau cùng. Manifest hỏng, thiếu `finishedAt`: bỏ qua, gọi tên; tệp vừa sửa chưa quá 5 phút thì coi như chưa có,
   vì bộ thu có thể đang ghi dở.
2. Có ghi chú mở đầu bằng chữ không phải tên vùng nào trong `source_groups`, ở bất kỳ trạng thái nào: bỏ qua, «không phải lượt hằng ngày». Đó là đợt thu số người bán, thu đuôi hay bù từ sổ; ở vùng đầu
   danh sách thì chỉ chữ lạ ấy phân biệt được nó.
3. Dãy vùng của đợt, bỏ vùng không còn chạy, không bắt đầu từ vùng đầu danh sách: bỏ qua, cùng lý do, bất kể vùng đầu lâu nay có dữ liệu hay không. Dãy ấy không phải đoạn đầu của danh sách vùng: bỏ qua, cùng lý do. Trước khi so, bỏ khỏi danh sách những vùng không có trong đợt và không có snapshot nào trong 7 ngày
   trước, để vùng vừa bật giữa lượt thu không làm cả lượt bị bỏ. Mọi vùng đã có snapshot vừa bị tắt thì chưa bỏ qua ngay: bộ thu đọc danh sách từ đầu nên có thể vẫn thu tiếp. Im đủ 60 phút mà vẫn không có gì để nạp thì mới bỏ qua.
4. Đã có snapshot của vùng cuối danh sách: chạy ngay.
5. Mọi vùng còn lại trong danh sách đều không phải vùng thường có dữ liệu: chạy sau 5 phút không có thêm snapshot.
6. Còn vùng thường có dữ liệu mà chưa thấy: chờ; quá 60 phút không có thêm snapshot thì chạy phần đã có, ghi tên vùng thiếu.

**Vùng thường có dữ liệu** là vùng có snapshot trong 7 ngày trước đợt, hay trong bảy lượt hằng ngày gần nhất khi bảy lượt ấy trải dài hơn 7 ngày (nguồn vừa nghỉ thu lâu). Lượt hằng ngày nhận bằng chính
manifest: thu từ nửa số vùng đang chạy trở lên, không phải đợt thu số. Mọi snapshot trong quãng ấy đều tính, kể cả của đợt thu thử, nên vùng vừa bật đã thu thử một lần được lượt kế chờ. Chưa có lượt hằng ngày
nào thì không biết vùng nào mới hay luôn rỗng: coi mọi vùng là thường có dữ liệu, chờ đủ 60 phút. Giới hạn: vùng mới hẳn mà lần đầu thu lâu hơn 5 phút thì bóng có thể quyết trước nó, đối chiếu ra «vùng mới»;
vùng được bật LẠI giữa lượt thu (hay bật lại khi bóng đang nghỉ, trước khi nó quyết các đợt cũ), hay vùng đang bật mà bộ thu bỏ vì thiếu tham số, làm đợt ấy bị bỏ qua, lệnh cũ vẫn chạy nên báo cáo ra «bỏ sót». Cả hai đều làm báo cáo đỏ, không im lặng. Vùng giữa danh sách
thiếu tham số thì bóng tự hồi sau 7 ngày; vùng đầu thì phải sửa tham số. Danh sách mà hơn nửa luôn rỗng (hôm nay 1 trên 6) thì không lượt nào được nhận là lượt hằng ngày, nên mọi lượt chờ đủ 60 phút thay vì 5 và ghi các vùng rỗng là vùng thiếu; báo cáo không đỏ vì chuyện này, nên chưa sửa luật này thì không được bật số vùng làm hơn nửa danh sách luôn rỗng. Việc sửa đi cùng hàng sau với migration 187. Đĩa chưa từng có lượt hằng ngày nào mà đã có đợt lọc từ nửa số vùng thì lượt đầu tiên có thể bị quyết sớm; máy thu đã có hơn trăm lượt nên không gặp.

Dãy bước: nạp từng vùng có snapshot, theo thứ tự danh sách vùng, rồi năm bước chế biến. Danh sách vùng đọc từ `source_groups` qua luật `vong-doi`, đúng truy
vấn lệnh cũ dùng. Hai đợt chưa quyết cùng lúc thì quyết theo thứ tự `startedAt`, mỗi đợt một quyết định.

Phát lại trên 354 đợt với nhịp 15 phút, thử ba pha nhịp: chờ 5 phút cho 115 khớp ở cả ba; không chờ thì một pha chỉ được 114, vì ngày 12/11 hai vùng vừa bật xong
sau nhịp; chỉ dùng mức 60 phút cũng 115 nhưng mọi lượt đều trễ hơn một giờ.

**Bóng không nhìn đáp án.** `quyet.mjs` không nhận log hay sổ làm đầu vào. Quyết định ghi xong (COMMIT) ở một nhịp thì nhịp sau mới được đối chiếu, và sau đó không ô nào
của quyết định đổi được nữa (trigger ở DB chặn). Lệnh cũ chế biến xong trong khoảng 15 phút, nên có lượt bóng quyết sau khi lệnh cũ đã xong; tính độc lập nằm ở chỗ
bóng không đọc kết quả ấy, không nằm ở giờ giấc. Báo cáo in số lượt như vậy.

**Quyết muộn.** Giờ sớm nhất đủ điều kiện quyết tính lại được từ manifest. Quyết định ghi muộn hơn giờ ấy quá 45 phút (bóng chết rồi sống lại) mang cờ «muộn» và không được
tính là lượt khớp.

**Khi nào một lượt đã đóng.** Đoạn log của một lượt bắt đầu ở dòng liệt vùng và kéo tới dòng liệt vùng kế. Mọi vùng đều tắt thì lệnh cũ không in dòng ấy mà vẫn chế biến: bước đầu gặp sau bước cuối cũng mở
đoạn mới. Dòng bước gắn với lượt theo chỗ đứng trong log, nên giờ của nó phải thuận: xong sau khi thu xong, và bước đầu không quá 3 giờ sau đó; không thuận là bước của lượt khác, so ra «không rõ». Lượt đóng khi đã có dòng của bước chế biến cuối, hoặc đã quá 3 giờ kể từ snapshot cuối hay bước chế biến vừa xong, lấy cái muộn hơn
(cả thu lẫn chế biến dài nhất đo được khoảng một giờ). Có đoạn kế tiếp KHÔNG tính là đã đóng: hai lượt chồng nhau thì lượt đầu vẫn đang chạy. Lượt chưa đóng, hay log có dòng bước mà sổ chưa nạp, thì để
trống ô đối chiếu và không tính bỏ sót.

**Đối chiếu.** Đợt gắn với đoạn log đã THU ra snapshot của nó; dòng nạp không dùng để gắn, vì lượt sau có thể nạp lại bản cũ. Thứ tự nạp lấy từ dòng «manifest ok», thứ tự chế biến lấy từ sổ. Lý do lệch là danh sách đóng, mỗi lý do
cần một dấu vết:

| Lý do | Dấu vết |
|---|---|
| `nap-hong` | lượt không có bước chế biến nào, và thiếu dòng «manifest ok» của ít nhất một vùng hoặc tệp bọc in dòng dừng vì nạp hỏng (dòng «manifest ok» in trước khi ghi DB); cả khi nguồn chặn ngay ở vùng đầu: log có dòng chặn «⛔ …» và không có tên snapshot, đợt là bản dở của đúng vùng ấy với đúng số mục đã xong; mỗi lượt bị chặn nhận một đợt sớm nhất, trừ đợt đã chốt «ngoài lịch»; giới hạn: thu tay cũng bị chặn, trước mốc đo hay dưới 3 giờ trước lượt lịch, thì hai đợt có thể đổi nhãn cho nhau |
| `nap-lai-ban-cu` | vùng thiếu snapshot mới, lệnh cũ nạp lại bản cũ hơn đợt; phần còn lại khớp |
| `vung-moi` | snapshot tới sau quyết định, của vùng không phải vùng thường có dữ liệu; phần còn lại khớp |
| `ngoai-lich` | không đoạn log nào chứa snapshot của đợt, sau 3 giờ kể từ snapshot cuối |
| `khong-ro` | mọi ca khác; cả khi snapshot của đợt nằm ở hơn một đoạn log (hai lượt chồng nhau) |

Một lượt đã đóng, có snapshot, mà không có quyết định nào là `bo-sot`. Vì vậy báo cáo đếm từ log, không đếm từ bảng của chính nó.

**Báo cáo.** `bong.mjs --bao-cao` tính từ mốc mới nhất. Lượt **chạy trọn** là lượt đã đóng, lệnh cũ nạp đủ và tới bước chế biến. Lượt lệnh cũ hỏng ở bước nạp đếm riêng.

| Mã | Khi nào |
|---|---|
| 0 | đủ 7 ngày, ít nhất 14 lượt chạy trọn đúng hạn, và mọi lượt chạy trọn đều khớp |
| 1 | có lượt chạy trọn không khớp (kể cả lệch có lý do), có bỏ sót, hoặc có ca không rõ; lượt không ra snapshot mà lệnh cũ vẫn nạp lại bản cũ; gọi tên từng lượt |
| 2 | chưa áp 185 |
| 4 | chưa đủ: thiếu ngày, dưới 14 lượt chạy trọn đúng hạn, còn lượt chưa so, hoặc log không còn đủ từ mốc |

Lượt khớp nhưng quyết muộn không vào số 14, cũng không làm báo cáo đỏ. Còn lượt đã đóng mà chưa so thì báo cáo ra mã 4, kể cả khi đã đủ 14.

Lệnh luôn in: số lượt trong log, chạy trọn, khớp, lệch theo từng lý do, bỏ sót, không rõ, muộn, lượt lệnh cũ hỏng, lượt không ra snapshot, độ trễ quyết định, và số của
các mốc trước. Log bị cắt thì số lượt trong log giảm và đợt thành «ngoài lịch», nên báo cáo ra «chưa đủ», không ra mã 0.

**Thiếu bằng chứng không bao giờ thành «khớp».** Snapshot của lượt không còn trên đĩa là «không rõ» (mã 1). Kết quả lệch đã ghi thì vẫn tính lệch khi log không còn lượt ấy (mã 1).
Đợt quyết chạy mà cũ hơn lượt đầu tiên còn trong log, đợt quá hạn không có dòng nào, và lượt mà sổ không có dòng bước đều ra mã 4. Lượt không ra snapshot lấy giờ từ dòng bước;
không có giờ mà nằm sát mốc thì tính vào mốc mới, đặt mốc mới sau đó là hết. Lượt đã so ra «nạp hỏng» ở giờ thứ ba mà sau đó lệnh cũ vẫn chế biến là «không rõ» (mã 1), không phải lượt hỏng.
Mã 0 còn đòi số lượt chạy trọn bằng số lượt khớp. Lượt bị chặn ngay ở vùng đầu có mặt ở cả hai số «hỏng ở bước nạp» và «không ra snapshot». Giới hạn: log mất một khúc ở giữa thì đợt của khúc ấy chỉ hiện ở số «thu ngoài lịch».

## 4. Lưu ở đâu

Migration 185, hai bảng, chỉ ở máy thu, không sync cloud, không có trường RESO tương ứng (dữ liệu vận hành):

- `work_batches`: chuỗi, mã nguồn, khoá đợt, tên snapshot, danh sách vùng lúc quyết, vùng thiếu, quyết định, lý do, phiên bản luật, giờ đủ điều kiện, giờ quyết; kết
  quả đối chiếu, lý do lệch, giờ so. Khoá duy nhất (chuỗi, khoá đợt). Mốc đo là một dòng của bảng này, quyết định ghi là `marker`. Đã ghi thì DB
  từ chối sửa, xoá hay thêm bước; chỉ phần đối chiếu được điền, một lần.
- `work_items`: đợt, số thứ tự, tên bước, snapshot. Khoá duy nhất (đợt, số thứ tự). `mode` chỉ nhận `shadow`; BT8 mới mở giá trị khác.

Vì sao hai mà không một: một đợt có tới mười bước, và BT8 phải khoá, chạy, ghi kết quả từng bước một; gói các bước vào một ô mảng thì BT8 phải tách bảng ngay. Vì sao không
ba: mốc đo chỉ có vài dòng và dùng chung khoá, giờ, phiên bản luật với đợt.

Vì sao không ghi ra tệp: ADR-0020 điều 1 đặt hàng việc trong DB đang có, và BT8 cần đúng bảng này. Giá: hàng lên hạng T3.

## 5. Ai gọi

`pipeline/so-luot-chay/chay.sh`, lịch 15 phút đã cài từ BT5. Bước nạp sổ chạy trước như cũ; sau đó, khi lệnh được gọi không kèm đối số, gọi một nhịp bóng.

- Không lịch mới, không chạm launchd, không chạm lệnh hằng ngày.
- Bóng chạy sau khi bước nạp đã xong và đã có mã thoát, nên bóng hỏng, treo hay chậm không đổi được dòng sổ nào.
- **Trần riêng 20 giây**, đặt ở ngoài tiến trình bóng, nên bóng treo cứng vẫn bị dừng.
- **Mã thoát riêng:** bước nạp khác 0 thì lịch mang mã của bước nạp. Bước nạp 0 thì bóng hỏng cho mã 20, quá trần cho mã 21. Dòng in gọi tên bóng.
- **Công tắc, mặc định TẮT** (đổi 24/12 theo giám sát, trước đó là tệp `.tat`): chỉ khi có tệp `~/.config/onehub/hang-viec-bong.on` thì `chay.sh` mới gọi bóng; không có thì in một dòng «đang tắt», lịch
  thoát theo bước nạp. Tệp chứ không phải dòng trong DB, để tắt được cả khi mã của bóng hỏng ngay lúc nạp. Quãng tắt sau khi đã có mốc hiện thành bỏ sót hay muộn trong báo cáo, không biến mất.
- Chưa áp 185 thì bóng in một dòng và thoát 0: kéo `main` về trước khi áp không làm lịch đỏ. `--bao-cao` lúc ấy thoát 2.
- Không in dòng `JOB STEP` cho bóng: chuỗi bước của lịch này đã khai và đã được bộ thử BT6 ghim là một bước. Bóng có sổ riêng ở §4.

**Không ghim lại BT5, BT6.** Hai hồ sơ ấy khai `pipeline/so-luot-chay/**` trong `paths`, nhưng lưới trước gộp chạy thử ngày 24/12 với một diff sửa `chay.sh` vẫn cho
cả hai là OK, vì hồ sơ của chúng không nằm trong diff của PR. Lời hứa của chúng được giữ bằng bộ thử: E10 và E13 chạy trọn hai bộ ở lượt chấm, CI chạy lại ở PR. Không
sửa ca thử nào của hai hồ sơ ấy. Trước khi gộp, chạy lại lưới với diff thật.

## 6. Lối đã loại

- **Một lịch riêng cho bóng:** cần lời riêng của Mạnh để cài; lịch 15 phút đã có đủ.
- **Móc vào cuối lệnh hằng ngày:** trái đề bài, và lúc ấy đáp án đã có sẵn nên không chứng được gì.
- **Chỉ phát lại lịch sử, không chạy sống:** phát lại thấy cả snapshot tới sau; vẫn giữ nó làm phép đo thứ hai (AC-4), không thay cho 7 ngày.
- **Chỉ chờ một mức 60 phút:** đúng trên lịch sử, nhưng mọi lượt trễ thêm một giờ và BT8 kế thừa độ trễ ấy.
- **Lọc theo giờ lịch 05:30, 14:00:** đổi giờ lịch là hỏng, và lượt chạy bù sẽ bị bỏ.
- **Vùng thiếu thì nạp lại bản cũ cho giống hệt lệnh cũ:** nạp lại bản cũ không đổi dòng nào; giữ nó chỉ để khớp số thì BT8 kế thừa một bước thừa.

## 7. Triển khai

Sau gộp, dưới khoá máy thu: sao lưu không cần (hai bảng mới, không chạm bảng cũ), áp 185, chạy `bong.mjs --thu`, đọc kết quả, rồi tạo tệp công tắc để lịch gọi. Đồng hồ 7 ngày tính từ mốc mà
nhịp đầu ghi. Lùi: bỏ hai bảng bằng `db/migrations/lui/lui-185.sql`; bóng tự về «chưa áp 185», không ảnh hưởng bước nạp.
