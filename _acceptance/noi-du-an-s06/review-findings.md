## Trong hợp đồng

- **Đảo tờ không lùi được dòng «noi» vào nút ứng viên của mã khác: lượt thẻ kế tự nối lại**
  file: `pipeline/noi-du-an-s06.mjs:98`
  severity: high
  source: bugs
  AC: AC-5
  detail: `deXuat` và `kiemDong` không loại nút `mot_loi_khai`: `docNutTo` chỉ lọc theo node_type, còn rào chỉ đòi xã cấp phường. Vì vậy tờ có thể ghi `noi:<Y>`, với Y là nút ứng viên do thẻ luật đúc cho một mã KHÁC. Sau lượt thẻ hai trên bản chép máy thu có 463 nút như vậy. Khi áp, `apQuyet` upsert đặt `project_links.asset_node_id = Y`. Khi đảo tờ, `daoTheLuat` chỉ đổi status về `chua_noi/dao-luat` và giữ asset_node_id = Y. Ở lượt thẻ kế, `dungTheLuat` tính `laUngVien = node_id != null && catalog_tier === 'mot_loi_khai' && nut_can_cu !== CAN_CU_NGUOI`. Y do thẻ luật đúc nên nut_can_cu = 'S06-ma-nguon', laUngVien thành true, và `phanLop` trả `{status:'duc', node_id:Y}` (nhánh «nút ứng viên của chính mã»). `apTheLuat` sau đó ghi lại status `noi` và bí danh `du_an/<mã>` → `node:Y`. Kết quả: quyết người đã đảo bị khôi phục âm thầm. Điều này trái AC-5 («thẻ dựng sau đó xếp lại các mã ấy theo luật máy») và làm hỏng đường lùi trong ap.md. Phép kiểm chỉ xét tầng nút và luật đúc nút, không xét nút có được đúc cho chính mã này không, tức `meta.rule_id` của Y có trùng `rule_id` mà dòng của mã từng trỏ khi đúc không. Ca AC-5 trong itest chỉ nối tờ vào nút xác minh `gamma`, nên không bắt được lỗi này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bằng chứng E7 ghi một lượt itest thoát 1 trong cùng phiên, nhưng run-log không có dòng nào cho lượt đó**
  Người dùng thấy gì: Hồ sơ bằng chứng có lẫn một lượt chạy thử bị đỏ mà sổ không ghi. Người ký có thể tưởng mọi lượt trên máy thu đều xanh. Kết quả nghiệm thu của tính năng không bị ảnh hưởng.
  Căn cứ: Chỉ làm người ký đọc hồ sơ dễ hiểu lầm, không mất hay lộ dữ liệu của người dùng, và bổ sung dòng ghi chú sau này rất rẻ.
  file: `_acceptance/noi-du-an-s06/evidence/E7-may-thu-20261218T021057Z.txt`
  severity: low
  Đề xuất: known-limits

- **Hồ sơ E7 ghi itest rc=1 và lượt bọc thoát 1, nhưng run-log và decisions chỉ ghi E7 thoát 0**
  Người dùng thấy gì: Hồ sơ nghiệm thu im lặng về một lượt chạy thử bị đỏ, nên chưa rõ đó là lỗi môi trường hay lỗi mã. Người ký có thể ký khi chưa biết điều này.
  Căn cứ: Rủi ro nằm ở việc người ký thiếu thông tin chứ không ở dữ liệu người dùng, và chỉ cần ghi lại nguyên nhân là xong, chi phí thấp.
  file: `_acceptance/noi-du-an-s06/evidence/E7-may-thu-20261218T021057Z.txt`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «--to-quyet / --kiem-quyet không ghi» chỉ đo bằng số dòng, không có ca đỏ nào cho thấy phép đo bắt được một lần ghi**
  Người dùng thấy gì: Phép kiểm rằng hai lệnh dựng và kiểm tờ không ghi gì có thể bỏ sót trường hợp lệnh sửa dòng cũ mà không thêm dòng mới. Hiện chưa có bằng chứng lệnh làm vậy.
  Căn cứ: Lỗi chỉ lộ khi mã sau này vô tình thêm lệnh ghi, hậu quả là một lần sửa nhầm dữ liệu nội bộ, và có thể siết phép kiểm sau với chi phí nhỏ.
  file: `pipeline/tests/noi-du-an-s06-quyet.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): E7 kiểm «0 nút đúc thiếu xã» và «0 mã đã nối bị đổi nút» mà không ép tập được kiểm phải khác rỗng**
  Người dùng thấy gì: Phép đo cuối có thể báo đạt khi không có nút hay mã nào được kiểm, nếu cách ghi dữ liệu đổi về sau. Lần chạy hiện tại có đủ số liệu thật nên kết quả vẫn đáng tin.
  Căn cứ: Chỉ có thể báo xanh giả trong tương lai nếu cách ghi đổi, không ảnh hưởng người dùng hôm nay, và thêm điều kiện kiểm khác rỗng rất rẻ.
  file: `pipeline/scripts/do-noi-s06.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/5 lỗi rơi vào file không bộ đo nào phủ (_acceptance/noi-du-an-s06/evidence/E7-may-thu-20261218T021057Z.txt) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
