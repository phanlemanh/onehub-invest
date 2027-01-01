# DO5 nối căn vào thang bậc: thiết kế

Ngày 30/12/2026 · hồ sơ `_acceptance/noi-can-vao-thang-bac/` · hạng T3 · migration 194 (chưa viết) · chỉ DB máy thu.

## 1. Việc này là gì

Báo cáo mỗi sáng có dòng «Đơn vị ở B3 trở lên». Dòng ấy là 0 từ ngày 09/11, dù sáng 30/12 đã có 78 tin S03 gắn đúng vào 66 căn. Lý do:
hai hàm tính bậc hỏi «tin này thuộc căn nào» qua hàm `offer_unit_key()` của migration 087, mà hàm ấy luôn trả rỗng. Bộ gắn căn đã ghi kết
quả vào chỗ khác, view `offer_unit`. Hàng này nối hai chỗ lại. Không gắn thêm tin nào, không điền thêm trường nào.

## 2. Số nền (đếm chỉ đọc trên máy thu 08:33 30/12, phiên audit lộ trình)

| Mục | Số |
|---|---|
| Tin S03 gắn đúng một căn | 78 tin, 66 căn |
| Trong đó đủ năm trường lõi | 47 tin |
| Thiếu diện tích | 31 tin |
| Căn được tính nếu nối | 38, đều là căn hộ, đều ở B3 |
| Căn ở B4, B5 nếu nối | 0 |

Lượt đọc 09:24 cùng ngày xác nhận lại 38 căn: xem mục 7.

## 3. Cách làm

**Một chỗ nối.** `unit_data_level()` đọc view `offer_unit` đúng một lần, theo tập. `data_level_units()` không tự hỏi lại «tin nào đã gắn
căn»: nó lấy danh sách tin mà `unit_data_level()` vừa tính vào căn, rồi mọi tin còn lại là đơn vị tin.

Vì sao tin phải bám danh sách ấy: migration 129 đã vá thêm một điều kiện vào `unit_data_level()`, tin có loại nhà do máy ghi tạm thì chưa làm
căn lên bậc. Phía tin không có điều kiện ấy. Nếu hai phía mỗi bên hỏi một kiểu thì một tin gắn căn có loại nhà ghi tạm sẽ biến mất: không
là tin, cũng không nằm trong căn nào. Hôm nay lỗi này chưa lộ vì chưa có căn nào.

**Vá thân đang chạy, không chép thân cũ.** Thân `unit_data_level()` trên máy thu đã khác tệp 087 vì có lần vá 129. Migration 194 thay đúng đoạn
nối trong thân đang chạy, theo khuôn của 129: không thấy đoạn cần thay, hoặc thấy hơn một lần, thì dừng và không đổi gì. Chép lại thân từ
087 sẽ làm mất điều kiện của 129. Đoạn điều kiện hai mốc giá giữ nguyên từng chữ vì phép đo cũ `trang-thai-roundtrip.mjs` tìm đúng đoạn ấy.

**Hàm `offer_unit_key()`** để nguyên, thêm chú thích «không còn ai dùng, đọc `offer_unit`». Bỏ hẳn thì không nạp lại được 087 và 105, mà nhiều phép đo cũ nạp
lại hai tệp ấy trong giao dịch.

**Dấu ngày áp.** 194 ghi một dòng `ops_audit` (`thang-bac:noi-can`) khi nó thật sự đổi thân hàm. Báo cáo đọc dòng ấy và trong bảy ngày ghi rõ
ngày nối, để không ai đọc bước nhảy 0 → 38 thành dữ liệu tốt lên. Kho có tiền lệ: dấu `phat-bieu:cat-chuyen` của 045.

Báo cáo xét «đã nối» theo thân hàm đang chạy có dấu 194 hay không, không xét theo dòng `ops_audit`. Dòng ấy chỉ cho biết ngày, lấy dòng mới nhất.
Nhờ vậy lùi 194 thì báo cáo trở lại «chưa nối», áp lại thì ngày là ngày áp lại.

