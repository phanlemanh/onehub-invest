---
schema_version: 1
feature: Bộ thu chi tiết S01 đọc giá từ phản hồi khối đặt phòng (nơi duy nhất trên trang còn mang giá từ 13/12/2026), vẫn đọc được phản hồi cũ còn mang giá, không lấy giá của căn khác trong danh sách gợi ý, đếm riêng căn không có giá, không thêm thời gian chờ khi phản hồi tới, và lưu thân phản hồi đó vào bản ghi căn (khoá payload.pdpBookIt, DATA-CONTRACT v17)
slug: s01-bat-gia-khoi-dat-phong
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-21T17:16:31Z
approved_by:
approved_at:
---

# Acceptance Contract: s01-bat-gia-khoi-dat-phong — ZC34 bộ thu S01 đọc giá đặt phòng

## Context

Bộ thu chi tiết S01 mở từng trang căn, bắt bốn nguồn (JSON nhúng, phản hồi các phần của trang, lịch, và từ vòng này
khối đặt phòng) rồi đọc giá bằng một mẫu chữ quét toàn bộ phản hồi các phần của trang. Từ 13/12/2026 trang không còn mang
giá ở phản hồi ấy: các khối đặt phòng chỉ còn tên kiểu. Số ở máy thu (đọc bản thô, 22/12): 42 bản chi tiết từ 29/11 tới
12/12 có 282 item, 151 item có giá; 40 bản từ 13/12 tới 20/12 có 108 item, 0 item có giá. Chẩn đoán 21/12 trên đúng một
trang (`claudedp-2112-25`): giá nằm ở phản hồi riêng của khối đặt phòng, khoá
`data.node.pdpPresentation.bookIt.structuredDisplayPrice.primaryLine.price` (giá tổng cho cửa sổ đã hỏi); phản hồi này
tới 2,46 giây sau phản hồi đầu, sớm hơn phản hồi các phần của trang 0,09 giây và sớm hơn lịch 0,80 giây.

Lời giao `claudedp-2112-28` (nấc 0b): sửa chỗ bắt giá — đọc từ phản hồi mới, phản hồi cũ còn mang giá thì vẫn đọc được;
bốn ca bắt buộc; không gọi nguồn, không đổi nhịp, số trang, tham số ngày; đổi khuôn item thì hỏi trước. Điều phối trả
lời HỎI `s02-2112-2` và mở lại vòng (22/12/2026): thêm MỘT khoá `payload.pdpBookIt` = thân phản hồi khối đặt phòng nguyên
vẹn, `null` khi phản hồi không tới, cùng lần nạp với `pdpSections` được ghi; `schemaVersion` 17 chỉ cho bộ thu chi tiết
(khai ở `Collector.schemaVersion`, hằng mặc định của lõi không đổi); không nhét khối giá vào `pdpSections`, không ghi chuỗi
giá vào `meta`; việc đọc giá trong transform là của làn Claude. Trong hồ sơ này «đợt» là một lần gọi bộ thu chi tiết; «danh
sách gợi ý» là các căn khác mà nguồn đề xuất ở cuối trang; tên ca test và dòng log trích dẫn giữ nguyên chữ của mã.

Source input: kênh điều phối, lời giao `claudedp-2112-28` (21/12/2026 23:45 giờ VN), trả lời `s02-2112-2` và lời mở lại
(22/12/2026), lấy kết luận từ `claudedp-2112-25`. Mã do phiên s02 (làn ZCode) viết; nhánh `zcode/s02-s01-bat-gia-book-it`.
Giám sát cấp mã ZC34 sau khi soát vòng (BÁO `claudedp-2212-4` và `claudedp-2212-6`, 22/12/2026): tên gọi của việc là
«ZC34 bộ thu S01 đọc giá đặt phòng»; slug của hồ sơ và của hàng lộ trình giữ nguyên.

## Criteria

