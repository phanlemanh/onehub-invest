---
schema_version: 1
slug: data-api-test-khong-troi-theo-gio
feature: Test data-api không đỏ ngẫu nhiên theo giờ chạy
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill
decided_by: GS
decided_at: 2026-11-30T05:30:00Z     # ISO UTC — giờ M5 nhận lời giao của GS
prototype:
  base_commit:
  disposition:
lo_trinh_ma:
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Hàng nền GS giao 30/11 (mã lộ trình GS cấp sau, dự kiến PB23). Lời giao của GS, chép nguyên văn phần việc:

> Hàng nền mới, làm ngay sau (A): chữa ca chập chờn PB20 nói trên (và mọi ca cùng kiểu «đỏ ngẫu nhiên theo giờ» anh đã báo) —
> nó vừa làm PB4 mất một vòng và sẽ đánh mọi hàng data-api. T2, slug do anh đặt, mã lộ trình GS cấp sau (PB23 dự kiến); S0–S1
> lập hợp đồng, có chiều đỏ tái hiện được (đóng băng giờ/ảnh chụp dữ liệu), đem Cổng Phạm vi cho Mạnh.

Ai gặp: người chấm mọi hàng data-api — ca PB20-AC-2 đỏ ngẫu nhiên làm lượt chấm REJECT dù mã đúng (PB4 vòng 1: 24627 ≠ 24624).

## Phán của GS cho hai câu cách làm (30/11, không đem tới Mạnh)

> Hỏi-1 chữa ở TEST (đóng băng giờ tham chiếu/ảnh chụp dữ liệu trong test; không thêm tham số giờ vào route công khai chỉ để
> test); Hỏi-2 tìm vì sao ca chậm tách HÀNG RIÊNG, hàng này chỉ chữa tính chập chờn. Thẻ Cổng Phạm vi chỉ còn phần Mạnh phải duyệt.

## Ngưỡng sống

Ca PB20-AC-2 không đỏ do giờ chạy: trên cùng 1.200 tin cấy sát mốc 45 ngày, tệp test cũ đỏ và tệp sau hàng xanh; cả bộ test data-api
hai lượt liền xanh.
