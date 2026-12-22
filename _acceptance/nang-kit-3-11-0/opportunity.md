---
schema_version: 1
slug: nang-kit-3-11-0
feature: "Kho và hai máy chạy kit Delivery Loop 3.11.0 thay 3.10.0, nâng trong một khoảng ngừng cấp lượt chấm giữa đợt MSD, lùi được về 3.10.0"
owner: phanlemanh@gmail.com
stage: decided
decision: build
decided_by: Mạnh — nguyên văn 22/12 ở phiên kit «Chuyển kế hoạch», trả lời câu hỏi có chuẩn bị ngay và nâng cả đợt trong một khoảng ngừng sau khi HT72 gộp không
decided_at: 2026-12-22T10:10:43Z
prototype:
  base_commit:
  disposition:
lo_trinh_ma: HT79
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Các dãy của đợt MSD tốn lượt chấm cho bản sửa không chạm sản phẩm và cho lượt kẹt vì hạ tầng. 3.11.0 gỡ hai chỗ ấy.
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/nang-kit-delivery-loop.md#732b9797821778e75a9e6a003c107411439f6d7a`
Mốc: chưa gắn — hàng nền, miễn số trên màn.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: nâng giữa đợt có làm hỏng việc đang chạy không?
- Kết quả nào là SỐNG: lượt chấm thử đầu tiên trên M5 sau khi nâng chạy tới hết, kết quả về đủ, không VIOLATION lạ.
- Kết quả nào là CHẾT: lượt thử đỏ vì kit, hoặc phải ghim lại hồ sơ của nhánh đang mở vì bản nâng. Khi đó lùi về 3.10.0.
- Timebox: khi đợt còn một hai hàng mà HT72 chưa vào `main` thì thôi, để sau khi đóng đợt.
