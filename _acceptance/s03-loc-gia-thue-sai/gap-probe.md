---
slug: s03-loc-gia-thue-sai
at: 2026-11-28T10:05:00Z
verdict: findings
p0: 3
p1: 2
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | decisions | Dòng bỏ coverage-scan trích lời GS cho PL43, không phải cho PL44 | Người duyệt tưởng đã có lời bỏ quét cho hàng này | Dòng chỉ-người hoặc lời riêng cho slug này | human-gate1: dòng mới d-20261128T091633Z-8 chỉ-người (supersedes -4) thành Hỏi ở Cổng Phạm vi |
| P0 | decisions | Luật «không thành tin» lên dữ liệu thật mà ghi kho_dao false; lối hàng chờ duyệt chưa bị bác | 285 bài rời kho không ai duyệt, kể cả tin thuê thật hiếm | kho_dao true, lối khác nêu rõ, cách lùi | human-gate1: dòng mới d-20261128T091633Z-6 chỉ-người kho_dao true (supersedes -2), nêu cách lùi revert PR; thành Hỏi |
| P0 | decisions, contract | Xếp chồng ghi một-lối; không có điều kiện khi PL43 đổi | PL43 đổi luật mà chữ ký PL44 vẫn đứng | Căn cứ lời GS; điều kiện quay lại cổng | fixed: dòng mới d-20261128T091633Z-7 căn cứ lời GS (supersedes -3); hợp đồng mục Phụ thuộc thêm «PL43 đổi phạm vi hay luật thì PL44 quay lại Cổng Phạm vi» |
| P1 | contract AC-3, AC-6 | Đối chứng thuê thật chỉ hai dạng tháng; mẫu rời kho không ngưỡng | «150tr/th» bị bỏ mà test xanh | Thêm dạng «/th», «/thang», «1 tháng», «mỗi tháng»; ngưỡng tin có tháng rời kho = 0 | fixed: AC-3 tám đối chứng gồm bốn dạng tháng; AC-6 thêm ô «tin thuê có đơn vị tháng không đổi giữa hai lượt»; ngưỡng precision mẫu rời kho: deferred (mẫu in để người đọc, như PL43 sau thu phạm vi) |
| P1 | design, contract Đường đo | Ô «50 → 0» lẫn tin thuê thật có tháng; đếm vòng tròn | Ô không về 0 dù luật đúng, hoặc về 0 vì bỏ cả tin thật | Tách hai ô, đếm bằng biểu thức độc lập | fixed: Đường đo tách ô một (không tháng → 0) và ô hai (có tháng giữ nguyên), thước đếm tháng bằng biểu thức riêng |
