---
schema_version: 1
feature: "Ca kiểm cắt mốc thu đuôi S06 dùng thư mục tạm riêng cho từng lượt, nên hai lượt chấm chạy cùng lúc không làm đỏ nhau"
slug: thu-muc-tam-rieng-ca-moc-s06
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
design_doc: docs/superpowers/specs/2026-12-24-thu-muc-tam-rieng-ca-moc-s06-design.md
status: implemented
veto_state: mo
veto_opened_at: 2026-12-23T22:18:44Z
approved_by:
approved_at:
---

# Acceptance Contract: thu-muc-tam-rieng-ca-moc-s06

## Context

Hàng HT91, đợt `msd-nam-vong`, dãy P1B. Hàng nền: chỉ sửa một tệp test, không đổi số nào trên màn. Ba ca của
`pipeline/scripts/thu-duoi-moc-symlink.test.mjs` đặt tên thư mục tạm theo giờ hệ thống; hai lượt chấm trùng mili giây thì xoá thư mục của
nhau, và HT90 đã mất một vòng chấm vì thế. Căn cứ: tin giao của giám sát 24/12; số đo ở tài liệu thiết kế.

## Criteria

- AC-1: Given nhiều lượt chạy tệp test cùng lúc trên một máy và trùng giờ hệ thống, When mỗi lượt chạy đủ ba ca, Then không lượt nào đỏ và không thư mục tạm nào sót lại; bản cũ trong cùng điều kiện thì có lượt đỏ.
- AC-2: Given lệnh cắt mốc bị làm hỏng theo từng cách mà ba ca canh, When chạy tệp test đã sửa, Then đúng những ca canh cách hỏng ấy đỏ, như bản cũ khi chạy một mình.
- AC-3: Given bản cũ của tệp test, When so với bản mới, Then chỉ khác cách đặt tên thư mục tạm và bỏ một lệnh dựng thư mục nay thừa; và tại commit được chấm, không tệp test nào ngoài `collector/` còn đặt tên thư mục tạm chỉ theo giờ (không có số ngẫu nhiên, mã tiến trình hay `mkdtemp`).

## Coverage

Trục là ba ca của tệp × lượt chạy (một mình, cùng lúc) × mã thật (lành, hỏng). Đủ vì tệp chỉ có ba ca và mỗi ca được làm đỏ bởi ít nhất một
cách hỏng ở E2. Phần «còn chỗ nào cùng lỗi» do E3 quét mọi tệp test ngoài `collector/`.

## Out of scope

- Ba bộ thu S07, S10, S16 trong `collector/src/collectors/` đặt tên tệp tạm theo giờ: mã chạy thật của làn ZCode, để hàng riêng.
- Test trong `collector/src/test/`: tên thư mục ghép giờ với số ngẫu nhiên nên vẫn có thể trùng, nhưng rất hiếm; thuộc làn ZCode.
- Canh tệp test thêm sau này: phép quét ở AC-3 chỉ đúng tại commit được chấm, hàng này không dựng luật lint.
- Mã thật `pipeline/lib/thu-duoi-moc.mjs` và lịch thu đuôi S06.

## Known limits

## Notes
