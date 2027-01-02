# Review findings: kiem-luat-cau-truc-hang-dem (round 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Đổi sang ASSERTION_FIELD còn sót một mã trường viết tay ở nhánh lệch dự án của L7**
  Người dùng thấy gì: Hôm nay số hiện trên trang vẫn đúng. Nếu sau này tên gọi nội bộ của thông tin phân khu bị đổi, kiểm thứ bảy có thể lặng lẽ bỏ sót các cặp phân khu và dự án lệch nhau mà không báo lỗi.
  Căn cứ: Hiện không ảnh hưởng người dùng và không mất hay lộ dữ liệu, chỉ thành vấn đề khi có người đổi tên gọi ấy, và sửa lúc nào cũng rẻ.
  file: `pipeline/lib/luat-danh-ba.mjs`
  severity: low
  Đề xuất: known-limits

- **Mã đếm nay nạp vocab.generated.mjs nhưng paths của các eval không khai tệp này**
  Người dùng thấy gì: Người dùng không thấy gì khác trên trang. Nếu danh sách tên gọi dùng chung thay đổi, bằng chứng đã nghiệm thu của các kiểm này không tự được đánh dấu là cần chạy lại.
  Căn cứ: Hậu quả nhẹ và gián tiếp, chỉ chạm độ tươi của bằng chứng chứ không mất hay lộ dữ liệu, và bổ sung sau rất rẻ.
  file: `_acceptance/kiem-luat-cau-truc-hang-dem/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Lệnh ghi do-luat-danh-ba.mjs bỏ chốt «DATABASE_URL phải trỏ máy này» mà hai lệnh cùng khuôn đều có (r1)**
  Người dùng thấy gì: Nếu người vận hành chạy lệnh đo trong một cửa sổ đang trỏ vào cơ sở dữ liệu trên cloud, lệnh sẽ đếm và ghi đè kết quả kiểm ngay trên cloud mà không hỏi, khiến số trên trang Ops của máy chủ có thể sai.
  Căn cứ: Chỉ xảy ra khi chạy tay với cấu hình nhầm, nhưng là ghi lên cloud ngoài đường đồng bộ và không có lời cho phép; chặn từ đầu thì rẻ, nên đáng mở việc riêng sớm.
  file: `pipeline/do-luat-danh-ba.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): số kèm `phu` của khối trên màn không đi từ bên ghi (r1)**
  Người dùng thấy gì: Nếu sau này phần đo đổi tên một con số phụ, dòng chú thích như số căn hay số dự án chưa duyệt có thể lặng lẽ biến mất khỏi trang Chất lượng mà phép kiểm tự động vẫn báo xanh.
  Căn cứ: Hiện người dùng chưa gặp lỗi nào; rủi ro chỉ là mất số phụ khi có lần sửa sau, không mất dữ liệu và sửa lại được.
  file: `app/tests/luat-danh-ba.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (có mặt thay cho quan hệ): ap.mjs không kiểm that.json là kết quả E1 đạt của cùng lượt (r1)**
  Người dùng thấy gì: Phép kiểm tờ áp có thể báo các con số chạy thử đã khớp dù lần đối chiếu gần nhất bị lệch hoặc là số cũ, nên người ký có thể tin nhầm vào số ghi trong hồ sơ.
  Căn cứ: Không đụng dữ liệu hay màn của người dùng, và sau khi áp vẫn phải đếm lại độc lập trên máy thu nên sai lệch sẽ lộ ra; chạy lại các phép đo theo đúng thứ tự là tránh được.
  file: `_acceptance/kiem-luat-cau-truc-hang-dem/probes/ap.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): pham-vi.sh nói soát «lịch chạy» nhưng không có tệp lịch nào trong danh sách (r1)**
  Người dùng thấy gì: Phép kiểm phạm vi sẽ không phát hiện nếu một thay đổi sau này đổi lịch chạy nền; lần này không có lịch nào bị đổi.
  Căn cứ: Người dùng không bị ảnh hưởng ở lần giao này; thiếu sót nằm ở phép kiểm và bổ sung sau rẻ.
  file: `_acceptance/kiem-luat-cau-truc-hang-dem/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (có mặt thay cho quan hệ): «dem-so.sql có commit trước mã» chỉ so commit ĐẦU TIÊN của tệp (r1)**
  Người dùng thấy gì: Phép kiểm không báo nếu câu đếm đối chiếu bị sửa sau khi đã thấy kết quả, nên tính độc lập của con số đối chiếu dựa vào việc ghi chép của người làm.
  Căn cứ: Lần sửa duy nhất đã được duyệt và ghi công khai trong hồ sơ, người dùng không thấy khác biệt nào trên màn.
  file: `_acceptance/kiem-luat-cau-truc-hang-dem/probes/that.mjs`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật (tham khảo, hai mục mới của vòng này)

Đổi sang ASSERTION_FIELD: `pipeline/lib/luat-danh-ba.mjs:261`, low, source: conventions.
Commit 2d0d46003 chuyển câu SQL `troNut` và phép so loại nút của `DEM.L7` sang `F.project_node_id`, `F.subzone_node_id` (danh sách sinh sẵn từ `vocab.generated.mjs`). Nhánh `else if (r.truong === "subzone_node_id" && ...)` ngay dưới, trong cùng vòng lặp và cùng trục `assertion_field`, vẫn là chữ viết tay. Đây là nơi duy nhất trong mã pipeline (không tính test) còn so bằng chữ này. Lint từ vựng chỉ bắt danh sách từ hai mã trở lên nên vẫn xanh. Hiện giá trị trùng nhau nên số đếm không sai. Nếu sổ từ vựng đổi mã này thì SQL đổi theo, còn nhánh này lặng lẽ không khớp nữa, kiểu vi phạm «lệch dự án» về 0 mà không có lỗi nào. Nên dùng `F.subzone_node_id` cho đồng nhất.

Paths thiếu vocab.generated.mjs: `_acceptance/kiem-luat-cau-truc-hang-dem/evals.yaml:13`, low, source: conventions.
Từ commit 2d0d46003, `pipeline/lib/luat-danh-ba.mjs` lấy hai tên trường của câu đếm L7 từ `pipeline/lib/vocab.generated.mjs`. Các eval đo tệp này (E1, E2, E3, E4, E5, E6, E8, E9) không có `vocab.generated.mjs` trong `paths`. Khi tệp sinh đó đổi, câu SQL của L7 đổi theo mà bằng chứng đã ghim không bị đánh dấu cũ. Nhiều hồ sơ khác trong kho có khai tệp này, ví dụ `_acceptance/anh-tin-cong-khai/evals.yaml` và `_acceptance/dac-trung-nha-s06-len-canonical/evals.yaml`. Lỗ hổng do lần sửa của vòng này sinh ra, dù `evals.yaml` không đổi trong vòng.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
