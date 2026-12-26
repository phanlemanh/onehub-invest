---
schema_version: 1
feature: Trả ra phân khu thay cụm — trang dự án, trang tin và API chỉ nói tên phân khu thật, thôi in cụm S1, nút đã nghỉ và loại hàng
slug: phan-khu-thay-cum
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui, api, docs]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-23
design_doc: docs/superpowers/specs/2026-12-23-phan-khu-thay-cum-design.md
---

# Acceptance Contract: phan-khu-thay-cum

## Context

Hàng DA83 trả ra phân khu thay cụm. 23/12 Mạnh chọn «Theo khuyến nghị» cho bốn luật chung (ROADMAP §3 mục 81, PR 846): trả ra ngoài chỉ có
phân khu, một cấp; cụm (S1, S2, R1) là phần đầu tên toà, giữ bên trong kho để đọc tin; loại hàng và đợt mở bán không phải cấp. Hôm nay dòng
«Phân khu» của trang dự án, `subzoneCount` của sổ dự án, dòng «Phân khu» của trang tin và `complexName` của toà ở nút loại hàng vẫn trả mọi
nút `subzone` của danh bạ.

Đích đo được trên bản chép DB máy thu, số tên ở dòng «Phân khu»: Ocean Park 1 từ 25 còn 13, Ocean Park 2 từ 13 còn 12, Smart City từ 11 còn 8,
Grand Park từ 24 còn 11. Lệnh đo nền: `rang/do-nen.mjs`, `rang/thu-luat.mjs`. Bản rà ghi nền Grand Park là 23; hôm nay là 24, đích vẫn 11.

Phụ thuộc: viết mã sau khi PB42 gán dự án cho toà treo sâu vào `main` (cùng sửa sổ dự án và `complexName`), và sau PR 846 (chữ luật).

## Bảng phủ ca (bản chép DB máy thu 23/12 09:31Z, chỉ đọc)

| Ô (nút `subzone`) | Nút | Toà · căn dưới nút | Tin gắn thẳng nút | Trả ra | Ai đọc đầu ra này phía sau | AC |
|---|---:|---|---:|---|---|---|
| Phân khu có tên riêng (52 tên khác nhau) | 54 | 187 · 70.881 | — | tên nút | trang dự án, trang tin, `complexName`, `subzoneCount` → Inventory | AC-1, AC-2 |
| Cụm, tên là phần đầu tên toà, có dấu cụm | 12 | 31 · 18.674 | 1.696 | tên phân khu chứa cụm | trang tin; `complexName` (PB42) | AC-2, AC-6 |
| Tên là phần đầu tên toà, không dấu cụm (R1 Smart City) | 1 | 1 · 2 | 1 | không | như trên | AC-2, AC-5 |
| Nút nghỉ | 7 | 0 | 0 | không | trang dự án, `subzoneCount` | AC-2 |
| Loại hàng, công trình (TMDV, TMDV1, Parking zone, Nhà để xe, Technopark) | 7 | 32 · 2.238 | 0 | không | trang dự án, `complexName`, `subzoneCount` | AC-2, AC-5 |
| Bí danh của một cụm (Sapphire 2) | 1 | 0 | 0 | không | trang dự án, `subzoneCount` | AC-2 |
| Tên y hệt một nút khác cùng dự án (Little HongKong, The Venice; đã tính ở dòng đầu) | 2 cặp | 1 · 19 | 0 | một lần | trang dự án, `subzoneCount` | AC-2 |
| Tên gần giống, khác toà (Rainbow, Ktown; đã tính ở dòng đầu) | 2 cặp | — | 20 | cả hai tên | như trên | AC-1 (Hỏi-4) |
| Cụm có tên riêng (Park Hill Premium) | 0, ca dựng | — | — | tên nút | như trên | AC-2 |
| Nút loại `building` của Grand Park | 3 | 17 · 4.509 | 494 | như hôm nay: trang tin in tên nút, `complexName` rỗng (PB42) | trang tin | ngoài phạm vi, vì DA8 đổi loại nút |

## Tên trả ra (người duyệt chốt danh sách này)

