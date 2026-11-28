## Trong hợp đồng

- **Hình dạng 4 — assertion âm tính đứng một mình: ô deepest.clustered chỉ có giá trị 0, không đối chứng dương**
  AC: AC-2
  file: `pipeline/tests/so-moc-s03.itest.mjs:650`
  severity: medium
  source: measurement
  detail: Trong kiemOPhuThuoc, ô «deepest.clustered ô cụm hai tin + gan/can» chỉ đòi s.deepest.clustered = 0. Không có ô đối chứng «cụm hai tin, không dòng offer_unit → 2», và không có ca đột biến bỏ «AND NOT m.unit_linked» ở deep_clustered (hai ca đột biến của AC-2 chỉ nhắm unique_id_pending và deep_located). Cụm chỉ hình thành khi CTE `cum` đếm được hai tin trên property_offers JOIN sale_offers; nếu cụm không thành (thiếu dòng, sai id, view lọc mất tin...) thì deep_clustered vẫn ra 0 và ca vẫn xanh. Vì vậy phép đo không chứng minh được rằng chính điều kiện NOT m.unit_linked là thứ kéo số về 0. Hai ô uniqueIdPending và deepest.located đều có ô đối chứng cho giá trị 1; riêng ô clustered thì không.
  rationale: AC-2 đòi đột biến bỏ điều kiện loại tin đã gắn căn ở mỗi ô phải làm bài kiểm đỏ, mà ô cụm hai tin không có ca đột biến hay đối chứng dương nên chưa chứng minh được.

- **Hình dạng 5 — lời hứa «bốn ô cũ giữ số» chỉ kiểm một ô**
  AC: AC-5
  file: `app/tests/so-moc-s03.test.tsx:552`
  severity: low
  source: measurement
  detail: loiO26 ghi thông điệp «bốn ô cũ phải giữ số» và E5 hứa «bốn ô cũ giữ số», nhưng chỉ kiểm ô building_linked (value 3167, delta 67). Ba ô cũ còn lại (project_linked, project_ranked, building_ranked) không được assert value hay delta trên CHUOI26, nên một lỗi làm lệch ba ô đó khi thêm hai khoá mới vẫn qua. Thứ tự nhãn có được kiểm cho cả sáu ô, nhưng giá trị chỉ kiểm một ô cũ.
  rationale: AC-5 nêu «bốn ô cũ không đổi» nhưng phép kiểm chỉ khẳng định số của một ô cũ.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Probe E6 của ON26 so với 600 «trước sửa» bằng tên nhánh cứng origin/feat/ops-hien-dung-chang-s03, nên không chạy lại được sau khi nhánh ON25 gộp và bị xoá**
  Người dùng thấy gì: Sau khi nhánh liên quan được gộp và xoá, lệnh đo so sánh trước và sau sửa của số «Gắn căn» sẽ báo đỏ dù hệ thống vẫn đúng. Người dùng cuối không bị ảnh hưởng, chỉ người chạy lại phép đo thấy báo lỗi giả.
  Căn cứ: Chỉ ảnh hưởng việc kiểm lại về sau chứ không ảnh hưởng số liệu hay màn hình của người dùng, và lệnh đo đã có kết quả hợp lệ ở lượt nghiệm thu này.
  file: `_acceptance/ops-gan-can-s03-doc-offer-unit/probes/may-thu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Màu opsVolumeActive trên nền tối dùng bậc 300, lệch luật «nền tối bậc 400» của data-color.md**
  Người dùng thấy gì: Một màu xanh trên nền tối sáng hơn một chút so với quy ước của tài liệu màu. Người dùng vẫn đọc được biểu đồ, chỉ lệch nhẹ về đồng bộ giao diện.
  Căn cứ: Chỉ là chênh lệch thẩm mỹ rất nhỏ, không làm mất hay sai dữ liệu, và có tiền lệ tương tự ở các màu khác nên ghi lại là đủ.
  file: `.claude/skills/onehub-ui/data-color.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 — ma trận ngày khai ba ô nhưng chỉ đo hai, thêm `?? 0` che khoá vắng**
  Người dùng thấy gì: Phép kiểm chuỗi số theo ngày chưa phân biệt được ngày thật sự bằng 0 với ngày bị thiếu dòng. Nếu có lỗi làm mất một ngày, biểu đồ số mốc có thể hiện 0 mà không ai phát hiện sớm.
  Căn cứ: Hậu quả nhẹ vì các ngày có tin đã được kiểm đúng, người dùng tải lại là thấy số đúng, và sửa sau không tốn kém.
  file: `pipeline/tests/so-moc-s03.itest.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/5 lỗi rơi vào file không bộ đo nào phủ (_acceptance/ops-gan-can-s03-doc-offer-unit/probes/may-thu.mjs, .claude/skills/onehub-ui/data-color.md) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
