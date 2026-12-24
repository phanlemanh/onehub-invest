# PB44 đất trả nhóm Land — thiết kế

Căn cứ: ROADMAP §3 mục 81 (lời Mạnh 23/12, 14:06:28 giờ Việt Nam, «Theo khuyến nghị»), hàng 3 ở mục 6 của
[bản rà](../../research/ra-soat-bon-luat-chung-2312.md), câu 4 của [luật loại hình](../../research/bon-luat-chung-2312/loai-hinh.md).

## Vì sao

API trả mọi tin bán đất với loại con `Unimproved Land`. RESO DD 2.1 định nghĩa từ ấy là «Commercial land that has not been built upon or
improved» (`dd.reso.org`, trang lookup PropertySubType, đọc 24/12), tức đất thương mại chưa xây. Đất ở, đất nền, đất nông nghiệp ở Việt Nam
không phải thứ đó. Nhóm đúng là `PropertyType` = `Land`, và RESO không có loại con nào cho đất ở nên loại con để trống.

## Ai đang đọc giá trị cũ

Dò `git grep -i unimproved` và mọi bên đọc `property_type`, `standard_lookup_value`, `PROPERTY_SUB_TYPE` trên main `93fd5193b`.

| Bên đọc | Đọc gì | Đổi gì |
|---|---|---|
| `/v1/listings`: danh sách, chi tiết, lọc giá tốt | `BANG_LOAI_HINH` ở `data-api/src/contract/listing.ts:109` | loại con thành trống |
| `/v1/properties`: căn trong danh bạ | `PROPERTY_SUB_TYPE` ở `data-api/src/contract/property.ts:79`, bản sao ở `pipeline/mappings.yaml:1229` | đổi bảng; hôm nay 0 căn mang loại đất |
| Bộ lọc của API | không có tham số lọc theo loại hình | không đổi |
| `/v1/price-stats`, `/v1/markets`, `/v1/projects` | không trả loại con | không đổi |
| Tài liệu: `/openapi.json`, `/docs`, `data-api/README.md:174` | chữ mô tả lấy `Unimproved Land` làm ví dụ | viết lại |
| Trang tin, trang dự án, bộ lọc của cổng Invest; Ops | mã nội bộ `land` và nhãn «Đất» | không đổi |
| Bảng tra `ref_lookup` ở DB máy thu | `standard_lookup_value`; chỉ `vocab.mjs --check-db` đọc | một dòng, qua migration |
| Bảng `ref_lookup` trên cloud | app chỉ đọc nhãn, không đọc giá trị chuẩn | để nguyên, cần lời riêng |
| Ba test của app đối chiếu API với màn | suy mã nội bộ từ `Unimproved Land` | suy từ `propertyType` = `Land` |

## Đối tác Inventory

- `propertyType` của tin bán đất đã là `Land` và không đổi, nên ai đọc nhóm thì không phải sửa. Chỉ ai so đúng chữ `Unimproved Land` ở
  `propertySubType` mới phải đổi.
- Theo gói 23/12, Inventory **chưa** lấy loại hình từ API này (hàng DT-11 của họ chưa lấy). Kho của họ tự ghi cùng từ sai ở ba bảng, hai khuôn
  trao đổi và ontology; họ sửa ở kho họ, không phụ thuộc hàng này.
- Đổi trước khi họ bắt đầu đọc là rẻ nhất.

## Cách làm

1. `data-api/src/contract/listing.ts`: ô `land` của `BANG_LOAI_HINH` từ `["Land", null, "Unimproved Land", null]` thành
   `["Land", "Land", null, null]`. Ô thứ hai là nhóm của tin cho thuê (Hỏi-1).
2. `data-api/src/contract/property.ts` và `pipeline/mappings.yaml` mục `property_sub_type`: `land: null`.
3. `pipeline/mappings.yaml` mục `enums.property_type`: `dd_lookup: "Land (PropertyType)"`, cùng khuôn với dòng `commercial` đang có.
4. Migration mới, số 184 (giám sát cấp 24/12): `INSERT INTO ref_lookup … ON CONFLICT … DO UPDATE` đúng một dòng `property_type · land`, ở cấp ngoài
   cùng của tệp. Không dùng `UPDATE`: bộ rút của `pipeline/scripts/vocab-db.itest.mjs` chỉ đọc câu `INSERT INTO ref_lookup`, dùng `UPDATE`
   thì ca khớp sổ đỏ. Kèm tệp lùi ở `db/migrations/lui/`.
