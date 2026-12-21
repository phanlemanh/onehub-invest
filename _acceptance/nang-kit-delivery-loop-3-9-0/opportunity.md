---
schema_version: 1
slug: nang-kit-delivery-loop-3-9-0
feature: "Kho chạy trên sáu gói Delivery Loop 3.9.0 thay acceptance-gate-kit 2.37.0: .claude/settings.json khai chợ delivery-loop và tắt đích danh sáu gói chợ cũ, lớp chép CI trùng byte gói 3.9.0, mọi lệnh kiểm trong _acceptance/config.yaml và script trỏ bố cục mới, kèm danh sách hồ sơ đã ký đo ra cũ để ghim lại một làn"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh — nguyên văn 17/12 «Duyệt chuyển ở ranh giới: gộp xong bốn việc, đóng đợt, nâng kit, mở đợt MSD» và 19/12 «Chốt (b), giao giám sát làm theo bảng bước» (ROADMAP §3 mục 80, bước 4)
decided_at: 2026-12-19T00:13:54Z    # ISO UTC — giờ commit 0e68e9a7e ghi mục 80 (PR #797), không phải giờ Mạnh gõ (không ghi được)
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: HT65
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng HT65 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` — chưa có trang: trang đợt nang-kit-2012, mã HT65
Mốc: chưa gắn — hàng nền, miễn số trên màn; là điều kiện trước khi mở đợt MSD (mục 80 bước 7), không thuộc mốc nào.

Kho chạy trên sáu gói Delivery Loop 3.9.0 thay acceptance-gate-kit 2.37.0: .claude/settings.json khai chợ delivery-loop và tắt đích danh sáu gói chợ cũ, lớp chép CI trùng byte gói 3.9.0, mọi lệnh kiểm trong _acceptance/config.yaml và script trỏ bố cục mới, kèm danh sách hồ sơ đã ký đo ra cũ để ghim lại một làn

Vì sao: Kit cũ đã lưu trữ và đóng băng ở 2.39, lỗi gặp trên 2.37.0 không còn đường vá; kho nạp cả hai chợ là cùng loại lỗi HT41; các khoá hai máy của đợt MSD (may_phu, repin_scope diff, ghim lại chỉ đầu hàng gộp) chỉ có ở 3.x. Chi phí: settings.json thuộc t3_paths nên là vòng T3.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «chuyen-kho.mjs của kit 3.9.0 đạt K1–K5 trên đầu nhánh; mọi tệp chép trong danh sách chép CI của 3.9.0 mà kho khai trùng byte; pre-merge-check.sh --base origin/main sạch; product-map --check khớp; danh sách --stale-all đo trên nhánh có trong hồ sơ» chưa?
- Kết quả nào là SỐNG: [đề xuất] chuyen-kho.mjs của kit 3.9.0 đạt K1–K5 trên đầu nhánh; mọi tệp chép trong danh sách chép CI của 3.9.0 mà kho khai trùng byte; pre-merge-check.sh --base origin/main sạch; product-map --check khớp; danh sách --stale-all đo trên nhánh có trong hồ sơ
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «chuyen-kho.mjs của kit 3.9.0 đạt K1–K5 trên đầu nhánh; mọi tệp chép trong danh sách chép CI của 3.9.0 mà kho khai trùng byte; pre-merge-check.sh --base origin/main sạch; product-map --check khớp; danh sách --stale-all đo trên nhánh có trong hồ sơ» khi hết timebox
- Timebox: 20–21/12/2026, trước khi mở đợt MSD (mục 80 bước 7). Hết timebox mà chưa đạt thì giám sát phán ở lại 2.37.0 thêm hay thu phạm vi.