| Dự án | Hôm nay | Còn | Tên còn hiện | Tên thôi hiện |
|---|---:|---:|---|---|
| Vinhomes Ocean Park 1 | 25 | 13 | Biển Hồ, Hải Âu, Hải Đăng, Ngọc Trai, San Hô, Sao Biển, The Beverly, The London, The Paris, The Pavilion, The Sapphire, The Zenpark, The Zurich | nghỉ: London, Paris, Ruby 1, The Sapphire 1, The Sapphire 2 · loại hàng: Parking zone, TMDV, Technopark (Hỏi-2) · cụm: R1, S1, S2 · bí danh của cụm: Sapphire 2 |
| Vinhomes Ocean Park 2 | 13 | 12 | Chà Là, Cọ Xanh, Hải Âu, Kinh Đô Ánh Sáng, Ktown (Hỏi-4), Little HongKong, Ngọc Trai, San Hô, Sao Biển, The Center Point, The K-town, Đảo Dừa | tên y hệt: Little HongKong thứ hai |
| Vinhomes Ocean Park 3 (chưa có trang) | 9 | 8 | Phố Biển, The Venice, Thời Đại, Vịnh Thiên Đường, Vịnh Tây, Vịnh Xanh, Ánh Dương, Đảo Ngọc | tên y hệt: The Venice thứ hai |
| Vinhomes Smart City | 11 | 8 | Canopy, Grand Sapphire, Sakura, Sapphire, Sapphire 3, Sapphire 4, Tonkin, Vinhomes Green Villas | loại hàng: Nhà để xe, TMDV · dạng đầu tên toà: R1 |
| Vinhomes Grand Park | 24 | 11 | 7 LO CN (Hỏi-3), Rainbow (Hỏi-4), The Beverly Solari, The Beverly Solari - The Oasis, The Beverly Solari - The Tropical, The Glory Heights, The Manhattan, The Manhattan Glory, The Opus One, The Origami, The Rainbow | nghỉ: Glory Heights, The Beverly · cụm: S1, S2, S3, S5, S6, S7, S8, S9, S10 · loại hàng: TMDV, TMDV1 |

Phép đo so với danh sách này, ghim ở `rang/ten-da-duyet.json`; không so với đầu ra của luật.

## Criteria

- AC-1 (cross-layer) (trang dự án): Given bản chép DB máy thu trên M5, When mở trang bốn dự án có phân khu, Then dòng «Phân khu» in đúng danh
  sách ở bảng «Tên trả ra»: Ocean Park 1 13 tên, Ocean Park 2 12, Smart City 8, Grand Park 11; không trang nào in tên cụm, tên
  loại hàng hay tên nút nghỉ; dự án không còn tên nào in «Chưa có thông tin».
- AC-2 (luật): Given bảng ca đủ chín ô đầu của bảng phủ, When chạy luật chọn tên phân khu, Then mỗi ô ra đúng cột «Trả ra»; cụm có tên
  riêng ra tên của nó; hai nút khác tên không bao giờ bị gộp (theo Hỏi-4).
- AC-3 (ba bản khớp): Given app, data-api và pipeline mỗi bên một bản luật, When chạy cả ba trên cùng bảng ca gồm mọi nút của số đo nền, Then ba
  bên ra cùng danh sách tên cho từng dự án, và phép hỏi từng nút chạy đủ 85 nút (82 `subzone`, 3 `building`); sửa riêng một bản thì phép kiểm đỏ và gọi tên bản lệch.
- AC-4 (cross-layer) (sổ dự án): Given bản chép DB máy thu, When làm tươi sổ dự án, Then `subzone_count` của mỗi dự án có trang bằng số tên trang dự án
  ấy in ra, và dự án 3 (chưa có trang) là 8; so với sổ tính bằng số cũ, đúng năm dòng đổi (dự án 1, 2, 3, 4, 16), mỗi dòng chỉ khác
  `subzone_count` và giờ đổi; `/v1/projects` trả `subzoneCount` bằng số trong sổ, không bằng số của bảng hồ sơ; dự án không có phân khu giữ nguyên giá trị cũ, kể cả khi rỗng.
- AC-5 (cross-layer) (toà ở nút loại hàng): Given toà ở nút TMDV, Parking zone, Nhà để xe, Technopark hay R1 của Smart City, When gọi `/v1/properties` theo mã toà và
  theo dự án, Then `complexName` là `null`, `projectId` và `subdivisionName` như trước vòng; toà ở phân khu có tên riêng giữ nguyên cả ba trường;
  trên bản chép, đúng 33 toà đổi `complexName` so với bản PB42.
- AC-6 (cross-layer) (trang tin): Given tin gắn thẳng cụm, tin gắn thẳng phân khu, tin gắn thẳng nút loại hàng và tin gắn toà, When mở trang tin, Then tin ở cụm
  hiện tên phân khu chứa cụm (S1 của Ocean Park 1 ra The Sapphire); tin ở phân khu như cũ; tin ở nút loại hàng lùi về chữ «theo tin đăng», không có
  thì bỏ dòng; dòng «Toà» của mọi tin không đổi; tin gắn toà (629 tin ở toà dưới cụm) giữ dòng «Phân khu» như hôm nay, là chữ theo tin đăng, vì Danh bạ
  không cấp phân khu cho tin gắn toà. Trên bản chép, 0 tin công khai ở mọi mức gắn hiện tên cụm lấy từ Danh bạ.
- AC-7 (tài liệu): Given data-api sau vòng này, When đọc `/openapi.json` và trang nhật ký thay đổi, Then `subzoneCount` được tả là số phân khu có
  tên riêng, không gồm cụm và loại hàng; nhật ký nêu cả thay đổi `subzoneCount` lẫn `complexName` rỗng.
- AC-8 (không chạm dữ liệu): Given nhánh của vòng, When so với `main`, Then không tệp nào trong `db/migrations/`, không lệnh ghi nào vào `asset_nodes`, và bản
  chép có `asset_nodes` y nguyên trước và sau mọi phép đo.

## Coverage