**Báo cáo.** «Đơn vị ở B3 trở lên» không phải sửa cách đếm. Thêm hai việc: dòng «Tin S03 đã gắn căn» đang đếm bảng gom cụm `property_offers`
nên ra 0, đổi sang đếm `offer_unit`; và một dòng nói còn bao nhiêu tin gắn căn chưa được tính, vì thiếu trường nào.

## 4. Bảng phủ ca

Số trong ô là số tin S03 đếm 08:33 và 09:24 30/12.

### 4.1 Tin × mức gắn

| Tin S03, S05, S06 | Đủ năm trường lõi | Thiếu trường lõi | Ai đọc đầu ra này phía sau |
|---|---|---|---|
| Gắn đúng một căn, căn còn hiệu lực | 47 tin → 38 căn ở B3 | 31 tin (đều thiếu diện tích) → vẫn là tin ở B0 | Ảnh chụp bậc mỗi ngày, báo cáo ngày, khối đo hằng ngày trên `/ops/quality` |
| Như trên, nhưng loại nhà do máy ghi tạm | 0 tin hôm nay → có thì vẫn là một tin, không mất | có thì là tin ở B0 | Như trên |
| Hai tin trở lên cùng một căn | nằm trong 47 tin → 38 căn | tin thiếu vẫn là tin riêng, căn vẫn tính nhờ tin đủ | Như trên |
| Gắn tới trục | 1.180 tin ở B2 như cũ | 25 tin ở B0 | Dòng «đạt bậc đích» (AC-10) |
| Gắn tới toà | 2.104 tin ở B2 như cũ | 3.839 tin ở B0 | Như trên |
| Xung đột toà hoặc trục | 0 tin hôm nay → có thì không thành căn | có thì là tin ở B0 | Không ai đọc riêng |
| Căn đã ngừng hoặc đã gộp trong danh bạ | view đã loại → là tin | tin ở B0 | Không ai đọc riêng |
| Tin đã nghỉ | không nằm trong tập | không nằm trong tập | Không ai đọc riêng |
| S05, S06 | bộ gắn căn chỉ chạy cho S03 → vẫn là tin | tin ở B0 | Ảnh chụp bậc |

### 4.2 Thời điểm

| Lúc | Điều phải thấy | Ai đọc |
|---|---|---|
| Lượt đầu sau khi áp | 47 tin rời, 38 căn mới, lý do «gắn căn»; ô «nghi tụt bậc» không tăng vì việc này | Báo cáo ngày, dòng chuyển bậc |
| Lượt kế, không có gì đổi | 0 dòng chuyển bậc vì việc này | Dòng chuyển bậc |
| Gỡ gắn một tin | Căn chỉ có tin ấy rời thang, tin trở lại là tin | Báo cáo ngày |
| Gỡ một trong hai tin cùng căn | Căn còn, tin kia trở lại là tin | Báo cáo ngày |
| Mã đã gộp mà chưa áp 194 | Báo cáo vẫn chạy, ghi «chưa nối» | Báo cáo ngày |
| Lùi 194 | Hai hàm về đúng thân trước khi áp, số về 0, báo cáo ghi «chưa nối» | Hồ sơ áp, báo cáo ngày |
| Áp lại sau khi lùi | Ngày nối là ngày áp lại | Báo cáo ngày |

### 4.3 Bậc đích theo khung 08/11

