---
slug: ops-khach-api
at: 2026-12-02T04:18:08Z
verdict: findings
p0: 1
p1: 4
p2: 0
claims_input: ok
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | decisions, design §2.2, AC-4 | Xoay cắt ngay ghi một-lối, nhưng lối ân hạn qua expires_at có sẵn vẫn sống, và cắt dịch vụ khách là việc chỉ người quyết | Lần xoay đầu làm dịch vụ khách nội bộ 401 lúc bấm; AC-4 vẫn xanh | Dòng sổ chỉ-người hoặc lý do đứng được; AC-4 đo theo lối chọn | human-gate1: thành Hỏi-1 (khuyến nghị ân hạn 24 giờ qua expires_at; lối khác cắt ngay), kho_dao true; AC-4 đo theo lối chọn (ân hạn: expires_at = lúc xoay + 24 giờ, traKhoa còn trả khoá cũ) |
| P1 | design §3, contract | Ô của §3 không AC nào đo: khoá quá hạn, khách hết khoá, mặc định đối tác, tên rỗng, kind lạ, khoá của khách khác | Ô đếm sai, thu hồi khoá của khách khác, đối tác nhận nhầm hạn mức — không ca đỏ | Thêm ca vào AC-1, AC-5, AC-6 | fixed: AC-1 thêm partner 5000/2000, ô đếm 0 với khoá quá hạn và thu hồi hết (đối chứng = 1), orgName rỗng và kind lạ → 400 không đổi DB/audit; AC-4 thêm khoá của khách khác → 404, DB khách kia không đổi; dòng sổ descope mới supersedes |
| P1 | contract AC-1, AC-2, AC-6 | Audit chỉ đo ở ba hành động; khoá-một-lần chỉ đo sau create | issue_key ghi khoá thô vào audit, disable quên audit — không ca đỏ | AC-2 lặp ba lời gọi trả khoá; đếm audit bảy hành động | fixed: AC-2 lặp create, issue_key, rotate_key (mỗi khoá đúng một lần trong thân của chính nó, 0 ở HTML, audit, console) và đếm +1 dòng ops_audit cho cả bảy hành động (7 ô) |
| P1 | opportunity ↔ AC-8, Đường đo | Ngưỡng «rỗng/đang tải/lỗi» và «0 → 1 với DB máy thu» không có đường đo | Thiếu Skeleton, RegionError hay mất chữ khi lỗi ghi mà eval xanh; ký «sống» từ số DB thử | E8 thêm ảnh bốn trạng thái; Đường đo ghi chưa đo nếu 141 chưa áp | fixed: AC-8/E8 thêm đang tải, lỗi đọc (Thử lại), kho chưa dựng, lỗi ghi giữ chữ; Đường đo ghi đo trên máy thu sau khi 141 áp, chưa áp thì «chưa đo», không «sống» |
| P1 | contract AC-3, E3 | Bearer bị từ chối không có đối chứng dương | Token sai trong test làm mọi lời gọi 401, bản để bearer: true vẫn xanh | Cùng header gọi route khai bearer: true → 2xx; ô phá bearer-mo | fixed: AC-3/E3 thêm đối chứng dương trên route Ops có bearer: true; AC-9 thêm ô phá bearer-mo → «PB16 quyền sai: bearer issue_key» |
