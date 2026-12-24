---
schema_version: 1
feature: Tên đường trên API và trang tin không còn số nhà, số ngõ; tên đường có số như «3 Tháng 2» vẫn nguyên (PB43)
slug: so-nha-khong-ra-ngoai
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api, ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-23
design_doc: docs/superpowers/specs/2026-12-23-so-nha-khong-ra-ngoai-design.md
---

# Acceptance Contract: so-nha-khong-ra-ngoai

## Context

Ô đường của tin S06 lẫn số nhà và số ngõ. API trả nguyên ô ở `streetName`; trang tin chỉ cắt số ở đầu chuỗi và làm hỏng tên đường bắt đầu
bằng số. Đo 23/12 trên bản chép DB máy thu: 10.664 tin ở API và 2.931 tin ở trang tin đang lộ. ROADMAP §3 mục 81 ghi chưa hỏi Mạnh bỏ
tới đâu, nên hợp đồng này viết theo khuyến nghị của Hỏi-1 (cả hai mặt) và Hỏi-2 (bỏ số, giữ chữ ngõ, hẻm). Mạnh chọn khác thì sửa đúng
các tiêu chí ở bảng «Chọn khác thì sửa gì» trước khi duyệt.

Source input: hàng 12, mục 6 của `docs/research/ra-soat-bon-luat-chung-2312.md` (PR 846); giám sát giao 23/12.

## Criteria

- AC-1: Given ô đường mang số nhà ở đầu, ở giữa hay ở cuối («12 Phố Huế», «458/3A Minh Khai», «Số nhà 17 …», «Số 45 Đường …»,
  «Lô A1-2 đường …», «Trần Phú 123/4»), When gọi `tenDuong`, Then số nhà không còn, tên đường và phần phường, quận đứng sau giữ nguyên;
  ô chỉ có số («12», «Số 12», «45/6») trả `null`. Số có gạch chéo chỉ là tên đường khi thuộc danh sách ngày đóng ở AC-2 VÀ là trọn
  phần tên của đoạn: «30/4» và «Đường 30/4» giữ, «30/4 Phan Văn Hớn» và «Trần Phú 30/4» bỏ số.
- AC-2: Given tên đường tự nó mang số, đủ mười hai họ (đường số · quốc lộ · tỉnh lộ, ĐT · hương lộ · liên khu, liên ấp · đường huyện,
  ĐH, DX · vành đai · mã chữ kèm số như «D2» · địa danh kèm số như «Thạnh Lộc 15» · «Tháng N» · ngày như «30/4» · đường số kèm chữ như
  «Đường 379A»), When gọi `tenDuong`, Then đầu ra bằng đầu vào từng ký tự; đứng sau số nhà hay cụm hẻm thì phần tên ấy còn nguyên trong
  đầu ra («Hẻm 45 Đường số 10» ra «Hẻm Đường số 10»). Danh sách ngày đóng: 3/2, 8/3, 26/3, 30/4, 1/5, 19/5, 27/7, 2/9, 23/9, 22/12.
- AC-3: Given ô có cụm ngõ, ngách, hẻm hay kiệt kèm số, đứng ở bất kỳ chỗ nào, When gọi `tenDuong`, Then số của cụm không còn và chữ của
  cụm đứng trước tên đường: «Hẻm 254 Phạm Văn Chiêu» ra «Hẻm Phạm Văn Chiêu», «Tôn Thất Tùng hẻm 86» ra «Hẻm Tôn Thất Tùng», cụm lồng
  nhau giữ chữ của cụm gần đường nhất; «Lý Thường Kiệt» và «Ngõ Hòa Bình» không đổi, kể cả khi có số nhà trước hay sau («Lý Thường Kiệt 123/4» ra «Lý Thường Kiệt»); ô chỉ có cụm («Hẻm 45») trả `null`.
