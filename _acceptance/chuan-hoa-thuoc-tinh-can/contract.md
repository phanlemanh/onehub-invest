---
schema_version: 1
feature: Thuộc tính căn của bốn nguồn kho về một quy ước, so được với nhau, và số đã thu bù vào chỗ S16 trống
slug: chuan-hoa-thuoc-tinh-can
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, docs]
status: verified
approved_by: Mạnh
approved_at: 2026-12-22
design_doc: docs/superpowers/specs/2026-12-22-chuan-hoa-thuoc-tinh-can-design.md
---

# Acceptance Contract: chuan-hoa-thuoc-tinh-can

## Context

Bốn nguồn kho ghi cùng một căn bằng những cột mang nghĩa khác nhau, nên chưa so được và chưa bù được chỗ S16 thiếu. Hàng này đặt một quy ước,
dựng lệnh đối chiếu đo độ khớp từng nguồn ở từng dự án, rồi bù ô S16 trống bằng S10 và S08 ở nơi độ khớp đạt ngưỡng. Không thu thêm.
Sau vòng chấm 1 có thêm migration 181, chỉ ở DB máy thu, để số bù không theo bản danh bạ lên cloud (AC-7). Mạnh 22/12: «Gom lại tạm chưa mở S17 lại mà làm chuẩn hoá dữ liệu trước khi thu lại».

Source input: lời giao của giám sát 22/12 (hàng DA77). Số đo: `bang-phu-ca.md`.

**Ô nào đổi trên màn:** trang dự án của Danh bạ (`/ops/registry/[nodeId]`, máy thu), 723 ô thuộc tính đang trống có số, đếm trên DB máy thu 22/12 (bảng phủ
ca §6): Grand Park phòng ngủ 497, hướng 26; Ocean Park 1 phòng ngủ 30; Ocean Park 2 sàn 85, đất 85. **Cả 723 ô đều từ S08; S10 hôm nay bù 0 ô**, vì cả 120 mã
dự án S10 chưa nối vào danh bạ (việc nối ở hàng DA79). Lệnh đo: `node pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`, trước và sau khi ghi.

**Sàn đã hạ sau khi thấy số đo:** bản duyệt sáng 22/12 ước khoảng 1.200 ô từ tệp đã thu và đặt sàn 900. Đếm trên DB ra 723, máy dừng, Mạnh gõ «Làm tiếp, sàn 650».
Dưới 650 ô thì hàng không đạt.

## Criteria

- AC-1: Given mã căn của hai nguồn trong cùng nút dự án, When ghép, Then khoá bỏ dấu tiếng Việt, đổi Đ thành D, viết hoa và đổi mỗi cụm dấu
  phân cách thành một gạch; `XQ-102` và `XQ1-02` là hai khoá khác nhau; tầng `12A`, `8A` giữ nguyên chữ; hai mã S16 cùng khoá trong một dự án thì
  không căn nào của cặp được bù và lệnh đếm chúng; không ghép qua hai nút dự án khác nhau dù trùng mã.
- AC-2: Given một dòng S10 hay S08, When áp luật nguồn, Then diện tích vào đúng trường theo nhà cao tầng hay thấp tầng như bảng phủ ca §1; cao hay
  thấp lấy theo S16, thiếu thì `project_type` của S08, thiếu nữa thì loại sản phẩm S10; `block_type` không được đọc; không rõ cao thấp thì không
  phát biểu; số 0 hay âm là chưa có; S08 cao tầng thiếu `carpet_area` không lấy `land_area` thay.
- AC-3: Given hướng, loại nhà, phòng ngủ, WC của S10, S08, When chuẩn hoá, Then hướng tiếng Việt (dạng tắt và dạng đủ) ra tám mã, căn hai hướng ra hai
  mã; nhãn loại S10 ra ba mã theo thiết kế §2.4; chữ lạ hay trống thì không phát biểu và được đếm theo lý do; mã trùng trong một nguồn mà khác giá trị
  (diện tích: khác nhau dù chỉ 0,1 m²) thì riêng trường đó không phát biểu.
- AC-4: Given DB có bảng nạp ba nguồn và dự án nguồn nối vào danh bạ ở một trong hai bảng nối (`s08_project_links`, `s10_project_links` hay `project_links`), When chạy lệnh không cờ, Then lệnh in mỗi nhóm so (nguồn × dự án × cao/thấp × trường) số căn so được, số khớp, tỉ lệ và
  phán đạt, dưới ngưỡng hay thiếu mẫu, chỉ theo so sánh với S16; diện tích lệch tới 0,5 m² là khớp; dưới 30 căn so được là thiếu mẫu dù S10 và S08 trùng nhau,
  và số ô «trùng hai nguồn» được in riêng; in số ô thuộc tính bù được và số ô chờ căn theo dự án; không ghi dòng
  nào; đầu ra không có mã căn, tên nguồn thật hay tên snapshot.
