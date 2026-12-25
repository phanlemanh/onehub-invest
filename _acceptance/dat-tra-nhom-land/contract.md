---
schema_version: 1
feature: API trả tin đất đúng nhóm Land của RESO, loại con để trống, thôi mượn tên «Unimproved Land» của đất thương mại (PB44)
slug: dat-tra-nhom-land
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api, docs]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-24
design_doc: docs/superpowers/specs/2026-12-24-dat-tra-nhom-land-design.md
---

# Acceptance Contract: dat-tra-nhom-land

## Context

API trả mọi tin bán đất kèm loại con `Unimproved Land`, từ RESO chỉ dành cho đất thương mại chưa xây. 23/12 Mạnh chọn «Theo khuyến nghị» cho
bốn luật chung (ROADMAP §3 mục 81): tin bán đất trả nhóm `Land`, loại con để trống. Lời ấy không phủ việc đổi mã, dữ liệu hay
`pipeline/mappings.yaml`, nên hàng này đi cổng riêng.

Hạng T3 chỉ vì bảng tra từ vựng đổi qua một migration, đổi đúng một dòng. Không tin nào phải ghi lại.

Source input: hàng 3, mục 6 của `docs/research/ra-soat-bon-luat-chung-2312.md`; giám sát giao 24/12.

Phụ thuộc: viết mã sau khi PB42 gán dự án cho toà treo sâu và PB43 số nhà không ra ngoài vào `main` (cùng tệp hợp đồng và nhật ký API).

## Bảng phủ ca

Đếm 24/12 trên bản chép DB máy thu ở M5 (tin thấy sau cùng: 23/12 13:47 giờ Việt Nam), `probes/do-nen.mjs`. Bản rà 23/12 ghi 4.378 và 268: đó là tin
**đang hiện** trên trang tin; API trả cả tin cũ nên số bị chạm lớn hơn. Cloud, nơi `vnre.io` đọc, chưa đếm.

| Ô | Số đếm | Hôm nay trả | Sau hàng này | Ai đọc đầu ra này phía sau | AC |
|---|---:|---|---|---|---|
| Tin bán đất API trả (đang hiện 4.366; trong bộ lọc giá tốt từ 5%: 4.853) | 15.371 | `Land` · `Unimproved Land` | `Land` · trống | khách API, Inventory | AC-1, AC-6 |
| Tin cho thuê đất API trả (đang hiện 270) | 671 | trống · trống | `Land` · trống (Hỏi-1) | khách API, Inventory | AC-2, AC-6 |
| Căn danh bạ mang loại đất, trong 310.392 căn | 0 | `Unimproved Land` | trống | khách API | AC-4 |
| Tin loại khác, bán và thuê dài hạn | 226.598 | như bảng cũ | không đổi | khách API | AC-3, AC-6 |
| Dòng «đất» của bảng tra ở DB máy thu | 1 | `UnimprovedLand` | `Land (PropertyType)` | chỉ lệnh so DB với sổ | AC-5 |
| Tin đất trên trang tin và Ops | — | chữ «Đất» | chữ «Đất» | người mua, người vận hành | AC-9 |

## Criteria

- AC-1: Given một tin bán đất có hạng giá, When đọc qua danh sách, chi tiết và lọc giá tốt của `/v1/listings`, Then ở cả ba đường
  `propertyType` là `Land` và `propertySubType` là `null`.
- AC-2: Given một tin cho thuê đất, When đọc qua ba đường ấy, Then `propertyType` là `Land`, `propertySubType` là `null`; `kind` là
  `rent_lt` và giá nằm ở `leaseAmount` như cũ.
- AC-3: Given ma trận loại tin × loại hình của API (15 ô), When so với mã ở mốc trước hàng này, Then chỉ hai ô đất đổi; căn hộ, nhà, mặt bằng, phòng,
  chưa rõ và thuê ngắn hạn giữ nguyên; tin có loại hình trống, chưa rõ hay ngoài sổ từ vựng không được trả nhóm `Land`. (15 là số ô của bảng, không
  phải ngưỡng.)
