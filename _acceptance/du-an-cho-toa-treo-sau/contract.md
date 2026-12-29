---
schema_version: 1
feature: Gán dự án cho toà treo sâu — /v1/properties và sổ dự án leo tới dự án gần toà nhất bằng một luật, hai đường nói cùng một số
slug: du-an-cho-toa-treo-sau
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api, docs]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-23
design_doc: docs/superpowers/specs/2026-12-22-du-an-cho-toa-treo-sau-design.md
---

# Acceptance Contract: du-an-cho-toa-treo-sau

## Context

Hàng PB42 gán dự án cho toà treo sâu. 48 toà (23.183 căn đang dùng) của hai dự án không được gán dự án trên data-api, vì luật có từ
DN4 chỉ nhận toà treo ở dự án hoặc ở phân khu con trực tiếp của dự án. `/v1/properties` trả `projectId`, `subdivisionName` rỗng cho
48 toà ấy; `/v1/projects` đếm thiếu `buildingCount`, `unitCount` của hai dự án. PB41 giữ luật cũ để hai đường nói cùng một số
(`_acceptance/data-api-du-an-cho-inventory/ap.md`). Vòng này đổi luật ở cả hai đường cùng lúc: dự án là «dự án gần toà nhất»
(L11, `docs/architecture/mo-hinh-danh-ba-du-an.md` §3.2), và `complexName` của toà là tên phân khu, không bao giờ là tên cụm.

**Mở lại 23/12.** Bản Mạnh duyệt 22/12 ghi `complexName` là «phân khu hay cụm gần toà nhất», theo câu L11 lúc ấy. 23/12 lúc 14:06
Mạnh chọn «Theo khuyến nghị» ở phiên rà bốn luật chung: trả ra ngoài chỉ có phân khu, cụm (S1, S2, R1) giữ bên trong kho (ROADMAP §3
mục 81, PR 846). Hai tiêu chí đổi: AC-1 và AC-9. Bảy tiêu chí còn lại giữ nguyên chữ đã duyệt.

Căn cứ: bảng luật L1–L12 (§3.2); đo chỉ đọc trên DB máy thu 22/12 (design doc §2). Đứng trên PB41: S2 chỉ mở khi PB41 đã vào main.

## Bảng phủ ca (số từ DB máy thu 22/12, chỉ đọc)

| Ô | Toà · căn | Theo L1–L12 | Ai đọc đầu ra này phía sau | AC |
|---|---|---|---|---|
| Toà treo ở dự án | 645 · 214.086 | đúng | `/v1/properties`, sổ → `/v1/projects` | AC-4 |
| Toà treo ở phân khu con trực tiếp của dự án | 220 · 73.121 | đúng | như trên | AC-4 |
| Toà treo ở cụm dưới phân khu (3 cụm, dự án mã 1) | 31 · 18.674 | đúng: cụm là nút bên trong, không trả ra ngoài (mục 81) | Inventory: `projectId`, `complexName`, `?project=`, `buildingCount`, `unitCount` | AC-1, AC-3, AC-5 |
| Toà treo ở nút loại `building` dưới dự án (nút 21, 23 của dự án mã 16) | 17 · 4.509 | sai (L1); dữ liệu sửa ở DA8 | như trên | AC-2, AC-3, AC-5 |
| Dự án con có cha | 0 (fixture; đón DA8) | L2, L11 | toà về dự án con | AC-4 |
| Đường leo không tới `project`, vòng, quá sâu | 0 (fixture) | — | không ai: `projectId` rỗng, không lỗi | AC-4 |
| Nút nghỉ trên đường leo | 0 | — | ngoài phạm vi (giữ hành vi PB41) | — |
| Tổng | 913 · 310.390 (luật cũ nhận 865 · 287.207) | | | AC-7 |

## Criteria

- AC-1 (toà ở cụm): Given một toà treo ở cụm, cụm dưới phân khu, phân khu dưới dự án, When gọi `/v1/properties` theo UPI của toà,
  theo `?project=` của dự án và theo mã một căn của toà, Then phần tử toà có `projectId` là mã dự án, `subdivisionName` là tên dự án,
  `complexName` là tên phân khu (nút phân khu con trực tiếp của dự án ấy), không phải tên cụm, giống nhau ở cả ba lời gọi. Trên bản
  chép DB máy thu, 31 toà ở ba cụm mang tên hai phân khu chứa cụm (nút 31, 34), 0 toà mang tên cụm.
- AC-2 (toà ở nút loại `building`): Given một toà treo ở nút loại `building`, nút đó dưới một dự án, When gọi `/v1/properties` theo
  UPI, Then `projectId`, `subdivisionName` là của dự án ấy và `complexName` là `null` (nút `building` không là phân khu hay cụm).
