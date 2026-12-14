# Câu 1 cho Cổng Phạm vi: có tắt rào cảnh báo bảo mật của Next khi build không?

**Chuyện gì xảy ra.** Next có một rào: khi agent chạy `next build` trên bản dính lỗ hổng đã biết, nó chặn lần đầu để nhắc nâng
cấp, lần chạy lại thì cho qua. Nâng lên 16.4.6 hết bị chặn, nhưng lần tới Next công bố lỗ hổng mới thì rào lại bật.

| Lối | Làm gì | Được | Mất |
|---|---|---|---|
| **1. Giữ nguyên (khuyến nghị)** | Không đổi cấu hình | Giữ lời nhắc bảo mật; không thêm gì phải bảo trì | Khi có lỗ hổng mới, build dưới agent lại lỗi xen kẽ tới khi nâng bản |
| 2. Tắt trong cấu hình chung | `experimental.agentUpgrade: false` ở `app/next.config.ts` | Không bao giờ bị chặn nữa | Mất lời nhắc lúc build cho mọi phiên; chỉ còn `npm audit` nếu có người chạy |
| 3. Lối giữa: chỉ tắt ở lượt chấm | Bỏ biến agent trong lệnh build của lượt chấm | Lượt chấm không đỏ giả, phiên làm việc vẫn được nhắc | Là sửa có chủ đích một dòng `trang_chu_loi_db_smoke` trong `_acceptance/config.yaml`, tệp được bảo vệ: chỉ làm khi có lời Mạnh; thêm một ngoại lệ phải nhớ |

**Vì sao khuyến nghị lối 1.** CI không chạy `next build`. Trong các lệnh chấm chỉ có một lệnh gọi `next build`
(`trang_chu_loi_db_smoke`), nên đỏ giả có phạm vi hẹp, còn lời nhắc là tín hiệu đúng: có lỗ hổng thì nên nâng.

# Câu 2 cho Cổng Phạm vi: nâng lên 16.4.6 hay dừng ở 16.4.5?

Cả hai bản đều hết lỗ hổng `npm audit` đang báo. Khác nhau ở một thay đổi hành vi: từ 16.4.6, API của app tự nén phản hồi.

| Lối | Được | Mất |
|---|---|---|
| **1. Lên 16.4.6 (khuyến nghị)** | Bản mới nhất của nhánh, đúng bản `npm audit` nêu; API trả nhanh hơn trên mạng chậm | Có thêm một thay đổi chạy trên production; AC-3 đo riêng thay đổi này |
| 2. Dừng ở 16.4.5 | Ít thay đổi hành vi hơn | Sẽ phải nâng thêm một lượt khi cần bản sau; AC-3 phải viết lại vì không còn nén |

Đổi bản sau khi gộp là một PR đảo lại, không mất dữ liệu.