- AC-4: Given một căn trong danh bạ mang loại đất, When đọc một căn hay tra theo mã ở `/v1/properties`, Then `propertySubType` là `null`; bảng
  đổi ở API và ở sổ từ vựng giống nhau. Phần tử căn không có `propertyType`, nên với căn loại đất khách không còn dấu nào là đất; tài liệu
  nói đúng điều ấy.
- AC-5: Given DB có mọi migration trước đó, When áp migration của hàng, Then đúng một dòng bảng tra đổi (loại hình · đất) sang `Land
  (PropertyType)`, nhãn «Đất» giữ nguyên; áp lần hai không đổi gì; lệnh so DB với sổ từ vựng ra 0 lệch; tệp lùi trả đúng dòng cũ.
- AC-6: Given bản chép DB máy thu trên M5, When dựng mọi tin bán và thuê dài hạn mà API trả bằng mã mới và mã cũ, Then số tin mang
  `Unimproved Land` từ 15.371 xuống 0, số tin nhóm `Land` từ 15.371 lên 16.042, và không trường nào khác của tin nào đổi. Số đếm lại lúc
  chấm vì tin thay đổi hằng ngày.
- AC-7: Given `/openapi.json`, các trang `/docs` và README của API, When đọc phần loại hình của tin và của căn, Then không chỗ nào còn nêu
  `Unimproved Land` (trừ dòng nhật ký kể thay đổi). Phần tin rao, ở cả mô tả trường lẫn README, có câu «Land listings carry no
  propertySubType; read propertyType = Land» hay câu tiếng Việt cùng nghĩa; phần căn không chép câu ấy vì căn không có `propertyType`.
- AC-8: Given lời hứa ở `/docs/changelog` rằng đổi ý nghĩa thì tăng phiên bản và ghi trước, When mở trang ấy ở cây của hàng, Then phiên bản
  lớn hơn 0.3.1 và mục đầu có dòng về đất; có thêm dòng `streetName` nếu PB43 đã vào `main`.
- AC-9: Given ba phép thử đối chiếu API với màn của app, When chạy trên mã mới, Then xanh và có một tin đất đi qua; người xem trang tin và Ops
  vẫn thấy chữ «Đất».
- AC-10: Given diff từ merge-base với `origin/main`, When soát, Then tệp đổi chỉ thuộc `data-api/src/contract/{listing,property,openapi}.ts`,
  `data-api/src/docs/tham-chieu.ts`, `data-api/README.md`, `data-api/test/**`, `pipeline/mappings.yaml`, một migration mới và tệp lùi của nó,
  ba test của app ở AC-9, hồ sơ này, design doc, plan, ROADMAP, hàng PB44 của lộ trình, hai bản đồ máy sinh và sổ
  `_acceptance/so-gioi-han.tsv` do bộ công cụ tự ghi (chỉ thêm dòng của hồ sơ này); mọi test data-api và typecheck xanh.

## Chọn khác thì sửa gì

| Mạnh chọn | Tiêu chí đổi | Phép đo đổi |
|---|---|---|
| Hỏi-1: để tin cho thuê đất trống nhóm như hôm nay | bỏ AC-2; AC-3 còn một ô đổi; AC-6 số nhóm `Land` giữ 15.371; AC-7 câu dẫn chỉ nói tin bán | bỏ E2; sửa E3, E6, E7 |

## Coverage

- Trục A, loại tin × loại hình: 2 loại tin × 7 loại hình, cộng thuê ngắn hạn = 15 ô → AC-1, AC-2, AC-3 [thước CE: ma trận 15 ô của
  `data-api/test/listing-reso.test.ts`]
- Trục B, đường trả ra: ba đường tin, hai đường căn → AC-1, AC-2, AC-4 [thước CE: `git grep` hai bảng đổi trên `data-api/src`]
- Trục C, chỗ giữ từ vựng: sổ, bảng tra ở DB, bản sao ở API, tài liệu, nhật ký → AC-4, AC-5, AC-7, AC-8 [thước CE: `git grep -i
  unimproved` ở main 93fd5193b, bảng «Ai đang đọc giá trị cũ» của design doc]