- AC-3 (lọc theo dự án): Given dự án X có toà treo thẳng, toà ở phân khu, toà ở cụm, toà ở nút `building`, và một dự án con Y dưới X
  có toà riêng, When gọi `/v1/properties?project=X`, Then trả đúng bốn nhóm toà đầu, không trả toà của Y (theo khuyến nghị Hỏi-2:
  mỗi toà chỉ thuộc dự án gần nhất); `?project=Y` trả đúng toà của Y; tổng số toà qua mọi `?project=` bằng số toà có `projectId` khác rỗng.
- AC-4 (ca biên và hồi quy): Given toà treo thẳng dưới dự án, toà ở phân khu con trực tiếp, toà mà đường leo hết nút trước khi gặp
  dự án, toà mà đường leo có vòng, toà mà đường leo dài quá 10 bước, When gọi `/v1/properties` và làm tươi sổ, Then hai ca đầu cho
  `projectId`, `subdivisionName`, `complexName` y như trước vòng; ba ca sau cho `projectId` rỗng, phản hồi 200, sổ không đếm toà ấy cho
  dự án nào, không lỗi và không treo.
- AC-5 (sổ dự án): Given cùng bộ nút và toà của AC-1 tới AC-4, When làm tươi sổ, Then `building_count` của mỗi dự án bằng số toà có dự án
  gần nhất là nó và `unit_count` bằng tổng căn đang dùng của các toà ấy; dự án cha không cộng toà của dự án con (theo khuyến nghị Hỏi-2).
- AC-6 (hai đường một số): Given một bộ nút và toà thử có đủ sáu hình dạng đường leo của bảng phủ, When so dự án của từng toà ở
  `/v1/properties` với dự án mà sổ gán, Then mọi toà khớp, và tổng `building_count` của sổ bằng số toà có `projectId` khác rỗng. Một bên
  dùng lại luật hai cấp cũ thì phép so đỏ và gọi tên toà lệch.
- AC-7 (trên bản chép DB máy thu): Given bản chép DB máy thu trên M5, When làm tươi sổ và đếm bằng SQL viết riêng (leo cây độc lập,
  không gọi mã của sổ), Then tổng toà của mọi dự án trong sổ bằng số toà của danh bạ (22/12: 913), tổng căn bằng tổng căn đang dùng
  của các toà ấy (22/12: 310.390), mọi số đối chiếu khác của PB41 vẫn đạt; lệch thì thoát khác 0 và in hai số. Và khi dựng lược đồ
  chiếu như cloud bằng chính mã chiếu của kho từ bản chép ấy rồi gọi `/v1/properties`, Then số toà có `projectId` khác rỗng bằng số toà
  của danh bạ, 31 toà ở cụm có `projectId` 1, 17 toà ở nút `building` có `projectId` 16, và số toà `?project=1`, `?project=16` trả
  bằng `building_count` của hai dòng sổ ấy.
- AC-8 (chỉ hai dự án đổi): Given sổ đã làm tươi bằng luật cũ, When làm tươi bằng luật mới, Then chỉ dòng của dự án có toà treo sâu
  đổi, và chỉ ở `building_count`, `unit_count` cùng giờ đổi; mọi dòng khác giữ nguyên giờ. Trên bản chép DB máy thu (sổ của luật
  cũ có sẵn, hoặc dựng bằng luật hai cấp ngay trên bản chép trước khi đo), tập dòng đổi đúng bằng {1, 16}; lệch thì thoát khác 0 và
  in mã dự án lệch, không có lối thoát 0 khi chưa đo.
- AC-9 (tài liệu): Given data-api sau vòng này, When đọc tài liệu tham chiếu và `/openapi.json`, Then mô tả `subdivisionName` nói «dự
  án gần toà nhất», `complexName` nói «phân khu của dự án ấy, không phải cụm», và nhật ký phiên bản có mục 0.3.1 nói toà treo sâu nay
  có dự án, toà ở cụm đổi `complexName` từ tên cụm sang tên phân khu, `buildingCount`, `unitCount` của dự án có toà treo sâu tăng;
  không chữ nào mang tên nguồn thật.

## Coverage

Quét tay theo khuôn morphological-scan, trục rút từ số đếm DB ở bảng phủ (không cần preset: hai trục đóng, đếm trọn):
- Hình dạng đường leo: `project` · `subzone>project` · `subzone>subzone>project` · `building>project` · `project(con)>project(cha)` ·
  hết nút · vòng · quá sâu → AC-1, AC-2, AC-3, AC-4, AC-5.
- Đường đọc luật: phần tử toà theo UPI · theo `?project=` · theo mã căn · lọc `?project=` · sổ `building_count` · sổ `unit_count` ·
  đối chiếu độc lập → AC-1, AC-3, AC-5, AC-7.
- Hai đường khớp nhau → AC-6; phần đổi Inventory nhận → AC-8; chữ cho đối tác → AC-9.
- Ô bỏ: nút nghỉ trên đường leo (0 ca, giữ hành vi PB41). Dự án cha cộng dồn: chờ Hỏi-2 (0 dự án có cha hôm nay).

