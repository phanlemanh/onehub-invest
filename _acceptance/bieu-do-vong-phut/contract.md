---
schema_version: 1
feature: Người vận hành mở Ops và thấy mỗi ngày tin S03 mất bao nhiêu phút để chữ hiện trên cổng, cạnh đích 10 và 30 phút, trên hình đã có sẵn chỗ cho số phút đủ ảnh
slug: bieu-do-vong-phut
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui, cli]
status: implemented
approved_by: Mạnh
approved_at: 2027-01-02T02:04:27Z
lo_trinh_ma: BT37
design_doc: docs/superpowers/specs/2027-01-01-bieu-do-vong-phut-design.md
---

# Acceptance Contract: bieu-do-vong-phut

## Context

Mạnh 30/12/2026: «Tính giờ tới lúc tin đủ ảnh» (06:59), «Xếp việc biểu đồ vòng phút theo ngày trên Ops» (07:05), «Duyệt ba luật tính giờ đủ ảnh» (07:16). Số vòng phút
hiện chỉ in ra ở một lệnh, của một thời điểm.

Ô đổi trên màn: số ngày có điểm chữ hiện ở khối «Vòng phút của tin S03» trên Ops máy thu, từ 0 lên ít nhất 14. Lệnh đo: E10 trước Cổng Bằng chứng trên bản chép
DB, `chay.sh sau-ap` trên máy thu sau khi áp. Vòng này làm đường chữ hiện; đường đủ ảnh
có sẵn chỗ và ghi «chưa đo» tới khi phép đo ảnh của hàng AC7 vào main.

Source input: hàng BT37 của `docs/plan/lo-trinh.json`; ba lời Mạnh nêu trên.

## Criteria

- AC-1: Given tin S03 cổng hiện được, đăng ngày D giờ VN, When lệnh đo tính ngày ấy, Then số phút một nửa và 90% tính trên các tin hiện trước 00:00 ngày D+2, theo đúng định
  nghĩa «đăng» và «hiện» của thước TT1; tin lên muộn, còn chờ, chưa hiện được đếm riêng và cộng lại đúng tổng tin của ngày; từ lúc ngày ấy chốt, tin lên muộn thêm
  hay tin bị gỡ đều không làm hai số phút đổi (Hỏi-1).
- AC-2: Given các dòng đã lưu, When mở trang Dòng chảy dữ liệu, Then khối có hai ô, một nửa và 90%, mỗi điểm đúng số của dòng ngày ấy và đứng đúng ngày đăng; đích 10 và 30
  phút kẻ đúng chỗ; trục ghi rõ là trục nén; tên khối có chữ «tới lúc hiện chữ».
- AC-3: Given một ngày không có số trọn, When hình dựng, Then ngày chưa đo hay không tin nào lên kịp để hở, không vẽ thành 0 và đường không nối qua; ngày chưa hết hạn vẽ nét đứt kèm
  «tạm tính»; ngày S03 đứt hay thiếu bài có dải xám và chữ.
- AC-4: Given chuỗi đồng bộ 15 phút và lệnh dựng lại đã chạy, When chuỗi chạy cả ngày, Then bước đo ghi đúng một lượt, mỗi ngày đăng một dòng, chạy lại không nhân dòng; bước đo đứng nhiều ngày thì
  lượt kế tiếp bù đủ ngày thiếu và chốt mọi dòng tạm tính đã quá hạn; chưa dựng lại lần nào thì không ghi gì; quá trần hay hỏng thì
  không mất dòng cũ nào, số của C2 vẫn ghi và mã thoát của chuỗi không đổi.
- AC-5: Given máy thu chưa có dòng nào, When chạy lệnh dựng lại, Then tối đa 28 ngày cũ có dòng, mang dấu «dựng lại»; ngày đã chốt giữ nguyên; chế độ thử không ghi gì.
- AC-6: Given công tắc đường nhanh đổi trong một ngày, When hình dựng, Then ngày ấy có vạch đứng kèm tên công tắc và chiều đổi; ngày không đổi thì không có vạch.
- AC-7: Given dòng chưa có phần đủ ảnh, When hình dựng, Then đường và số đủ ảnh ghi «chưa đo», không vẽ gì, hình nói rõ đích tính tới lúc đủ ảnh, và không chữ «đạt» nào đi với số chữ hiện; Given dòng có phần ấy, Then đường thứ hai hiện đúng số, 90%
  chưa tới thì ghi «chưa tới»; cả hai ca đều có câu «Đủ ảnh tính trên API; cổng Invest chưa có ô ảnh».
- AC-8: Given chưa có dòng nào, bước đo đứng, đọc hỏng hay một dòng hỏng, When mở trang ở máy thu hay máy chủ, Then khối nói đúng tình trạng, lỗi có «Thử lại», phần còn lại của trang vẫn
  dựng; dòng lưu và HTML không có mã tin, chữ bài, tên nhóm hay tên nguồn; bảng «Kiểm chất lượng» không thêm dòng.
