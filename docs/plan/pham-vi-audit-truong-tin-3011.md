# Bản phạm vi — Audit trường tin, máy thu → Invest (30/11/2026)

Nguồn: báo cáo `docs/research/audit-truong-tin-invest-3011.md` (PR #620, phiên KT.TT), mục 3b, 3c, 3d.

Lời Mạnh ở phiên audit, nguyên văn:
- 11:34:30Z «Báo GS xếp các hàng đề xuất vào lộ trình»;
- 12:53:59Z «Đồng ý», trả lời bản báo có danh sách hàng và chỗ chèn.

Lời này không phủ ba việc, mỗi việc cần lời riêng khi tới cổng:
- DDL hay ghi trên cloud (VT1, TS1);
- đưa toạ độ tin rao lên cloud;
- chữ ký Cổng Đáng của từng hàng.

Chỗ chèn do GS chốt: VT0, HG1, VT1 vào MS5a (thứ tự VT0 → CG7 → HG1 → VT1 → PL37 → CG16, CG19); TS1 vào MS5c trước CG12;
API1 vào MSA; S3D1 vào MS3 cạnh PL13; KT1 rồi VT2 vào MS5b. Chỉnh DA15 chỉ ghi vào `ghi_chu`, không thêm mã.

<!-- <<<PHAM-VI-MA -->
```
dot: audit-truong-tin-3011
dang: chuoi
nguon: onehub-invest-tri-thuc:wiki/dot/audit-truong-tin-3011.md#482ecb06f1ee3f22e0020f7ffe09b7db86226e1c

- `VT0` — Trang tin và thẻ tin Invest hiện tên dự án (từ hạng cấp dự án và danh bạ đã có trên cloud), nhãn «Block» đổi thành «Toà · theo tin đăng», thẻ có tỉnh/thành — xong khi: số tin hiện được có tên dự án trên màn từ 0 lên khớp đếm cloud (đo 30/11: 10.645)
- `HG1` — Trang tin hiện câu hạng giá «so với N căn cùng phường/dự án, thấp/cao hơn trung vị X%» — xong khi: số tin hiện được có câu hạng giá từ 0 lên khớp đếm cloud (đo 30/11: 98.693), theo chính sách hiện chốt ở Cổng Phạm vi
- `VT1` — bảng gắn tin → dự án, toà, căn đã phân xử lên cloud, ghép bằng UPI theo RESO — xong khi: cloud có toà danh bạ cho tin S03 (đo máy thu 30/11: 1.278 toà, 349 phân khu, 33 căn), số trên cloud khớp máy thu
- `TS1` — nội thất, pháp lý, hướng, tầng của S06 thành cột chuẩn ở máy thu, lên cloud và Trang tin — xong khi: số tin hiện được có từng trường trên màn từ 0 lên (trần 30/11: nội thất 44.586, pháp lý 39.066, hướng 12.616, tầng 3.757)
- `API1` — data-api trả các trường vị trí đã có trên cloud (toà, tầng, đường, số tầng, mặt tiền, tên dự án) — xong khi: số tin có từng trường qua /v1/listings khớp đếm cloud
- `S3D1` — bộ đọc S03 ra phát biểu tên đường và số phòng tắm kèm trích dẫn — xong khi: đếm được số tin S03 có hai phát biểu này (hôm nay 0)
- `KT1` — kế thừa danh bạ → tin chạy cho dự án, toà, địa chỉ, toạ độ, không chỉ phường — xong khi: số tin có phát biểu kế thừa ngoài area_id từ 0 lên (đo 30/11: 2.421 tin nhận được địa chỉ dự án)
- `VT2` — Trang tin hiện «Toà · Dự án · số nhà, đường, phường · theo danh bạ» kế thừa từ danh bạ trên cloud — xong khi: số tin hiện được có địa chỉ dự án trên màn từ 0 lên (đo 30/11: 2.421; trần ~11.700 khi danh bạ đủ địa chỉ)
```
<!-- PHAM-VI-MA>>> -->
