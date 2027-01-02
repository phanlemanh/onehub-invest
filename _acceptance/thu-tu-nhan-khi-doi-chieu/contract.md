---
schema_version: 1
feature: Bốn câu đọc nhãn trả dòng theo một thứ tự cố định, nên đối chiếu nhãn không đỏ khi máy đổi cách đọc
slug: thu-tu-nhan-khi-doi-chieu
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: machine-cleared
veto_state: mo
veto_opened_at: 2027-01-01T22:41:00Z
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2027-01-01-thu-tu-nhan-khi-doi-chieu-design.md
lo_trinh_ma: NB16
---

# Acceptance Contract: thu-tu-nhan-khi-doi-chieu

## Context

Bộ app thỉnh thoảng đỏ ở ca NB2-AC-2 dù dữ liệu đúng. Bốn câu đọc nhãn không ghi thứ tự, nên khi Postgres đổi cách đọc thì cùng những dòng ấy về theo thứ tự khác.
Chứng trên M5, ở cụm DB dùng một lần: bỏ thứ tự ở bốn câu thì đỏ 6 trên 9 lượt ép, trong đó cách tắt chỉ mục đỏ đủ 3 trên 3; có thứ tự thì xanh 9 trên 9. Cách tắt quét cả bảng không làm đỏ lượt nào. Sửa hai câu đầu thôi thì vẫn còn đỏ ở câu thứ ba.
Chi tiết ở `rang/chung-nguyen-nhan.md`.

Chưa chứng được lượt đỏ ngày 30/12 có đúng nguyên nhân này, vì không còn nhật ký.

Source input: lời giao của giám sát 01/01/2027, mở phạm vi theo kết quả đo 02/01/2027; ghi chú chứng nguyên nhân của dãy N1 cùng ngày.

## Criteria

- AC-1: Given một người có nhiều nhãn trên một thẻ, When đọc bảng đối chiếu hai lần bằng hai cách đọc khác nhau của Postgres, Then các nhãn luôn về đúng thứ tự đã lưu.
- AC-2: Given một lát có nhiều trường đủ hai người gắn, When đọc số đồng thuận hai lần bằng hai cách đọc khác nhau, Then các trường luôn về theo thứ tự tên trường.
- AC-3: Given tệp ca đã ký của NB2 không sửa chữ nào, When ép Postgres đổi cách đọc giữa hai lần so bằng ba cách, mỗi cách ba lượt, Then bản chưa có thứ tự đỏ ở ca NB2-AC-2 ít nhất một lượt và bản mới xanh mọi ca ở cả chín lượt.
- AC-4: Given cùng dữ liệu, When so trước và sau, Then tập dòng, giá trị, chữ và số trên bảng so, bảng đồng thuận và số đo hằng đêm giống hệt nhau.
- AC-5: Given lát mẫu soát hằng ngày và lát soát căn có nhiều thẻ, When đọc hai lần bằng hai cách đọc khác nhau của Postgres, Then các thẻ luôn về theo thứ tự mã thẻ.

## Coverage

- Bỏ quét riêng: mọi câu đọc nhãn mà ca NB2-AC-2 chạm tới đã liệt ở thiết kế mục 2 và 4; xem dòng «bỏ coverage-scan» trong sổ quyết định.

## Out of scope

- Các ca kiểm đã ký: không sửa chữ nào.
- Migration, chỉ mục, dữ liệu nhãn và chữ trên màn: không đổi.
- Các câu đọc nhãn khác cũng không ghi thứ tự: mã tự xếp hoặc gom theo khoá, hoặc ca NB2-AC-2 không đọc tới. Danh sách ở thiết kế mục 4, để thành hàng sau nếu cần.
- Ghim lại hồ sơ khác: không hồ sơ nào bị lưới trước-gộp chặn. Chín hồ sơ đã ký trỏ đích danh `pipeline/do-hang-ngay.mjs`, tên ở thiết kế mục 6.

## Notes

- Đường nền: xanh trên M5 ngày 02/01/2027, ở commit c9dd605ab, trước khi viết mã, mất 23 phút. Ba trong chín bộ kiểm đã chạy (hai bộ `pipeline` và bộ thời gian thật); sáu bộ kia, gồm `app` và `agent`, được bỏ qua vì nhánh chưa đổi tệp nào trong vùng của chúng.
- Không ghi DB máy thu, không đổi gì trên cloud. Gộp xong thì app dựng bản mới, lượt đo đêm kế tiếp tự chạy mã mới.
- Ngoài-1 (máy định tuyến 2027-01-02, đề xuất S4 known-limits): Bản tóm tắt để người ký đọc còn tả cách cũ khi nói làm sao biết bộ ca đã ký không bị sửa. Người ký có thể hiểu sai mức chắc chắn của phép kiểm, còn người dùng sản phẩm không bị ảnh hưởng. — `_acceptance/thu-tu-nhan-khi-doi-chieu/card-plain.json`
- Ngoài-2 (máy định tuyến 2027-01-02, đề xuất S4 known-limits): Phép kiểm bảo đảm việc chấm chỉ chạy trên cơ sở dữ liệu dùng riêng có thể vẫn báo đạt khi một bước đã quay về cơ sở dữ liệu dùng chung. Người dùng không thấy gì khác, nhưng lời bảo đảm này yếu hơn vẻ ngoài. — `_acceptance/thu-tu-nhan-khi-doi-chieu/rang/canh-cum-do.sh`
- Ngoài-3 (máy định tuyến 2027-01-02, đề xuất S4 known-limits): Lời hứa số đo hằng đêm không đổi mới được kiểm trên một phần các nhóm số. Nếu một nhóm chưa được kiểm bị lệch thì phép chấm có thể không phát hiện. — `app/tests/thu-tu-nhan.test.tsx`
