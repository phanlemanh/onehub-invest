---
schema_version: 1
feature: "Các phép canh nguồn ẩn và liên hệ người bán của data-api chạy lại được sau BT11"
slug: phep-do-nguon-an-chay-lai-duoc
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: approved
design_doc: docs/superpowers/specs/2026-12-27-phep-do-nguon-an-chay-lai-duoc-design.md
lo_trinh_ma: HT106
approved_by: Mạnh
approved_at: 2026-12-27
---

# Acceptance Contract: phep-do-nguon-an-chay-lai-duoc

## Context

Bốn hồ sơ data-api đã ký có 35 phép đo máy. Sau BT11, 13 phép không đạt được nữa: 7 phép tìm chữ mà BT11 đã thay, 3 phép so danh sách tệp của một PR
cũ, 3 phép dùng thước cũ. Thêm 5 phép vẫn đạt nhưng chữ đã ký tả mã trước BT11. Sản phẩm vẫn được các ca kiểm canh ở mỗi PR. Thứ đang mất là phép
thử phá, và khả năng ghim lại bốn hồ sơ.

Source input: Mạnh 27/12 ở Cổng Bằng chứng BT11, «bốn phép thay và HT106 làm sau khi gộp»; Mạnh 27/12 «Đồng ý, sửa sau» (E6, E7); lời giao của giám
sát đợt `msd-nam-vong`, 27/12.

## Criteria

- AC-1: Given cơ sở dữ liệu mẫu của data-api và khoá mẫu ghi trong README, When gọi mọi đường có trong tài liệu API, Then không đường nào trả 500, không
  đường nào sai mã; tài liệu có thêm đường mà phép đo chưa có lời gọi thì phép đo đỏ.
- AC-2: Given bảy cách phá phần liên hệ người bán, When chạy ca kiểm trên từng bản phá, Then cả bảy đều đỏ đúng chỗ và bản không phá thì xanh; cách phá
  nào không cấy được vào mã thì phép đo dừng và nêu tên.
- AC-3: Given câu lọc nguồn bị bỏ khỏi API, When chạy ca kiểm, Then đỏ đúng 29 chỗ viết trước. Rút quyền API của S06 trong sổ thì tin S06 mất ở đủ 22
  chỗ đối chứng còn tin S01 vẫn có; rút quyền của S01 thì ngược lại, ở đủ 10 chỗ.
- AC-4: Given bản chép dữ liệu thật, When so API có lọc với API bỏ lọc, Then bản có lọc trả 0 tin của nguồn không được phép, và số tin của nguồn được
  phép ở hai bản bằng nhau; cấy một tin S08 thì chỉ bản bỏ lọc trả tin ấy.
- AC-5: Given bốn phép cũ hỏng vì BT11 (data-api-tin-hien-thi/E1, data-api-tin-hien-thi/E2, data-api-tin-hien-thi/E10,
  data-api-nguon-an-dong-khi-so-rong/E3), When khai chúng nghỉ, Then ba phép của BT11 vẫn đạt trên mã hiện hành,
  tệp sinh khớp sổ trên cây thật, và không tệp mã nào trong `scripts/` hay `pipeline/` viết tay danh sách nguồn không được phép.
- AC-6: Given ba phép chỉ so danh sách tệp của PR cũ (data-api-tin-hien-thi/E11, data-api-nguon-an-dong-khi-so-rong/E6,
  data-api-schema-mau-du-bang-property/E5), When khai chúng nghỉ, Then phần còn giá trị vẫn được đo: không tên nguồn thật trong data-api, tài liệu ghi
  mã 503 khi sổ hỏng ở cả đường danh sách lẫn đường một tin, kiểm kiểu đạt.
- AC-7: Given 28 phép còn dùng của bốn hồ sơ, When chạy từng lệnh của chúng, Then phép nào cũng đạt; đúng bảy phép khai nghỉ, và chữ của 11 phép được
  sửa khớp với mã hiện hành.

## Coverage

- Trục phép đo: 35 phép máy của bốn hồ sơ, đếm bằng bộ đọc của kit trên bốn tệp `evals.yaml` ngày 27/12 (12 + 6 + 11 + 6). Mỗi phép ở đúng một nhóm:
  sửa thước 6 (AC-1 tới AC-4) · nghỉ có phép thay 7 (AC-5, AC-6) · chỉ sửa chữ 5 (AC-7) · giữ nguyên và chạy lại 17 (AC-7).
- Trục nguyên nhân hỏng: BT11 đổi câu lọc 7 · so danh sách tệp của PR cũ 3 · thước cũ 3 · đạt nhưng chữ cũ 5. Ngày 27/12 đã quét
  1.810 tệp đo và test: không hồ sơ nào khác tìm chữ mà BT11 bỏ.
- Trục chỗ API trả tin mà phép phá canh: bốn đường (không chọn loại, bán, thuê dài hạn, thuê ngắn hạn) với năm bộ lọc, căn giá tốt, và một tin
  (AC-3); cùng bốn đường ấy khi không lọc gì (AC-5).

## Out of scope

- Sửa mã sản phẩm của data-api, cổng Invest hay sổ quyền. Phép đo đỏ vì sản phẩm sai thật thì dừng, báo thành việc riêng.
- Đưa các phép thử phá vào CI để PR sau đổi mã thì biết ngay. Mỗi phép dựng cơ sở dữ liệu nhiều lần, thêm hàng chục phút cho mỗi PR.
- Hai việc khác của BT11: BT11b (đường lên cloud đọc sổ quyền) và sáu giới hạn đã biết ghi ở Cổng Bằng chứng.
- Hồ sơ khác cũng có phép so danh sách tệp của PR cũ.

## Notes

- Hàng nền: không số nào trên màn đổi, không chạm dữ liệu máy thu, không cloud, không migration. Gộp là xong.
- Viết mã sau khi BT11 vào main. Nhánh này tạm dựng trên đầu nhánh BT11 `70389ca73`.
- Cần chữ ký người ở Cổng Bằng chứng, vì kit chỉ cho phép cũ nghỉ khi hồ sơ thay có chữ ký người.
- Sau chữ ký, năm hồ sơ ghim lại trong một làn trên M5, rồi mới đẩy phần khai nghỉ và gộp.
- Chỉ sửa phép đo và chữ mô tả phép đo. Hợp đồng, báo cáo và chữ ký của bốn hồ sơ cũ giữ nguyên.
- 17 phép giữ nguyên chưa chạy lại theo hồ sơ của chúng sau BT11, nên có thể lộ thêm phép hỏng. Khi đó sửa thước trong vùng của hàng này cần thêm một câu của Mạnh.
- Phép đo chạm cơ sở dữ liệu chỉ chạy trên M5.