- AC-5: Given kết quả đối chiếu, When chạy `--ghi`, Then chỉ nhóm so đạt ngưỡng đã duyệt được dùng, chỉ bù vào trường S16 trống của căn có trong danh bạ; mỗi ô một
  phát biểu: S10 và S08 cùng đạt và khớp nhau trong 0,5 m² thì lấy nguồn có tỉ lệ cao hơn, bằng nhau thì S08, lệch quá thì không ghi; mỗi phát biểu lớp `observed`, phương pháp `e1_rule`, `rule_id` theo nguồn, `evidence` có mã nguồn, tên cột
  nguồn, tỉ lệ và cỡ mẫu của nhóm so; chạy lại trên cùng dữ liệu thêm 0 dòng, rút 0 dòng; ghi vào DB máy thu đòi cờ `--db-that`.
- AC-6: Given căn đã có phát biểu S10 hay S08, When S16 có giá trị cho trường đó, dù thu trước hay thu sau, Then view trả giá trị S16; lượt `--ghi` kế rút
  phát biểu thừa, rút cả phát biểu của nhóm so tụt dưới ngưỡng và giá trị nguồn đã đổi, có lý do; `--rut S10` hay `--rut S08` rút hết phát biểu của đúng nguồn đó
  và view về như trước khi ghi; không lượt nào đổi phát biểu của S16.
- AC-7: Given căn mang thuộc tính của hai nguồn, When trang dự án Danh bạ đọc, Then căn hiện đủ mã nguồn; dòng «S16 · thu …» đầu trang vẫn là mốc thu S16,
  không phải mốc S10; dự án không có phát biểu mới thì mọi số như trước; `sync-cloud` không đẩy thêm bảng hay dòng nào.
- AC-8: Given bản chép DB máy thu, When chạy đối chiếu, `--ghi`, `--ghi` lần hai rồi `--rut`, Then số căn được bù mỗi trường bằng câu đếm SQL độc lập trên
  cùng bản chép; bảy trường đều có trần là 105% số ở
  bảng phủ ca §6 (loại nhà, tim tường và WC là 0) và tổng không dưới 650 ô, ngoài khoảng thì dừng và nêu trường; băm tập (căn, trường, giá trị view) của mọi ô S16 có số
  trước khi ghi không đổi sau khi ghi, kể cả ở căn chỉ có một phần số S16; lần hai 0 dòng; sau `--rut` băm view bằng trước khi ghi; bảng số thật thay cho số ước trong hồ sơ áp.
- AC-9: Given vòng xong, When đọc tài liệu, Then `docs/architecture/quy-uoc-thuoc-tinh-can.md` có bảng nghĩa cột bốn nguồn, khoá mã căn, thứ tự thắng, ngưỡng
  và bốn điều kiện mở lại thu S17; `mappings.yaml` S08, S10 khai đúng nghĩa theo cao thấp tầng và `vocab.mjs --check` xanh; `ap.md` có lệnh áp, số chạy thử,
  sao lưu trước, cách lùi, lệnh kiểm sau.

## Coverage

- Trục nguồn: S16 | S10 | S08 | S17 [thước CE: bốn nguồn kho trong lời giao DA77; S17 vào quy ước, phần nạp và bù ở DA78]
- Trục thuộc tính: mã căn | sàn | tim tường | đất | hướng | loại nhà | phòng ngủ | WC [thước CE: bảy trường của `v_unit_thuoc_tinh` (113) và khoá]
- Trục nhà: cao tầng | thấp tầng | không rõ [thước CE: `height_type` S16, `project_type` S08, 201 căn S10 không rõ]
- Trục trạng thái ô S16: có số | trống, căn có trong danh bạ | trống, chưa có căn [thước CE: 147.268 mã ở 14 dự án, bảng phủ ca §2]
- Trục kết quả nhóm so: đạt | dưới ngưỡng | thiếu mẫu | hai nguồn lệch [thước CE: mọi nhánh của luật chấm nhóm]
- Trục vòng đời phát biểu: ghi lần đầu | chạy lại | S16 có số sau | nhóm tụt ngưỡng | nguồn đổi số | rút [thước CE: cột `retracted_at` và lớp của `field_assertions`]

## Out of scope

- Nạp căn S17 đã thu và bù 22.219 ô ở Grand Park: hàng DA78, cần migration.
- Thu lại S17: chỉ mở khi đủ bốn điều kiện ở thiết kế §6.
- Bù cho chín dự án S16 chưa có căn trong danh bạ: chờ LC1, DA12 rồi DA79; hàng này chỉ đếm.
- Smart City: 19.574 căn vẫn trống vì chưa nguồn nào đang giữ có số.
- Nối dự án S10 vào danh bạ: hàng DA79. Hôm nay lệnh in S10 là 0 dự án đã nối; nối xong chạy lại lệnh là đối chiếu và bù được.
- Tạo căn mới, đổi cây toà, ghi tầng, giá hay trạng thái quỹ căn.
- Ghi nguồn cho từng ô trên màn: màn vẫn hiện danh sách nguồn của cả căn.
- Đưa thuộc tính căn lên cloud hay cổng Invest.