- AC-1: Given một trang căn mà chỉ phản hồi khối đặt phòng mang giá (hình 21/12: phản hồi các phần của trang không còn
  khối giá), When bộ thu đọc trang, Then giá bằng đúng chuỗi `primaryLine.price` của phản hồi ấy (nguồn `bookIt`),
  `meta.hasPrice` đúng, số đo `hasPrice` 1 · `priceFromBookIt` 1 · `noPrice` 0, không nạp lại, dòng log từng căn in
  giá kèm `(bookIt)`. Cả hai phản hồi cùng có giá thì giá của khối đặt phòng thắng.
- AC-2: Given chỉ phản hồi các phần của trang còn mang giá (hình bản thu 08/12) và phản hồi khối đặt phòng không tới, rỗng
  hoặc hỏng, When bộ thu đọc trang, Then vẫn đọc được đúng chuỗi giá như trước (nguồn `pdpSections`), `meta.hasPrice` đúng,
  `priceFromSections` 1. Given bản thu thật ngày 08/12 ở máy thu, When đọc lại từng item bằng cách đọc mới và bằng cách
  đọc cũ (mẫu chữ lấy nguyên văn từ mã cũ), Then hai cách giống nhau ở cả 100 item — 62 item có cờ `meta.hasPrice` lúc thu
  đều đọc lại được, 38 item còn lại cùng rỗng — và thư mục bản thu không đổi.
- AC-3: Given phản hồi khối đặt phòng chỉ tới SAU khi trang đã cuộn xong (như trên trang thật), When `collect()` chạy, Then
  lời chờ phản hồi ấy được đặt trước khi nạp trang (đặt sau thì bỏ lỡ), phản hồi vẫn được bắt và giá được đọc; dòng số đo
  của lượt (`coverage.notes`) ghi «nguồn giá: khối đặt phòng 1 · phản hồi trang 0 · không có giá: 0». Given phản hồi ấy
  không tới, Then căn được ghi với giá rỗng, `meta.hasPrice` sai, dòng số đo «không có giá: 1», lượt không treo.
- AC-4: Given không có giá nào ở hai phản hồi, When bộ thu ghi căn, Then căn vẫn thành item với `meta.hasPrice` sai, dòng
  log `price=—`, được đếm riêng vào `noPrice` (không trộn vào số nạp lại cửa sổ). Given danh sách gợi ý của nguồn mang giá
  của căn khác, Then không lấy giá của căn khác ở bất kỳ đâu: hàm đọc trả rỗng khi nhánh ấy đứng trước hoặc sau khối giá
  của căn, ở cả cách đọc theo cấu trúc (căn khác mang khối giá có cấu trúc như của căn) lẫn mẫu chữ lối cũ; vòng thu ra `hasPrice` 0 · `noPrice` 1 và log không in giá của
  căn khác.
- AC-5: Given hai lối nạp lại sẵn có, When trang nạp lại, Then cách đọc mới vẫn được dùng cho trang lần hai: (a) không có
  giá ở cửa sổ mặc định mà lịch có cửa sổ → nạp lại đúng một lần theo cửa sổ ấy, lần hai có giá ở khối đặt phòng thì lấy
  (`priceRetried` 1, `hasPrice` 1), vẫn không có thì `noPrice` 1 · `priceRetried` 1 và vẫn ghi một item; (b) lối tệp ID,
  trang trống lần đầu → nạp lại một lần, lần hai có khối đặt phòng mang giá thì đọc được (`empty` 0, `emptyRetried` 1).
- AC-6: Given trang 200 mà chỉ bắt được phản hồi khối đặt phòng, When phân loại, Then căn còn sống (`pageOutcome` =
  `live`), không nạp lại, giá được đọc — không xếp vào «trống»; khối có hình của căn mà chưa có giá cũng vậy. Given phản
  hồi ấy là thân báo lỗi (không có `data.node.pdpPresentation.bookIt`), Then kết quả y như khi phản hồi không tới: lối
  hàng đợi 0 item, lỗi 1, ID không vào danh sách đã thu nên lượt sau thu lại; lối tệp ID nạp lại một lần rồi ghi item
  `empty`, vẫn đánh dấu đã thu như căn trống trước nay; thân lỗi vẫn ghi nguyên ở `payload.pdpBookIt`.