| Phân khúc | Bậc đích | Cách nhận ra | Số S03 hôm nay |
|---|---|---|---|
| Căn hộ gắn đúng căn | B5 | `offer_unit.muc = 'can'` | 38 căn ở B3, 0 đạt |
| Căn hộ che mã căn | B2, phải tới trục | `muc = 'truc'`, `status = 'gan'` | 1.180 tin ở B2; 25 tin còn ở B0 |
| Nhà phố, đất có số nhà thật | B4 | Không có đường gắn: bộ gắn chỉ nhận căn hộ, và chưa bước nào ghi số nhà cho S03 | 0, vì chưa có cách nhận |
| Nhà phố, đất không số nhà | B2 | Tin ở B2 | 278 tin ở B2, 5 ở B1, 165 ở B0, đều là nhà phố |
| Loại khác hay chưa rõ loại | Khung không đặt | Ghi riêng, không cộng | 4.366 tin chưa rõ loại, đều ở B0 |
| S06 | B1, làm thước | Ghi riêng, không cộng | 23.569 tin ở B2 (tin S06) |

Ngoài phạm vi: gắn nhà phố, đất theo số nhà, vì danh bạ chưa có nhà thấp tầng đúng khuôn (DA12). S05, vì khung không đặt bậc đích cho nguồn này.

## 5. Bên đọc và phép đo cũ bị chạm

Tìm trong kho 30/12 mọi tệp gọi `unit_data_level`, `data_level_units` hay `offer_unit_key`: 37 tệp. Danh sách viết trước nằm trong phép đo E8.

### 5.1 Số người đọc thấy sẽ đổi

| Chỗ | Trước | Sau | Có câu giải thích |
|---|---|---|---|
| Báo cáo ngày, «Đơn vị ở B3 trở lên» | 0 | 38 | Có |
| Báo cáo ngày, «Tin S03 đã gắn căn» | 0 | 78 | Có |
| Báo cáo ngày, tổng đơn vị và số ở B2 | như cũ | bớt tin đã vào căn, thêm căn | Có |
| Báo cáo ngày, «đạt bậc đích» | 0 | khoảng 1.458 đơn vị S03, tách từng loại | Có |
| `/ops/quality`, dòng chuyển bậc của ngày áp | không có | khoảng 47 tin rời, 38 căn mới, lý do «gắn căn» | Không có câu riêng; chỉ có lý do |
| `/ops/data-flow` | đã đếm gắn căn từ `offer_unit` | không đổi | Không cần |

### 5.2 Mã và phép đo phải sửa

| Chỗ | Vì sao |
|---|---|
| `pipeline/scripts/thang-bac.itest.mjs`, `pipeline/scripts/do-hang-ngay.test.mjs`, `agent/tests/ghi-tam.test.ts` | Giả việc gắn căn bằng cách thay thân `offer_unit_key()`. Sau 194 cách ấy không còn tác dụng. Đổi sang thay view `offer_unit` trong giao dịch bị huỷ; điều phải đạt giữ nguyên. Đầu bài mới nêu hai tệp đầu |
| `_acceptance/doi-gia-cung-can/probes/gt6-db.mjs`, chiều đỏ «b5» | Cùng cách giả. Sau 194 căn dựng không lên B5, phép đo E9 của hồ sơ ấy đỏ sai thông điệp. Sửa cách giả như trên. Tệp nằm trong thư mục hồ sơ đã ký nên PR của DO5 buộc hồ sơ ấy phải ghim lại. Giám sát chọn sửa trong DO5, xếp lượt ghim ban đêm trên M5 trước 07/01. Là đổi phép đo đã ký nên thành Hỏi-1 |
| `thang-bac.itest.mjs` nạp lại nguyên 087 trong giao dịch | Nạp lại xong là đo thân cũ mà vẫn xanh. Phải nạp thêm 105, 129, 194 và kiểm thân đang đo có dấu 194 |
| `scripts/bao-cao-ngay.test.mjs`, nhóm TB-AC-6 | Chốt số NS1 theo cách đếm cũ. Chỉ đổi dòng kỳ vọng của NS1 (mục 6, Hỏi-2) |
| `app/scripts/bac-dem-sql.ts` | Phép đếm độc lập giả định «chưa có căn nào». Phải tự đếm cả căn |

### 5.3 Hồ sơ đã ký có phép đo gọi hai hàm

