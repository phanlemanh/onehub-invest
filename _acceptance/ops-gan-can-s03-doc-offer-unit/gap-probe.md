---
slug: ops-gan-can-s03-doc-offer-unit
at: 2026-11-27T19:20:00Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ d-20261127T191228Z-3 ghi mục-tiêu cho «Khớp trục» = 550 (cộng dồn); câu trích chỉ tả bốn số mốc cũ, lối 493 (dừng ở trục, như lời giao) vẫn sống — nghĩa sản phẩm, chỉ người quyết | Mạnh tưởng 550 là số tin tới trục như lời giao và đọc tiến độ lệch 57 tin | Dòng chi-nguoi supersedes d-3 thành Hỏi-2 kèm hai số | fixed: ghi dòng chi-nguoi supersedes d-3 (Hỏi-2: 550 hay 493, khuyên 550); E4 và AC-4 ghi «theo Hỏi-2» |
| P1 | evals | Trục Coverage khai deepest.clustered và days[].unitLinked mà không eval nào đo; Đường đo 7d 0 → 20 không có lệnh đo | Chuỗi ngày vẫn 0 hay tin gắn căn đếm hai lần ở deepest.clustered, E1–E6 vẫn xanh | Ô clustered, ô hai ngày first_seen, E6 đo 7d | fixed: E1 thêm chuỗi ngày hai tin hai ngày; E2 thêm ô cụm hai tin + gan/can; E6 và AC-6 đo unitLinked 7d |
| P1 | evals | Fixture offer_unit là bảng viết tay một dòng mỗi tin, không ghim tính duy nhất hay tập giá trị của view thật; E6 so cùng vị từ với mã | View thật nhiều dòng một tin hay status khác, fixture vẫn xanh | So khuôn view thật, assert count = count distinct | fixed: đo máy thu 28/11 view thật 3.167 dòng = 3.167 tin, tập gan/can·toa·truc; E6 thêm assert một dòng mỗi tin, tập giá trị, bảy cột view trùng bảng fixture (rút từ tệp test) |
| P1 | evals | ST-moc-khoi-cu (bản tin cũ, ngày mới nhất thiếu hai khoá) không eval nào nhìn; dong-chay-cloud.test.tsx không thuộc paths | Cloud sau gộp, trước lượt đẩy kế hiện NaN hay 0 | Ca today thiếu khoá → «—» + đối chứng dương | fixed: E5 thêm ca ngày mới nhất thiếu khoá → value null, ô in «—», đối chứng có khoá in số; paths thêm milestone-trend.tsx, dong-chay-cloud.test.tsx; AC-5 thêm vế |
| P2 | evals | E7 chấp nhận «Chưa có số hôm trước» HAY «số chênh» | Lỗi coi khoá vắng là 0 hiện «+57», ảnh vẫn đạt | Ghim đúng dòng phụ, cấm dấu | fixed: E7 ghim đúng «Chưa có số hôm trước», không dấu «+»/«−», không NaN |
