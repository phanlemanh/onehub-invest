---
schema_version: 1
feature: Người vận hành mở trang Căn giá tốt trên cloud và thấy danh sách trong vài giây thay vì 60–100 giây
slug: deals-cloud-tai-cham
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-01
design_doc: docs/superpowers/specs/2026-12-01-deals-cloud-tai-cham-design.md
---

# Acceptance Contract: deals-cloud-tai-cham

## Context

Hàng CG19 (mốc MS5a). Trang Căn giá tốt (`/ops/deals`) trên cloud tải 60–100 giây (đo 20/11) vì khoá căn của mỗi tin tính bằng
câu con quét `property_offers` — cloud thiếu chỉ mục `property_offers(offer_id)` mà máy thu có (migration 027). Đo S1
(`do-s1.md`, `evidence/`): gom `property_offers` một lượt rồi nối đưa câu nặng nhất trên cloud từ ≈ 32–52 s xuống 0,4–3,5 s, và
cho đúng cùng khoá căn trên DB máy thu. Hàng này đổi câu SQL trong `app/src/lib/deals.ts`; không DDL, không đổi màn.

## Criteria

### AC-1 — Khoá căn không còn quét `property_offers` theo từng tin
Given lược đồ KHÔNG có chỉ mục `property_offers(offer_id)` (giống cloud), bảng hạng có tin bán và thuê,
When dựng kế hoạch (EXPLAIN, không ANALYZE) cho từng câu của danh sách dùng khoá căn — đọc nhẹ (có và không có nhánh «Giá tốt ·
suy ra»), cây vị trí, danh sách cũ có bảng hạng, và hai câu tra một tin của crumb trang một căn,
Then không kế hoạch nào có nút SubPlan đọc `property_offers`; `property_offers` chỉ xuất hiện trong một lượt gom duy nhất mỗi câu.

### AC-2 — Cùng khoá căn, cùng danh sách như trước
Given DB của riêng lượt với fixture viết trước: tin gắn 1 căn, tin gắn 2 căn (khác `property_id`), tin không gắn căn, tin bán
và tin thuê, tin «Giá tốt · suy ra» thiếu m²,
When chạy câu mới và tính khoá căn độc lập bằng SQL viết riêng trong test,
Then mỗi tin có `can_key` = `property_id` nhỏ nhất (tin gắn 2 căn) hay chính `offer_id` (tin không gắn căn); số căn, `so_tin`,
thứ tự danh sách, cây vị trí và trang của crumb giống hệt kỳ vọng viết trước.

### AC-3 — Trên DB máy thu, câu mới cho đúng danh sách câu cũ
Given DB máy thu (chỉ đọc, một giao dịch ROLLBACK),
When chạy câu cũ (lấy trọn từ `deals.ts` ở điểm cắt nhánh) và câu mới cho Bán và Cho thuê × đọc nhẹ và cây vị trí, cùng danh
sách cũ có bảng hạng và câu tra một tin của crumb,
Then băm danh sách `(offer_id, can_key, area_id, nut)` sắp thứ tự của hai câu bằng nhau ở cả bốn cặp, cùng số dòng và số căn;
thời gian mỗi câu mới không quá 1,5 lần câu cũ; câu tra một tin chỉ đọc dòng `property_offers` của đúng tin ấy.

### AC-4 — Trên cloud, mỗi câu nặng xong dưới ngưỡng
Given cloud qua Management API, mỗi lời gọi trong giao dịch `READ ONLY` với `statement_timeout = 120s`,
When chạy ba lượt mỗi tab (Bán, Cho thuê), mỗi lượt gửi đọc nhẹ và cây vị trí song song như trang làm, với tham số mặc định,
Then mỗi cặp xong dưới 5 giây (ngưỡng Hỏi-1); danh sách cũ có bảng hạng và câu tra một tin dưới 1 giây; số căn của câu mới bằng
số căn của câu cũ đếm trong cùng một snapshot.

### AC-5 — Không đổi lược đồ, không ghi cloud
Given diff của hàng,
When soát diff và hàm bọc lời gọi cloud của probe,
Then không tệp nào dưới `db/migrations/` đổi; mọi lời gọi cloud đọc `transaction_read_only = on` trong cùng lời gọi, và không
lệnh ghi nào được gửi lên cloud — phép thử chặn ghi chạy trên DB máy thu bằng cùng hàm bọc.

## Coverage

Bỏ quét morphological — không gian liệt kê trực tiếp được từ năm chỗ dùng câu con trong `deals.ts` (sổ quyết định, dòng
`descope`). Ba trục, mỗi ô có AC:

- Trục A — câu dùng khoá căn: `dealsSql` có bảng hạng [AC-1, AC-2] · `tinNheSql` nhánh hạng thật [AC-1, AC-2, AC-3, AC-4] ·
  `tinNheSql` nhánh suy ra [AC-1, AC-2] · cây vị trí [AC-1, AC-2, AC-3, AC-4] · `trangCuaCan` hai câu [AC-1, AC-2]
- Trục B — tin: gắn 1 căn [AC-2, AC-3] · gắn ≥ 2 căn [AC-2] (0 tin thật hôm nay) · không gắn căn [AC-2, AC-3] · Bán/Cho thuê
  [AC-2, AC-3, AC-4]
- Trục C — DB: không chỉ mục 027 (cloud, test) [AC-1, AC-4] · có chỉ mục (máy thu) [AC-3]
- Thước CE: mỗi ô có ≥ 1 AC. `[CE chưa kiểm chứng]` ô «gắn ≥ 2 căn» và nhánh suy ra: không có dữ liệu thật ở máy thu (bảng 121
  chưa áp), chỉ fixture.

