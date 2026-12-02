## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Đối chứng của probe E1 vẫn ghi cg7-mut-* vào app/src. Nếu chấm song song với suite app thì có thể gây lại đúng lỗi đỏ ngẫu nhiên**
  Người dùng thấy gì: Khi người chấm chạy bước kiểm đối chứng cùng lúc với bộ test app, bộ test có thể đỏ ngẫu nhiên. Nếu bước kiểm bị dừng cứng giữa chừng, vài tệp tạm có thể còn sót trong thư mục mã nguồn.
  Căn cứ: Chỉ ảnh hưởng người chấm chứ không ảnh hưởng người dùng cuối, không mất dữ liệu, chạy lại tuần tự và xoá tệp sót là xong; ghi lưu ý chạy tuần tự là đủ.
  file: `_acceptance/cg7-dot-bien-ngoai-src/probes/khong-ghi-src.mjs`
  severity: low
  Đề xuất: known-limits

- **vungBanSao để sót tệp bản sao lib khi assert vùng ném lỗi (ghi tệp trước assert, ngoài try/finally)**
  Người dùng thấy gì: Khi một ca kiểm thử đột biến thất bại, có thể còn sót một tệp tạm trong thư mục test riêng của nó. Người dùng cuối không bị ảnh hưởng gì.
  Căn cứ: Hậu quả rất nhẹ vì tệp sót nằm ngoài mã nguồn, không vào kho và không làm test khác đỏ; xoá tay là xong, sửa không đáng công.
  file: `app/tests/can-gia-tot-invest.test.tsx`
  severity: low
  Đề xuất: wont-fix

## Chưa adversarial-verify (refuter chết)

(không có)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).