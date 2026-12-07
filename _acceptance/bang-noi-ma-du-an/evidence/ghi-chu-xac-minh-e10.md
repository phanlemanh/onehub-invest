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
