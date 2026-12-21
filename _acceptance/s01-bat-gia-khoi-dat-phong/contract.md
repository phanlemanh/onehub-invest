---
schema_version: 1
feature: Bộ thu chi tiết S01 đọc giá từ phản hồi khối đặt phòng (nơi duy nhất trên trang còn mang giá từ 13/12/2026), vẫn đọc được phản hồi cũ còn mang giá, không lấy giá của căn khác trong danh sách gợi ý, đếm riêng căn không có giá và không thêm thời gian chờ khi phản hồi tới
slug: s01-bat-gia-khoi-dat-phong
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: verified
veto_state: mo
veto_opened_at: 2026-12-21T17:16:31Z
approved_by:
approved_at:
---

# Acceptance Contract: s01-bat-gia-khoi-dat-phong

## Context

Bộ thu chi tiết S01 mở từng trang căn, bắt bốn nguồn (JSON nhúng, phản hồi các phần của trang, lịch, và từ vòng này
khối đặt phòng) rồi đọc giá bằng một mẫu chữ quét toàn bộ phản hồi các phần của trang. Từ 13/12/2026 trang không còn mang
giá ở phản hồi ấy: các khối đặt phòng chỉ còn tên kiểu. Số ở máy thu (đọc bản thô, 22/12): 42 bản chi tiết từ 29/11 tới
12/12 có 282 item, 151 item có giá; 40 bản từ 13/12 tới 20/12 có 108 item, 0 item có giá. Chẩn đoán 21/12 trên đúng một
trang (`claudedp-2112-25`): giá nằm ở phản hồi riêng của khối đặt phòng, khoá
`data.node.pdpPresentation.bookIt.structuredDisplayPrice.primaryLine.price` (giá tổng cho cửa sổ hai đêm); phản hồi này
tới 2,46 giây sau phản hồi đầu, sớm hơn phản hồi các phần của trang 0,09 giây và sớm hơn lịch 0,80 giây.

Lời giao `claudedp-2112-28` (nấc 0b): sửa chỗ bắt giá — đọc từ phản hồi mới, phản hồi cũ còn mang giá thì vẫn đọc được;
bốn ca bắt buộc; không gọi nguồn, không đổi nhịp, số trang, tham số ngày; đổi khuôn item thì hỏi trước. Trong hồ sơ này
«đợt» là một lần gọi bộ thu chi tiết; «danh sách gợi ý» là các căn khác mà nguồn đề xuất ở cuối trang; tên ca test và dòng log trích dẫn
giữ nguyên chữ của mã.

Source input: kênh điều phối, lời giao `claudedp-2112-28` (21/12/2026 23:45 giờ VN), lấy kết luận từ `claudedp-2112-25`.
Mã do phiên s02 (làn ZCode) viết; nhánh `zcode/s02-s01-bat-gia-book-it`.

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
  của lượt (`coverage.notes`) ghi «nguồn giá: khối đặt phòng 1 · phản hồi trang 0 · không có giá: 0». Given phản hồi ấy không tới, Then căn
  được ghi với giá rỗng, `meta.hasPrice` sai, dòng số đo «không có giá: 1», lượt không treo.
- AC-4: Given không có giá nào ở hai phản hồi, When bộ thu ghi căn, Then căn vẫn thành item với `meta.hasPrice` sai, dòng
  log `price=—`, được đếm riêng vào `noPrice` (không trộn vào số nạp lại cửa sổ). Given danh sách gợi ý của nguồn mang giá của căn khác,
  Then không lấy giá của căn khác ở bất kỳ đâu: hàm đọc trả rỗng khi nhánh ấy đứng trước hoặc sau khối giá của căn, ở cả
  cách đọc theo cấu trúc lẫn mẫu chữ lối cũ; vòng thu ra `hasPrice` 0 · `noPrice` 1 và log không in giá của căn khác.
- AC-5: Given hai lối nạp lại sẵn có, When trang nạp lại, Then cách đọc mới vẫn được dùng cho trang lần hai: (a) không có
  giá ở cửa sổ mặc định mà lịch có cửa sổ → nạp lại đúng một lần theo cửa sổ ấy, lần hai có giá ở khối đặt phòng thì lấy
  (`priceRetried` 1, `hasPrice` 1), vẫn không có thì `noPrice` 1 · `priceRetried` 1 và vẫn ghi một item; (b) lối tệp ID,
  trang trống lần đầu → nạp lại một lần, lần hai có khối đặt phòng mang giá thì đọc được (`empty` 0, `emptyRetried` 1).