| Hồ sơ | Phép đo | Lệnh | Chạy lại ở E8 |
|---|---|---|---|
| `thang-bac-moi-b0-b5` | E1b, E3, E4, E5, E9 | `tb_db` | Có |
| `thang-bac-moi-b0-b5`, `do1-giu-dau-doi-thang` | E2, E7b, E8b, E12; E6, E7, E10 | `tb_app_db` | Có |
| `do1-giu-dau-doi-thang` | E1–E5, E8, E9 | `do1_dd` | Có |
| `do1-ac9-xanh-lai-sau-so-nguon-122` | E1 | `ht31_ca`, mở rộng ra trọn tệp | Có |
| `de-xuat-thanh-phat-bieu-bac` | E1; E2–E4, E7, E18; E5, E6, E8, E10 | `bac_level`; `bac_db`; `bac_roundtrip` | Có |
| `du-an-cua-tin-len-dinh-vi` | E1–E5; E10; E11 | `dv7_db`; `dv7_lui`; `dv7_app` | Có |
| `du-an-cua-tin-len-dinh-vi` | E6, E7, E9 | `dv7_that_*` | Không: chỉ chạy trên DB máy thu. Soát bằng đọc: nạp lại 105 nên đo thân cũ |
| `thoi-gian-va-hieu-luc` | E1–E7; E8 | `tg_db`; `tg_roundtrip` | Có |
| `s03-len-cong` | E2, E3, E6, E7 | `s03_len_cong_db` | Có |
| `ghi-tam-do-sau-co-han` | E8 | ca E8 của `ghi-tam.test.ts` | Có. Bản chép tay thân hàm trong `probes/` là vật của lượt cũ, không chạy |
| `bac-b1-chi-khu-cap-phuong` | E1–E5, E9 | `probes/db.sh` | Có |
| `bac-b1-chi-khu-cap-phuong` | E6 | `probes/may-thu.mjs` | Không: chỉ chạy trên DB máy thu |
| `doi-gia-cung-can` | E9 | `probes/hai-luot.sh`, gọi `gt6-db.mjs kiem-lich-su --pha b5` | Chỉ phần «b5», sau khi sửa cách giả (§5.2). Trọn E9 khai 120 phút, chạy khi ghim lại hồ sơ ấy |
| `gia-tot-khong-lap-can` | `probes/viec.mjs` | đếm bậc trước và sau trên cùng DB rồi so | Không: chỉ so hai lần đếm, 194 không đổi kết quả so. Soát bằng đọc 30/12 |

Mười bốn lệnh chạy lại: `tb_db`, `tb_app_db`, `do1_dd`, trọn `do-hang-ngay.test.mjs`, `bac_level`, `bac_db`, `bac_roundtrip`, `dv7_db`, `dv7_lui`, `dv7_app`,
`tg_db`, `tg_roundtrip`, `s03_len_cong_db`, ca E8 của `ghi-tam.test.ts`; cộng `probes/db.sh` của `bac-b1-chi-khu-cap-phuong` và phần «b5» của `doi-gia-cung-can` là mười sáu.

Phần «b5» cần DB đã áp 176 và đã bật gộp tin đổi giá; bản chép máy thu có sẵn cả hai từ 26/12. Chưa chạy thử riêng phần này.
Lượt ghim gần nhất của hồ sơ `doi-gia-cung-can` (24/12) mất 198,5 phút.

## 6. Dòng «đạt bậc đích» theo khung 08/11 (AC-10)

Mạnh đồng ý câu 4 của thẻ ngày mốc lúc 02:08:31Z 01/01/2027, gõ ở phiên giám sát: «Thẻ ngày mốc 30/12: theo khuyến nghị cả năm câu, ngày theo bảng
01/01: …». Câu 4: đếm căn đạt chuẩn theo khung 08/11, chỉ tính S03, S06 làm thước so, có số đúng ngày 09/01. Giám sát chuyển lời; đây chưa phải chữ duyệt phạm vi.

