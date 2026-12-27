# Review findings: bo-lich-s16-khoi-canh-bao (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Checklist «Bật lại một lịch đã bỏ» sót ca kiểm mã 40 mà chính diff này đã gỡ**
  Người dùng thấy gì: Nếu sau này bật lại lịch thu S16 và làm đúng sổ tay, cảnh báo vẫn được theo dõi lại, nhưng phần tự kiểm cho trường hợp «dừng có chủ đích thì không báo động» không được khôi phục. Một lần sửa nhầm về sau có thể gây báo động giả mà không ai được nhắc.
  Căn cứ: Hậu quả nhẹ, không mất hay lộ dữ liệu, chỉ liên quan khi có người bật lại lịch, và bổ sung một dòng dặn trong sổ tay sau này rất rẻ.
  file: `docs/ops/canh-bao-day.md`
  severity: low
  Đề xuất: known-limits

- **Bật lại S16 theo sổ tay có thể nuốt lượt hỏng đầu tiên, vì trạng thái cũ của job còn trong state/canh-bao-day.json**
  Người dùng thấy gì: Khi bật lại lịch thu S16 mà lịch đã chạy hỏng một lượt trước khi được theo dõi lại, lượt hỏng đầu đó có thể không được báo. Người vận hành chỉ biết từ lượt hỏng kế tiếp.
  Căn cứ: Chỉ xảy ra khi có người bật lại lịch theo một thứ tự nhất định, chỉ trễ cảnh báo một lượt, không mất hay lộ dữ liệu, và ghi thêm thứ tự thao tác vào sổ tay là rẻ.
  file: `docs/ops/canh-bao-day.md`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assert âm tính thiếu đối chứng dương cho phần bị lọc): «0 dòng nhắc s16-thuoc-tinh» chỉ soi bản tóm tắt của chay-kho, không soi đầu ra thô của bộ cảnh báo**
  Người dùng thấy gì: Người dùng chưa gặp hậu quả nào: hiện lượt chạy thử đúng là không còn nhắc tới S16. Chỉ là phép kiểm mới soi bản tóm tắt, nên nếu S16 còn được nhắc ở dòng khác thì phép kiểm có thể bỏ sót.
  Căn cứ: Đây là độ chặt của một phép kiểm nghiệm thu, không đổi hành vi hệ thống, không mất hay lộ dữ liệu, và kết luận hôm nay đã được đối chiếu trực tiếp là đúng.
  file: `_acceptance/bo-lich-s16-khoi-canh-bao/rang/may-thu.sh`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