- AC-7: Given lời chờ khối đặt phòng (thời hạn 20 giây) đặt trước khi nạp trang, chạy song song với lời chờ các phần của
  trang và của lịch, When phản hồi tới, Then thời gian chờ thêm của trang bằng khoảng từ phản hồi cuối cùng trong hai phản
  hồi kia tới khối đặt phòng, không âm: phản hồi tới trước lịch (đo 21/12: sớm hơn 0,80 giây) thì thêm 0 giây; tới sau cùng
  thì lượt chờ nó; không tới thì chờ thêm tới thời hạn 20 giây (trừ thời điểm hai phản hồi kia đã tới xong). Ca đo bằng
  trình duyệt giả: khối đặt phòng tới trước lịch → trang trở về ngay sau lịch (dưới 5 giây); tới sau cùng → trở về sau nó.
- AC-8: Given một đợt thu, When dòng số đo của lượt và dòng log được in, Then `hasPrice = priceFromBookIt + priceFromSections`
  và `noPrice + hasPrice = alive`; dòng log từng căn nêu nguồn `(bookIt)` hay `(pdpSections)`.
- AC-9: Given bản chép của mã bị phá tại một trong hai mươi lăm chỗ — mười sáu chỗ về chỗ bắt giá (bỏ lời chờ khối đặt
  phòng · đặt lời chờ sau khi cuộn · lấy giá của căn khác theo cấu trúc · lấy giá của căn khác theo mẫu chữ · ưu tiên phản hồi cũ · không đếm riêng căn không giá · nguồn
  trang chưa tính khối đặt phòng · thân lỗi được tính là có dữ liệu · quên đọc sau lần nạp lại trang trống · quên đọc ở lần nạp lại cửa sổ · bỏ dòng số đo
  nguồn giá · log không nêu nguồn · nhận mọi chuỗi là giá · không chờ khối đặt phòng khi nó tới sau cùng · không đỡ lỗi hết giờ của
  lời chờ · bỏ tham số ngày khỏi địa chỉ trang) và chín chỗ về
  khoá `pdpBookIt` với `schemaVersion` (bỏ khoá ở lối hàng đợi · bỏ khoá ở lối tệp ID · bỏ khoá khi phản hồi không tới ·
  lấy thân phản hồi của lần một ở lối nạp lại cửa sổ · lấy thân phản hồi của lần một ở lối nạp lại trang trống · bỏ thân
  phản hồi ở căn đã rời và căn trống · bỏ `schemaVersion` 17 · bộ thu danh sách cùng ghi 17 · nâng hằng mặc định của
  lõi), When chạy tệp test, Then mỗi bản phá làm đỏ đúng ca của nó; bản không phá 35/35 xanh.
- AC-10: Given mã cũ (điểm chung với `origin/main`) và tệp test mới, When chạy tệp test, Then đúng 30 ca đỏ — mọi ca của
  hành vi mới, trong đó 10 ca đỏ chỉ vì mã cũ chưa có hàm đọc giá — và 5 ca xanh là các ca giữ hành vi cũ (chỉ phản hồi cũ mang giá thì item có giá; không có giá nào thì vẫn
  ghi item, `meta.hasPrice` sai, log `price=—`; bộ thu không khai `schemaVersion` thì manifest vẫn ghi 4, bộ thu danh sách
  không khai số; địa chỉ trang mang cửa sổ ngày mặc định; thân lỗi ở lối hàng đợi không thành item). Trên mã cũ, ca «danh sách gợi ý có giá của căn khác» đỏ vì mã cũ tính giá của căn khác là giá của căn.
