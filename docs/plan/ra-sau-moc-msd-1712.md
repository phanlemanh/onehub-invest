# Rà sáu mốc MSD1–MSD6: deliverable, giờ máy, ngày khép, hàng gom, dọn (17/12/2026)

**Căn cứ của ROADMAP §3 mục 79.** Mạnh giao 17/12: rà deliverable từng mốc, phân tích giờ máy để ước ngày khép, gom hàng tồn còn
giá trị vào mốc, đề xuất dọn dãy và mã lỗi thời; rồi chọn «Làm PR lộ trình». Mục 3 và mục 4 ghi rõ việc nào PR đã làm, việc
nào còn chờ giám sát phán. Ngày ở mục 2 là ước, không phải hạn: sáu mốc vẫn không gắn ngày (mục 78).

Đo trên `origin/main` tại `6e0bf0a34`. Nguồn: `docs/plan/lo-trinh.json` (475 hàng, 201 mục chờ,
26 mục đã bác), `docs/plan/muc-tieu-tu-dong-hoa-1512.md`, `docs/plan/pham-vi-nen-ba-tang-1512.md`, 269 hồ sơ
`_acceptance/*/run-log.jsonl` có dòng giờ máy, danh sách nhánh và phiên đang mở.

## 1. Số đo giờ máy dùng để ước

Công cụ lộ trình ước mỗi hàng bằng khoảng p25–p75 của mọi hàng đã giao từ tháng 10 (T2 0,7–6,5 giờ; T3 1,6–16,8 giờ).
Từ khi chạy hai máy (24/11) hàng nặng hơn rõ, nên bản này dùng số của giai đoạn đó:

| Hạng | Số hồ sơ | Giờ máy p50 | p75 | p90 | Ngày từ mở tới gộp p50 | p75 | p90 |
|---|---|---|---|---|---|---|---|
| T2, từ 24/11 | 43 | 5,4 | 12,6 | 34,0 | 1,2 | 3,9 | 9,3 |
| T3, từ 24/11 | 31 | 14,9 | 33,4 | 84,5 | 3,3 | 6,9 | 21,3 |
| T2, mọi thời | 181 | 2,6 | 6,5 | 14,3 | 0,6 | 1,8 | 4,2 |
| T3, mọi thời | 88 | 5,1 | 16,8 | 44,8 | 1,5 | 3,8 | 21,0 |

Sức chạy cả hệ thống ba tuần trọn gần nhất: 289, 607, 342 giờ máy mỗi tuần; 16 đến 30 hồ sơ xong vòng mỗi tuần, trong đó
5 đến 13 hồ sơ T3. Giờ chờ người đo trên mọi hồ sơ: T2 p50 1,4 giờ, p90 26 giờ; T3 p50 5,3 giờ, p90 95 giờ.

Giới hạn của số đo: hàng làn thu mới có 6 hồ sơ T2 (trung vị 1,6 giờ), nên ước cho MSD1 kém chắc hơn các mốc khác. Các hàng
`BT` chưa có hồ sơ nghiệm thu; hạng T2 hay T3 lấy theo lộ trình.

## 2. Deliverable của từng mốc và ngày khép ước

Giả định: bắt đầu 18/12; làn thu chạy MSD1 ngay; làn sản phẩm khép tám hàng còn lại của ba mốc lõi trước (MS4: GT5 gom bài
thành tin hai tầng, GT6 đổi giá vẫn là một tin; MS5b: DS2 dự án tin S06 tới căn, DA7 duyệt nối 282 dự án S06; MSB: NG2 hồ sơ
môi giới trên Ops, NG3 lọc môi giới theo khu, NG5 danh bạ Người trên cloud, NG7 giao người phụ trách môi giới), khoảng một
tuần theo số đo, rồi mới mở phần nặng của MSD4, MSD6. Mỗi cổng của Mạnh không chờ quá một ngày.