- AC-4: Given năm tin cấy trên DB thử (số nhà đầu chuỗi · số nhà sau chữ · cụm hẻm · chỉ có số · «3 Tháng 2»), When gọi danh sách, chi
  tiết, lọc căn giá tốt và lọc theo dự án của `/v1/listings`, Then `streetName` đúng bảng viết trước ở cả bốn đường và mọi khoá khác của
  phần tử không đổi.
- AC-5: Given cùng năm tin, When đọc danh sách tin, trang chi tiết, khối tin của trang dự án và route `/api/v1/listings` của app, Then
  tên đường đúng cùng bảng, HTML không chứa số đã cấy, tin không còn tên đường thì không có dòng «Đường»; trang deal của Ops vẫn thấy ô
  gốc.
- AC-6: Given hai bản `ten-duong.ts` ở `app` và `data-api`, When so băm, Then bằng nhau; sửa một bản mà quên bản kia thì test đỏ.
- AC-7: Given bản chép DB máy thu trên M5, When chạy hàm thật của hai gói trên mọi tin mỗi mặt trả ra, Then số tin còn lộ số nhà hay số
  ngõ, đếm bằng bộ dò viết riêng, từ 10.664 xuống tối đa 30 ở API và từ 2.931 xuống tối đa 30 ở trang tin, in từng tin còn sót (số đã
  che); phần tên đường mang số (các họ ở AC-2) còn nguyên trong đầu ra ở mọi tin; đầu ra khác `null` giữ đủ các từ chữ của tên đường ở
  đầu vào, trừ từ chỉ số nhà, lô và cụm ngõ, số tin vi phạm bằng 0; dòng riêng in số tin có số trần ở cuối tên, giữ theo phạm vi; mọi
  ô thành `null` chỉ thuộc bốn dạng: chỉ có số, chỉ có cụm ngõ, chỉ có dấu câu, số nhà cùng phường, quận mà không có tên đường. Số «từ» đo lại lúc chấm vì tin thay đổi hằng ngày.
- AC-8: Given `/openapi.json` và `data-api/README.md`, When đọc mô tả `streetName`, Then cả hai nói số nhà, số ngõ đã bỏ và trường có thể
  `null`; README không còn hứa chữ nguyên văn cho trường này.
- AC-9: Given app chạy trên bản chép DB, When mở trang tin của một tin hẻm, một tin có số nhà, một tin «3 Tháng 2» hay «30/4» và một trang danh sách,
  Then dòng «Đường» và dòng vị trí đọc đúng AC-1, AC-2, AC-3; ba khung ở 1280 px sáng, khung «3 Tháng 2» ở 390 px tối.
- AC-10: Given diff từ merge-base với `origin/main`, When soát, Then tệp đổi chỉ thuộc `data-api/src/lib/ten-duong.ts`,
  `data-api/src/routes/listings.ts`, `data-api/src/contract/listing.ts`, `data-api/README.md`, `data-api/test/**`,
  `app/src/lib/ten-duong.ts`, `app/src/lib/offers-public.ts`, `app/tests/**`, hồ sơ này, design doc, plan, hàng PB43 của lộ trình, hai
  bản đồ máy sinh và sổ giới hạn `_acceptance/so-gioi-han.tsv` (chỉ thêm dòng của hồ sơ này, không mất dòng cũ nào); mọi test data-api và typecheck xanh.

## Chọn khác thì sửa gì

| Mạnh chọn | Tiêu chí đổi | Phép đo đổi |
|---|---|---|
| Hỏi-1: chỉ API | bỏ AC-5, AC-6, AC-9; AC-7, AC-10 bỏ phần trang tin | bỏ E5, E6, E9; sửa E7, E11 |
| Hỏi-2: chỉ bỏ số nhà | AC-3 thành «cụm ngõ giữ nguyên cả số»; AC-4, AC-5, AC-7, AC-8, AC-9 bỏ phần số ngõ | sửa E3, E4, E5, E7, E8, E9 |
| Hỏi-2: bỏ trọn cụm ngõ | AC-3 đổi đầu ra thành tên đường trần; bảng của AC-4, AC-5, AC-9 đổi theo | sửa E3, E4, E5, E9 |