- AC-11: Given nhánh so với điểm chung `origin/main`, When liệt kê tệp đổi, Then ngoài vật hồ sơ chỉ có tệp bộ thu chi tiết
  S01, tệp test mới, bốn fixture bản lược, bốn dòng của tệp test của vòng `claudedp-0812-4` (hai khẳng định ghím bộ khoá
  payload của lối hàng đợi cộng khoá mới), tệp test nối bộ thu với lệnh kiểm hợp đồng thu
  (`s01-hop-dong-thu.test.ts`), một kiểu trong `collector/contract/hop-dong.mjs` (`deferredState` của S01 được null), dòng
  executor thêm vào `_acceptance/config.yaml`, một hàng nối hồ sơ thêm vào `docs/plan/lo-trinh.json` (hạng T2, 12 tiêu chí), hai tệp máy sinh từ hồ sơ (`LO-TRINH.html`, `PRODUCT-MAP.md`) và
  DATA-CONTRACT chỉ thêm dòng. Bộ thu giữ nguyên 11 dòng nhịp, số trang, tham số ngày (trọn dòng địa chỉ trang) và 3 chỗ nạp trang
  kèm cửa sổ ngày của từng chỗ. Khuôn item chỉ
  thêm đúng một khoá `payload.pdpBookIt` (bốn khoá payload cũ và ba khoá của lối tệp ID không đổi; `meta` không thêm
  trường). Không migration, không plist/launchd, không checkpoint, không bản thu, không DB, không `pipeline/`.
  `cd collector && npm run check && npm test` xanh, số ca từ 350 trở lên.
- AC-12: Given bốn lối vào vòng thu (hàng đợi bản danh sách; tệp ID với căn còn sống, căn đã rời, căn trống; nạp lại trang
  trống; nạp lại theo cửa sổ), When bộ thu ghi một item, Then `payload.pdpBookIt` luôn có khoá và bằng thân phản hồi khối
  đặt phòng của CÙNG lần nạp với `pdpSections` được ghi (lần hai được chọn thì cả hai của lần hai; vẫn không có giá thì cả
  hai của lần một); phản hồi không tới thì bằng `null`, không bỏ khoá; căn đã rời, căn trống vẫn có khoá (thân nếu bắt
  được, nếu không `null`). Given bộ lập lịch thật chạy bộ thu chi tiết, Then manifest ghi `schemaVersion` 17 và item trong
  bản ghi mang khoá ấy; Given bộ thu không khai số và bộ thu danh sách của S01, Then vẫn ghi 4, hằng mặc định của lõi vẫn
  4. Given DATA-CONTRACT, Then có mục lịch sử v17 và bảng payload của S01 nêu rõ giá ở
  `primaryLine` là giá TỔNG cho số đêm ở `qualifier` («cho 1 đêm», «cho 2 đêm»), giá một đêm là tổng sau giảm chia cho số
  đêm, không dùng đơn giá in sẵn «N đêm x P»; ví dụ bằng số trong tài liệu ra đúng kết quả của bộ đọc giá đang chạy
  (`pipeline/lib/s01-gia.mjs`).
  Given bản thu do vòng thu và bộ lập lịch thật ghi ra ở tám hình (hàng đợi: đủ phản hồi, khối đặt phòng không tới, chỉ có
  khối đặt phòng; tệp ID: ba hình ấy, căn đã rời, trang trống), When chạy lệnh kiểm hợp đồng thu, Then cả tám ĐẠT ở phiên
  bản 17; bỏ khoá `pdpBookIt` hay ghi `deferredState` sai kiểu thì HỎNG và gọi đúng tên trường.

## Coverage

Năm trục của thay đổi. Số trong ô đếm từ bản thô và log ở máy thu (đọc 22/12/2026, chỉ đọc) và từ trang đo 21/12; ô chưa
gặp trên dữ liệu thật ghi rõ là hình dựng.