- Loại nút: phân khu tên riêng · cụm có dấu · tên dạng mã không dấu · nghỉ · loại hàng · bí danh cụm · tên y hệt · tên gần giống · cụm tên riêng →
  AC-1, AC-2. [CE: 82 nút `subzone` và 3 nút `building` của danh bạ, cộng 85, phân trọn vào bảng phủ]
- Chỗ trả ra: trang dự án · trang tin · `subzoneCount` · `complexName` · tài liệu → AC-1, AC-4, AC-5, AC-6, AC-7. [CE: soát `subzone` trên
  `app/src` ngoài `/ops`, `data-api/src`, `pipeline/lam-tuoi-so-du-an.mjs` 23/12]
- Dự án: có trang và có phân khu (4) · có phân khu chưa có trang (1) · không phân khu (555 có trang) → AC-1, AC-4.
- Bản luật: app · data-api · pipeline → AC-3.

## Out of scope

- `complexName` của 31 toà dưới cụm: PB42 gán dự án cho toà treo sâu.
- Ba nút loại `building` của Grand Park (The Beverly, hai Lumiere): chưa đứng ở dòng «Phân khu», chờ DA8 ba nút Grand Park.
- So giá trên Ops theo phân khu thay cụm, và lời nhắc model còn nói «The Sapphire 1»: hàng 5 và hàng 8 của bản rà 23/12.
- Gộp nút trùng hay đổi loại nút trong danh bạ, view 164, migration, DDL cloud.
- Triển khai data-api: lời riêng của Mạnh.

## Notes

- Hỏi-2, Hỏi-3, Hỏi-4 trả lời khác khuyến nghị thì bảng «Tên trả ra», AC-1, AC-4 và `rang/ten-da-duyet.json` đổi theo trước khi viết mã.
- Đường ra ngoài: trang dự án và trang tin đổi khi `main` triển khai app. `subzoneCount` lên cloud qua nhịp `cloud-sync` thường của PB41. `complexName`
  chỉ đổi khi data-api được triển khai.
- Cho tới khi vòng này lên, giám sát ghi giới hạn cho Inventory: chưa dùng `subzoneCount`.
- Hồ sơ đã ký có phép đo khai các tệp sẽ sửa (`trang-du-an-invest`, `data-api-du-an-cho-inventory`, `du-an-cho-toa-treo-sau`, `hien-toa-phan-khu-nguyen-van`,
  nhóm danh bạ của data-api) có thể thành cũ khi gộp; soát bằng `pre-merge-check` trước lượt gộp.
- Mọi phép đo chạm DB chạy trên DB của riêng lượt ở M5. Đường nền hạ tầng chưa chạy ở S1 vì cùng luật ấy.
- Ngoài-1 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Người dùng cổng và đối tác API không thấy gì khác, nhưng tài liệu nội bộ vẫn tả số phân khu theo cách tính cũ, người làm sau có thể hiểu sai. — `pipeline/mappings.yaml`
- Ngoài-2 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Về sau nếu ai đó sửa luật chọn phân khu ở một nơi mà quên hai nơi còn lại, trang dự án, số phân khu và API có thể nói khác nhau mà không bị chặn ngay. — `app/src/lib/phan-khu-tra-ra.ts`
- Ngoài-3 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Khi sau này có dự án con mang phân khu riêng, trang dự án cha có thể liệt kê nhiều tên hơn con số phân khu trả cho đối tác. — `app/src/lib/projects-public.ts`
- Ngoài-4 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Nếu sau này có dự án lớn chứa dự án con, số phân khu và danh sách tên trên trang có thể không khớp, thậm chí đếm cả tên cụm hay loại công trình. — `app/src/lib/projects-public.ts`
- Ngoài-5 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Người dùng không bị ảnh hưởng; chỉ là hồ sơ nghiệm thu ghi số cũ của Grand Park lệch một đơn vị so với số đo được, người chấm có thể bối rối. — `_acceptance/phan-khu-thay-cum/evals.yaml`
- Ngoài-6 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Lời hứa dòng Toà trên trang tin không đổi chưa được kiểm trên dữ liệu thật, nên nếu có sai lệch thì người xem tin mới là người phát hiện. — `_acceptance/phan-khu-thay-cum/rang/tin-that.mts`
- Ngoài-7 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Phép soát có thể không phát hiện nếu một chỗ khác vẫn lấy số phân khu cũ, khi đó người dùng hoặc đối tác có thể thấy con số chưa lọc cụm. — `_acceptance/phan-khu-thay-cum/rang/that.mts`
- Ngoài-8 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Một phép thử cũ về việc API không trả tên cụm nay không còn chứng minh được là nó biết báo lỗi, nên lỗi tái phát ở API có thể lọt. — `data-api/test/toa-treo-sau-that.test.ts`
- Ngoài-9 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Phép kiểm chống đổi kết quả mong đợi của các phép thử cũ có kẽ hở, nên một thay đổi kỳ vọng ở vài dòng có thể không bị phát hiện. — `_acceptance/phan-khu-thay-cum/rang/chay.sh`
