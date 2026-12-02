---
schema_version: 1
slug: s06-duoi-toi-invest-trong-nhip
feature: Tin S06 vừa đăng hiện trên Invest trong một nhịp, không chờ hai lượt mỗi ngày
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:
decided_by:
decided_at:
prototype:
  base_commit:
  disposition:
lo_trinh_ma: PL38
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Người xem Invest không thấy tin S06 mới trong ngày. Bộ thu đuôi lấy tin về khoảng 15 phút sau khi đăng, nhưng bước biến tin thô thành tin
(`transform-chotot.mjs`) chỉ chạy hai lượt mỗi ngày (05:30 và 14:00), mỗi lượt đọc lại toàn bộ 161.660 tin thô.

## Số đo (DB máy thu, chỉ đọc, 02/12 22:29Z; không giữ s4, ba câu, mỗi câu dưới 0,5 s)

| Chiều | Giá trị | Số | Ai đọc phía sau |
|---|---|---:|---|
| Tin đã thu mà chưa thành tin (đủ giá và m²) | TP.HCM | 859 | Invest |
| | bốn vùng còn lại có thu trong 24 giờ | 0 | — |
| Trong 859: thu trong 30 phút từ lúc đăng | | 818 | — |
| Đăng → thu, trung vị | | 15 phút | thước TT1 |
| Đang kẹt tính từ lần thu, trung vị · lâu nhất | | 694 · 875 phút | — |
| Thời lượng transform một lượt | bảy lượt gần nhất trong nhật ký | 295–546 s | — |
| Vùng có thu đuôi | đang chạy · đang tắt | 1 (TP.HCM) · 5 | làn thu |
| Nhịp đồng bộ cloud | hôm nay | khoảng 39 phút một lượt | Invest |

Chưa đo: độ trễ đăng → Invest của S06 sau khi thu đuôi chạy (lệnh TT1 nặng, chờ bản chép M5). Số cũ 26/11: trung vị 514 phút.

## Phạm vi đề nghị

1. `transform-chotot.mjs` nhận danh sách tin vừa thu, chỉ xử các tin đó; chạy lại không nhân đôi, kết quả bằng lượt đầy đủ.
2. Gọi bước ấy sau mỗi lượt thu đuôi có tin mới. Cách gọi là câu hỏi dưới (Hỏi-2).
3. Không đổi hai lượt đầy đủ mỗi ngày: chúng vẫn là lưới an toàn.

Ngoài phạm vi: bật thêm vùng thu đuôi (làn thu, cần lời riêng); đồng bộ cloud (HT10); tin S03 (TT3).

## Trùng với hàng khác

| Tệp | Ai sửa | Vì |
|---|---|---|
| `pipeline/transform-chotot.mjs` | PL38 (đề nghị) | TT3 (P4) cũng hứa phần S06; chưa có nhánh hay hồ sơ |
| `pipeline/transform-zalo.mjs`, `pipeline/lib/transform-lo-nho*` | TT3 | phần S03 |
| `pipeline/sync-cloud.mjs`, `scripts/cloud-sync.sh` | HT10 | PL38 không cần sửa; gỡ khỏi vùng của PL38 |
| `scripts/thu-duoi-s06.sh` | làn thu (ZCode) | chỉ giao việc qua LL |

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: tin S06 mới ở vùng có thu đuôi có hiện trên Invest đúng thước không?
- Kết quả nào là SỐNG: trên lệnh TT1, tin S06 TP.HCM đăng → Invest trung vị ≤ 30 phút, p90 ≤ 2 giờ, đo trọn một ngày; và số tin đã thu quá
  15 phút mà chưa thành tin là 0 (hôm nay 859).
- Kết quả nào là CHẾT: HT10 đã bật mà trung vị vẫn trên 30 phút; hay lượt nhỏ cho ra tin khác lượt đầy đủ.
- Timebox: tới 07/12 (MSV2).

Điều kiện: chỉ riêng PL38 không đạt 30 phút. Ước 15 phút thu + tới 5 phút chờ + lượt nhỏ + khoảng 40 phút cloud hôm nay ≈ hơn 60 phút. Đạt
được chỉ khi HT10 đã bật lượt nhanh. Ước, chưa đo.

## Hỏi ở Cổng Đáng

- Hỏi-1: làm PL38, hay để TT3 làm luôn phần S06? Khuyến nghị làm PL38 riêng và cắt phần S06 khỏi TT3 (TT3 chưa bắt đầu, hạn 07/12). Lối khác:
  bỏ PL38, TT3 làm cả hai nguồn.
- Hỏi-2: gọi bước mới bằng cách nào? Khuyến nghị làn thu thêm một dòng gọi ở cuối `thu-duoi-s06.sh` (không thêm dịch vụ chạy nền). Lối khác:
  một dịch vụ riêng, cần lời riêng của Mạnh.