- AC-9: Given màn 375 và 1280 px, sáng và tối, When mở trang, Then hai ô đọc được, không cuộn ngang, chữ không đè nhau; chọn 14, 30, 60 ngày đổi tại chỗ; phím mũi tên đi
  từng ngày; trình đọc màn hình có bảng số.
- AC-10: Given số liệu thật của máy thu, When chạy lệnh dựng lại rồi mở trang, Then ít nhất 14 ngày có điểm chữ hiện và mỗi điểm trùng dòng đã lưu. Trước Cổng Bằng chứng đo trên bản chép DB máy thu;
  sau khi áp đo lại trên máy thu, và hôm sau số ngày có dòng tăng đúng một.
- AC-11: Given một ngày đã chốt có tin lên muộn, When nhìn hình mà không rê chuột, Then số và tỉ lệ tin muộn của từng ngày hiện sẵn dưới hai ô; kết luận của ngày tính trên mọi tin cổng hiện được, tin muộn hay
  còn chờ là không đạt, nên điểm nằm dưới vạch đích vẫn mang dấu chưa đạt khi tin muộn kéo tỉ lệ xuống; ngày 13/12/2026 (61 tin lên kịp, 46 tin muộn) đọc ra chưa đạt.

## Coverage

Quét bằng ma trận kiểm (design doc mục «Không gian đã quét»).

- Trục một ngày, 9 giá trị: đã chốt · tạm tính · nhiều tin lên muộn · dưới đích mà chưa đạt · không tin nào lên kịp · thiếu bài · đứt · chưa đo · dựng lại → AC-1, AC-3, AC-5, AC-11. Trên bản chép 30/12 có 28 ngày: 15 ngày muộn
  từ 10%, 1 ngày thiếu bài; chưa có ngày đứt, ngày không tin lên kịp hay ngày nằm dưới đích, nên ba ca ấy dựng bằng dữ liệu giả.
- Trục đường: chữ hiện · đủ ảnh chưa đo · đủ ảnh có số · 90% chưa tới → AC-2, AC-7.
- Trục lượt đo: đúng giờ · chạy lại · quá trần · hỏng giữa lúc ghi · đứng 3 ngày · đứng 10 ngày · chưa dựng lại lần nào → AC-4, AC-8.
- Trục chỗ đọc: Ops máy thu · Ops máy chủ · bảng «Kiểm chất lượng» → AC-8, AC-10.
- Ai đọc dòng mới phía sau: khối này · bảng «Kiểm chất lượng» (loại ra) · báo cáo buổi sáng (chỉ đếm dòng đỏ, dòng này luôn «đạt») · đường gửi cloud sẵn có.
- Ngưỡng thiếu bài: dưới nửa trung vị 14 ngày trước [GIẢ ĐỊNH: chỉ có một ngày mẫu, 28/12].
- Chân ngành: để hở khi thiếu số, ghi chú sự kiện trên trục thời gian [NGÀNH: Grafana].

## Đường đo

- Thước: số ngày có điểm chữ hiện, từ 0 lên ít nhất 14 · số từ: E10 trên bản chép, `chay.sh sau-ap` trên máy thu · bảo đảm bởi: AC-5, AC-10.
- Thước: mỗi điểm trùng dòng đã lưu · số từ: E2 trên dữ liệu giả, E10 trên số thật · bảo đảm bởi: AC-2, AC-10.
- Thước: hôm sau tự có thêm một điểm · số từ: E4 với đồng hồ giả, `chay.sh sau-ap` chạy lại hôm sau · bảo đảm bởi: AC-4, AC-10.
- Thước: điểm đẹp không che tin chậm · số từ: E11, ca ngày 13/12 · bảo đảm bởi: AC-11.
- Thước: ngày không có số để trống · số từ: E3 · bảo đảm bởi: AC-3.
- Thước: Mạnh nhìn bản mẫu ở Cổng Phạm vi · số từ: `design-pass.md` và chữ duyệt.

## Out of scope

- Tính số phút đủ ảnh và vạch ngày bật ảnh công khai: cần phép đo của hàng AC7 vào main; nối sau bằng một việc riêng theo ba luật đã duyệt.
- Bật đường nhanh, đổi lịch nạp, bật ảnh công khai: mỗi việc cần lời riêng của Mạnh.
- Vòng phút của S06, giờ làm giàu, tách phút theo từng chặng.
- Sửa cách tính của TT1 hay phán của AC7; cảnh báo từ hình; migration; đường gửi cloud; lịch launchd mới.

## Notes

- Áp có hai lượt ghi, hồ sơ áp nêu cả hai trước Cổng Bằng chứng: lệnh dựng lại ghi tối đa 28 dòng một lần; từ lúc ấy bước hằng ngày thay tối đa 28 dòng mỗi ngày. Gộp mã vào main chưa ghi gì vì bước
  hằng ngày đứng yên khi chưa có dòng nào. Lùi: đặt tệp `pipeline/logs/vong-phut.dung` thì bước hằng ngày dừng, số đã có còn nguyên.