| Trục \ Giá trị | Số đo trên dữ liệu thật | Ca kiểm |
|---|---|---|
| Nguồn giá: chỉ khối đặt phòng có giá | 1 trang đo 21/12; 108 item của 40 bản từ 13/12 tới 20/12 có 0 giá vì bộ thu không đọc phản hồi này (bản thô không lưu nó nên không đọc lại được) | AC-1, AC-3, AC-9, AC-10 |
| Nguồn giá: chỉ phản hồi các phần của trang có giá | 151 item có cờ của 42 bản (29/11–12/12); bản 08/12: 62/62 | AC-2, AC-10 |
| Nguồn giá: cả hai phản hồi có giá | 0 (chưa gặp; hình dựng) | AC-1, AC-9 |
| Nguồn giá: không có giá nào | 131 item không cờ của 42 bản (29/11–12/12); từ 13/12 mọi căn đều rơi vào ô này | AC-4, AC-5 |
| Danh sách gợi ý có giá của căn khác | 1 trang đo 21/12: bốn giá của căn khác ở một phản hồi gợi ý riêng (bộ thu không bắt phản hồi ấy) — hình GHÉP vào phản hồi các phần của trang để thử đúng chỗ giá được đọc | AC-4, AC-9 |
| Thứ tự tới: khối đặt phòng trước hai phản hồi kia | 1/1 trang đo (sớm hơn lịch 0,80 giây) | AC-3, AC-7 |
| Thứ tự tới: khối đặt phòng sau cùng | 0 trang đo (hình dựng) | AC-7, AC-9 |
| Thứ tự tới: không tới | 0 trang đo (hình dựng) | AC-3, AC-12 |
| Hình giá theo `qualifier`: «cho 1 đêm» · «cho 2 đêm» · không có giá | bản 08/12: 20 · 42 · 38 item; bản 29/11: 28 · 58 · 68 item — giá là tổng của một hoặc hai đêm tùy căn | AC-2, AC-12 (hợp đồng và DATA-CONTRACT ghi luật đọc) |
| Lối vào vòng thu: hàng đợi bản danh sách | 181 bản chi tiết ở máy thu (29 bản có item, 152 bản 0 item), kể cả 40 bản từ 13/12 | AC-1, AC-2, AC-4, AC-12 |
| Lối vào vòng thu: tệp ID (còn sống 70 · đã rời 30 · trống 0), nạp lại trang trống, nạp lại theo cửa sổ | 1 bản (08/12, 100 item); số lần nạp lại không in ra bản thô nên đếm không được (hình dựng theo mã) | AC-5, AC-6, AC-12 |
| `schemaVersion` của manifest: bộ thu chi tiết 17 · bộ thu khác 4 | 182 bản chi tiết có manifest ở máy thu: 162 bản ghi 4, 20 bản đầu ghi 2; chưa có bản nào ghi 17 | AC-12 |

Ai đọc đầu ra này phía sau: `manifest.json` của bản chi tiết (`schemaVersion`, `coverage.notes`) — bên nạp phải nhận 17
trước khi bản v17 được nạp; `payload.pdpBookIt` của item — bước transform của làn Claude đọc giá từ đây (giá tổng theo
`qualifier`); `meta.hasPrice` được bước nạp chép sang tầng chờ.

Bỏ morphological-scan — năm trục liệt kê tay ở trên, phép đo đột biến (AC-9) phủ từng ô (entry `d-20261221T171631Z-6`).

## Out of scope

- Bên nạp nhận `schemaVersion` 17 và bước transform đọc giá từ `payload.pdpBookIt`: làn Claude, đã xong ở HT76 (vào `main`
  21:35 và áp ở máy thu 21:39 ngày 22/12/2026, giờ VN) — điều kiện trước khi dựng lại bản dựng của collector đã đạt.
- Gắn lệnh kiểm hợp đồng thu vào lượt thu hay bước nạp: hàng sau của BT3.
- Chạy thử 25 căn, dựng lại bản dựng ở checkout chính, lượt theo tệp ID: chờ lời riêng.
- Nhịp, số trang, cửa sổ ngày, số đợt; plist, launchd; migration; DB; `pipeline/`.

## Notes

- 23/12/2026, sau khi lấy `main` có BT3 hợp đồng thu có bản máy kiểm (giám sát giao): chạy lệnh kiểm trên bản do bộ thu này
  ghi ra thì bốn trên tám hình bị báo HỎNG, vì bảng khuôn không cho `deferredState` null còn bộ thu ghi null cho căn đã rời
  và trang không có dữ liệu. Sửa bảng ngay trong nhánh này, thêm E16; bộ thu không đổi. Việc này gỡ hai mục «phải xử lý trước
  khi gắn lệnh vào lượt thu» của hồ sơ BT3 về S01.