- AC-6: Given trang 200 mà chỉ bắt được phản hồi khối đặt phòng, When phân loại, Then căn còn sống (`pageOutcome` =
  `live`), không nạp lại, giá được đọc — không xếp vào «trống».
- AC-7: Given lời chờ khối đặt phòng (thời hạn 20 giây) đặt trước khi nạp trang, chạy song song với lời chờ các phần của
  trang và của lịch, When phản hồi tới, Then thời gian chờ thêm của trang bằng khoảng từ phản hồi cuối cùng trong hai phản
  hồi kia tới khối đặt phòng, không âm: phản hồi tới trước lịch (đo 21/12: sớm hơn 0,80 giây) thì thêm 0 giây; tới sau cùng
  thì lượt chờ nó; không tới thì chờ thêm tới thời hạn 20 giây (trừ thời điểm hai phản hồi kia đã tới xong). Ca đo bằng
  trình duyệt giả: khối đặt phòng tới trước lịch → trang trở về ngay sau lịch (dưới 5 giây); tới sau cùng → trở về sau nó.
- AC-8: Given một đợt thu, When dòng số đo của lượt và dòng log được in, Then `hasPrice = priceFromBookIt + priceFromSections` và
  `noPrice + hasPrice = alive`; dòng log từng căn nêu nguồn `(bookIt)` hay `(pdpSections)`.
- AC-9: Given bản chép của mã bị phá tại một trong mười hai chỗ (bỏ lời chờ khối đặt phòng · đặt lời chờ sau khi cuộn ·
  lấy giá của căn khác · ưu tiên phản hồi cũ · không đếm riêng căn không giá · nguồn trang chưa tính khối đặt phòng ·
  quên đọc sau lần nạp lại trang trống · quên đọc ở lần nạp lại cửa sổ · bỏ dòng số đo nguồn giá · log không nêu nguồn · nhận
  mọi chuỗi là giá · không chờ khối đặt phòng khi nó tới sau cùng), When chạy tệp test, Then mỗi bản phá làm đỏ đúng ca
  của nó; bản không phá 23/23 xanh.
- AC-10: Given mã cũ (điểm chung với `origin/main`) và tệp test mới, When chạy tệp test, Then đúng 21 ca đỏ — mọi ca của
  hành vi mới — và 2 ca xanh là các ca giữ hành vi cũ (chỉ phản hồi cũ mang giá thì item có giá; không có giá nào thì vẫn
  ghi item, `meta.hasPrice` sai, log `price=—`). Trên mã cũ, ca «danh sách gợi ý có giá của căn khác» đỏ vì mã cũ tính giá của căn khác là giá của căn.
- AC-11: Given nhánh so với điểm chung `origin/main`, When liệt kê tệp đổi, Then ngoài vật hồ sơ chỉ có tệp bộ thu chi tiết
  S01, tệp test mới, bốn fixture bản lược, dòng executor thêm vào `_acceptance/config.yaml`, một hàng nối hồ sơ thêm vào
  `docs/plan/lo-trinh.json` (hạng T2, 11 tiêu chí) và hai tệp máy sinh từ hồ sơ (`LO-TRINH.html`, `PRODUCT-MAP.md`). Bộ
  thu giữ nguyên 11 dòng nhịp, số trang, tham số ngày và 3 chỗ nạp trang. Khuôn item giữ nguyên (bốn khoá payload cũ, ba
  khoá của lối tệp ID), DATA-CONTRACT không đổi. Không migration, không plist/launchd, không checkpoint, không bản thu, không
  DB. `cd collector && npm run check && npm test` xanh, số ca từ 328 trở lên.

## Coverage

