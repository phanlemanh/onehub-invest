---
schema_version: 1
slug: s06-duoi-toi-invest-trong-nhip
feature: Tin S06 vừa đăng hiện trên Invest trong một nhịp, không chờ hai lượt mỗi ngày
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # Mạnh gõ «Làm PL38» ở phiên P2 (Hỏi-1, Hỏi-2 theo khuyến nghị của phiếu chưa hỏi riêng)
decided_by: Mạnh
decided_at: 2026-12-02T23:01:04Z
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

Số P4 đo (phiên TT3, chỉ đọc, ba ngày, P2 chưa đo lại): tin đuôi vào bảng nạp → thành tin trung vị 338 phút, p90 852 phút (4.244 tin); tin
của lượt thu đủ trung vị 14 phút, p90 35 phút; transform một lượt 264–614 s.

Chưa đo: độ trễ đăng → Invest của S06 sau khi thu đuôi chạy (lệnh TT1 nặng). Bản chép M5 chép 02/12 12:41Z, sau
lúc bật thu đuôi (nhật ký từ 28/11), nên dùng được; P2 không chạy được lệnh trên M5, chờ một phiên M5 chạy. Số cũ 26/11: trung vị 514 phút.

## Phạm vi đề nghị

1. `transform-chotot.mjs` nhận danh sách tin vừa thu, chỉ xử các tin đó; chạy lại không nhân đôi, kết quả bằng lượt đầy đủ.
2. Gọi bước ấy sau mỗi lượt thu đuôi có tin mới. Cách gọi là câu hỏi dưới (Hỏi-2).
3. Không đổi hai lượt đầy đủ mỗi ngày: chúng vẫn là lưới an toàn.

Ngoài phạm vi: bật thêm vùng thu đuôi (làn thu, cần lời riêng); đồng bộ cloud (HT10); tin S03 (TT3).

## Trùng với hàng khác

| Tệp | Ai sửa | Vì |
|---|---|---|
| `pipeline/transform-chotot*`, `pipeline/gan-sdt-s06.mjs`, phần transform của `scripts/chotot-daily.sh` | PL38 (P2) | GS nhận 03/12 |
| `pipeline/transform-zalo.mjs`, `pipeline/lib/transform-lo-nho*`, phần dưới ranh giới làn của `scripts/zalo-import-daily.sh` | TT3 (P4) | phần S03 |
| `matchPhuong` trong `transform-zalo.mjs` | P4 giữ tệp; không đổi kết quả hàm mà không hỏi P2 | `transform-chotot.mjs` gọi hàm này |
| Hàm chung: ghi tin, khoá tin (`offer-key`), `assert` | không bên nào sửa; cần thì hỏi bên kia trước | hai bên cùng dùng |
| Lệnh đo «vào bảng nạp → thành tin» | TT3 đo S03; PL38 tự đo S06 | P4 báo GS phán TT3 chỉ còn S03 |
| `pipeline/sync-cloud.mjs`, `scripts/cloud-sync.sh` | HT10 | PL38 không sửa; đã gỡ khỏi vùng PL38 (GS nhận 03/12) |
| `scripts/thu-duoi-s06.sh` | làn thu (ZCode) | một dòng gọi, giao qua LL sau khi PL38 gộp |

Đề xuất của P4, P2 trả lời 03/12; hai bên cùng ghi. Ngưỡng p90 ≤ 10 phút của TT3 cho S06 chuyển sang PL38 hay bỏ: chờ GS phán
(TT3 nay chỉ còn S03).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: tin S06 vừa thu đuôi có thành tin ngay, và đúng như lượt đầy đủ không?
- Kết quả nào là SỐNG (PL38 tự chịu): số tin đã thu quá 15 phút, đủ giá và m², mà chưa thành tin là 0 (02/12: 859); và tin do lượt nhỏ ghi
  bằng tin do lượt đầy đủ ghi, từng cột.
- Kết quả nào là CHẾT: hết timebox mà số ấy vẫn trên 0; hay lượt nhỏ cho ra tin khác lượt đầy đủ.
- Chỉ xét khi HT10 đã bật lượt nhanh: đăng → Invest của S06 TP.HCM trung vị ≤ 30 phút, p90 ≤ 2 giờ (lệnh TT1). HT10 chưa bật thì không
  kết luận ô này.
- Timebox: tới 07/12 (MSV2).

Vì sao tách: chỉ riêng PL38 không đạt 30 phút. Ước 15 phút thu + tới 5 phút chờ + lượt nhỏ + khoảng 40 phút cloud hôm nay ≈ hơn 60 phút.
Ước, chưa đo.

## Hỏi ở Cổng Đáng

- Hỏi-1: làm PL38, hay để TT3 làm luôn phần S06? Khuyến nghị làm PL38 riêng và cắt phần S06 khỏi TT3 (TT3 chưa bắt đầu, hạn 07/12). Lối khác:
  bỏ PL38, TT3 làm cả hai nguồn.
- Hỏi-2: gọi bước mới bằng cách nào? Khuyến nghị làn thu thêm một dòng gọi ở cuối `thu-duoi-s06.sh` (không thêm dịch vụ chạy nền). Lối khác:
  một dịch vụ riêng, cần lời riêng của Mạnh.