- Thay đổi hành vi có thể thấy khi vận hành: (1) căn của trang hình mới có giá trở lại: `meta.hasPrice` đúng, dòng log
  từng căn in giá kèm nguồn; (2) dòng số đo của lượt thêm ba số: «nguồn giá: khối đặt phòng x · phản hồi trang y · không
  có giá: z»; (3) căn không có giá vẫn thành item và được đếm riêng; (4) bản ghi căn có thêm khoá `payload.pdpBookIt`
  (thân phản hồi khối đặt phòng hoặc `null`) và manifest của bộ thu chi tiết ghi `schemaVersion` 17.
- Thời gian chờ thêm mỗi trang: 0 giây khi phản hồi khối đặt phòng tới (đo 21/12: tới trước lịch 0,80 giây; lời chờ đặt
  trước khi nạp trang nên không nối tiếp thời gian); nếu phản hồi không tới, trang chờ thêm tới thời hạn 20 giây của lời
  chờ, trừ thời điểm hai phản hồi kia đã tới xong — nhiều nhất 20 giây một trang, và không vượt lời chờ lịch 25 giây.
- Luật đọc giá cho bên phía sau: `primaryLine.price` là giá TỔNG cho số đêm ở `qualifier` (bản thật có cả «cho 1 đêm» và
  «cho 2 đêm»); giá một đêm = tổng sau giảm chia cho số đêm ấy. Không dùng đơn giá in sẵn «N đêm x P», như bộ đọc giá HT76.
  Chuỗi giá của nguồn ghi nguyên văn (số, khoảng trắng U+00A0, dấu ₫).
- Số trên màn sau triển khai, đo ở bản chi tiết mới nhất sau lượt 27/12 (lệnh ở `trien-khai.md`): `manifest.schemaVersion`
  bằng 17; `coverage.notes` có «giá: a/b» với a lớn hơn 0 (từ 13/12 tới 20/12: 0/108 item); item còn sống có
  `payload.pdpBookIt` khác `null`.
- Triển khai có điều kiện: CHỈ dựng lại bản dựng của collector sau khi bên nạp trên `main` đã nhận 17; cần tin GIAO
  triển khai và lời Mạnh — xem `trien-khai.md`. Bản thu từ 13/12 tới khi v17 chạy không lấy lại được giá (raw bất biến).
- [GIẢ ĐỊNH] Khoá giá ở khối đặt phòng là `structuredDisplayPrice.primaryLine.price` như trang đo 21/12; nguồn đổi khoá thì
  ca AC-1 (fixture lấy từ bản ghi ấy) vẫn xanh nhưng số đo thật sẽ ra «không có giá» — lệnh đo sau triển khai bắt được.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-24:
  - Ngoài-1: `DATA-CONTRACT.md` đầu tệp còn ghi số phiên bản cao nhất là 16, trong khi S01 đã dùng 17; phải sửa trước khi có bộ thu khác lấy số mới.
  - Ngoài-2: đổi dữ liệu mẫu hay cách đếm bài kiểm sau khi ký thì hệ thống không tự đòi chấm lại.
  - Ngoài-3: ghi chú kèm các phép đo trong `_acceptance/config.yaml` còn nêu số bài kiểm của vòng cũ.
  - Ngoài-4: ghi sổ lượt kiểm bị hỏng thì công cụ chạy phép đo vẫn báo thành công.
  - Ngoài-5: bài kiểm chỉ thử hai dạng trả lời báo lỗi của khối đặt phòng.
  - Ngoài-6: bài kiểm chưa bắt được trường hợp bộ thu nhận nhầm một phản hồi khác của trang.
  - Ngoài-7: bài kiểm không giữ chặt thời hạn chờ 20 giây của mỗi trang.
  - Ngoài-8: bài kiểm chưa bảo đảm giá và đường dẫn trang của một căn luôn đến từ cùng một lần tải.
