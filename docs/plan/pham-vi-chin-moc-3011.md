# Bản phạm vi — chin-moc-3011

Lập lại lộ trình 30/11 theo năm mục tiêu và chín mốc đang mở (ROADMAP §3 mục 69). Mạnh trả lời «Theo khuyến nghị» lúc
08:21Z cho bảy câu của bản lập lại lộ trình (`.acceptance-runs/dieu-phoi-dot0-cam-mau/ban-giao/lap-lai-lo-trinh-theo-moc-20261130.md`,
bản 2), câu 3 chọn (A). Bản này chỉ chứa mã MỚI thành hàng ở lượt cắt 30/11:

- hai hàng mà câu 6 cho Cổng Đáng (HT51, DA75);
- bảy mã giám sát đã cấp từ 29/11 mà chưa có hàng: PB23, HT50, DA74, PL47, HT52, HT53, và DA76 (Ngoài-4 của DA66).

Phần còn lại của lượt lập lại không thêm mã nên không nằm ở đây. Nó là việc sắp lại hàng đã có:

- khối `moc` mới: MS5a, MS5b, MS5c, MSV1, MSV2, MSA, MSB;
- MS1, MS2 đóng;
- GCH1, NN8 mở lại từ chân trời, giữ đợt gốc;
- 23 hàng nền cũ sang chân trời, PB1 đóng;
- sửa slug của KV1, ZC6, NB13, DA66 về hồ sơ thật.

<!-- <<<PHAM-VI-MA -->
```
dot: chin-moc-3011
dang: lan-va
nguon: onehub-invest-tri-thuc:wiki/dot/chin-moc-3011.md#92ab6b8246ec1a886d96acba503e54dd54405903

- `HT51` — Mỗi vòng chấm chạm pipeline/ chạy bộ test pipeline đúng một lần: eval npm test và suite pipeline_that không còn chạy trùng
- `DA75` — Tin căn hộ S03 ghi tên toà mà danh bạ đã có toà nhưng thiếu bí danh (Smart City; H2, E1, E2) gắn được đúng toà
- `PB23` — Ca test «minBelowMedianPct=-5 khong-bed» của /v1/listings xanh ở mọi giờ chạy, không chập chờn theo đồng hồ
- `HT52` — Hai phép đếm của ca E4b đọc cùng một ảnh chụp DB: lượt nạp ghi chen giữa không làm đỏ giả, lệch thật một dòng vẫn đỏ
- `HT53` — ci-test-local chạy container node bằng uid:gid của người gọi, không root; ca quyền tệp QV-AC-5 thôi đỏ giả trên soát M5
- `HT50` — Dòng test giả lập lỗi nối có mật khẩu ở sync-cloud-swap-pg.test.mjs không còn bị git-secrets của M5 bắt nhầm
- `DA74` — Kịch bản đo S09 v16 so với đích đo lại: nối 26, còn thẻ 4, ngoài 10
- `DA76` — Thẻ luật S09 từng bị hoãn rồi thành thẻ hiện tại không kẹt ở deferred (Ngoài-4 của DA66)
- `PL47` — Tin bán gấp S03 («cần ra», «cần bán gấp», «ra gấp») là tin bán, không bị mẫu Yêu cầu kéo về Yêu cầu
```
<!-- PHAM-VI-MA>>> -->
