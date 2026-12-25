---
schema_version: 1
feature: "Ca thử chia trần của lượt nạp S03 chỉ đếm và dọn tiến trình của chính nó, nên hai lượt chấm chạy cùng lúc không làm đỏ nhau"
slug: ca-thu-chia-tran-khong-giet-phien-khac
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
design_doc: docs/superpowers/specs/2026-12-25-ca-thu-chia-tran-khong-giet-phien-khac-design.md
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-25T04:20:40Z
approved_by:
approved_at:
---

# Acceptance Contract: ca-thu-chia-tran-khong-giet-phien-khac

## Context

Hàng HT101, đợt `msd-nam-vong`, dãy FX. Hàng nền: chỉ sửa một tệp test, không đổi số nào trên màn. Căn cứ: tin giao của giám sát 25/12;
số đo ở tài liệu thiết kế.

## Criteria

- AC-1: Given hai lượt chạy `scripts/zalo-import-chia-tran-zcode.test.mjs` cùng lúc trên một máy, lệch nhau 12 giây, When mỗi lượt chạy trọn 24 ca, Then cả hai lượt đều xanh. Bản cũ chạy một mình thì năm ca có tiến trình giả phớt lệnh dừng xanh; hai lượt bản cũ lệch 12 giây trên hai ca «(6) chiều đỏ» thì có ca đỏ.
- AC-2: Given một tiến trình của phiên khác mang cùng tên tệp giả nhưng ở thư mục khác, When tệp test chạy, Then tiến trình ấy còn sống và không bị đếm; bản cũ giết nó và đỏ.
- AC-3: Given bản cũ của tệp test, When so với bản mới, Then hai bản bằng nhau từng chữ ngoài mười chỗ đổi đã khai trong phép đo (tên và tuổi thọ tệp giả, cách đếm, cách dọn), nên không câu kiểm nào yếu đi; và mọi lời gọi đếm hay dọn đều bó trong thư mục tạm của ca.

## Coverage

Trục là cách hai lượt chạm nhau (đếm nhầm, giết nhầm) × phía chịu (lượt đang đo, phiên khác). E1 đo hai lượt thật chạm nhau, E2 tách riêng
từng cách bằng một tiến trình mồi. Bốn chỗ gọi theo tên trong bản cũ đều do E3 đếm. E3 so trọn tệp, không lọc dòng.

## Out of scope

- `scripts/zalo-import-daily.sh` và mã thu trong `collector/`: không đổi.
- Các tệp test khác có dùng `ps`, `pgrep` hay `pkill`: đã đọc tay, không tệp nào giết theo tên trần; bảng ở tài liệu thiết kế. Không dựng luật canh cho tệp thêm sau này.
- Ba hồ sơ đã ký có eval đọc tệp test này (`doc-gop-dong-ho-rieng-trong-luot-dem`, `tran-tong-luot-dem-va-tran-doc-gop`, `job-step-gio-dong-ho`) và các hồ sơ khai `scripts/**`: không ghim lại, vì lưới trước gộp chỉ xét hồ sơ của PR; E1 chạy trọn tệp test này ở lượt chấm, còn cả bộ `scripts/` chạy trên CI.
- Ca vẫn đo bằng giờ thật (trần 2 giây, 6 giây), nên máy quá tải nặng vẫn có thể làm nó chậm hay đỏ.

## Known limits

## Notes

- Known limits — chọn ở Cổng Bằng chứng 2026-12-25:
  - Ngoài-1: Lúc chấm, việc này chưa có dòng trong lộ trình; dòng HT101 đã thêm trong cùng PR sau lượt chấm.
- Ngoài-1 (máy định tuyến 2026-12-25, đề xuất S4 known-limits): Việc này chưa có dòng nào trong kế hoạch lộ trình, nên trang lộ trình báo thêm một chỗ cần sửa và bước kiểm trước khi gộp được báo là đang chặn. Người dùng sản phẩm không thấy gì khác. — `_acceptance/ca-thu-chia-tran-khong-giet-phien-khac/evals.yaml`