Bốn trục của thay đổi. Số trong ô đếm từ bản thô và log ở máy thu (đọc 22/12/2026, chỉ đọc) và từ trang đo 21/12; ô chưa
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
| Thứ tự tới: không tới | 0 trang đo (hình dựng) | AC-3 |
| Lối vòng thu: hàng đợi bản danh sách | 208 bản chi tiết ở máy thu | AC-1, AC-2, AC-4 |
| Lối vòng thu: tệp ID; trang trống nạp lại; nạp lại theo cửa sổ | bản 08/12 (100 item) là lượt theo tệp ID; log tuần không in dòng nạp lại nên không đếm được từ log (hình dựng theo mã) | AC-5, AC-6 |
| Khoá giá ở khối đặt phòng: `primaryLine.price` / khoá khác | 1/1 trang đo dùng `primaryLine.price`; khoá khác chưa gặp (hình dựng) | AC-1 |

Ai đọc đầu ra này phía sau: `manifest.json` của bản chi tiết (`coverage.notes`) ghi ba số đo mới; `meta.hasPrice` của item
được bước nạp chép sang tầng chờ. Bước transform của làn Claude vẫn đọc giá ở phản hồi các phần của trang — không đổi trong
vòng này (xem Notes).

Bỏ morphological-scan — bốn trục liệt kê tay ở trên, phép đo đột biến (AC-9) phủ từng ô (entry `d-20261221T171631Z-6`).

## Out of scope

- Thêm phản hồi khối đặt phòng vào bản ghi chi tiết (`payload`) và đổi DATA-CONTRACT: đã hỏi điều phối (`s02-2112-2`),
  chưa có trả lời — vòng này giữ khuôn item. Hệ quả ghi ở Notes.
- Đổi bước transform để đọc giá từ phản hồi mới: làn Claude.
- Chạy thử 25 căn, dựng lại bản dựng ở checkout chính, lượt theo tệp ID: chờ lời riêng.
- Nhịp, số trang, cửa sổ ngày, số đợt; plist, launchd; migration; DB.

## Notes

- Thay đổi hành vi có thể thấy khi vận hành: (1) căn của trang hình mới có giá trở lại: `meta.hasPrice` đúng, dòng log
  từng căn in giá kèm nguồn; (2) dòng số đo của lượt thêm ba số: «nguồn giá: khối đặt phòng x · phản hồi trang y · không có giá:
  z»; (3) căn không có giá vẫn thành item và được đếm riêng.
- Thời gian chờ thêm mỗi trang: 0 giây khi phản hồi khối đặt phòng tới (đo 21/12: tới trước lịch 0,80 giây; lời chờ đặt
  trước khi nạp trang nên không nối tiếp thời gian); nếu phản hồi không tới, trang chờ thêm tới thời hạn 20 giây của lời
  chờ, trừ thời điểm hai phản hồi kia đã tới xong — nhiều nhất 20 giây một trang, và không vượt lời chờ lịch 25 giây.
- Số trên màn sau triển khai, đo ở bản chi tiết mới nhất sau lượt 27/12 (lệnh ở `trien-khai.md`): `coverage.notes` của
  `manifest.json` có «giá: a/b» với a lớn hơn 0 (từ 13/12 tới 20/12: 0/108 item); số item có `meta.hasPrice` đúng trong
  bản ấy lớn hơn 0.
- [GIỚI HẠN ĐÃ BIẾT] Bản ghi chi tiết KHÔNG lưu thân phản hồi khối đặt phòng (khuôn item giữ nguyên chờ trả lời `s02-2112-2`).
  Chuỗi giá đọc được chỉ tới `meta.hasPrice` (cờ đúng/sai), dòng log và dòng số đo của lượt — không nằm trong payload. Vì vậy
  bước transform (đang đọc giá ở phản hồi các phần của trang) chưa có giá của trang hình mới cho tới khi thêm khoá payload.
- [GIẢ ĐỊNH] Khoá giá ở khối đặt phòng là `structuredDisplayPrice.primaryLine.price` như trang đo 21/12; nguồn đổi khoá thì
  ca AC-1 (fixture lấy từ bản ghi ấy) vẫn xanh nhưng số đo thật sẽ ra «không có giá» — lệnh đo sau triển khai bắt được.
- [GIẢ ĐỊNH] Khoảng trắng giữa số và dấu ₫ trong chuỗi giá của nguồn là U+00A0 ở cả bản thu 08/12 lẫn bản ghi 21/12; hàm
  kiểm giá nhận mọi khoảng trắng.