| Mốc | Deliverable | Hàng lõi (hạng) | Giờ máy p50–p75 | Hàng gộp xong | Thước đọc được |
|---|---|---|---|---|---|
| MSD1 vòng thu | Mỗi nguồn có lịch và chuẩn đầu ra; khối thu đứng riêng | 8 hàng T2 | 43–101 | 21–26/12 | 28/12–02/01 (cần 7 ngày liền) |
| MSD5 vòng canh | Mọi lượt chạy thấy được trên Ops, hỏng thì có người biết | 2 hàng T2, đứng sau chuỗi sổ lượt chạy | 11–25 | 23/12–03/01 | 30/12–10/01 (cần 7 ngày lượt chạy) |
| MSD3 vòng đêm | Mỗi sáng kho đã gộp, nhóm, rút; lượt đêm tra được | 4 hàng T2, 3 hàng T3 | 66–151 | 25/12–01/01 (chưa có phần rút) | 02–12/01 (sau khi có luật rút) |
| MSD6 quyền dùng nguồn | Đổi quyền một nguồn ở sổ nguồn, cổng, API, cloud theo | 2 hàng T3, 1 hàng T2 | 35–79 | 01–08/01 | cùng ngày gộp |
| MSD4 vòng học | Nhãn tự sinh, máy phân xử, người soát mẫu, từng ô lên nấc | 2 hàng T2, 5 hàng T3 | 85–192 | 02–12/01 | 05–16/01 (ô đầu tiên được ký lên nấc) |
| MSD2 vòng phút | Bài S03 thành tin đã làm giàu trên API trong 10 phút | 2 hàng T2, 1 hàng T3, 1 hàng đang chờ gộp | 26–59 | 25/12–06/01 | 12–23/01 (chờ ô đầu tiên của MSD4 và 7 đêm chạy) |

Tổng 30 hàng lõi: 267–607 giờ máy, bằng 0,8 đến 1,8 tuần sức chạy của cả hệ thống nếu dồn hết cho sáu mốc. Ngày khép cả
sáu mốc: 12–23/01/2027. Tám mốc đã khép của kho từng lệch 3 đến 17 ngày so với dự báo, nên mức thận trọng là đầu tháng 2.

Ngày không do giờ máy quyết mà do ba thứ:

1. **Chuỗi đứng trên nhau.** ZC29 giờ đồng hồ trong JOB STEP → BT5 sổ lượt chạy cho S06 → BT6 sổ lượt chạy phủ mọi job →
   BT6b lượt chạy 7 ngày Thu thập (MSD5); cùng gốc BT5 → BT7 hàng việc chạy bóng cho S06 → BT8 cắt đôi lệnh chạy S06
   (MSD2). Một hàng làn thu (ZC29) chặn cả hai mốc.
2. **Cửa sổ đo.** MSD1, MSD5 cần 7 ngày liền; BT15 cắt đôi ba lệnh chạy còn lại chỉ mở khi BT8 chạy 7 đêm.
3. **Lời của Mạnh.** 30 hàng lõi là khoảng 71 lượt ký cổng (19 hàng T2 hai cổng, 11 hàng T3 ba cổng), cộng năm lời riêng:
   model trọng tài, nâng nấc từng ô, trần tiền model mỗi ngày cho đọc 24/7, job nền mới, luật rút tin.

### Hàng lõi theo mốc

- **MSD1:** BT3 hợp đồng thu có bản kiểm → BT4 test hợp đồng thu hai phía, BT21 lệnh kiểm chuẩn đầu ra; BT12 khối thu hỏi
  quyền thu, BT13 sáu tệp thu về khối thu → BT13b khối thu cài và chạy riêng; HT49 nhịp thu S02 là 24 giờ; ZC7 tín hiệu lần
  thu gần nhất. Ba mục chờ mà mốc gọi tên: TV18 lịch thu mọi job trên Ops, TT5 bộ thu đuôi S06, TT6 lịch thu đuôi chạy nền.
