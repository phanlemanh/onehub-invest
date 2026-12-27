---
schema_version: 1
feature: Danh bạ và API thôi nói nhà thấp tầng và gian hàng tầng trệt có một phòng ngủ khi nguồn chỉ ghi số giữ chỗ
slug: bo-phong-ngu-giu-cho
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: verified
approved_by: Mạnh
approved_at: 2026-12-26
design_doc: docs/superpowers/specs/2026-12-26-bo-phong-ngu-giu-cho-design.md
---

# Acceptance Contract: bo-phong-ngu-giu-cho

## Context

S16 ghi «1 phòng ngủ» cho mọi nhà thấp tầng và gian hàng tầng trệt mà nó có điền số. Trong 24.992 nhà thấp tầng thu được, không căn nào có từ hai phòng ngủ, trong khi căn nhỏ nhất đã rộng 169 m² sàn.
Số ấy đang nằm trong danh bạ, đã lên cloud và API đang trả cho khách. Hàng này thôi ghi số giữ chỗ và rút các dòng đã ghi.

**Ô nào đổi trên màn:** API căn, `bedroomsTotal` của nhà thấp tầng và gian hàng S16 từ `1` thành `null` (17.920 nhà thấp tầng và 1.534 gian hàng trong danh bạ máy thu, đo 26/12); trang dự án của Danh bạ (`/ops/registry/[nodeId]`, máy thu), cột «PN · WC» của cùng các căn từ «1 · —»
thành «— · —». Lệnh đo: `probes/dem-doc-lap.sql`.

17.920 đếm trên DB máy thu sáng 26/12, ngay sau lượt áp DA81: 15.144 căn ghi từ trước và 2.776 căn ghi trong lượt ấy. Gian hàng đếm lúc 13:51 cùng ngày: 1.534 căn; tổng hai nhóm 19.454 (`discovery/do-2612.txt`). Số chính xác sẽ rút lấy từ lượt chạy thử và nằm trong `ap.md`.

Duyệt phạm vi chưa phủ việc rút số trên máy thu và đưa thay đổi lên cloud; hai việc ấy theo chữ ký Cổng Bằng chứng.

## Criteria

- AC-1: Given mọi mã kiểu nhà của ba lần thu S16, When quy một dòng thu ra phát biểu, Then phòng ngủ chỉ có khi nhà cao tầng và mã kiểu nhà nêu số phòng; mọi căn khác (nhà thấp tầng, gian hàng, mã trống, mã lạ, không rõ cao
  thấp) đều để trống với lý do `giu-cho`, dù nguồn khai số hay bỏ trống; mọi trường khác ra đúng như trước vòng.
- AC-2: Given bản chép DB máy thu, When chạy lệnh S16 với `--ghi`, Then số dòng phòng ngủ bị rút theo dự án, cao thấp tầng và mã kiểu nhà bằng câu đếm SQL viết riêng, tổng trong mức
  1% của số ở `ap.md`; không dòng S16 nào của căn thuộc diện giữ chỗ còn sống phòng ngủ;
  phòng ngủ của căn hộ và mọi trường khác của mọi căn không đổi; chạy lần hai rút 0, thêm 0.
- AC-3: Given căn đã rút, When có lần thu sau lại ghi 1 phòng ngủ, Then ô vẫn trống; When lần thu sau đổi mã kiểu nhà thành mã nêu số phòng, Then số được ghi; căn hộ vẫn theo lần thu sau như trước.
- AC-4: Given S08 có số phòng ngủ cho căn thuộc diện giữ chỗ, dù S16 khai 1 hay bỏ trống, When chạy lệnh bù, Then ô vẫn trống và được đếm vào nhóm giữ, số bù S08 đã ghi trước đó ở ô ấy được rút; ô phòng ngủ đã bù cho căn hộ không đổi.
- AC-5: Given sau khi rút, When dựng lại bản chiếu lên cloud, Then không căn nào thuộc diện giữ chỗ có phòng ngủ, trừ số người ghi tay; tập toà, tập căn, diện tích, loại nhà và phòng ngủ căn hộ trùng như trước; API trả
  `bedroomsTotal: null` cho căn mẫu của hai nhóm và số cũ cho căn hộ mẫu.
