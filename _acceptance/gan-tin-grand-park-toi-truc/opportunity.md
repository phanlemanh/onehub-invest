---
schema_version: 1
slug: gan-tin-grand-park-toi-truc
feature: "Tin Grand Park gắn tới trục bằng tín hiệu ngoài chữ bài: ảnh trùng, cùng người đăng, hướng, tầng cao hay thấp"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: park         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh gõ ở phiên P3 «P3: VH4: build; VHZ4: build; GCH1: dừng; GT10: dừng; DA3: vòng 5; CG19: ego lite; HT50+HT57: duyệt Cổng Phạm vi», vế «GCH1: dừng» (lần ký trước: build 02/12, xem mục Quyết định Cổng Đáng)
decided_at: 2026-12-05T11:13:32Z     # ISO UTC — giờ máy lúc P3 nhận lời
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: GCH1
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng GCH1 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` — chưa có trang: trang đợt gan-can-s03-0411, mã GCH1
Mốc: Tin căn hộ S03 gắn toà của danh bạ và có hạng cấp toà, lọc được theo tầng — 09/12/2026.

Tin Grand Park gắn tới trục bằng tín hiệu ngoài chữ bài: ảnh trùng, cùng người đăng, hướng, tầng cao hay thấp

Vì sao: Mở lại từ chân trời 30/11: điều kiện «PL20 giao xong và có số đo tỉ lệ gắn toà của Grand Park» đã thoả. Grand Park chiếm 65% mẫu số của MS3. Mạnh chốt 30/11 08:21Z «Theo khuyến nghị» (bản lập lại lộ trình theo mốc, ROADMAP §3 mục 69).

## Ngưỡng chết / ngưỡng UAT

Số nền đo 02/12 trên DB máy thu (giao dịch chỉ đọc; view `offer_building`, `offer_unit`): Grand Park có 6.534 tin căn hộ S03,
trong đó 2.122 tin gắn toà (32,5%; 30/11 là 2.003 / 6.100 = 32,8%), 1.433 tin chỉ gắn phân khu hoặc cụm (21,9%), 48 tin xung
đột. Tới trục hoặc căn mới có 33 tin (0,5%). Trong 4.412 tin chưa gắn toà: 377 tin có người đăng mà mọi tin đã gắn toà của
người ấy cùng một toà (trần thô của tín hiệu «cùng người đăng», +5,8 điểm, chưa trừ môi giới nhiều toà); 1.945 tin của người
đăng ở nhiều toà; 1.229 tin không có SĐT. Tín hiệu ảnh trùng, hướng, tầng chưa đo, việc của S1.

- Câu hỏi phép đo trả lời: tỉ lệ tin căn hộ Grand Park gắn toà trên DB máy thu tăng bao nhiêu nhờ tín hiệu ngoài chữ bài, và
  bao nhiêu tin gắn mới bị gắn sai toà?
- Kết quả nào là SỐNG: ngày 09/12, tỉ lệ gắn toà ≥ 35% VÀ gắn sai toà ≤ 5% trên mẫu chấm tay ≥ 100 tin gắn mới (lấy ngẫu nhiên, người chấm không thấy tín hiệu máy dùng).
- Kết quả nào là CHẾT: ngày 09/12, tỉ lệ gắn toà < 33,5%, HOẶC gắn sai toà > 10% trên mẫu ấy.
  Giữa hai ngưỡng thì iterate: giữ tín hiệu đạt chuẩn sai, bỏ tín hiệu kéo sai lên.
- Số phụ, chỉ báo cáo, không quyết: số tin tới trục hoặc căn (02/12: 33).
- Timebox: 2026-12-09 (mốc MS3 «Tin căn hộ S03 gắn toà của danh bạ và có hạng cấp toà, lọc được theo tầng»).

## Quyết định Cổng Đáng

Mạnh, nguyên văn «GCH1: build» (phiên giám sát GS.dot0-cam-mau chuyển lời, khoảng 07:22Z 02/12/2026). Ngưỡng đề xuất ở mục trên
thành ngưỡng chốt.

## Đổi ngưỡng sau số đo S1

Mạnh gõ nguyên văn trong phiên P3 lúc 2026-12-02T08:32:19Z: «GCH1: đổi ngưỡng — sống ≥ 35% gắn toà và sai toà ≤ 5%, chết < 33,5%; tín hiệu chính
ảnh trùng + ảnh gần trùng, người đăng chỉ đi kèm ảnh». Căn cứ: số đo S1 trên bản chép M5 (`discovery/do-tin-hieu-m5.json`) — ảnh
trùng sha256 thêm 54 tin, đúng 98,5%; cùng người đăng đúng 34%; hướng 0 phát biểu. Thay ngưỡng 40% / 36% chốt ở Cổng Đáng.

## Đo ảnh gần giống (03/12) — câu cho Mạnh, chưa viết hợp đồng

Danh sách từ bản chép M5 (28/11): 5.785 tin, 1.901 có toà (32,9 %). Ảnh đọc trên Mac mini, chỉ đọc: 3.227 ảnh của 2.140 tin, 12 giây, 0 lỗi.
Đúng = mọi toà mà ảnh chỉ tới đều là toà đã biết của tin. KTC = khoảng tin cậy 95 %. Kết quả thô: `discovery/do-anh-gan-trung-0312.txt`.

| Cách so | Thêm | Lên | Đúng (n) | KTC |
|---|---|---|---|---|
| Trùng hệt | 54 | 33,8 % | 95,3 % (277) | 92,1–97,2 % |
| Gần giống, lệch 0 | 92 | 34,5 % | 94,3 % (316) | 91,2–96,4 % |
| Gần giống, lệch ≤ 4 | 117 | 34,9 % | 94,1 % (338) | 91,0–96,1 % |
| Gần giống, lệch ≤ 8 | 121 | 34,95 % | 94,2 % (347) | 91,3–96,2 % |

Ngưỡng sống cần thêm 124 tin và đúng ≥ 95 %: không cách nào đạt cả hai. Không cách nào chạm ngưỡng chết trên bản 28/11.
Nếu tỉ lệ giữ nguyên trên số 02/12 (2.122 / 6.534): trùng hệt lên khoảng 33,4 % (dưới ngưỡng chết 33,5 %), lệch ≤ 8 lên khoảng 34,6 %. Đây là ước.
Giới hạn: đúng đo trên tin đã biết toà qua chữ bài, không phải mẫu chấm tay tin gắn mới. Số 98,5 % ở mục trước bỏ qua tin trỏ nhiều toà.

Khuyến nghị: dừng GCH1 (xếp lại); mở lại khi nhiều tin có ảnh hơn (64 % tin chưa có toà không có ảnh).

## Xếp lại (05/12)

Mạnh gõ ở phiên P3, vế «GCH1: dừng» (giờ máy lúc P3 nhận lời 2026-12-05T11:13:32Z), theo khuyến nghị ở mục trên: không cách so ảnh
nào đạt cả «thêm 124 tin» lẫn «đúng ≥ 95 %». Ô chuyển `decision: park`. Mở lại khi nhiều tin có ảnh hơn (64 % tin chưa có toà không
có ảnh); mở lại là một quyết định riêng ở Cổng Đáng. Chưa có hợp đồng, không có mã nào phải gỡ.