## Đường đo

- «Mở trang trên cloud dưới ngưỡng, đo ba lần» (bat_khi của hàng): phần cơ sở dữ liệu ← AC-4 (EXPLAIN ANALYZE cloud, chỉ đọc).
- «Số căn trên trang không đổi so với trước» ← AC-3 (máy thu, so trọn) và AC-4 (cloud, số căn cũ = mới).
- Thời gian trang đầu–cuối trên cloud qua trình duyệt (con số trên màn của hàng): sau khi bản gộp lên Vercel, ba lần mỗi tab,
  phiên Ops cloud, đo từ lúc mở URL tới khi bảng có dòng đầu; ngưỡng dưới 10 giây (Hỏi-1). Người đo: giám sát hoặc phiên giữ
  hàng, bằng `ego-browser` trên phiên Ops cloud đã đăng nhập; ghi số vào `evidence/trang-cloud-sau-trien-khai.json`. Hàng
  trên đường găng chỉ xong khi số này dưới ngưỡng — chưa đo thì hàng ở «đã gộp, chưa xong» trên lộ trình.

## Out of scope

- Thêm chỉ mục `property_offers(offer_id)` trên cloud — DDL Supabase, cần lời riêng của Mạnh (Hỏi-2).
- Soát mọi chỉ mục phụ máy thu có mà cloud thiếu — việc riêng.
- Đổi màn `/ops/deals`, API `/api/v1/deals`, câu đọc đầy đủ trang (`dealsTheoMaSql`, đã 1–22 ms).
- Hai lượt hỏi `coBangHang` mỗi truy vấn — đo S1 thấy không đáng kể so với câu con.

## Notes

- Câu cũ giữ nguyên văn trong `probes/khop-khoa-can.ts` làm thước so (AC-3); probe từ chối chạy khi câu trong `deals.ts` không
  còn khớp khuôn nó thay.
- Ngoài-1 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Khi chạy cả bộ kiểm thử, bài kiểm tra của tính năng này có thể ghi dữ liệu thử vào cơ sở dữ liệu dùng chung và làm các bài kiểm tra khác chạy song song đọc nhầm hoặc bị chặn. Người dùng cuối không bị ảnh hưởng, chỉ có thể làm bộ kiểm thử đôi khi đỏ thất thường. — `app/tests/deals-cloud-tai-cham.test.tsx`
- Ngoài-3 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Trang một căn khi tin thuộc nhánh «Giá tốt · suy ra» chưa có số đo tốc độ riêng, nên chưa chắc chắn nó nhanh như nhánh còn lại. Máy thu hiện chưa có dữ liệu cho nhánh này. — `_acceptance/deals-cloud-tai-cham/probes/khop-khoa-can.ts`
- Ngoài-4 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Một phép thử cố ý làm sai để kiểm tra bộ kiểm có phát hiện được hay không lại không tác động tới các câu quan trọng nhất, nên bằng chứng «đã thử phá» yếu hơn lời mô tả. Người dùng cuối không bị ảnh hưởng. — `_acceptance/deals-cloud-tai-cham/probes/khop-khoa-can.ts`
- Ngoài-6 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Phần đo tốc độ trang một căn bao phủ ít hơn mô tả trong tài liệu kiểm: một trong hai câu tra chưa được đo. Người dùng chỉ có thể gặp trang một căn chậm ở nhánh chưa đo. — `_acceptance/deals-cloud-tai-cham/probes/khop-khoa-can.ts`
- Ngoài-7 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Phép kiểm «không đổi cấu trúc dữ liệu» có thể báo xanh vô điều kiện sau khi thay đổi đã vào nhánh chính, nên chạy lại về sau không còn giá trị. Người dùng không bị ảnh hưởng. — `_acceptance/config.yaml`
- Ngoài-8 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Một phép thử cố ý làm sai không có tác dụng với hai câu chính, nên chưa chứng minh được bộ kiểm bắt được lỗi ở đó. Người dùng cuối không bị ảnh hưởng. — `_acceptance/deals-cloud-tai-cham/probes/khop-khoa-can.ts`
- Known limits — chọn ở Cổng Bằng chứng 2026-12-02:
  - Ngoài-1: Khi chạy cả bộ kiểm thử, bài kiểm tra của tính năng này ghi dữ liệu thử vào cơ sở dữ liệu dùng chung, có thể làm bộ kiểm thử đôi khi đỏ thất thường; người dùng không bị ảnh hưởng.
  - Ngoài-3: Trang một căn với tin «Giá tốt · suy ra» chưa có số đo tốc độ riêng vì máy thu chưa có dữ liệu cho nhánh này.
  - Ngoài-4: Phép thử cố ý làm sai không chạm câu đọc nhẹ và cây vị trí, nên bằng chứng «đã thử phá» yếu hơn lời mô tả.
  - Ngoài-6: Phần đo trang một căn mới đo một trong hai câu tra; câu còn lại chưa có số đo.
  - Ngoài-7: Phép kiểm «không đổi cấu trúc dữ liệu» báo xanh vô điều kiện sau khi gộp, nên chạy lại về sau không còn giá trị.
  - Ngoài-8: Chưa chứng minh được bộ kiểm bắt lỗi ở hai câu chính (đọc nhẹ, cây vị trí) bằng phép thử cố ý làm sai.