- Trục D, dữ liệu thật → AC-6
- Trục E, không gãy phần cũ: màn và Ops → AC-9; phạm vi, test cũ → AC-10

## Out of scope

- Đẩy bản API mới lên `vnre.io` và đồng bộ kho công khai: cần lời riêng của Mạnh. Tới lúc ấy khách vẫn nhận giá trị cũ.
- Dòng tương ứng của bảng tra trên cloud: ghi dữ liệu cloud cần lời riêng của Mạnh. App trên cloud chỉ đọc nhãn «Đất» nên không ai thấy khác.
- Nhận ra đất thương mại chưa xây để trả đúng `Unimproved Land`: kho chưa có dấu nào tách loại đất này. Mọi tin đất để trống loại con.
- Mục đích sử dụng đất (đất ở, đất nông nghiệp) theo `CurrentOrPossibleUse` của RESO: chưa có trường, là việc khác.
- Loại con của nhà riêng và mặt bằng: thuộc hàng tách loại nhà theo cách xây, chờ DA12 thấp tầng mỗi nhà một toà.
- Kho onehub-inventory tự ghi cùng từ sai ở kho họ: họ sửa ở kho họ.

## Notes

- Hợp đồng đã ký 27/11 của API (`data-api-hop-dong-reso-dd-2-1`, AC-4) có liệt `Unimproved Land`. Lời ấy đã bị thay ở ROADMAP §3 mục 81,
  dòng 8; hồ sơ cũ không sửa.
- «Mã cũ» ở AC-3 và AC-6 là một commit cố định của `main`, ghi vào `rang/moc.txt` lúc bắt đầu viết mã, để chạy lại sau khi gộp vẫn đúng.
  AC-10 so với merge-base nên chỉ có nghĩa trước khi gộp.
- Số migration: 184, giám sát đã ghi sổ 24/12; chỉ viết tệp sau khi Mạnh duyệt Cổng Phạm vi và Cổng 1.5. Áp lên DB máy thu sau khi gộp, đi theo chữ ký Cổng Bằng chứng.
- Giới hạn đã biết: `pipeline/scripts/vocab-db.itest.mjs` đỏ sẵn trên `main` từ migration 081 (07/11), vì bộ rút của nó không đọc được một câu nạp
  ngoài cấp ngoài cùng, và không bộ test nào gọi tệp ấy. Hàng này không sửa; việc sửa là HT96 test từ vựng đọc hết migration (giám sát cấp mã 24/12, chưa
  mở).
- Giới hạn đã biết, thêm sau chữ ký theo lời giám sát 25/12 (Mạnh chưa chọn mục này): ba bộ test ở E11a, E11b, E11c của hồ sơ GT5 gom tin hai
  tầng (`khoa-gom-hai-tang`) không chạy lại cho hồ sơ ấy với thay đổi của PB44 ở `pipeline/mappings.yaml` và ba test của app. HT89 vào `main` trước nên
  lưới không xét lại GT5; CI của PR 873 vẫn chạy bộ test app và pipeline trên mã có PB44.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-25:
  - Ngoài-1: ghi chú đầu migration 184 nói bảng tra chỉ có ở máy thu, thực ra cloud cũng có và dòng đất ở đó chưa đổi.
  - Ngoài-2: thẻ duyệt phạm vi ghi không màn nào trên cloud đọc dòng này, thực ra hồ sơ Người ở Ops có đọc nhãn «Đất»; người xem không thấy khác.
  - Ngoài-3: khi chạy thử trên máy phụ mà ổ đĩa gần đầy, lớp canh chỉ dừng một lần rồi thôi.
  - Ngoài-4: phép thử hoàn tác không phát hiện được nếu bản hoàn tác lỡ đổi thứ tự sắp xếp của bảng tra.
  - Ngoài-5: phép soát «lộ trình chỉ đổi hàng PB44» chưa được chứng là biết đỏ.
