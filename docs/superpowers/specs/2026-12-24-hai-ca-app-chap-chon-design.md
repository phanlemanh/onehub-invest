# HT90 hai ca app chập chờn — thiết kế

Hồ sơ: `_acceptance/hai-ca-app-chap-chon/`. Chỉ đổi hai tệp test; không đổi mã sản phẩm.

## Nguyên nhân

**TA-AC-3** (`app/tests/api-surface-tep-an.test.tsx`), đỏ trên CI của PR 856 ngày 23/12 với «tải sinh-xoá không chạy (chỉ 0 tệp)».
Ca đợi sự kiện `exit` của tiến trình con rồi đọc ngay đầu ra. Node chỉ hứa `exit` tới khi tiến trình đã thoát; ống đầu ra có thể
còn chưa đọc hết. Trong chính lượt đỏ ấy, bản đối chứng đã gặp ENOENT, mà chỉ tiến trình sinh-xoá mới gây được ENOENT ở bản chép; vậy
tải có chạy và số đếm in ra ít nhất là 1. Báo «0 tệp» là vì chuỗi đọc được đang rỗng.

Không bắt được cuộc đua này ngoài tự nhiên trên macOS (0 trên 48.271 lần thử bằng chương trình rút gọn), nên chiều đỏ dựng cảnh tất
định. Khả năng còn lại là tiến trình con bị máy giết mà không kịp in: nhật ký CI không cho biết. Vì vậy thông điệp đỏ nay in thêm mã thoát.

**DO3-AC-7** (`app/tests/do-lam-giau.test.tsx`), đỏ hai lần quanh 00:00 giờ Việt Nam. Lần 07/12 có nhật ký, đỏ ở «tiền đề: dựng thử có một lần
người ghi đè»; lần 24/12 chỉ có lời kể của khe chấm, không tìm được nhật ký nên không rõ có cùng thông điệp không. `dungThu` chốt ngày D bằng đồng hồ lúc bắt đầu. Vài chục giây sau, sau hai lượt đo, nó mới ghi phát biểu người ghi đè, và phát
biểu ấy mang giờ thật (`field_assertions.created_at` mặc định `clock_timestamp()`). Nửa đêm rơi vào giữa thì phát biểu thuộc ngày D+1,
còn số đo của ngày D đếm ra 0.

## Cách sửa

- TA-AC-3: đợi `close` (đã thoát và ống đã đọc hết), qua một hàm chung `gomDauRa`.
- DO3-AC-7: `dungTrongMotNgay` đặt điểm lưu, dựng số, rồi so ngày. Ngày đã đổi thì lùi về điểm lưu và dựng lại đúng một lần trong ngày
  mới, có in dòng báo. Ngày không đổi thì không dựng lại, nên thiếu số thật vẫn đỏ như cũ.

## Lối đã loại

| Lối | Vì sao loại |
|---|---|
| Lấy D theo `now()` của giao dịch | Phát biểu mang `clock_timestamp()`, không phải giờ mở giao dịch; khoảng hở còn rộng thêm |
| Đổi mặc định `created_at` trong giao dịch thử | Khoá cả bảng trên DB lượt, trong khi các tệp test khác chạy song song |
| Chờ cho qua nửa đêm rồi mới chạy | Bộ test đứng yên vài phút mỗi đêm, mà lượt chạy chậm vẫn có thể vắt qua |
| Sửa `pipeline/scripts/do3-dung-thu.mjs` | Ngoài phạm vi được giao: chỉ sửa test |

## Phép đo

- `rang/dau-ra-tre.mjs`: con giao ống đầu ra cho một tiến trình cháu rồi thoát; cháu chỉ in sau khi test đã nhận `exit`. Thứ tự do tệp cờ
  quyết, không do thời gian chờ. Bản đợi `exit` sinh từ mã hiện tại bằng thay một chỗ. Cùng tệp đo chạy TA-AC-3 trên bản chép kho có mã sản
  phẩm lành rồi hỏng.
- `rang/nua-dem.mjs`: chạy ca DB thật năm lượt trên một DB thử, hai lượt với mã sản phẩm hỏng (đổi lúc nạp mô-đun). Đồng hồ giả (`rang/gio-gia.mjs`) để JS ở hôm qua tới đúng câu ghi đè của
  người rồi về giờ thật.
- `rang/than-ca.mjs`: thân năm ca đã ký phải bằng bản trước vòng cộng đúng ba thay đổi đã khai; năm bản làm hỏng phải bị bắt.

## Vì sao hồ sơ riêng

Ba hồ sơ đã ký có `paths` chạm hai tệp test này: `qv-ac-9-khong-chap-chon`, `do-lam-giau`, `hai-ca-app-dung-tren-du-lieu-may`. Lưới trước gộp
coi hồ sơ đã gộp nằm ngoài diff PR là sử liệu. Hồ sơ thứ ba không ghim lại được trên nhánh này vì E4 của nó chỉ đúng trên nhánh gốc.
Giám sát phán ngày 24/12 bỏ việc ghim lại; tiền lệ: `s06-duoi-test-chap-chon`. Không hồ sơ nào trong ba hồ sơ ấy đổi chữ.