## Out of scope

- Sửa loại ba nút `building` của dự án mã 16 (L1): hàng DA8 ba nút Grand Park, cần bằng chứng chủ đầu tư.
- Dự án cha cộng dồn toà của dự án con trong `?project=<cha>` và `buildingCount`, nếu Hỏi-2 theo khuyến nghị: hàng riêng khi DA8 có
  dự án cha thật.
- Nút nghỉ nằm giữa đường leo, dự án nghỉ: giữ hành vi PB41 ở từng đường.
- View `v_toa_nut_vung`, `registry_buildings`, migration, DDL cloud, trang `/ops/registry`.
- Triển khai data-api, làm tươi sổ trên cloud, `/sync-public`: lời riêng của Mạnh, ngoài vòng.
- Bỏ cụm ở mọi chỗ khác của API và trang dự án (`subzoneCount`, danh sách phân khu, nhóm so giá): hàng DA83, dãy khác làm.

## Notes

- Đường ra ngoài: sau khi gộp, tác vụ `cloud-sync` chạy từ main tự làm tươi sổ (`scripts/cloud-sync.sh`, bước `lam-tuoi-so-du-an`,
  nhịp 6 giờ) và đưa hai dòng đổi lên cloud (AC-8). Đó là lượt chạy thường của PB41, không phải một lượt ghi riêng của vòng này.
  `/v1/properties` chỉ đổi khi data-api được triển khai (lời riêng của Mạnh). Thứ tự hai bước là Hỏi-3.
- Mọi phép đo chạm DB chạy trên DB của riêng lượt trên M5, theo lượt giám sát xếp; không chạy trên Mac mini.
- Đường nền hạ tầng chưa đo ở S1 vì cùng luật ấy.
- Ngoài-1 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Người dùng cổng và đối tác không thấy gì khác. Khi danh bạ của một trong hai dự án được sửa sau này, phép kiểm nghiệm thu có thể báo đỏ dù sản phẩm chạy đúng và làm đội phải dừng lại kiểm tra. — `pipeline/scripts/dem-so-du-an.mjs`
- Ngoài-2 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Hôm nay người dùng không bị ảnh hưởng. Về sau, một lần sửa cách xác định dự án của toà có thể không được kiểm lại đầy đủ, nên lỗi ở danh sách toà hay dự án dễ lọt tới đối tác. — `_acceptance/du-an-cho-toa-treo-sau/evals.yaml`
- Ngoài-3 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Nếu sau này có nhóm có tên riêng nằm lồng trong một phân khu, đối tác sẽ nhận tên phân khu lớn thay vì tên nhóm gần toà. Hiện chưa có trường hợp nào như vậy. — `data-api/src/lib/du-an-gan-nhat.ts`
- Ngoài-4 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Người dùng không bị ảnh hưởng. Người chấm đối chiếu hồ sơ với bài kiểm sẽ không tìm thấy đúng tên được nêu, và việc mất một vài bài kiểm có thể không bị phát hiện. — `_acceptance/du-an-cho-toa-treo-sau/evals.yaml`
- Ngoài-5 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Người dùng không thấy gì. Khi đợt sau sửa dữ liệu toà đúng cách, bước kiểm tự động sẽ báo sai và chặn đợt đó cho tới khi được chỉnh. — `pipeline/scripts/dem-so-du-an.mjs`
- Ngoài-6 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Người dùng không bị ảnh hưởng. Sau khi gộp, một thay đổi không liên quan về sau có thể bị bước kiểm này báo đỏ sai và phải chờ xử lý. — `_acceptance/du-an-cho-toa-treo-sau/rang/chay.sh`
- Ngoài-7 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Người dùng không thấy gì. Trong tình huống hiếm khi công cụ so sánh bị lỗi, bước kiểm vẫn báo đạt dù chưa soát gì. — `_acceptance/du-an-cho-toa-treo-sau/rang/chay.sh`
- Ngoài-8 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Người dùng không bị ảnh hưởng trực tiếp. Nhưng nếu ai đó đổi giá trị mong đợi trong bài kiểm cũ, bước soát này có thể không phát hiện, nên mức bảo đảm thấp hơn lời hứa trong hồ sơ. — `_acceptance/du-an-cho-toa-treo-sau/rang/chay.sh`
- Ngoài-9 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Chưa thấy lỗi nào với người dùng. Nếu lọc theo dự án trả thừa một toà ở dự án ngoài cùng, bài kiểm hiện tại sẽ không phát hiện. — `data-api/test/toa-treo-sau.test.ts`
- Ngoài-10 (máy định tuyến 2026-12-23, đề xuất S4 known-limits): Chưa có lỗi nào trong tài liệu đối tác đọc được nêu ra. Nếu sau này câu chữ bị viết ngược ý, bài kiểm tự động sẽ không bắt được. — `data-api/test/docs-tham-chieu.test.ts`
