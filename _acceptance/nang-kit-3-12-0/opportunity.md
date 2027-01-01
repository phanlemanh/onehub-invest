---
schema_version: 1
slug: nang-kit-3-12-0
feature: "Kho và hai máy chạy kit Delivery Loop 3.12.0 thay 3.10.0, nâng thẳng trong một khoảng ngừng của đợt MSD, lùi được về 3.10.0"
owner: phanlemanh@gmail.com
stage: decided
decision: build
decided_by: Mạnh — nguyên văn 01/01/2027 ở phiên giám sát «Đồng ý nâng thẳng kit 3.12.0, hỏng thì lùi 3.10.0», trả lời câu hỏi nâng trên cả hai máy thay cho 3.11.0
decided_at: 2027-01-01T02:08:14Z
prototype:
  base_commit:
  disposition:
lo_trinh_ma: HT128
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Kho kit phát hành 3.12.0 ngày 31/12 trước khi HT79 nâng kit 3.11.0 kịp nâng máy thật. Bước chuẩn bị của HT79 đòi kho kit còn ở 3.11.0 nên không dùng được nữa.
Nâng thẳng 3.12.0 thì được cả phần của 3.11.0 (bản sửa không chạm sản phẩm không phải chấm lại từ đầu, lượt kẹt vì hạ tầng không chạy lại eval đã xanh), và hết
một lỗ của nó: tệp mới chưa commit từng bị coi là «không đổi» nên kết quả cũ được mang sang.
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/nang-kit-delivery-loop.md#732b9797821778e75a9e6a003c107411439f6d7a`
Mốc: chưa gắn — hàng nền, miễn số trên màn.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: nâng giữa đợt có làm hỏng việc đang chạy không?
- Kết quả nào là SỐNG: bộ phát lịch của đợt sống sau khi khởi lại bằng 3.12.0, và lượt chấm thử đầu tiên trên M5 chạy tới hết, kết quả về đủ, không VIOLATION lạ.
- Kết quả nào là CHẾT: bộ phát lịch chết, lượt thử đỏ vì kit, hoặc phải ghim lại hồ sơ của nhánh đang mở vì bản nâng. Khi đó lùi về 3.10.0.
- Timebox: khi đợt còn một hai hàng mà chưa tới khoảng ngừng thì thôi, để sau khi đóng đợt.