**Cách đếm.** Theo bảng 4.3. Dòng ấy cần biết nguồn và mức trục của từng tin, mà ảnh chụp bậc mỗi ngày không có cột nguồn, nên báo cáo tính thẳng từ
`data_level_units()` nối `offer_unit` một lần, trong giao dịch chỉ đọc của nó. Không thêm cột vào ảnh chụp.

**Cách in.** Một dòng trong bảng mục tiêu mang tổng số đơn vị S03 đạt; ngay dưới là từng loại, mỗi loại số đạt trên tổng. Tổng này cộng cả căn lẫn tin, vì khung
đếm B0–B2 theo tin và B3–B5 theo căn; dòng ghi «đơn vị», không ghi «căn». Theo số 09:24 30/12: 0 trên 38 căn hộ đúng căn, 1.180 trên 1.205 tin căn hộ tới trục,
278 trên 448 tin nhà phố, tổng 1.458. Chưa tới trục và chưa rõ loại in riêng.

**Đích.** `muc-tieu.json` đang để đích 1, hạn 31/12/2026. Giữ đích ấy thì cách đếm mới báo «đạt» ngay ngày đầu mà không có gì tốt lên. Vì vậy bỏ đích và
hạn, có số đúng rồi mới trình Mạnh đích mới.

**Ngày nhảy số.** Cách đếm mới chỉ hiện khi 194 đã áp, nên hai bước nhảy rơi vào cùng một ngày và dùng chung câu ghi ngày nối. Ngày ấy báo cáo không so với số
của hôm trước, vì hai số đếm theo hai cách.

**Ca kiểm đã ký bị chạm.** `scripts/bao-cao-ngay.test.mjs`, nhóm TB-AC-6 (hồ sơ `thang-bac-moi-b0-b5`, E6), chốt số NS1 theo cách đếm 07/11: hai căn hộ B5 cộng ba nhà
phố B3 là 5. Câu 4 đổi đúng điều ấy, nên phải đổi dòng kỳ vọng của NS1. Ba điều còn lại của nhóm giữ nguyên: không so hai thang, NS1b, và không cộng dòng thang
cũ. Đổi kỳ vọng đã ký nên thành Hỏi-2 trên thẻ.

## 7. Số cần đo thêm

Lượt đọc 09:24 30/12 trên DB máy thu (giao dịch chỉ đọc) đã trả lời bốn trong năm số:

| Số | Kết quả |
|---|---|
| Tin gắn căn đủ trường lõi mà loại nhà do máy ghi tạm | 0 trên 47. Số căn sau điều kiện của 129 vẫn là 38 |
| Thân hai hàm đang chạy có đúng một đoạn cần thay | Có, mỗi hàm một đoạn; `unit_data_level()` đã mang vá 129 |
| Tin S03 gắn tới trục đủ trường lõi, theo loại nhà | 1.180, đều là căn hộ |
| Phần S03 ở B2 | 6.300 trên 29.869 tin; còn lại 23.569 là S06 |
| Thời gian `data_level_units()` trước và sau | Chưa đo riêng; đo trên M5, DB của lượt |

Câu đọc nối `data_level_units()` với `offer_unit` rồi gom nhóm mất 7,0 giây trên máy thu đang có việc khác chạy. Chưa biết phần nào của 7 giây là của
hàm. Trần 2 giây (AC-6) vì vậy phải đo cả thân cũ lẫn thân mới; thân cũ đã vượt trần thì báo giám sát trước khi sửa.

## 8. Phương án đã bỏ

- Cho `offer_unit_key()` đọc view theo từng tin: 105 đã ghi cách ấy chạy quá 130 giây, mà bước này nằm trong lượt đồng bộ chạy nhiều lần mỗi ngày.
- Thêm cột nguồn vào ảnh chụp bậc: đổi khoá chính của bảng và mọi bên đọc, chỉ để phục vụ một dòng báo cáo.
- Bỏ đặc tả giao diện: không đổi mã màn nào; trên `/ops/quality` chỉ có số đổi (mục 5.1).