5. Mô tả ở `/openapi.json` và README, phần tin rao: đất nhận ra bằng `propertyType` = `Land`, loại con để trống. Phần căn thì không: phần tử
   căn chỉ có `propertySubType`, không có `propertyType`, nên căn loại đất ra trống như nhà và mặt bằng. Không thêm `propertyType` cho căn ở
   hàng này; mở khi danh bạ có lô đất thật.
6. Phiên bản và nhật ký: xem mục dưới.

Không ghi lại dòng tin nào: loại con được suy lúc trả ra, DB chỉ giữ mã nội bộ `land`. Không đổi `sync-cloud`.

## Phiên bản API nào mang thay đổi

Trang `/docs/changelog` hứa: đổi ý nghĩa một trường thì tăng phiên bản và ghi trước khi có hiệu lực. `vnre.io` đang chạy 0.3.0; PB42 gán dự án
cho toà treo sâu giữ 0.3.1. Hàng này thuộc **bản kế sau 0.3.1**.

- Lúc viết mã, nếu bản kế ấy đã có mục trong nhật ký mà chưa lên `vnre.io` thì thêm dòng vào mục đó; chưa có thì mở mục mới. Test nhật ký đòi hai
  phiên bản không cùng ngày, nên không mở hai bản trong một ngày.
- Mở mục mới thì cần hai commit theo thứ tự: đổi `API_VERSION`, rồi ghi SHA của commit ấy vào nhật ký. Test nhật ký soát đúng commit đặt phiên
  bản và ngày của nó, nên gộp PR bằng merge commit, không squash.
- PB42 có ca ghim `API_VERSION` bằng 0.3.1 ở `docs-tham-chieu.test.ts`; hàng này nới ca ấy sang soát mục 0.3.1 của nhật ký.
- Dòng `streetName` của PB43 số nhà không ra ngoài cũng thuộc bản kế sau 0.3.1. Hàng này ghi luôn nếu PB43 đã vào main và dòng ấy chưa có.
- Đẩy bản mới lên `vnre.io` và đồng bộ kho công khai là lời riêng của Mạnh. Tới lúc ấy khách vẫn nhận giá trị cũ.

## Thứ tự với hàng khác

| Hàng | Quan hệ |
|---|---|
| PB42 gán dự án cho toà treo sâu (PR 857) | làm sau: cùng sửa `property.ts`, README, nhật ký và số phiên bản |
| PB43 số nhà không ra ngoài | làm sau: cùng sửa `listing.ts` và README, khác dòng |
| DA83 trả ra phân khu thay cụm | không chờ nhau; cùng chạm nhật ký, ai vào sau thì lấy main một lần |
| DA12 thấp tầng mỗi nhà một toà | không chạm: DA12 đổi nhà và căn, không đổi đất |
| PH5 `property_subtype` theo RESO, hàng tách loại nhà theo cách xây | cùng bảng, khác dòng (`house`, `commercial`) |

## Áp lên DB máy thu sau khi gộp

Một dòng bảng tra. Hồ sơ áp viết ở S3 với đủ năm thứ: lệnh áp, số chạy thử trên M5, sao lưu dòng cũ, tệp lùi, lệnh kiểm sau
(`node pipeline/vocab.mjs --check-db` ra 0 lệch). Giữa lúc gộp và lúc áp, lệnh kiểm ấy báo một lệch; không bộ chạy nào đọc nó.

## Số đo nền

Bản chép DB máy thu trên M5, chỉ đọc, `_acceptance/dat-tra-nhom-land/probes/do-nen.mjs`.

Đo 24/12; tin thấy sau cùng trong bản chép là 23/12 13:47 giờ Việt Nam.

| | Bán đất | Cho thuê đất |
|---|---:|---:|
| API trả, gồm cả tin cũ | 15.371 | 671 |
| Thấy trong 30 ngày | 4.967 | 284 |
| Đang hiện trên trang tin | 4.366 | 270 |

- Mọi tin đất đều từ S06. Trong bộ lọc giá tốt từ 5% có 4.853 tin bán đất.
- Bản rà 23/12 ghi 4.378 và 268: gần đúng dòng cuối, không phải số API trả.
- Danh bạ: 0 trên 310.392 căn mang loại đất, và chưa có phát biểu loại đất nào cho căn.
- Không view hay hàm nào trong DB đọc giá trị chuẩn của bảng tra.
- Cloud, nơi `vnre.io` đọc, chưa đếm.
