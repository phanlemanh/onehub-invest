# Review findings: ci-main-do-sau-pb16-pb18 (round 2)

Diff đọc: 7180644e28da2d524bb8b61abb79c94da76e5e4f..d066f631398bbac1e7eb3c50276d5c6363b65d34; trọng tâm vòng này là commit d066f631 (sửa sau REJECT vòng 1).

## Trong hợp đồng

Không có.

Mục vòng 1 «Probe phá PB18 không chạy được trên test PB18 đã sửa (E7)» đã đóng: `VUNG` của `_acceptance/data-api-lien-he-nguoi-ban-trong-tin/probes/pha.mjs` nay chép thêm `scripts/lib/tier-a-source-names.mjs`, `pipeline/lib/mask-source-names.mjs` và `db/migrations` (bộ đọc tầng A chỉ import thêm `node:fs`, `node:path`, `node:url` ngoài tệp mask). Phép kiểm «cây nguồn không đổi» cũng phủ ba vùng mới. E7 vòng 2 cho đủ 8 ô. Trong `data-api/test/lien-he-nguoi-ban.test.ts`, việc rút tên cột cấm thứ ba chuyển vào hàm `cotUid()` gọi ở đầu ca AC-5. Thông điệp đỏ vẫn gọi cột là «uid-S03», không in tên thật.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa.

- **Bản API công khai không tự chạy trọn được phép thử chống lộ trường cấm**
  Người dùng thấy gì: Người tải kho data-api công khai về và chạy bộ thử liên hệ người bán sẽ thấy hai ca đỏ (trường cấm và hợp đồng), vì hai ca này cần tệp chỉ có ở kho nội bộ; năm ca còn lại chạy được.
  Căn cứ: Hậu quả nhẹ, chỉ trên bộ thử: không lộ hay mất dữ liệu, bản nội bộ và CI vẫn chặn rò rỉ đầy đủ. Bản sửa đã thu hẹp lỗi từ cả tệp xuống một ca thêm vào ca vốn đã phụ thuộc từ trước. Muốn sửa hẳn thì làm cùng đợt đẩy kho công khai, rẻ.
  file: `data-api/test/lien-he-nguoi-ban.test.ts`
  severity: low
  Đề xuất: known-limits

Mục vòng 1 «Kiểu data-api khai tay trong test PB16 có thể trôi mà tsc không bắt» được bỏ. Đây là đánh đổi đã ghi trong sổ (d-20261206T093207Z-9), có nêu giá nếu sai. Ca PB16 trên DB thử (E3) gọi hàm thật nên lệch hành vi vẫn đỏ ở đó.
