---
schema_version: 1
feature: DA15 — dự án và phân khu có chỗ ghi thuộc tính kèm nguồn (chủ đầu tư, địa chỉ, pháp lý, quy mô)
slug: kho-thuoc-tinh-du-an
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [db, pipeline]
status: implemented
approved_by: Mạnh
approved_at: 2026-12-04
design_doc: docs/superpowers/specs/2026-12-04-kho-thuoc-tinh-du-an-design.md
---

# Acceptance Contract: kho-thuoc-tinh-du-an

## Context

Hôm nay không có chỗ ghi «chủ đầu tư của dự án này là ai, theo nguồn nào»: 0 phát biểu cấp dự án (đo 04/12). Hàng mở chỗ ghi, quy tắc chọn
giá trị, và lệnh truyền chủ đầu tư xuống toà. Hàng nền, miễn «số trên màn đổi»: áp xong vẫn 0 giá trị, DA16 và DA11 đổ sau.
Hạng T3 vì chạm `db/migrations/**`. «Bảng §3» là bảng trường ở thiết kế. «Nút» là một dòng `asset_nodes`.

## Criteria

- AC-1: Given DB thử dựng từ chuỗi migration của nhánh, When ghi mỗi ô được phép của bảng §3 (trường × nơi ghi) một giá trị đúng, Then mọi ô
  ghi được và đọc lại đúng; ba nút loại `building` cũ và phân khu dưới phân khu ghi được như phân khu; dự án rộng 4.200.000 m² ghi được.
- AC-2: Given cùng DB, When ghi mọi ô KHÔNG được phép của bảng §3 (gồm trường mới ở tin, trục, căn), trường lạ, `source_system_name`,
  `originating_system_name`, nút không có, nút đã nghỉ, sai loại nút, khoá `node:` sai dạng, giá trị ngoài miền của mỗi trường, hay phát biểu nút từ nguồn mà thiếu mã nguồn, Then bị
  từ chối, thông báo gọi tên trường hay nút; số dòng không tăng.
- AC-3: Given phát biểu kiểu cũ (tin, toà, trục, căn) đã đúng trước hàng này, When ghi lại sau migration, Then vẫn ghi được như trước, các luật
  cũ vẫn từ chối như trước (gồm diện tích 100.001 m² ở tin và căn); áp migration lần hai không lỗi, không đổi lược đồ.
- AC-4: Given một nút có một nguồn, hai nguồn cùng giá trị, hai nguồn khác giá trị, người quyết, hai người quyết khác nhau, chỉ lời suy luận,
  lời đã rút, hay nút nghỉ, When đọc `v_node_attributes`, Then lần lượt: lấy · lấy · trống kèm cờ lệch · người thắng · trống kèm cờ lệch ·
  không có dòng · không có dòng · không có dòng; `v_project_attributes` có đúng một dòng cho mỗi nút đang dùng, cột khớp bảng §3, giấy tờ gom
  hợp. Hai nguồn cùng giá trị là hai dòng sống, rút một thì giá trị
  còn; một nguồn đổi giá trị không thành lệch; người quyết về giấy tờ thì chỉ lấy tập của người. So giá trị theo quy tắc thiết kế §4 (số, diện
  tích, ngày, cặp toạ độ, chữ). Đổi thứ tự ghi không đổi kết quả.
- AC-5: Given toà dưới dự án, phân khu, phân khu dưới phân khu, nút `building` cũ, dự án con có dự án cha, nút lệch, và toà đã có chủ đầu tư
  riêng, When chạy lệnh kế thừa với `--ghi`, Then toà nhận chủ đầu tư của nút gần nhất có giá trị, không leo qua dự án đầu tiên, không qua nút
  lệch, không đè giá trị sẵn có; mỗi dòng có bằng chứng trỏ nút và phát biểu gốc; không `--ghi` thì 0 dòng đổi; đích ngoài máy này thì dừng
  trước câu lệnh đầu tiên.
- AC-6: Given đã kế thừa, When chạy lại, Then 0 dòng mới; When giá trị đổi, toà đổi nút, nút nghỉ, nút thành lệch, phát biểu gốc rút, toà có chủ
  đầu tư riêng, hay toà gộp hoặc nghỉ, Then dòng cũ rút kèm
  lý do và chỉ còn tối đa một dòng kế thừa sống mỗi toà; kế thừa không quay lại thành căn cứ của nút.
