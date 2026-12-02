# Review findings: px1-ac10-nhan-tin-trai-tinh

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Thêm hồ sơ _acceptance mới nhưng không sinh lại PRODUCT-MAP.md / LO-TRINH.html — CI job gate sẽ đỏ**
  Người dùng thấy gì: Bản đồ sản phẩm và trang lộ trình chưa cập nhật theo hồ sơ mới, nên kiểm tra tự động trước khi gộp sẽ báo đỏ. Việc này không ảnh hưởng dữ liệu hay người dùng cuối, chỉ chặn đường gộp.
  Căn cứ: Hậu quả nhẹ và tự lộ ngay khi gộp, chạy lại lệnh sinh rồi commit là xong, sửa rất rẻ nhưng nằm ngoài những gì hợp đồng cam kết.
  file: `_acceptance/px1-ac10-nhan-tin-trai-tinh/contract.md`
  severity: medium
  Đề xuất: new-contract

- **pham-vi.sh báo PHAM-VI OK (exit 0) khi merge-base hỏng: soát phạm vi lặng lẽ không soát gì**
  Người dùng thấy gì: Bước soát phạm vi có thể báo xanh giả nếu máy chấm thiếu nhánh gốc, nên một thay đổi lan ra ngoài vùng cho phép có thể lọt qua mà không ai thấy.
  Căn cứ: Chỉ xảy ra khi môi trường chạy sai, không làm mất hay lộ dữ liệu người dùng, và người ký vẫn đối chiếu được danh sách tệp bằng mắt nên chấp nhận ghi lại là hạn chế.
  file: `_acceptance/px1-ac10-nhan-tin-trai-tinh/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay đúng khuôn bên đọc: lớp goXa chỉ được kiểm bằng nhãn cấy tay, dữ liệu thật không có ca nào**
  Người dùng thấy gì: Lớp tin có khu vực gốc trỏ vào xã danh bạ mới chỉ được thử bằng dữ liệu dựng tay, vì trên máy thu hiện chưa có tin nào thuộc loại này. Nếu sau này xuất hiện, hành vi thực có thể khác kịch bản thử.
  Căn cứ: Hiện chưa có tin thật nào bị ảnh hưởng nên không ai thấy sai lệch, và nếu có thì bộ kiểm sẽ tự báo đỏ để người làm sửa lại, nên ghi nhận là hạn chế đã biết.
  file: `pipeline/scripts/nap-dvhc-cu.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 — kiểm dòng có mặt trong khi lời hứa là quan hệ: điều kiện K ≥ 1 của AC-1 chỉ được in ra, không được assert**
  Người dùng thấy gì: Việc có ít nhất một tin trái tỉnh được gỡ khỏi tập so chỉ thể hiện trong dòng in ra, chưa có chốt tự động chặn. Nếu lớp này về sau rỗng, bộ kiểm vẫn xanh mà không ai biết.
  Căn cứ: Hiện số liệu thật cho thấy điều kiện đang đúng, và nếu hỏng thì chỉ làm bộ kiểm kém nhạy chứ không gây sai dữ liệu cho người dùng, nên chấp nhận ghi lại.
  file: `_acceptance/px1-ac10-nhan-tin-trai-tinh/evals.yaml`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
