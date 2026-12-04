---
slug: soat-ten-nguon-data-api-moc-doc-lap
at: 2026-11-29T12:40:00Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ chọn mốc ghi một-lối, nhưng lối ghim băm schema.sql trong test vẫn sống và nằm gọn trong vùng một tệp | Cổng Phạm vi duyệt như thủ tục, không thấy giá của danh sách 41 dòng so với lối ghim băm | Dòng S1 mới thay dòng cũ, nguồn không phải một-lối; design liệt lối ghim băm và giá | human-gate1: Hỏi-1 thay dòng chọn mốc; design §2 nêu lối ghim băm, giá và khuyến nghị |
| P1 | contract | AC-4(c) chỉ quét tên nguồn thật trên tệp test; không buộc probe lấy tên lúc chạy, không quét probe hay hồ sơ | Probe phạm vi viết thẳng tên thật của S03 để cấy, E4 vẫn xanh, tầng A lên kho công khai qua thư mục hồ sơ | Quét findSourceNames trên mọi tệp đổi so nền; ô đỏ cấy tên vào bản chép một probe | fixed: AC-4(c) quét mọi tệp đổi so nền, tên đọc lúc chạy bằng sourceRegistrySeeds, probe không viết tên; E4 thêm ô đỏ cấy vào bản chép probe |
| P1 | contract | Không AC nào chứng nhóm PB5-AC-4 chạy thật trên CI có DB và không bỏ qua ca | Job CI thiếu DB nên nhóm ca bị bỏ qua lặng; PB13 thêm bốn bảng không sửa mốc mà CI xanh | Probe đọc workflow: job chạy tệp test có service PostGIS và URL | fixed: AC-4(d) soát job scripts của ci-test.yml (service PostGIS :5433, chạy scripts/*.test.mjs), URL rơi về khi CI đặt, ci-bo-qua.json không bỏ ca PB5-AC-4; E4 thêm ô đỏ bản chép ci-bo-qua.json |
| P1 | contract | Chiều thiếu so mốc không được đo đầu-cuối; Coverage trục A ghi sai | Ca cây thật chỉ kiểm thua, bỏ ops_audit khỏi schema.sql mà vẫn xanh | Ô bo-018 ở AC-3 với thông điệp PB21 thiếu so mốc | fixed: AC-3, E3 thêm ô bo-018 (năm ô); Coverage trục A ghi cả ba ô đầu-cuối |
| P2 | contract | Materialized view, foreign table, schema ngoài public lọt mà Out of scope không khai | Hàng sau cấy CREATE MATERIALIZED VIEW vào schema.sql, test xanh | Khai Out of scope hoặc ô phá | fixed: Out of scope khai ba kiểu không canh, kèm lý do schema.sql hôm nay không có kiểu nào |
