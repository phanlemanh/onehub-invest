# Review findings: chuan-dau-ra-moi-dem (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test nhãn mới của app kéo collector/contract/kiem.mjs ra ngoài bảng vùng: ca canh S4V-AC-5 đỏ, job scripts của CI sẽ đỏ**
  Người dùng thấy gì: Người dùng cổng không thấy gì khác, nhưng bộ kiểm tự động của kho sẽ báo đỏ sau thay đổi này, nên việc gộp và các thay đổi kế tiếp có thể bị chặn.
  Căn cứ: Không mất hay lộ dữ liệu, nhưng người dùng không tự gỡ được bằng cách thử lại, và để nguyên thì bộ kiểm chung còn đỏ nên cần được xử lý trước khi gộp; sửa rẻ.
  file: `app/tests/dq-chuan-dau-ra-label.test.tsx`
  severity: high
  Đề xuất: new-contract

- **Hình dạng 4 (âm tính một mình, không đối chứng dương): E11 so «dòng không đổi» tại điểm nghỉ, nên bản mới không chạy DO3 hay NK2 vẫn xanh**
  Người dùng thấy gì: Phép kiểm chưa bắt được trường hợp hai bước đo cũ lặng lẽ ngừng ghi số; nếu điều đó xảy ra, người xem có thể thấy số cũ mà tưởng là mới.
  Căn cứ: Đây là lỗ hổng của phép kiểm chứ chưa phải lỗi đã thấy ở sản phẩm, không mất hay lộ dữ liệu, và bổ sung sau tương đối rẻ.
  file: `_acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
