---
schema_version: 1
slug: thuoc-dang-den-invest-theo-nguon
feature: Lệnh đo in độ trễ từ lúc tin đăng tới lúc hiện trên Invest theo nguồn và theo ngày (p50, p90)
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh   # phiên GS 2026-11-29T22:21:25Z, nguyên văn «Làm cả bốn» cho câu «Cổng Đáng gom bốn hàng TT1, PB4, ON20, CG11: cho làm cả bốn không?»
decided_at: 2026-11-29T22:21:25Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: TT1
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng TT1 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/tin-tuc-thoi-2411.md#3914441459c65e017c20bd1167635e62db3d2bb8` — chưa có trang: mã TT1
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

Lệnh đo in độ trễ từ lúc tin đăng tới lúc hiện trên Invest theo nguồn và theo ngày (p50, p90)

Vì sao: Mạnh chốt thước 24/11. Đây là điểm «xong» của đường găng tin tức thời: mọi hàng sau đo bằng lệnh này.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Chạy hằng ngày trên DB máy thu, có số S03 và S06; đỏ khi vượt thước đã chốt (S03 p50 ≤ 15′, p90 ≤ 60′; S06 p50 ≤ 30′, p90 ≤ 2 giờ); mốc lúc cắt: S06 p50 66 giờ tới lần thu đầu, S03 1–3 ngày tới căn/giá» chưa?
- Kết quả nào là SỐNG: [đề xuất] Chạy hằng ngày trên DB máy thu, có số S03 và S06; đỏ khi vượt thước đã chốt (S03 p50 ≤ 15′, p90 ≤ 60′; S06 p50 ≤ 30′, p90 ≤ 2 giờ); mốc lúc cắt: S06 p50 66 giờ tới lần thu đầu, S03 1–3 ngày tới căn/giá
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Chạy hằng ngày trên DB máy thu, có số S03 và S06; đỏ khi vượt thước đã chốt (S03 p50 ≤ 15′, p90 ≤ 60′; S06 p50 ≤ 30′, p90 ≤ 2 giờ); mốc lúc cắt: S06 p50 66 giờ tới lần thu đầu, S03 1–3 ngày tới căn/giá» khi hết timebox
- Timebox: …

## Số nền hôm nay (DB máy thu, chỉ đọc, 29/11 ~22:00Z)

«Đăng → hiện trên Invest», phút, theo ngày đăng 22–28/11 (cách đo: design doc §2):

- S03: p50 679–3.089, p90 941–4.115.
- S06: p50 484–1.084, p90 958–1.608.

Cả hai nguồn đều đỏ mọi ngày so với thước Mạnh chốt 24/11. Bảng đầy đủ ở `docs/superpowers/specs/2026-11-30-thuoc-dang-den-invest-theo-nguon-design.md` §3.