- AC-9: Given bản trên cloud đang có số 1, When chạy lượt đồng bộ kế (cross-layer), Then ô phòng ngủ của căn thuộc diện giữ chỗ trên DB đích thành trống, căn hộ giữ số, không căn nào mất khỏi DB đích.
- AC-10: Given căn đã rút, When mở lưới căn của trang Danh bạ, Then cột «PN · WC» hiện «— · —», căn hộ hiện số như cũ; When chạy soát diện tích danh mục, Then số thẻ mở thêm không quá 30; cổng Invest không có chỗ nào đọc phòng ngủ
  của căn danh bạ.
- AC-6: Given chạy thử hay `--ghi`, When lệnh in, Then có số ô để trống vì số giữ chỗ và số dòng rút theo dự án; hai chế độ cùng bộ số; chạy thử không để lại dòng nào; không khai `--du-kien-mat`, hay khai lệch quá 1% (tối thiểu 5 ô), thì không ghi dòng nào, thoát 3;
  không in mã căn, tên nguồn thật hay tên lần thu.
- AC-7: Given vòng xong, When đọc `ap.md`, Then đủ lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau; câu lùi chạy trên bản chép dựng lại đúng giá trị và giờ thu của mọi ô đã rút; ghi lại sau khi lùi ra đúng bộ số đầu.
- AC-8: Given người làm nguồn sau đọc quy ước, When mở `docs/architecture/quy-uoc-thuoc-tinh-can.md`, Then bảng nghĩa cột nói rõ khi nào phòng ngủ S16 được dùng, khớp với luật trong mã.

## Coverage

- Trục loại nhà: thấp tầng | cao tầng có kiểu nêu số phòng | cao tầng kiểu không nêu số phòng | không rõ cao thấp (0 căn ở ba lần thu, giữ trong test) [thước CE: mọi mã kiểu nhà của ba lần thu thô, bảng phủ ca §1]
- Trục giá trị nguồn: trống | 1 | từ 2 [thước CE: phân bố thô, bảng phủ ca §1]
- Trục dòng đang sống: chưa có | cùng giờ lần thu mới nhất | cũ hơn | của nguồn khác [thước CE: bảng phủ ca §3]
- Trục chế độ chạy: chạy thử | ghi lần đầu | ghi lần hai | quá mức | lùi [thước CE: vòng đời lệnh]
- Trục bên đọc: API | trang Danh bạ | soát diện tích danh mục | lệnh bù | cổng Invest [thước CE: tìm mọi chỗ đọc `v_unit_thuoc_tinh` và `registry_units`, thiết kế §4]

## Out of scope

- Tìm số phòng ngủ thật của nhà thấp tầng: chưa có nguồn nào chứng minh được.
- Quy ước studio ghi 1 phòng ngủ và mặt bằng 2+1 ghi 3 phòng ngủ.
- Phòng ngủ của tin rao, trang Lợi suất, khớp tin vào căn: không đọc trường này.
- Đổi đầu ra API, migration, `sync-cloud.mjs`.

## Notes

- Áp lên DB máy thu sau khi gộp, từ `main`, theo `ap.md`, sau khi DA80 đã áp.
- Ngoài-1 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Hôm nay người dùng không thấy gì sai. Nếu sau này cấu trúc bảng căn trên cloud đổi, sẽ không ai được nhắc kiểm lại rằng lượt đồng bộ vẫn để trống đúng ô phòng ngủ. — `_acceptance/bo-phong-ngu-giu-cho/evals.yaml`
- Ngoài-2 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Khách dùng API và Danh bạ không bị ảnh hưởng. Khi phép kiểm trên máy thu lỗi giữa chừng, một bản lệnh ghi dữ liệu thiếu bước rút số có thể bị để lại trong kho mã và lỡ được lưu kèm. — `_acceptance/bo-phong-ngu-giu-cho/probes/may-thu.mjs`
- Ngoài-3 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Số trong tờ áp hiện đang đúng. Nhưng nếu phần chia giữa nhà thấp tầng và gian hàng bị ghi sai, phép kiểm vẫn báo đạt và người ký có thể đọc số sai. — `_acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.mjs`
