---
schema_version: 1
feature: Hai câu đọc nhãn trả dòng theo một thứ tự cố định, nên đối chiếu nhãn không đỏ khi máy đổi cách đọc
slug: thu-tu-nhan-khi-doi-chieu
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2027-01-01-thu-tu-nhan-khi-doi-chieu-design.md
lo_trinh_ma: NB16
---

# Acceptance Contract: thu-tu-nhan-khi-doi-chieu

## Context

Bộ app thỉnh thoảng đỏ ở ca NB2-AC-2 dù dữ liệu đúng. Hai câu đọc nhãn không ghi thứ tự, nên khi Postgres đổi cách đọc thì cùng những dòng ấy về theo thứ tự khác.
Lượt chứng 01/01/2027 trên M5 ép được đỏ bằng cách cập nhật thống kê hoặc tắt chỉ mục giữa hai lần đọc; thêm thứ tự ở cả hai câu thì xanh 13/13, sửa một câu vẫn đỏ.
Chi tiết ở `rang/chung-nguyen-nhan.md`.

Chưa chứng được lượt đỏ ngày 30/12 có đúng nguyên nhân này, vì không còn nhật ký.

Source input: lời giao của giám sát 01/01/2027; ghi chú chứng nguyên nhân của dãy N1 cùng ngày.

## Criteria

- AC-1: Given một người có nhiều nhãn trên một thẻ, When đọc bảng đối chiếu hai lần bằng hai cách đọc khác nhau của Postgres, Then các nhãn luôn về đúng thứ tự đã lưu.
- AC-2: Given một lát có nhiều trường đủ hai người gắn, When đọc số đồng thuận hai lần bằng hai cách đọc khác nhau, Then các trường luôn về theo thứ tự tên trường.
- AC-3: Given tệp ca đã ký của NB2 không sửa chữ nào, When ép Postgres đổi cách đọc giữa hai lần so, Then bản chưa có thứ tự đỏ ở ca NB2-AC-2 và bản mới xanh mọi ca.
- AC-4: Given cùng dữ liệu, When so trước và sau, Then tập dòng, giá trị, chữ và số trên bảng so và bảng đồng thuận giống hệt nhau.

## Coverage

- Bỏ quét riêng: việc chỉ có hai câu đọc; xem dòng «bỏ coverage-scan» trong sổ quyết định.

## Out of scope

- Các ca kiểm đã ký: không sửa chữ nào.
- Migration, chỉ mục, dữ liệu nhãn và chữ trên màn: không đổi.
- Bốn câu khác ở `agent` và `pipeline` cũng không ghi thứ tự: mã đọc chúng gom theo khoá rồi mới đếm, nên chỉ ghi lại trong thiết kế, không sửa.

## Notes

- Không ghi DB máy thu, không đổi gì trên cloud. Sửa xong chỉ cần app dựng bản mới.
