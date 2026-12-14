---
schema_version: 1
slug: data-api-day-cong-khai-tu-main
feature: Người vận hành chạy tools/sync-public.sh từ bất kỳ nhánh hay worktree nào thì kho công khai vnre-data-api và onehub-invest-app chỉ nhận cây của origin/main vừa fetch, kèm sha main in rõ trước khi đẩy — không bao giờ nhận mã chưa gộp
owner: phanlemanh@gmail.com
stage: decided                # discovery | decided | archived
decision: build   # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-14T09:31:27Z # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: PB39
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PB39 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/cong-nha-phat-trien-1212.md#38c3958ffeb40cf1f092ddae506b99e5502147d2` — chưa có trang: mã PB39
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

Người vận hành chạy tools/sync-public.sh từ bất kỳ nhánh hay worktree nào thì kho công khai vnre-data-api và onehub-invest-app chỉ nhận cây của origin/main vừa fetch, kèm sha main in rõ trước khi đẩy — không bao giờ nhận mã chưa gộp

Vì sao: Hội đồng chấm của PB37 tìm ra: sync-public.sh bản PB36 dựng ảnh chụp từ HEAD:data-api, và mảnh app rsync app/ từ cây làm việc; chạy từ nhánh chưa gộp thì mã chưa ký lên kho công khai. PB36 xếp vào Known limits. Phải sửa trước lần đẩy ép đầu tiên sang vnre-data-api. GS cấp mã và chốt phạm vi 14/12.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Test node trong scripts/ dựng kho bare cục bộ (origin giả, kho công khai giả), đứng trên nhánh có mã chưa gộp và chạy sync-public.sh: cây data-api và app mà kho giả nhận đúng bằng cây của origin/main, API_VERSION trong lời commit đọc từ main; test đỏ trên bản sync-public.sh của PB36 và xanh trên bản sửa; không chạm mạng hay kho GitHub thật» chưa?
- Kết quả nào là SỐNG: [đề xuất] Test node trong scripts/ dựng kho bare cục bộ (origin giả, kho công khai giả), đứng trên nhánh có mã chưa gộp và chạy sync-public.sh: cây data-api và app mà kho giả nhận đúng bằng cây của origin/main, API_VERSION trong lời commit đọc từ main; test đỏ trên bản sync-public.sh của PB36 và xanh trên bản sửa; không chạm mạng hay kho GitHub thật
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Test node trong scripts/ dựng kho bare cục bộ (origin giả, kho công khai giả), đứng trên nhánh có mã chưa gộp và chạy sync-public.sh: cây data-api và app mà kho giả nhận đúng bằng cây của origin/main, API_VERSION trong lời commit đọc từ main; test đỏ trên bản sync-public.sh của PB36 và xanh trên bản sửa; không chạm mạng hay kho GitHub thật» khi hết timebox
- Timebox: …