## Coverage

- Trục A, dạng số trong ô: số nhà (đầu, giữa, cuối, gạch chéo, lô) · cụm ngõ (4 loại × 5 chỗ đứng) · tên đường mang số (12 họ) · chỉ
  có số · ngày · bề rộng · dạng ghép (12 họ tên có số × 3 tiền tố) → AC-1, AC-2, AC-3 [thước CE: bảng 2.396 hình dạng của 47.130 ô có chữ số, đo 23/12 trên bản chép DB máy thu]
- Trục B, mặt đưa ra ngoài: bốn đường của API · bốn đường của app → AC-4, AC-5 [thước CE: `git grep street_raw` trên `data-api/src` và
  `app/src`; các chỗ còn lại đều ở Ops]
- Trục C, dữ liệu thật: còn sót · cắt nhầm · mất hẳn dòng → AC-7
- Trục D, chữ cho người dùng: mô tả API → AC-8; màn → AC-9
- Trục E, không gãy phần cũ: hai bản lệch nhau → AC-6; phạm vi, test cũ → AC-10

## Out of scope

- Ô đường trên Ops và trên cloud (`street_raw`): giữ nguyên vì người duyệt và bước gắn căn cần địa chỉ gốc.
- Số nhà nằm trong ô toà (`buildingName`, 14 tin), chữ bài hay ảnh.
- Triển khai bản API mới lên `vnre.io`: cần lời riêng của Mạnh.
- Số trần ở cuối tên đường, như «An Thượng 2», «Bàu Cát 4»: giữ. Dạng này có ở 8.899 tin API và 3.456 tin trang tin, phần lớn là tên
  đường thật; nhiều nhất 817 và 336 tin có thể là số nhà, vẫn lọt ra ngoài.
- Bỏ phần phường, quận, thành phố lặp ở cuối ô đường.

## Notes

- Không migration, không ghi DB, không đổi `pipeline/`. Không có gì phải áp sau khi gộp.
- Đường nền chạy trọn 23/12 trên M5, cây `646bf925c` (main `41730598d` cộng hồ sơ, chưa có mã của hàng): bộ test và lưới trước-gộp xanh.
  Chân đỏ duy nhất là ba tệp kit chép trong kho lệch bản cài: kho đã chép lớp CI của kit 3.11.0 (HT79), đợt còn chạy 3.10.0. Không thuộc hàng này.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-24:
  - AC-1: số nhà viết dính liền tên đường có tiếng đầu hai chữ cái làm mất tiếng đầu của tên; «45Lê Lợi» hiện thành «Lợi».
  - AC-7: phép đo trên dữ liệu thật không thấy kiểu mất chữ ấy, nên con số «mất chữ của tên đường: 0» chưa chứng minh trọn vế đó.
  - AC-3: số nhà, số hẻm đứng trước tên đường «Tháng N» vẫn ra ngoài, như «45 Tháng 8», «Hẻm 86 Tháng Tám»; phép đo không đếm các ô này.
  - Ngoài-1: lịch sử thay đổi của API chưa có dòng về tên đường; phải có trước khi đẩy bản mới lên vnre.io.
  - Ngoài-2: sửa phép đo của hai tiêu chí so băm và số thật thì kết quả cũ chưa bị coi là cũ.
  - Ngoài-3: bài kiểm quét rộng có thể không báo khi đầu ra còn sót một mẩu số nhà.
  - Ngoài-4: ba phép đếm trên dữ liệu thật chưa được chứng là biết đỏ.
  - Ngoài-6: bài kiểm «khoá khác của tin không đổi» so bản mới với chính bản mới.