- AC-7: Given nút Ecopark mang `legal_note` cũ, When áp migration, Then khoá ấy mất, giá trị cũ nằm trong `ops_audit`, giá trị khác thì giữ và
  báo lỗi dừng; khoá `meta` khác của mọi nút không đổi; ghi mới một khoá trùng tên trường §3 vào `meta` bị từ chối; `diem`, `city` và bốn bộ
  đúc nút đang có (S06, S08, S09, S16) vẫn chạy; chạy lại 026 không lỗi.
- AC-8: Given `pipeline/mappings.yaml`, When kiểm sổ, Then mỗi trường §3 có trong sổ với field RESO đúng tên và đúng nơi (đối chiếu với tệp trích
  DD 2.1 trong hồ sơ); mỗi extension (hai loại đối tượng và tám trường extension) đủ sáu điều kiện ADR-0011; từ điển sinh khớp, DB thử khớp sổ;
  kiểm chất lượng hằng đêm đỏ khi DB có trường ngoài sổ, trường ghi sai nơi, hay giá trị
  ngoài miền của trường chọn từ danh sách.
- AC-9: Given bản chép DB máy thu, When áp thử, Then số phát biểu và chữ ký nội dung của mọi dòng phát biểu cũ không đổi, 0 phát biểu nút,
  738 dòng (hoặc đúng số nút đang dùng của bản chép) ở `v_project_attributes`, lệnh kế thừa đếm 0; chạy cách lùi thì lược đồ, `meta` và
  `ref_lookup` về như trước, kể cả khi đã có dòng nút (dòng được rút, giữ CHECK và sổ). Hồ sơ áp đủ năm thứ: lệnh áp, số chạy thử, sao lưu, cách lùi, lệnh kiểm sau.

## Coverage

Bảng phủ ca đếm từ DB máy thu 04/12: thiết kế §2. Các trục: trường × nơi ghi (27 trường × 6 loại đối tượng, đủ mọi ô: AC-1, AC-2); loại nút × trạng
thái (AC-1, AC-2); kiểu lệch nguồn (AC-4); đường từ toà lên nút (AC-5); kiểu thay đổi về sau (AC-6); giá trị sẵn trong `meta` (AC-7).

## Đường đo

- «Mỗi field ghi được ở đúng resource, field lạ bị từ chối» ← AC-1, AC-2.
- «0 giá trị ghi thẳng vào `asset_nodes.meta`» ← AC-7, AC-9, còn một ngoại lệ có tên (`diem`, Hỏi-1).
- «Mỗi extension khai đủ sáu điều kiện» ← AC-8. «Không khai hai field tên nguồn» ← AC-2.

## Out of scope

- Đổ giá trị từ S07, S08, S09, S11, và thẻ duyệt khi hai nguồn lệch: DA16, DA11.
- Đưa phát biểu lên cloud hay Invest: DN4. Trang dự án: DA13.
- Truyền địa chỉ, toạ độ, phường xuống tin: KT1, VT2.
- Chuyển toạ độ `diem` của 146 nút: DA16 (Hỏi-1). Đặt lịch chạy lệnh kế thừa: DA16.
- Trường cấp căn, tin; nhà thấp tầng (DA12); các trường «mở sau» ở thiết kế §3.

## Notes

- Hỏi-2: cắt các field ưu tiên 1–2 ở bảng cuối thiết kế §3 (khuyên cắt).
- Hỏi-3 (GS phán 04/12): kéo DA16 vào MS5b (khuyên kéo): 154 nút có chủ đầu tư S08, 200 toà kế thừa; không kéo thì MS5b đóng với 0 giá trị.
- Test cũ được sửa: chỉ danh sách chép cứng từ vựng trong `pipeline/scripts/vocab.test.mjs` (AXES, NHAN, số đếm) và `pipeline/test-nua.json`.
- Hỏi-1 ở Cổng Phạm vi: toạ độ `diem` để DA16 chuyển (khuyên) hay chuyển ngay.
- Chữ ký Cổng Bằng chứng chỉ phủ việc áp lên DB máy thu khi hồ sơ áp đủ năm thứ. Không DDL cloud.
- Thứ tự gộp (GS phán 04/12): trùng tệp với DA14 (`pipeline/lib/**`), phanlemanh/onehub-invest#665 (`CONTEXT.md`) và CG11 (`than-600.mjs`);
  DA15 gộp sau ba PR đó. Đường nền hỏi GS khi sắp viết mã.
