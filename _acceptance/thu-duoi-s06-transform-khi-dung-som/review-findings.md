# Review findings: thu-duoi-s06-transform-khi-dung-som (round 2)

## Trong hợp đồng

- **Hình dạng 1 (đo chữ thay vì đầu ra): vế «trap TERM/INT không gọi transform» chỉ grep chữ trên dòng trap, không gửi tín hiệu và không soát thân hàm trap gọi**
  AC: AC-3
  file: `_acceptance/thu-duoi-s06-transform-khi-dung-som/probes/pham-vi.mjs:31`
  severity: low
  source: measurement
  detail: AC-3 hứa một điều về hành vi: wrapper bị TERM/INT thì không gọi transform. Probe chỉ lấy các dòng khớp `^\s*trap\s.*\b(TERM|INT)\b` (dòng 31) rồi tìm chữ `transform|thoat_som` ngay trên dòng đó (dòng 32). Dòng trap thật là `trap 'dung_thu; exit 1' TERM INT` (scripts/thu-duoi-s06.sh:118), tức trap gọi hàm `dung_thu`, nhưng thân `dung_thu` (dòng 112–117) không được soát. Không ca nào trong scripts/thu-duoi-s06.test.mjs gửi TERM/INT vào wrapper sau khi đã nạp rồi đếm lời gọi transform trong calls.log. Bản phá đặt lời gọi transform hoặc `thoat_som` vào `dung_thu` (hay vào một hàm trung gian bất kỳ) vẫn ra 'trap TERM/INT không gọi transform' và 'PHAM-VI-ZC30 OK'. Phần tự kiểm `tuKiem` chỉ thử hàm regex trên chuỗi viết tay, nên nó không bù cho việc thiếu phép đo hành vi.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Ca phá ZC30 tạo thư mục tạm cho wrapper-pha.sh mà không xoá**
  Người dùng thấy gì: Mỗi lần chạy bộ kiểm tra để lại một thư mục tạm nhỏ trên máy. Người dùng không thấy gì ở sản phẩm và hệ điều hành sẽ tự dọn.
  Căn cứ: Hậu quả nhẹ: chỉ là rác tạm trên máy chạy kiểm tra, không mất hay lộ dữ liệu, máy tự dọn, và sửa không mang lại lợi ích gì cho người dùng.
  file: `scripts/thu-duoi-s06.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Đầu dò phạm vi E3 bỏ qua mọi tệp dưới _acceptance/, kể cả tệp dùng chung và hồ sơ của hàng khác**
  Người dùng thấy gì: Phép soát phạm vi sẽ không báo nếu nhánh này lỡ sửa hồ sơ nghiệm thu của hàng khác. Sản phẩm vẫn chạy bình thường, chỉ là lưới soát có một lỗ nhỏ.
  Căn cứ: Hậu quả nhẹ: không ảnh hưởng dữ liệu hay người dùng cuối, người duyệt vẫn thấy tệp đổi trong diff, và hiện tại kết quả vẫn đúng.
  file: `_acceptance/thu-duoi-s06-transform-khi-dung-som/probes/pham-vi.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

