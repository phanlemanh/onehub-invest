# E10 — ghi chú xác minh hai cặp «không chắc» và luật T vào nút đã xác minh (vòng 7)

Lời Mạnh 08/12 ở Cổng Bằng chứng vòng 6 («Theo khuyến nghị»): gỡ #58 khỏi lượt áp; siết căn cứ T khi gặp dự án đã xác minh (đòi
thêm quận hoặc chủ đầu tư); ghi chú hoặc gỡ #107, #293; sinh lại tệp cặp nối trước khi áp. Số thứ tự # theo bản
`e10-cap-noi-S07.md` vòng 6; bản sinh lại ở vòng 7 đánh số lại.

## Luật T vào nút đã xác minh

Căn cứ T (tên trùng đúng một nút cùng tỉnh) vào nút hạng «đã xác minh» chỉ nối khi thêm một trong hai:

- quận, huyện cũ trong địa chỉ nguồn trùng quận, huyện cũ của xã nút (bảng ánh xạ phường cũ → phường mới của kho); Quận 2, Quận 9
  cũ của Hồ Chí Minh tính là TP Thủ Đức;
- chủ đầu tư nguồn trùng chủ đầu tư của dự án S08 đã nối vào nút (bỏ chữ loại hình công ty trước khi so).

Thiếu cả hai thì bản ghi sang «chờ duyệt» với lý do `t-xac-minh-thieu-can-cu`, không nối. Đếm chạy bóng trên DB máy thu 08/12
(phiên đọc-chỉ): 9 bản ghi S07 rơi vào ca này; 6 nối (quận khớp: Vinhomes Riverside, Masteri Thảo Điền, Vinhomes Central Park,
Estella Heights, Vinhomes Grand Park, Vinhomes Ocean Park 2), 3 chờ duyệt:

| Bản ghi S07 | Nút | Vì sao chờ |
|---|---|---|
| Ocean Park (#58) — Đống Đa, chủ đầu tư Tổng Công ty Hàng hải | Vinhomes Ocean Park 1 — Gia Lâm, Long Biên; Vinhomes | khác quận, khác chủ đầu tư |
| Celadon City — Tân Phú | Celadon City — nút không có xã | nút không có quận để so, không có chủ đầu tư |
| Vinhomes Ocean Park 3 — Văn Giang; Tập đoàn Vingroup | Vinhomes Ocean Park 3 — nút không có xã; Vinhomes | nút không có quận; «Vingroup» ≠ «Vinhomes» |

## #107 The Heritage Láng Hạ (căn cứ K2 ở vòng 6)

| Phía | Địa chỉ | Chủ đầu tư |
|---|---|---|
| Nguồn S07 | Ngõ 5 Phố Láng Hạ, Phường Thành Công, Quận Ba Đình, Hà Nội | — |
| Nút (ứng viên S08) | Số 29 Láng Hạ, Quận Đống Đa, Hà Nội | KHÁC |

Ghi chú: hai điểm cách nhau không quá 300 m và tên trùng nguyên văn (căn cứ K2); hai địa chỉ cùng phố Láng Hạ, hai quận giáp nhau
dọc phố. Chủ đầu tư nút ghi «KHÁC» nên không so được. Kết luận: giữ nối, căn cứ K2.

## #293 Sunshine River Park (căn cứ K2 ở vòng 6)

| Phía | Địa chỉ | Chủ đầu tư |
|---|---|---|
| Nguồn S07 | Phường Đông Ngạc, Quận Bắc Từ Liêm, Hà Nội | Công ty CP Tập đoàn Sunshine |
| Nút (ứng viên S08) | Phường Phú Thượng, TP. Hà Nội | SUNSHINE GROUP |

Ghi chú: hai điểm cách nhau không quá 300 m, tên trùng nguyên văn (K2), chủ đầu tư trùng sau khi bỏ chữ loại hình công ty
(«sunshine»). Kết luận: giữ nối, căn cứ K2.

## Ba cặp để Mạnh xem ở Cổng Bằng chứng (bản vòng 7)

Số # theo `e10-cap-noi-S07.md` sinh lại vòng 7 (băm thẻ 4cfc8a8a…, 344 cặp: T 254, K3 64, K2 26). Ở bản này #107 và #293 của vòng 6
là #168 và #343; #58 vòng 6 (Ocean Park → Vinhomes Ocean Park 1) nay rơi vào «chờ duyệt», không còn trong tệp; #58 dưới đây là cặp
khác. Hội đồng E10 vòng 7 (chấm-2 trên M5) ba phiếu PASS, 0 cặp sai; ba cặp dưới là những cặp có phiếu ghi «không chắc» hay «nên xem
lại». Máy không gỡ cặp nào; Mạnh quyết giữ hay gỡ trước khi áp.

| # | Căn cứ | Nguồn S07 | Nút (ứng viên S08) | Vì sao đáng xem | Phiếu |
|---|---|---|---|---|---|
| 58 | T | Palm City — Phường An Phú, Quận 2; Công ty TNHH Nam Rạch Chiếc | PALM CITY — Đường Song Hành Cao Tốc, Phường Bình Trưng; HƯỚNG VIỆT PROPERTIES | chủ đầu tư hai phía khác; An Phú (Quận 2 cũ) nay thuộc Bình Trưng, khớp xã nút; S08 có dáng ghi đơn vị phân phối | domain-correctness: không chắc, «nghiêng đúng, nên người xem lại»; operational-feasibility: đúng |
| 114 | T | The Reflection West Lake — Đường Võ Chí Công, Phường Phú Thượng, Quận Tây Hồ | THE REFLECTION WEST LAKE — Lô A, Khu D1 Phường Tây Hồ; chủ đầu tư «KHÁC» | tên riêng, cùng quận cũ, địa chỉ khác nhau | spec-alignment: không chắc, «đáng mở xem» |
| 172 | K2 | The President Park — Phường Đại Mỗ; CityLand | THE PRESIDENT PARK — Lô CQ1.1, Mễ Trì, Nam Từ Liêm; chủ đầu tư «KHÁC» | hai điểm cách ≤ 300 m, tên trùng; khác phường nhưng Đại Mỗ, Mễ Trì giáp nhau | spec-alignment: không chắc, «nghiêng đúng»; operational-feasibility: đúng |
