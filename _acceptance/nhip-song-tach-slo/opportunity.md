---
schema_version: 1
slug: nhip-song-tach-slo
feature: Mã chảy liên tục (S03) có khối liveness — tuổi bản thu mới nhất so ngưỡng 30′ ban ngày, 3 giờ đêm — đi cùng khối freshness trong facts và một dòng của check-freshness, còn SLO độ tươi 72 giờ của S03 giữ nguyên
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build           # Mạnh gõ nguyên văn «Làm VH2» ở phiên giám sát, trả lời câu h-20261203T095532Z-389; N1 nhận qua tin GS, không thấy trực tiếp. Giờ gõ không ghi được
decided_by: Mạnh
decided_at: 2026-12-03     # ngày của câu hỏi 389; giờ Mạnh gõ không ghi được
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: VH2
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng VH2 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/van-hanh-on-dinh-1411.md#eb303dba3f2a1fe94c9b060c3c89011e9284103f` — chưa có trang: mã D5
Mốc: S03 đứt thì có người được báo trong 35 phút — 08/12/2026.

Mã chảy liên tục (S03) có khối liveness — tuổi bản thu mới nhất so ngưỡng 30′ ban ngày, 3 giờ đêm — đi cùng khối freshness trong facts và một dòng của check-freshness, còn SLO độ tươi 72 giờ của S03 giữ nguyên

Vì sao: 13/11 check-freshness vẫn coi S03 «tươi» sau 34 giờ đứt vì SLO 72 giờ trả lời câu «dữ liệu có cũ không», không phải phép kiểm sống. SLO 72 giờ đã chốt (AU4) và giữ; nhịp sống là thước riêng thêm vào.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Ma trận biên 1799/1800 giây ban ngày, biên khung 07–22h +07; parity với L6(a) trên cùng fixture (một định nghĩa); check-freshness in dòng nhịp sống mà kết luận SLO 72 giờ của S03 không đổi; facts có khối liveness kèm measured_at; tier-a-guard xanh» chưa?
- Kết quả nào là SỐNG: [đề xuất] Ma trận biên 1799/1800 giây ban ngày, biên khung 07–22h +07; parity với L6(a) trên cùng fixture (một định nghĩa); check-freshness in dòng nhịp sống mà kết luận SLO 72 giờ của S03 không đổi; facts có khối liveness kèm measured_at; tier-a-guard xanh
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Ma trận biên 1799/1800 giây ban ngày, biên khung 07–22h +07; parity với L6(a) trên cùng fixture (một định nghĩa); check-freshness in dòng nhịp sống mà kết luận SLO 72 giờ của S03 không đổi; facts có khối liveness kèm measured_at; tier-a-guard xanh» khi hết timebox
- Timebox: [đề xuất] 2026-12-08 (mốc S03 đứt thì có người được báo trong 35 phút)