- Dòng lên cloud theo đường gửi sẵn có của bảng. Lượt đồng bộ giữ cloud giống máy thu, nên xoá các dòng này ở máy thu là xoá luôn trên cloud ở lượt kế: gỡ hẳn cần lời riêng của Mạnh.
- Known limits đã biết trước: cổng chỉ giữ tin thấy trong 30 ngày, nên ngày dựng lại càng cũ càng thiếu tin đã gỡ; giờ «hiện» lấy từ nhật ký lượt đồng bộ, lệnh đo từ chối khi nhật ký dừng sớm hơn
  bài mới nhất quá một ngày, nhưng mất một quãng nhật ký ở giữa thì không tự biết và tin của quãng ấy bị tính là muộn; bước hằng ngày đứng quá 28 ngày thì ngày cũ hơn 28 ngày không được bù; số của TT1 in ra sẽ khác hình ở ngày có tin lên muộn, vì TT1 không cắt hạn; tin cổng chưa hiện được vì thiếu trường không vào tỉ lệ «đạt» cho tới khi nó hiện, lúc ấy tính là muộn.
- Bước hằng ngày cắm ở `pipeline/do-lam-giau.mjs`. Hồ sơ đã ký khai tệp này hay `components/ops/data-flow/**`, `lib/dq-checks.ts` trong `paths` sẽ cũ theo; danh sách thật chốt bằng
  lưới trước gộp ở bước kế hoạch.
- Giới hạn còn lại của số tin lên muộn ở ngày đã chốt, sau vòng chấm 1: tin thiếu trường lúc chốt rồi đủ sau mang giờ cũ nên câu đo xếp vào «kịp»; nếu cùng ngày có tin kịp bị gỡ thì tin ấy
  có thể không được đếm là muộn, và ngày có thể hiện là đạt. Kín hẳn phải lưu danh sách tin của từng ngày, tức đổi khuôn dòng. Đo 02/01/2027 trên hai bản chép DB máy thu cách nhau 30,2 giờ,
  27 ngày đã chốt: không tin kịp nào bị gỡ. Khoảng ấy quá ngắn so với 28 ngày theo dõi nên CHƯA BIẾT ca này hay gặp tới đâu.
- Thuật ngữ «Vòng phút», «chữ hiện», «đủ ảnh» thêm vào `CONTEXT.md` cùng commit với nhãn trên trang.
- Nhánh đã ghép LC3 `0bec6de7f` (kiem-luat-cau-truc-hang-dem) trước vòng chấm 1, theo phán của giám sát ngày 02/01/2027: hai hồ sơ cùng sửa `app/src/lib/dq-checks.ts` và
  `pipeline/do-lam-giau.mjs`, chấm trước khi ghép thì bằng chứng cũ ngay lúc LC3 vào main. Thứ tự: LC3 vào main, nhánh lấy main, CI trên GitHub xanh trừ `gate`, rồi mới chấm.
  LC3 sẽ phải ghim lại một lần vì hai tệp chung.
- Nhánh đã ghép NB16 thứ tự nhãn khi đối chiếu (PR 936, `da30c7d48`) trước vòng chấm 3, theo phán của giám sát ngày 03/01/2027: vòng 2 có một ca test app đỏ (NB2-AC-2) ở
  `app/src/lib/labels-luot-hai.ts`, tệp BT37 không sửa. Bốn câu `ORDER BY` ở `labels-luot-hai.ts`, `labels-queries.ts`, `pipeline/do-hang-ngay.mjs`, `pipeline/do-mot-can-nha.mjs`, ca
  `app/tests/thu-tu-nhan.test.tsx` và `_acceptance/thu-tu-nhan-khi-doi-chieu/` thuộc hàng NB16, có bằng chứng riêng ở hồ sơ ấy. Lúc ghi dòng này PR 936 chưa vào main nên chúng hiện trong
  phần đổi của nhánh.
- Bộ app chạy trên M5 ngày 02/01/2027 (cây `2fff8f79b`, chế độ CI, DB trống tên `oneinvest_suite_*`) có 10 ca đỏ, cùng mười tên với lượt của HT134 trên nhánh không có BT37. CI trên GitHub
  tự bỏ qua mười ca ấy vì tên DB hay biến `DATABASE_URL` khác; không tệp test nào trong đó đổi ở nhánh này. Lý do đọc từ nhật ký lượt chạy:
  - Thiếu khu vực trong bảng `areas` của DB trống: `AC-4 offers-public khai cờ`, `AC-4 offers-public đối chứng cờ false`, `ca-doi-chieu` (khoá ngoại `area_id`).
  - Không có tin thật để lấy phường mẫu: năm ca `SL1-AC-8` (đường đọc công khai; hai chiều đỏ lộ mã nguồn: tên khoá, giá trị dưới tên khác; vùng tin rao; thị trường chỉ có tin cấp thị trường).
  - Chưa có mốc cắt chuyển phân xử (PL15): `DO1-AC-8 khối Đo hằng ngày`.
  - Lượt đầu trên DB trống không ra dòng «đã lập mốc»: `DO3-AC-7 khối Làm giàu`. Ca này nạp `pipeline/do-lam-giau.mjs`, tệp BT37 có sửa, nhưng cũng đỏ y vậy ở nhánh của HT134; chưa dò sâu hơn.
