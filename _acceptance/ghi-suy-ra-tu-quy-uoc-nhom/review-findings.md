# Review findings: ghi-suy-ra-tu-quy-uoc-nhom (round 1)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Migration 155 được thêm sau khi 159 đã có trên base — sai luật «số lớn nhất + 1»**
  Người dùng thấy gì: Bản cập nhật cách gắn toà sẽ được áp vào máy thu sau một bản cập nhật khác có số lớn hơn. Chức năng vẫn đúng, chỉ lệch thứ tự đánh số.
  Căn cứ: Không mất hay lộ dữ liệu, hai bản không đụng nhau; giám sát xác nhận số trong sổ được ngay trước khi gộp.
  file: `db/migrations/155_offer_building_quy_uoc.sql`
  severity: low
  Đề xuất: known-limits

- **Chú thích của 155 ghi «KHÔNG sync cloud», trái với design D8: toà suy ra vẫn lên cloud qua offer_registry_link (148)**
  Người dùng thấy gì: Người đọc ghi chú trong bản cập nhật sẽ tưởng toà suy ra không bao giờ lên cloud, trong khi thực tế nó lên ở lượt đồng bộ kế tiếp. Người dùng cuối không thấy gì khác.
  Căn cứ: Chỉ sai lời giải thích, hành vi thật không đổi và đã ghi đúng ở tài liệu thiết kế; sửa chữ sau rất rẻ.
  file: `db/migrations/155_offer_building_quy_uoc.sql`
  severity: low
  Đề xuất: known-limits

- **buocSauNap nhận `log` nhưng ba bước ghép toà, ghép căn, nguyên văn vẫn dùng console.warn, và không truyền trongGiaoDich cho buocGhepToa/buocGhepCan**
  Người dùng thấy gì: Không ảnh hưởng gì khi chạy thật; chỉ khiến bài kiểm tự động của nhà phát triển khó mở rộng sau này.
  Căn cứ: Người dùng không gặp lỗi nào, chi phí sửa không đáng so với lợi ích.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: wont-fix

- **Rút phát biểu quy ước ghi sai lý do «tat-quy-uoc» khi quy ước vẫn đang bật**
  Người dùng thấy gì: Khi một tin bị gỡ toà vì toà nghỉ hay bị mơ hồ, nhật ký có thể ghi là «quy ước bị tắt». Người xem số liệu vận hành có thể hiểu nhầm nguyên nhân, còn toà hiển thị cho tin vẫn đúng.
  Căn cứ: Chỉ lệch nhãn lý do trong nhật ký, tin hiển thị đúng và không mất dữ liệu; nhưng có thể làm người vận hành đoán sai nguyên nhân khi đọc số.
  file: `pipeline/lib/toa-quy-uoc-nhom.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): đối chứng nháp E1/AC-9 dùng gcq2-nhap.json và NHAP_GIA tự viết, không rút từ bộ dựng nháp**
  Người dùng thấy gì: Bài kiểm tự động chưa chứng minh được việc phát hiện nháp từ đúng công cụ dựng nháp thật. Người dùng vẫn được bảo vệ ở lượt đo trên dữ liệu thật.
  Căn cứ: Có lớp kiểm thứ hai trên dữ liệu thật nên rủi ro số liệu sai lọt qua thấp; sửa sau được.
  file: `pipeline/tests/toa-quy-uoc-nhom.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính đứng một mình): AC-6 «toà nghỉ → không toa» không có đối chứng dương cho chính tin N**
  Người dùng thấy gì: Bài kiểm về toà đã nghỉ có thể báo xanh dù tin chưa từng được gắn toà trước đó. Người dùng không thấy khác biệt.
  Căn cứ: Chỉ làm bài kiểm yếu đi, không sai dữ liệu; thêm đối chứng sau rất rẻ.
  file: `pipeline/tests/toa-quy-uoc-nhom.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): ca «kịch bản đo không dựng nháp» grep chữ của toa-quy-uoc-db.sh, và ca AC-7 grep nguồn main()**
  Người dùng thấy gì: Một số bài kiểm đọc chữ trong kịch bản thay vì quan sát lúc chạy, nên có thể báo đỏ hoặc xanh nhầm khi viết lại. Người dùng không bị ảnh hưởng.
  Căn cứ: Hợp đồng chấp nhận cách dò này và chi phí đổi cách đo vượt xa hậu quả.
  file: `pipeline/tests/toa-quy-uoc-nhom.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (thông điệp ghim do chính đối chứng tự sinh): --doi-chung của thước E9 tự đẩy «quy ước đè chữ bài» thay vì đi qua đường phán danhGia**
  Người dùng thấy gì: Phần đối chứng của lượt đo thật tự in thông điệp, nên chưa chứng minh được lượt đo chính sẽ báo đỏ nếu có tin bị quy ước đè. Người dùng không thấy khác biệt.
  Căn cứ: Số đếm chính đã có đo độc lập nên rủi ro số liệu sai thấp; sửa tốn công so với lợi ích.
  file: `pipeline/scripts/toa-quy-uoc-do.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
