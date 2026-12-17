---
schema_version: 1
slug: so-thuc-the
feature: Sổ thực thể máy đọc khai các thực thể lõi (nguồn, snapshot, tin, căn, toà, phân khu, dự án, khu vực, người, tổ chức, ảnh, phát biểu), mỗi thực thể có định nghĩa, khoá, bảng giữ, quan hệ, tên RESO, ADR căn cứ và thuật ngữ trong CONTEXT.md
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Manh Phan
decided_at: 2026-12-16T02:42:26Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: BT2
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng BT2 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` — chưa có trang: mã BT2
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

Sổ thực thể máy đọc khai các thực thể lõi (nguồn, snapshot, tin, căn, toà, phân khu, dự án, khu vực, người, tổ chức, ảnh, phát biểu), mỗi thực thể có định nghĩa, khoá, bảng giữ, quan hệ, tên RESO, ADR căn cứ và thuật ngữ trong CONTEXT.md

Vì sao: Kho có sổ từ vựng một nguồn và ánh xạ trường sang RESO, nhưng thực thể và quan hệ chỉ nằm trong ADR-0013, ADR-0016 và tài liệu mô hình danh bạ, viết cho người đọc; không gì báo khi mã lệch khỏi mô hình. Mạnh giao 15/12 «có sổ thực thể».

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Lệnh kiểm đỏ khi sổ nhắc bảng, cột hay khoá không có trong DB dựng từ migration, hoặc thuật ngữ không có trong CONTEXT.md; một quan hệ cấy sai bị bắt có tên; số thực thể có định nghĩa máy đọc từ 0 lên khoảng 12» chưa?
- Kết quả nào là SỐNG: [đề xuất] Lệnh kiểm đỏ khi sổ nhắc bảng, cột hay khoá không có trong DB dựng từ migration, hoặc thuật ngữ không có trong CONTEXT.md; một quan hệ cấy sai bị bắt có tên; số thực thể có định nghĩa máy đọc từ 0 lên khoảng 12
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Lệnh kiểm đỏ khi sổ nhắc bảng, cột hay khoá không có trong DB dựng từ migration, hoặc thuật ngữ không có trong CONTEXT.md; một quan hệ cấy sai bị bắt có tên; số thực thể có định nghĩa máy đọc từ 0 lên khoảng 12» khi hết timebox
- Timebox: [đề xuất] một vòng (S1 → Cổng Bằng chứng), không mốc ngày — hàng nền làm sớm theo ROADMAP §3 mục 77 điều 6.

## Ghi chú cổng

Cổng Đáng chưa có lời của Mạnh. Phiên giữ việc gom Cổng Đáng cùng Cổng Phạm vi vào một lần trình (một dòng trả lời cho cả hai), vì lời giao của giám sát đặt đích ở Cổng Phạm vi và hàng chỉ thêm tài liệu cùng một lệnh kiểm. `decision` để trống tới khi Mạnh trả lời.

Mạnh trả lời 2026-12-16, nguyên văn: «BT2 Cổng Đáng: build ; /acceptance-gate:approve so-thuc-the duyệt».