- **MSD2:** BT22 thước vòng phút (PR #785, máy chấm xong, CI đỏ ở gate và agent); BT7; BT8; TT2 đọc gộp S03 liên tục.
- **MSD3:** ZC29; BT5; BT6; GT5 → GT6; VH7 khoá chung cho bước ghi căn; VH5 job chỉ lỗi khi lỗi thật. Phần «rút» và báo cáo
  sáng còn ở mục chờ: BT23 rút tin ở lượt đêm, BT24 báo cáo sáng của lượt đêm.
- **MSD4:** BT9 bốn tệp gọi model chung; NB2 ghi ai lưu nhãn, model, nấc → BT10 bảng việc của agent, NB6 danh tính riêng trợ
  lý nhãn, NB7 màn gắn nhãn duyệt từng lô; NB5 bảng lô Bổ sung tin; NB5 và NB7 → NB3 tự áp số phòng ngủ. Mục chờ: BT25 phân
  xử khi hai lần đọc lệch.
- **MSD5:** BT6b; VH3 hiện kênh S03 đứt trên Ops (VH5 đếm ở MSD3). Mục chờ: BT20 agent chẩn đoán nguồn ngừng thu.
- **MSD6:** BT11 quyền dùng nguồn thành dữ liệu → BT11b cloud đọc quyền từ sổ nguồn; TV19 Ops cloud không lộ tên nguồn.

Chỗ deliverable chưa có hàng đỡ:

- MSD3 ghi «gộp, nhóm, rút» nhưng phần rút (BT23) còn ở mục chờ và cần lời về luật rút. Không có lời đó thì mốc chỉ khép
  được hai phần ba.
- MSD1 gọi tên TV18 nhưng mục này đang ghi «không mở riêng, giao cùng VH2», và VH2 đã gộp. Cần phán: TV18 đã có trên màn
  hay phải cắt thành hàng.
- MSD2 cần trần tiền model mỗi ngày trước khi TT2 chạy 24/7, và sổ tiền hiện chưa tính đúng giá ba model qua Gateway
  (PL31b giá model Gateway chưa mở).

## 3. Hàng tồn còn giá trị, gom vào mốc

**Đã làm trong PR:** 41 hàng vào sáu mốc MSD: 11 hàng lõi mà mục 78 để ở mốc cũ hay không mốc; 26 hàng gom ở bảng dưới;
VHZ2 tự khởi động lại gateway và VHZ3 tự nối lại kênh S03 theo MSV1-sau sang MSD5 (làn thu, vẫn cần lời riêng về gateway);
2 hàng đã giao, GT4 kiểm định gộp trùng và VHZ4 đóng chuẩn khi đăng nhập hỏng, đi theo mốc cũ của chúng. PB40 và AC5 đang
dở nên giữ mốc hiện tại. Các mục chờ ở danh sách cuối mục này chưa thành hàng.

26 hàng đang nằm rải ở các mốc «phần sau» hoặc không mốc (20 hàng T2, 6 hàng T3), ước thêm 197–452 giờ máy. Chữ **buộc** là hàng mà thước của mốc
cần; còn lại nên đi cùng pha nhưng không chặn việc khép mốc.

| Mốc | Hàng gom | Vì sao |
|---|---|---|
| MSD1 | NK2 thẻ nguồn kho trên Thu thập (**buộc**: chuẩn «đủ» của nguồn kho) · FR1 độ tươi S10 theo bảng nạp (**buộc**: chuẩn «tươi» đang đo sai) · HT11 hết đỏ giả S11 · HT7 kiểm khởi động DB, độ tươi · ZC25 nạp lại raw S03 chịu ngắt · PL40 nạp lại raw S03 giữ ảnh | Bốn chuẩn đúng khuôn, tươi, đủ, an toàn chỉ đo được khi phép đo độ tươi và thẻ nguồn kho đúng |
| MSD2 | PL31b giá model Gateway (**buộc** trước TT2) · PL22 tin P1 đi tới Invest (cùng thước 10 phút, 30 phút: gộp vào BT7, BT8) · PB40 ảnh tin chạy thật qua API và AC5 khuôn trả lời cổng ảnh (đang dở, là phần «đã làm giàu» của tin trên API) | Vòng phút đo tới API; ảnh và tiền model là hai khúc còn thiếu |
| MSD3 | GT7 các bản chữ của tin S03 · HD18 ghép căn không lệch vì ngõ · DV8 dọn khu vực không dừng transform · HT39 cổng soát sau tráo bảng · DO2 độ đúng Một Căn Nhà (**buộc**: thước «dòng lặp căn») | Lượt đêm gộp đúng và không gãy giữa chừng |
| MSD4 | NB12 thẻ Bổ sung tin đóng đúng · DO1b mẫu soát theo khu trọng tâm | Người soát mẫu cần mẫu đủ theo lát |
| MSD5 | HT27 báo khi đồng bộ cloud hỏng (**buộc**) · VH6 mốc bài mới sau quét QR · VH8 RAM, swap máy thu lên Ops · HT16 cảnh báo sao lưu SSD ngoài · LC3 tám kiểm luật cấu trúc · TVN1 danh sách nhóm S03 đang thu | «Hỏng thì có người biết» cho các chỗ hỏng chưa có báo |
| MSD6 | ZC24 bộ thu đuôi đọc cấu hình · CG21 đo ba vai bộ soát chung · HT38 ca NK-AC-1 so lược đồ thật · HT42 chuỗi kết nối giả sạch | Một chỗ khai quyền dùng thì các bộ soát riêng lẻ phải về bộ soát chung |

Mục chờ đáng kéo lại gần mốc (chưa thành hàng, cần cắt lượt):

- MSD1: C2 chỉ số thu thập từng nguồn và C2b chỉ số ảnh, trường theo nguồn trùng việc với BT21, nên gộp vào BT21 rồi đóng
  hai mục; TVN2 con trỏ nạp riêng S03, S05; ZC11 bộ nạp S10 bỏ dòng thiếu mã.
- MSD2: TT3 chế biến theo lô 2–5 phút (Mạnh dừng 05/12) trùng đích với BT7, BT8; đề nghị đóng TT3 là «thay bằng BT7, BT8».
- MSD3: RP1 gộp căn chèn theo lô; NN9 đo độ trễ cột tin nghỉ (số này là đầu vào của luật rút ở BT23).
- MSD4: PL21 máy tự áp ô đạt ngưỡng trùng NB3 và BT10; OD3 lát chấm mẫu 30 thẻ mỗi tuần, OD4 nhận hay bỏ từng trường, OD6
  thẻ luật quyết cả loạt, OD7 nháp máy thành lớp riêng là phần «người soát mẫu»; PL31 chi phí model và phút người là thước
  «phút người trên 100 nhãn»; NB4 ngưỡng chạy bóng thẻ luật.
- MSD5: UH4 trang lượt chạy trên Ops trùng BT6b; IT3 itest chạy định kỳ máy thu; TV3a bộ ghi cấu hình gateway, TV3b
  watchdog cùng bất biến.
- MSD6: TN1 cây mã không còn tên nguồn; SH2 tên nguồn mở trên Invest (câu hỏi này trả lời một lần ở sổ quyền của BT11);
  CH6 mã nguồn hai chữ số.

### Kế hoạch gom theo đợt

| Đợt | Làn thu | Làn sản phẩm |
|---|---|---|
| 0 · 17–19/12 | — | Gộp BT22, AC5; mở PR cho BT1 lệnh đếm nhập mã chéo; khép tám hàng của ba mốc lõi |
| 1 · 18–26/12 | ZC29 trước tiên; BT3, BT12, BT13, HT49, ZC7; rồi BT4, BT21, BT13b; ZC25, PL40 | BT5 → BT6 → BT6b; VH7, VH5, VH3; HT27; FR1, NK2, HT11, HT7 |
| 2 · 26/12–08/01 | đo 7 ngày bốn chuẩn; TT5, TT6 khi có lời về job nền | NB2 → NB7, NB6, BT10; NB5; BT9; PL31b; BT7; BT11 → BT11b; TV19, ZC24, CG21, HT38, HT42; GT7, HD18, DO2 |
| 3 · 08–23/01 | BT15 sau 7 đêm của BT8 | NB3 và chữ ký ô đầu tiên; BT8; TT2; BT23, BT24, BT25 khi có lời; DV8, HT39, VH6, VH8, LC3 |

## 4. Đề xuất dọn

### 4.1 Mốc và dãy

- **Giải ba mốc «phần sau» vào MSD — đã làm trong PR.** MSV1-sau còn 12 hàng, cả 12 thuộc MSD1, MSD3, MSD5; MSV2-sau còn 3
  hàng; MS4-sau còn 2 hàng, thuộc MSD3. TT4 lưu tìm kiếm, báo tin mới về hàng chưa có mốc vì câu «kéo hay đẩy» còn mở.
- **Gói đợt trên `main` đã cũ.** `docs/plan/dot/dot0-cam-mau/hang-viec.json` còn khai bốn dãy P1–P4 với chín hàng giao từ
  tháng 10, cả chín đã gộp. Dãy đang chạy thật (P2, P4, N1, phiên chấm M5) không có trong tệp. Đề nghị đóng đợt này và mở
  đợt mới theo sáu mốc MSD.
- **Phiên.** Bảy phiên đang mở. Phiên «P4.DN8 sửa đồng bộ danh bạ» có PR #786 đã gộp và dùng mã DN8 không có trên lộ trình;
  phiên chấm M5 còn tên «đang chạy test DB» trong khi PR #783 đã gộp. Hai phiên này dọn được.
- **Nhánh và worktree.** 968 nhánh xa, 405 đã gộp vào `main`; 563 chưa gộp, trong đó 117 có commit cuối trước 01/12 và 56
  nhánh `cham/*` của lượt chấm. 125 worktree. Xoá nhánh là việc không lùi được, cần giám sát duyệt danh sách.
- **Năm mốc đã giao đủ việc chưa ghi ngày khép** (bản phạm vi 15/12 đã nêu).

### 4.2 Hàng trên lộ trình đề nghị đóng, gộp hay dời

**Đã làm trong PR:** đóng DAZ1 và DAZ2 (S09 đã thu và nạp: DB máy thu có 34.362 dòng danh bạ S09 từ 13 bản thu), đổi mã mục
chờ NH2 thành NH5. Lượt đối chiếu 17/12 (sau lời «Đối chiếu tiếp») xét từng dòng còn lại trên main và DB máy thu, chỉ đọc; cột giữa ghi kết quả.
Đóng thêm năm hàng: ON1, TV0, CI1, CI3, PB11. Bảy hàng khác nhận số đo vào `ghi_chu`, câu giao không đổi.

Bốn hàng T1 vừa đóng còn hồ sơ ghi draft (kit không có trạng thái đóng cho hồ sơ T1 ngoài cổng). Trang lộ trình vì thế đổi
bốn cảnh báo «đang làm mà chưa thuộc mốc nào» thành bốn cảnh báo «hồ sơ đang mở mà không thuộc việc nào»; tổng số chỗ cần
sửa trên trang vẫn 63. Ô tiến độ đổi từ «4 đang làm» về 0, đúng với thực tế.

| Hàng | Đề nghị | Căn cứ |
|---|---|---|
| ON1 tài liệu khớp chốt 23–24/10 · TV0 đường lệnh kéo một chiều | **đã đóng (lượt đối chiếu 17/12)** | ON1: hai commit 24/10 đã chép đủ, đối chiếu từng điều kiện trên main. TV0: PR #124 gộp 26/10, ADR-0015 ghi accepted |
| CI1 /ops/quality khai props đúng kiểu · CI3 layout và data-flow khai props | **đã đóng (lượt đối chiếu 17/12)** | PR #438 (13/11) và PR #543 (25/11) đã gộp; đo 17/12 trên cây không có `.next`: `npx tsc --noEmit` thoát 0, 0 lỗi |
| HT40 audit-all thôi soát cổng Kev | làm luôn, T1 | `scripts/audit-all.sh` còn một dòng soát cổng 8009 |
| ON20 tiêu đề chuẩn hoá của nhóm · ON21 agent đọc ngữ cảnh nhóm | **giữ, còn việc** (đề nghị «đóng» ban đầu sai) | ON19 mới giao phần lưu tiêu đề, mô tả; hồ sơ ON19 để lại cho ON20 màn sửa, nút «Gợi ý», quy ước tiêu đề. ON21 đứng sau ON20 |
| PL10b thu danh mục Grand Park | **giữ, ghi số đo**; Cổng Phạm vi xét đổi thành hàng bí danh | bài S03 30 ngày: 31 toà được nhắc từ 20 lần đều đã có trục; còn 11 mã toà (786 tin) chưa khớp toà nào, là việc bí danh, không còn là việc thu |
| DAZ1 thu thử S09 hai dự án · DAZ2 thu S09 hai nấc | **đã đóng trong PR**, làn thu mở lại nếu còn nấc chưa thu | bộ thu, bộ nạp S09 ở main; hàng đứng trên DAZ1 đã giao |
| DA10 toà S09 vào danh bạ | **giữ, ghi số đo; đề nghị đóng** | DA42 (đã ký) đã đưa toà S09 vào danh bạ; 833/938 toà mang bí danh S09, 0 nhóm toà trùng UPI; ba số quyết định là để chọn nấc thu S09, nay đã thu 221 dự án ở nhiều tỉnh. Hàng có hồ sơ Cổng Đáng còn mở (Mạnh chọn build 09/11) nên để giám sát đóng cùng hồ sơ |
| PX2 danh bạ mở 150 dự án | **giữ, ghi số đo**; gộp với DA39 hay không để Cổng Phạm vi | S08 nay 193 dự án, 167 đã nối, 26 chưa. DA39 nút ứng viên từ S08, S09: hai thẻ luật đã áp, mã chưa nối S08 26, S09 35, đã dưới ngưỡng ước; còn nút cho mã chưa khớp và năm cặp nút trùng |
| DA8 cha, loại cho nút dự án · DA38 dự án con S08 hậu tố · DA59 khu dựng theo cụm toà | **giữ, ghi số đo**; viết lại câu giao ở Cổng Phạm vi | DB máy thu còn 3 nút loại toà trong cây, 0 dự án có cha: chưa giao phần nào. Lời 10/12 «là cụm» làm câu giao của DA38 phải viết lại |
| HT43 probe bản cũ mốc cố định · PB11 probe E9 so mốc cố định | **đã gộp PB11 vào HT43 (lượt đối chiếu 17/12)** | probe của PB2 và ít nhất chín hồ sơ khác còn gọi merge-base động |
| ZC12 kho riêng giấy tờ người mua | giữ nguyên | lời Mạnh 18/11 thêm hàng này; không có căn cứ mới để dời |
| ZC14 bộ thu S01 không vòng mãi | chưa đối chiếu, hỏi làn thu | mã bộ thu thuộc làn thu; không có commit nào mang mã hàng |
| NH2 đánh dấu ảnh không tải được | **đã làm trong PR**: mục chờ trùng mã đổi thành NH5 | mã NH2 trùng một mục chờ của đợt 23/10 |

### 4.3 Mục chờ (201 mục)

**Đã làm trong PR:** đóng KH-KV3, NN10, HD12, OH2, DF7, RM2, GD11 (mỗi mục ghi căn cứ ở `ly_do`); viết lại điều kiện mở của
TV18, ON17, PL21, C2, C2b, OD3, OD4, OD6, OD7, PL31, UH4 theo mốc MSD; 17 mục «MS5 đạt» ghi lại thành «MS5a, MS5b và MS5c
đạt». Phần còn lại chưa làm.

- **8 mục đã bác còn nằm ở mục chờ vì kit:** Z0.3 cảnh báo điểm Kev trôi, C1.1 importer nhận meta Kev, C1.5 nạp danh mục cấp
  trục và căn, C3.2a khoá bền bỏ giá và loại, Z3.2 chỉnh Kev trên tập nhãn, CM.3 nối AI Gateway hai khoá, KEV1 gỡ Kev khỏi
  hook S03, PB1 lược đồ mẫu data-api. Thêm KH-KV3 đo phình dữ liệu sau Kev: điều kiện mở trỏ vào một hàng đã bác.
- **38 mục có điều kiện «MS3 đạt», và MS3 đã giao đủ.** Chia ba: kéo về MSD (PL21, OD3, OD4, OD6, OD7, PL31, C2, C2b); viết
  lại điều kiện thành «có người vận hành thứ hai» cho 12 mục thao tác Ops từ xa; bác các mục đã có đường khác (HD12 thu SĐT
  người đăng S06, NT6 enrich hết backlog P1).
- **17 mục có điều kiện «MS5 đạt»:** mốc MS5 đã tách thành MS5a, MS5b, MS5c, cần ghi lại theo mốc thật.
- **11 mục «không mở riêng» mà hàng đi cùng đã gộp.** Hồ sơ của hàng đi cùng ghi gánh OH2, DF7, RM2, GD11: đã đóng. Hồ sơ
  của VH2 ghi «ON17 và TV18: hàng riêng» (GS phán 03/12): hai mục này chưa hề được giao, điều kiện mở đã sửa thành «cắt
  thành hàng của MSD1». Lượt đối chiếu 17/12 đóng nốt CG4, CGP1, TV14, YC2 (hàng đi cùng đều đã ký và câu giao phủ đúng việc)
  và PL26 (nhãn «Chưa rõ loại hình» đã có trên màn; vế «dùng thước cả phường» bị bác ở Hỏi-2 của CG8).
- **Điều kiện đã xảy ra:** SH8 MCP server và DA27 API đọc danh bạ dự án chờ «data-api có bản chạy» (đã có); NN10 thước
  nghiệm thu S03 lên cổng chờ quyết PR #307 (PR đã đóng); HD14 tải lại ảnh tin S05 ghi lý do «S05 ngừng thu» (đã có quyết
  định thu lại bằng đường khác 20/11).
- **AH1 sao lưu tuần DB và UH6 trang sao lưu trên Ops:** sao lưu mã hoá đã thay AH1; UH6 nên đứng sau HT16.

## 5. Điều chưa kiểm

- Chưa mở từng hợp đồng của hàng `BT` (chưa có hồ sơ), nên số tiêu chí và hạng có thể đổi ở Cổng Phạm vi.
- Các đề nghị đóng ở 4.2 dựa trên chữ của lộ trình, trạng thái hàng liên quan và tệp trên `main`; chưa đối chiếu từng màn.
- Không đọc được sổ dãy đang chạy ngoài tên bảy phiên mở; dãy đã lưu trữ không soát.
- ZC21 bộ thu S17 mở rộng và DA58 thửa đất, căn thẩm định S17 giữ nguyên trên lộ trình: S17 chạy ở một phiên thu riêng,
  không phải một dự án ngoài kho.
