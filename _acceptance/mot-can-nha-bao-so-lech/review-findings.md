# Review findings: mot-can-nha-bao-so-lech (round 1)

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E1 và E2 không khai trong paths hai tệp mà phép đo phụ thuộc: fixture của DO2 và (ở E2) pipeline/do-mot-can-nha.mjs**
  Người dùng thấy gì: Người vận hành không thấy gì khác trên màn. Về sau nếu cách đo số thay đổi, một phần bằng chứng nghiệm thu có thể vẫn được coi là còn mới dù đã cũ.
  Căn cứ: Hậu quả nhẹ, không ảnh hưởng người dùng hay dữ liệu, bộ kiểm chung của ứng dụng vẫn chạy lại nên lỗi mới vẫn có chỗ bắt.
  file: `_acceptance/mot-can-nha-bao-so-lech/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Gửi TERM cho nhin.sh để lại cụm PostGIS và dev server mồ côi, trái lời hứa «dừng lệnh là xoá cụm»**
  Người dùng thấy gì: Người vận hành trang Ops không bị ảnh hưởng. Người chạy nghiệm thu, nếu dừng công cụ xem màn theo một cách nhất định, có thể để lại máy chủ thử và cơ sở dữ liệu tạm chạy ngầm, làm lượt kiểm sau phải chờ hoặc hỏng.
  Căn cứ: Chỉ ảnh hưởng máy làm nghiệm thu, không mất hay lộ dữ liệu, dọn tay được và sửa sau không tốn nhiều.
  file: `_acceptance/mot-can-nha-bao-so-lech/rang/nhin.sh`
  severity: low
  Đề xuất: known-limits

- **`paths` của E1 và E2 thiếu tệp mà ca test chạy thật, nên bằng chứng không bị đánh dấu cũ khi các tệp ấy đổi**
  Người dùng thấy gì: Màn hình người vận hành thấy không đổi. Rủi ro là sau này sửa cách đo mà hồ sơ nghiệm thu cũ vẫn được coi là còn hiệu lực.
  Căn cứ: Hậu quả nhẹ và gián tiếp, không đụng dữ liệu người dùng, bộ kiểm chung vẫn chạy lại và bổ sung sau rất rẻ.
  file: `_acceptance/mot-can-nha-bao-so-lech/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion một mình, không ghim thông điệp): rào «không ca nào chạy» của chay.sh xanh cả khi 0 ca khớp**
  Người dùng thấy gì: Hôm nay người dùng không bị gì. Nhưng nếu sau này một phép kiểm bị đổi tên hay xoá, bộ nghiệm thu vẫn báo đạt, và lỗi ở nhãn lệch có thể lọt tới người vận hành mà không ai biết.
  Căn cứ: Lượt này không báo đạt giả nên chưa gây hại, không đụng dữ liệu; đây là rủi ro cho lần sửa sau và nên ghi lại để người ký biết.
  file: `_acceptance/mot-can-nha-bao-so-lech/rang/chay.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ có điểm-case): AC-3 ở tab khu vực chỉ thử dòng «gop», bỏ mọi cột gộp nhiều phần**
  Người dùng thấy gì: Ở các tab khu vực, nếu một số bị lệch mà không rõ tên phép soát, người vận hành thấy nhãn lệch kèm tên phần như «Căn». Trường hợp này, và trường hợp tên phép soát lạ ở cột gộp nhiều phần, chưa được kiểm tự động.
  Căn cứ: Nhãn lệch vẫn hiện nên người vận hành không bị che mất cảnh báo, ca thiếu hay lạ tên hiện chưa được hệ thống đo sinh ra, và không đụng dữ liệu.
  file: `app/tests/mot-can-nha-lech.test.tsx`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/5 lỗi rơi vào file không bộ đo nào phủ (_acceptance/mot-can-nha-bao-so-lech/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