## Notes

- Áp lên DB máy thu sau khi gộp, từ `main`, theo `ap.md` và chữ ký Cổng Bằng chứng.
- S16 thắng về cấu trúc danh bạ (ROADMAP §3 mục 54) và về giá trị thuộc tính.
- Giới hạn đã biết, thêm 23/12 theo lời giám sát: Bảng quy đổi nhãn S10 vẫn xếp Shophouse, TMDV là mặt bằng (commercial) theo quyết định 18/11. Chữ ký này không chốt lại điều đó. Lượt áp này không ghi ô loại nhà nào. Sau khi DA79 nối dự án S10, chưa chạy --ghi cho S10 tới khi có lời Mạnh về shophouse.
- Ngoài-1 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Sau khi dự án S10 được nối vào danh bạ, nếu lần thu mới chỉ có một loại khối thì các số đã bù của loại khối kia có thể bị rút dù vẫn đúng. Người xem sẽ thấy ô trống trở lại mà không có cảnh báo. — `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
- Ngoài-2 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Sổ khai báo dữ liệu ghi sai tên chuẩn quốc tế cho loại nhà của S10. Số trên màn không đổi, nhưng người làm việc sau có thể hiểu nhầm. — `pipeline/mappings.yaml`
- Ngoài-3 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Sổ giới hạn còn tính các lỗi đã sửa và lỗi ghi trùng như đang tồn tại. Người quyết dựa vào sổ sẽ thấy nhiều giới hạn hơn thực tế. — `_acceptance/so-gioi-han.tsv`
- Ngoài-4 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Khi dự án S10 đã nối, một lần thu thiếu một loại khối có thể làm mất các số đúng của loại kia trên trang dự án mà không báo gì. — `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
- Ngoài-5 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Người vận hành chạy lệnh ghi trên máy thiếu dữ liệu nguồn có thể tưởng đã ghi xong, trong khi không ô nào được bù. — `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
- Ngoài-6 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Người vận hành yêu cầu rút cả hai nguồn trong một lần thì chỉ một nguồn được rút mà không được báo. Nếu sau đó làm bước lùi tiếp theo, số bù còn lại có thể theo lên bản trên cloud. — `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
- Ngoài-7 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Phép tự kiểm tên trường chuẩn không còn soát các dòng diện tích của S08 nhưng vẫn báo đạt. Gõ sai tên ở đó sẽ không bị phát hiện. — `pipeline/mappings.yaml`
- Ngoài-8 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Tài liệu khai báo nguồn S10 gọi sai tên chuẩn của loại nhà. Dữ liệu hiển thị không đổi. — `pipeline/mappings.yaml`
- Ngoài-9 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Nếu sau này phần chặn lệnh rút gõ sai bị gỡ mất, bộ thử tự động vẫn báo đạt. Người vận hành có thể không được chặn khi gõ nhầm. — `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`
- Ngoài-10 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Đường lấy diện tích căn cao tầng từ S08 chưa được thử trên dữ liệu thật dạng lưu trữ. Nếu nó đọc sai, các ô đó sẽ trống mà không ai hay. — `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`
- Ngoài-11 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Bộ thử không phát hiện được nếu số phòng vệ sinh từ S08 bị mất hẳn. Ô đó sẽ để trống mà không báo. — `pipeline/tests/thuoc-tinh-can-chuan.test.mjs`
- Ngoài-12 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Phép thử không thật sự chứng được rằng tên toà và số tin theo toà giữ nguyên sau khi bù số. — `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`
- Ngoài-13 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Phép soát tự động vẫn báo đạt nếu sau này ai đó khai nhầm nghĩa diện tích đất cho căn cao tầng. — `_acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.mjs`
- Ngoài-15 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Phép kiểm rằng việc này không đụng đường đẩy dữ liệu lên cloud có thể báo đạt mà thật ra chưa so gì, nhất là khi chạy lại sau khi gộp. — `_acceptance/chuan-hoa-thuoc-tinh-can/probes/pham-vi.sh`
- Ngoài-16 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Khi chạy lại trên bản dữ liệu đã có số bù, phép kiểm báo đạt cho một so sánh chưa hề làm. Người đọc kết quả có thể tin nhầm. — `_acceptance/chuan-hoa-thuoc-tinh-can/probes/may-thu.mjs`
- Ngoài-17 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Bộ thử chưa soát đúng bản in mà người vận hành thấy. Nếu sau này bản in lộ mã căn hay tên nguồn thật thì có thể không bị bắt. — `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`
- Ngoài-18 (máy định tuyến 2026-12-22, đề xuất S4 known-limits): Phép kiểm trên bản chép không chứng được rằng số bù lấy đúng từ lần thu mới nhất. Nếu lệnh lấy nhầm số cũ, người xem có thể thấy số lỗi thời. — `_acceptance/chuan-hoa-thuoc-tinh-can/probes/may-thu.mjs`
