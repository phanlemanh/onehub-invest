# Bản phạm vi — nền ba tầng và năm vòng tự động (15/12/2026)

**Đã cắt vào lộ trình 15/12** (PR #776); từng hàng qua Cổng Phạm vi của nó. Cập nhật 20/12: BT1, BT2, BT22 đã gộp; từ 17/12 hàng
cũ được gom vào sáu mốc (ROADMAP §3 mục 79), nên danh sách hàng của mốc lấy ở `lo-trinh.json`; số đo mới ở §9 của bản mục tiêu.

Mạnh giao soạn 15/12 ở phiên «Refactor onehub-invest repo», nguyên văn «Soạn bản phạm vi chặng 2, có sổ
thực thể»; cùng ngày nêu cách cắt «bắt đầu từ những deliverable/output từ đó gom các hàng và đặt các mốc», nêu bốn ý định tự
động hoá, và chốt khung «Lấy năm vòng». Căn cứ: ADR-0020, ROADMAP §3 mục 77 và mục 78, bản mục tiêu
`muc-tieu-tu-dong-hoa-1512.md`. Việc: chưa có mã · tên ngắn «quy hoạch nền dữ liệu».

**Bản này cắt theo kết quả đầu ra.** Mỗi mốc là một kết quả có người nhận và một phép thử nhận hàng; hàng là bước đi tới kết
quả đó. Sáu số của ADR-0020 vẫn là điều kiện khép chặng 2, nhưng là thước kiểm bộ phận, không phải đơn vị quản lý.

Có sáu mốc (năm vòng và một mốc nền), mười chín việc cắt được và chín việc chờ điều kiện. Không việc nào đổi luật an toàn hay
nâng nấc tự chủ. Không mốc nào gắn ngày.

Việc đã có trên lộ trình mà năm vòng cần (TT2, GT5, GT6, NB2, NB3, VH5, TV18 và các việc khác) **không dời mốc ở lượt cắt này**;
chúng được ghi tên ở ghi chú của mốc mới, việc dời là của phiên giám sát.

Việc vận hành không vào bản này, liệt ở mục «Ra khỏi kho».

<!-- <<<PHAM-VI-MA -->
```
dot: nen-ba-tang-1512
dang: chuoi
nguon: onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7

- `BT1` — bảng sáu số của nền: một lệnh đếm nhập mã chéo giữa các khối theo bảng luật của ADR-0020 (tách nhập mã thật khỏi chuỗi đường dẫn, đếm riêng test) và in sáu số của chặng 2, ở chế độ chỉ đo — xong khi: sáu số có mốc nền ghi trong kho, chạy lại ra cùng số, CI in số mà không đỏ
- `BT2` — sổ thực thể: một tệp máy đọc khai các thực thể lõi (nguồn, snapshot, tin, căn, toà, phân khu, dự án, khu vực, người, tổ chức, ảnh, phát biểu), mỗi thực thể có định nghĩa, khoá, bảng giữ, quan hệ, tên RESO, ADR căn cứ và thuật ngữ trong CONTEXT.md — xong khi: lệnh kiểm đỏ khi sổ nhắc bảng, cột, khoá không có trong DB dựng từ migration, hoặc thuật ngữ không có trong CONTEXT.md; một quan hệ cấy sai bị bắt có tên
- `BT3` — hợp đồng thu thành bản máy kiểm: khuôn manifest và bản ghi thô của từng nguồn đang thu, mọi schemaVersion còn hợp lệ, cùng một lệnh kiểm một snapshot — xong khi: snapshot thật gần nhất của mọi nguồn đang thu qua bộ kiểm; snapshot cấy lỗi bị từ chối kèm tên trường
- `BT4` — test hợp đồng ở hai phía và luật chỉ thêm: khối thu chỉ ghi thứ hợp lệ, bước nạp đọc được mọi phiên bản hợp lệ; một thay đổi sửa nghĩa trường cũ làm đỏ — xong khi: hai bộ test xanh trên CI trên snapshot mẫu của từng phiên bản; ca sửa nghĩa cũ và ca bỏ trường bắt buộc đều đỏ
- `BT12` — khối thu hỏi «nguồn này có được thu không» qua một hợp đồng đọc thay vì đọc thẳng bảng của đường ống — xong khi: khối thu chạy đúng khi DB đường ống vắng (dùng bản quyền thu gần nhất, có ghi tuổi); nguồn bị tạm dừng ngừng thu trong không quá một nhịp
- `BT13` — gom sáu tệp thu đang nằm trong đường ống về khối thu, sửa mọi chỗ gọi — xong khi: rào đếm 0 tệp thu ngoài khối thu; bộ kiểm đường ống giữ đúng số ca xanh của mốc nền; lệnh hằng ngày chạy thử được trên bản chép
- `BT13b` — khối thu tự đứng: cài, test và chạy thử một lượt thu trong bản chép chỉ có thư mục khối thu; bên ngoài gọi khối thu qua các điểm vào đã khai — xong khi: bản chép riêng cài và test xanh trên CI; lượt thu thử ghi snapshot qua được bộ kiểm của BT3; khối thu không còn gọi hay nhập mã của khối khác; mọi chỗ bên ngoài gọi khối thu đi qua danh sách điểm vào
- `BT5` — sổ lượt chạy cho S06: mỗi bước của mỗi lượt là một dòng trong DB máy thu (job, nguồn, bước, bắt đầu, kết thúc, mã thoát), nạp từ dòng JOB STEP sẵn có trong log, không thêm lệnh ghi vào job — xong khi: 100% dòng JOB STEP của S06 trong 7 ngày có trong sổ; câu «lượt nào hỏng ở bước nào» trả lời bằng một truy vấn; job không đổi một dòng
- `BT6` — sổ lượt chạy phủ mọi job đang chạy trên máy thu — xong khi: 100% lượt của mọi job trong 7 ngày tra được bằng truy vấn theo nguồn, bước, kết quả, thời lượng; job chưa in JOB STEP được liệt tên
- `BT6b` — người vận hành mở trang Thu thập trên Ops và thấy lượt chạy 7 ngày của từng nguồn S0x: giờ, thời lượng, kết quả; lượt hỏng chỉ ra bước hỏng — xong khi: số lượt trên màn khớp sổ lượt chạy; cấy một lượt hỏng ở bước nạp thì màn hiện đúng bước đó; có trạng thái trống, đang tải và lỗi
- `BT7` — hàng việc chạy bóng cho S06: luật xác định đọc sổ lượt chạy, thấy snapshot mới thì ghi «sẽ chạy bước chế biến nào» mà không chạy — xong khi: 7 ngày chạy bóng, quyết định của hàng việc khớp 100% thứ tự mà lệnh cũ đã chạy; ca lệch được ghi lý do
- `BT8` — cắt đôi lệnh chạy hằng ngày của S06: bước thu dừng ở «đã ghi snapshot», bước chế biến do hàng việc khởi; có một lệnh chế biến lại một snapshot và một lệnh lùi về lệnh cũ — xong khi: trên cùng snapshot, đường mới và đường cũ ra cùng số tin nạp và chuẩn hoá (đo trên bản chép); chế biến lại một snapshot cũ không gọi bước thu; lệnh lùi đã chạy thử; lệnh hằng ngày nối thu với chế biến giảm từ 4 xuống 3
- `BT9` — một cửa gọi model: bốn tệp chạy thật trong đường ống gọi model qua bộ chạy chung của agent (model theo cấu hình, trần tiền, ghi sổ lời gọi) — xong khi: rào đếm 0 tệp chạy thật gọi ngoài cửa; mỗi tệp chuyển có so kết quả trước và sau trên cùng mẫu; mỗi lời gọi có một dòng trong ai_calls
- `BT10` — bảng việc của agent: mỗi việc agent một dòng (đầu vào, đầu ra, model, nấc hiện tại, thước lên nấc, cách lùi), lời gọi qua cửa phải mang mã loại việc, và một lệnh in bảng kèm tiền 30 ngày của từng việc — xong khi: lời gọi thiếu mã hay mã ngoài bảng bị từ chối; tổng tiền trên bảng khớp sổ cuộc gọi; nấc chỉ đổi qua migration có ghi lời duyệt; không nấc nào được nâng trong hàng này
- `BT11` — quyền dùng của nguồn thành dữ liệu một chỗ: mỗi nguồn S0x mang quyền (lên cổng, ra API, chỉ hiệu chuẩn, chỉ nội bộ) trong sổ nguồn, trang Nguồn trên Ops hiện quyền đó; cổng và API đọc từ đó — xong khi: cấy một nguồn «chỉ hiệu chuẩn» vào sổ thì cổng và API không trả nó mà không sửa mã; trang Nguồn hiện đúng quyền của mọi nguồn; các bộ soát tên nguồn hiện có vẫn xanh
- `BT11b` — đường lên cloud đọc quyền dùng từ sổ nguồn thay vì danh sách trong mã — xong khi: cấy một nguồn «chỉ nội bộ» thì lượt chạy thử của đường cloud không mang dòng nào của nó; bộ soát đường cloud vẫn xanh
- `BT14` — nhập mã chéo trái bảng luật về 0 và rào chuyển từ chỉ đo sang chặn — xong khi: 20 chỗ hôm nay còn 0; cấy một chỗ nhập mã chéo thì CI đỏ kèm tên tệp
- `BT21` — chuẩn đầu ra của nguồn thành dữ liệu: một lệnh in cho từng nguồn đang thu bốn ô đạt hay không (đúng khuôn theo hợp đồng thu, tươi trong hạn, đủ so với vũ trụ đã khai, trong nhịp và trần đã duyệt), ngưỡng đọc từ sổ nguồn — xong khi: mỗi nguồn đang thu có đủ bốn ô trên dữ liệu máy thu; cấy một nguồn lệch từng chuẩn thì lệnh đỏ kèm tên chuẩn; đầu ra chỉ mang mã S0x
- `BT22` — thước vòng phút: một lệnh chỉ đọc in độ trễ từ lúc bài S03 vào máy tới lúc tin đã làm giàu có trên API, chia bốn chặng (thu và nạp, thành tin, model đọc, lên cloud), p50 và p90 theo ngày — xong khi: lệnh in đủ bốn chặng cho 7 ngày trên dữ liệu máy thu; tổng bốn chặng khớp độ trễ đầu cuối của cùng tập tin; tin chưa qua bước model đọc được đếm riêng, không rơi khỏi mẫu; đầu ra chỉ mang mã S0x
- `HT73` — DB máy thu tự lên sau khi Mac mini khởi động lại đột ngột và có người đăng nhập, không cần ai bật tay (thêm 21/12, giám sát mở sau sự cố 17/12)
- `BT15` — cắt đôi ba lệnh chạy hằng ngày còn lại (S02, S05, S03) — chờ BT8 chạy ổn
- `BT16` — dời khối thu sang kho riêng, giữ lịch sử; máy thu chạy từ bản của kho thu — chờ mốc khối thu đứng riêng khép và lời riêng của Mạnh
- `BT17` — các chỗ kiểm schemaVersion rải ở 62 tệp đọc từ bản máy kiểm, không còn danh sách phiên bản viết tay — chờ BT4
- `BT18` — test của cổng không còn nhập mã đường ống (187 chỗ ở 85 tệp), kiểm qua hợp đồng đọc có phiên bản — chờ BT14
- `BT19` — đóng năm tài nguyên API dữ liệu còn nằm trong cổng, bên ngoài chỉ còn một cửa — chờ đo ai còn gọi
- `BT20` — agent vận hành thử đúng một việc «nguồn ngừng thu»: đọc sổ lượt chạy, chẩn đoán, đề xuất bước xử ở nấc 1 — chờ BT6
- `BT23` — lượt đêm rút tin trùng và tin hết hạn khỏi màn và API theo luật xác định, không xoá khỏi kho — chờ số đo sau GT5, GT6 và lời của Mạnh về luật rút
- `BT24` — báo cáo sáng của lượt đêm: mỗi bước ghi bao nhiêu tin mới, gộp, đổi, rút — chờ BT6b giao và còn phải đọc log mới biết đêm qua đổi gì
- `BT25` — bước phân xử khi hai lần đọc độc lập lệch nhau: một model trọng tài quyết kèm lý do và trích dẫn, ca không chắc lên thẻ người — chờ lời của Mạnh về model trọng tài (luật 6)
- `BT26` — căn S01 đã có giá không mất giá khi lượt thu mới không trả giá — chờ lượt thu theo tệp ID kế tiếp (giám sát thêm 21/12)
```
<!-- PHAM-VI-MA>>> -->

## 1. Sáu mốc

Kết quả ở đây là thứ **có người nhận, nhận ra được bằng một phép thử, và có số đo trước–sau**. Người nhận là người thì phép thử
nằm trên màn; người nhận là làn thu hay agent thì phép thử là một lệnh. Không thêm màn chỉ để có cái mà nhìn (luật 11).

| Mốc | Kết quả | Người nhận | Phép thử nhận hàng ở lượt cắt này | Việc cắt | Việc chờ |
|---|---|---|---|---|---|
| MSD1 vòng thu | Mỗi nguồn có lịch và chuẩn đầu ra; lệch thì có người biết | làn thu, đường ống | chép riêng thư mục khối thu ra chỗ khác: cài, test và thu thử một lượt đều xanh; lệnh chuẩn đầu ra in bốn ô cho từng nguồn | BT3, BT4, BT12, BT13, BT13b, BT21 | BT16, BT17 |
| MSD2 vòng phút | Một bài S03 thành tin đã làm giàu trên API trong 10 phút | người dùng API và Invest | lệnh thước in độ trễ theo bốn chặng; chế biến lại một snapshot S06 cũ bằng một lệnh mà không thu lại | BT22, BT7, BT8 | BT15 |
| MSD3 vòng đêm | Mỗi sáng kho đã gộp, nhóm, rút; lượt đêm nhìn thấy được | người vận hành, người dùng API | mọi lượt chạy 7 ngày tra được bằng một truy vấn, lượt hỏng chỉ ra bước hỏng | BT5, BT6 | BT23, BT24 |
| MSD4 vòng học | Nhãn tự sinh, máy phân xử, người soát mẫu, từng ô lên nấc | Mạnh (ký nấc), người gắn nhãn | một lệnh in bảng: mỗi việc agent dùng model nào, nấc nào, tiền 30 ngày, cách lùi; không lời gọi nào ngoài bảng | BT9, BT10 | BT25 |
| MSD5 vòng canh | Hỏng thì có người biết, máy đề xuất bước xử | người vận hành, giám sát | mở trang Thu thập trên Ops, đọc lượt chạy 7 ngày của từng nguồn; số trên màn khớp sổ | BT6b | BT20 |
| MSD6 quyền dùng của nguồn một chỗ | Đổi quyền một nguồn ở sổ thì cổng, API và cloud theo | Mạnh (giữ luật 5, luật 6), người vận hành | cấy một nguồn «chỉ hiệu chuẩn» thì ba đường không trả nó, không sửa mã; trang Nguồn hiện quyền | BT11, BT11b | — |

Ba việc không thuộc mốc nào:

- **BT1 bảng sáu số** là thước chung của chặng 2.
- **BT2 sổ thực thể** tự nó là một kết quả một việc, người nhận là agent và người mới vào kho (xem §5).
- **BT14 ranh giới được máy giữ** là việc khép chặng 2. Hôm nay không ai đang chờ nó: 20 chỗ nhập mã chéo không chỗ nào nằm ở
  khối thu. Làm sau cùng. Hai việc chờ đi theo nó: BT18, BT19.

Mỗi vòng còn các pha sau, do việc đã có trên lộ trình và việc chờ điều kiện gánh; bản mục tiêu ghi đủ.

## 2. Số đo của từng mốc

Hôm nay là số đo ngày 15/12 trên `main`, trừ dòng ghi «bản thử» là đo trên bản thử kiến trúc 11/12. Mỗi hàng đo lại ở bước đầu.

| Mốc | Số đo | Hôm nay | Đích |
|---|---|---|---|
| MSD1 | Hợp đồng thu có bản máy kiểm và test hai phía | chưa có | có |
| MSD1 | Tệp thu nằm ngoài khối thu | 6 | 0 |
| MSD1 | Bản chép chỉ có khối thu cài, test, thu thử được | chưa đo | được |
| MSD1 | Chỗ khối thu gọi hay nhập mã của khối khác | 4 (bản thử) | 0 |
| MSD1 | Chỗ bên ngoài gọi vào khối thu không qua điểm vào đã khai | 46 ở 31 tệp (bản thử) | 0 |
| MSD1 | Lượt thu vào `main` có kéo theo đường ống (số theo dõi, 30 ngày) | 19 trên 33 | theo dõi, không đặt đích |
| MSD3 | Lượt chạy tra được bằng truy vấn | 0% | 100% |
| MSD5 | Nguồn có lượt chạy 7 ngày trên Ops | 0 | mọi nguồn đang thu |
| MSD1 | Nguồn đang thu có đủ bốn ô chuẩn đầu ra | 0 | mọi nguồn đang thu |
| MSD2 | Độ trễ «bài S03 vào máy → tin đã làm giàu trên API» đo được theo bốn chặng | chưa đo được | đo được (đích của vòng: p50 ≤ 10′, p90 ≤ 30′) |
| MSD2 | Lệnh hằng ngày nối thu với chế biến trong một tệp | 4 | 3 (về 0 ở BT15) |
| MSD2 | Chế biến lại một snapshot S06 mà không thu lại | không được | được |
| MSD4 | Tệp chạy thật gọi model ngoài cửa agent | 4 | 0 |
| MSD4 | Loại việc agent có dòng trên bảng | 0 | mọi loại việc đang gọi model |
| MSD6 | Chỗ khai quyền dùng của nguồn | rải ở sổ từ vựng, lời luật và mã từng đường | 1 |

**Sáu số của ADR-0020 nằm ở đâu:** lượt chạy tra được ở MSD3; tệp gọi model ngoài cửa ở MSD4; tệp thu ngoài khối thu và hợp đồng
máy kiểm ở MSD1; lệnh nối thu với chế biến ở MSD2 rồi BT15; nhập mã trái bảng luật ở BT14. Chặng 2 khép khi cả sáu đạt, tức sau
BT14 và BT15.

**Vì sao sáu số chưa đủ để quản kết quả.** Chúng đo bộ phận. Ví dụ «tệp thu ngoài khối thu» về 0 mà khối thu vẫn chưa đứng riêng
được: trên bản thử, sau khi đã gom đủ sáu tệp, khối thu còn 4 chỗ gọi ra ngoài và bên ngoài còn 46 chỗ gọi thẳng vào. Phép thử
nhận hàng của MSD1 (chép riêng mà chạy được) mới bắt được chỗ đó, và sinh ra việc BT13b.

## 3. Cắt theo kết quả làm đổi gì so với bản trước

| Đổi | Vì sao |
|---|---|
| Thêm BT13b «khối thu tự đứng» | bản trước dừng ở «gom tệp»; không việc nào chứng minh khối thu chạy được một mình |
| Thêm BT6b «lượt chạy trên Ops» | bản trước dừng ở sổ trong DB; người vận hành không có gì để nhìn. Kề TV18 (lịch thu trên Ops, đang chờ); lượt cắt quyết gộp hay giữ hai việc |
| BT12 chuyển từ nhóm sổ nguồn sang mốc khối thu | nó phục vụ việc khối thu chạy khi đường ống vắng, không phục vụ quyền dùng |
| BT14 xuống cuối, không thuộc mốc nào | không ai đang chờ nó; nó chỉ khép chặng |
| BT8 thêm lệnh «chế biến lại một snapshot» | đó là thứ người vận hành nhận được; «giảm 4 xuống 3» chỉ là số đếm |
| BT10 thêm lệnh in bảng kèm tiền 30 ngày; BT11 thêm cột quyền trên trang Nguồn | để người nhận nhìn thấy kết quả mà không đọc DB |
| Bỏ mốc «S06 chạy qua đường mới» sáu việc của bản trước | nó trộn hai kết quả của hai người nhận (làn thu và người vận hành) |

| Năm mốc nền thành pha đầu của năm vòng; thêm BT21, BT22 | Mạnh chốt khung năm vòng 15/12; mỗi vòng cần một thước để nhận hàng |

Giá phải trả: thêm bốn việc (15 lên 19), và BT3, BT4 phục vụ cả MSD1 lẫn MSD2 nên gắn vào MSD1, mốc cần chúng trước.

## 4. Thứ tự và làn

```
làm sớm được (chỉ đọc, chỉ thêm tài liệu):   BT1   BT2   BT22
MSD1 vòng thu:    BT3 → BT4 → BT13 → BT13b      BT12 (song song, trước BT13b)      BT21 (đứng trên BT3)
MSD3 vòng đêm:    BT5 → BT6
MSD5 vòng canh:   BT6b (đứng trên BT6)
MSD2 vòng phút:   BT22        BT7 → BT8        (BT7 đứng trên BT5; BT8 đứng trên BT4)
MSD4 vòng học:    BT9 → BT10
MSD6 quyền nguồn: BT11 → BT11b
khép chặng 2:     BT14        (đứng trên BT1, BT13)
```

MSD1 và MSD3 chạy song song được vì thuộc hai làn. Phần cắt ở MSD2 đứng trên cả hai. MSD4 và MSD6 độc lập với ba mốc đầu.

| Việc | Mốc | Hạng ước | Tiêu chí ước | Làn | Ghi chú |
|---|---|---|---|---|---|
| BT1 | — | T2 | 8 | sản phẩm | công cụ đếm đã có ở bản thử 11/12, chưa vào `main` |
| BT2 | — | T2 | 9 | sản phẩm | xem §5 |
| BT3 | MSD1 | T2 | 9 | thu | đi qua điều phối liên làn; ba việc chưa mở sắp tăng phiên bản hợp đồng (ZC7, ZC21, EN3) |
| BT4 | MSD1 | T2 | 9 | thu và sản phẩm | nửa bên thu ở làn thu, nửa bên nạp ở làn sản phẩm |
| BT12 | MSD1 | T2 | 8 | thu | điểm hợp đồng thứ hai giữa khối thu và đường ống |
| BT13 | MSD1 | T2 | 8 | thu | bản thử 11/12 đã dời 6 tệp, sửa 23 chỗ gọi, bộ kiểm đường ống giữ 1.460 ca xanh |
| BT13b | MSD1 | T2 | 9 | thu và sản phẩm | khối thu bỏ 4 chỗ gọi ra; 46 chỗ gọi vào nằm ở lệnh chạy và đường ống |
| BT21 | MSD1 | T2 | 9 | sản phẩm | sổ nguồn đã có nhịp thu và vũ trụ; lệnh kiểm độ tươi đã có; nối HT49, TV18 |
| BT22 | MSD2 | T2 | 8 | sản phẩm | chỉ đọc; nối thước TT1 (đã giao), thước ấy không tính bước model đọc |
| BT7 | MSD2 | T2 | 9 | sản phẩm | hàng việc nằm trong DB đang có, không thêm hạ tầng (luật 11) |
| BT8 | MSD2 | T3 | 10 | thu và sản phẩm | đổi cách máy thu chạy; lịch chạy đổi ở bước triển khai riêng; cỡ ở trần |
| BT5 | MSD3 | T2 | 8 | sản phẩm | có migration mới; đứng trên ZC29 (dòng JOB STEP có giờ) |
| BT6 | MSD3 | T2 | 8 | sản phẩm | |
| BT9 | MSD4 | T2 | 9 | sản phẩm | nối MH1, PL31b (sổ cuộc gọi AI, chưa mở), CM.3 (nối Gateway, đang chờ) |
| BT10 | MSD4 | T3 | 10 | sản phẩm | chạm nấc tự chủ; đứng trên NB2 (ai lưu, nấc lúc lưu), NB2 chưa mở |
| BT6b | MSD5 | T2 | 8 | sản phẩm | trang Thu thập đã có; thêm một vùng dữ liệu theo luật ReUI; kề TV18 |
| BT11 | MSD6 | T3 | 9 | sản phẩm | chạm bề mặt của luật 5 và luật 6; nối TV19 |
| BT11b | MSD6 | T3 | 6 | sản phẩm | tách riêng vì đường cloud là lớp khó đảo thứ hai (luật cắt 3) |
| BT14 | — | T2 | 9 | sản phẩm | 20 chỗ: đường ống → lệnh 11, cổng → đường ống 3, agent → cổng 2, đường ống → cổng 2, đường ống → API 2 |

Hạng và số tiêu chí là ước lượng để cắt; vòng của từng hàng chốt lại ở Cổng Phạm vi của nó.

## 5. Sổ thực thể (BT2)

**Vì sao.** Kho đã có sổ từ vựng một nguồn (38 trục giá trị, máy sinh hằng cho bốn khối, kiểm tới DB) và ánh xạ trường sang RESO.
Thứ còn thiếu là **thực thể và quan hệ**: hôm nay chúng nằm trong ADR-0013, ADR-0016 và tài liệu mô hình danh bạ, viết cho người
đọc. Agent phải đọc văn xuôi, và không gì báo khi mã lệch khỏi mô hình.

**Cái gì.** Một tệp máy đọc, mỏng. Mỗi thực thể một mục:

| Trường của mục | Ví dụ cho «toà» |
|---|---|
| tên và thuật ngữ trong CONTEXT.md | Toà |
| định nghĩa một câu | một khối nhà có địa chỉ, thuộc một phân khu hoặc một dự án |
| khoá | UPI không SubId |
| bảng giữ | `buildings` |
| quan hệ | thuộc phân khu hoặc dự án; có nhiều căn; có nhiều tin gắn vào |
| tên RESO | Building (DD 2.1) |
| ADR căn cứ | ADR-0013, ADR-0016 |

**Thực thể dự kiến** (chốt ở S1 của hàng): nguồn, snapshot, tin, căn, toà, phân khu, dự án, khu vực, người, tổ chức, ảnh, phát biểu.

**Giới hạn có chủ ý** (luật 11):

- Không sinh kiểu, không sinh migration từ sổ. Sổ chỉ được **kiểm** với DB dựng từ migration và với CONTEXT.md.
- Không dời sổ từ vựng hay ánh xạ RESO đang có; sổ thực thể trỏ tới chúng.
- Không thêm thực thể của lĩnh vực khác.

## 6. Việc chờ điều kiện

| Mã | Việc | Thuộc | Vì sao chưa cắt | Mở lại khi |
|---|---|---|---|---|
| BT15 | Cắt đôi ba lệnh hằng ngày còn lại | MSD2 | chưa có số đo của đường mới trên một nguồn; lệnh của S03 chạm gateway (luật 8) | BT8 chạy đủ 7 đêm không lùi |
| BT16 | Dời khối thu sang kho riêng | MSD1 | tạo kho và đổi lịch cần lời riêng | BT13b giao, BT15 xong và có lời của Mạnh |
| BT17 | Gom chỗ kiểm phiên bản ở 62 tệp | MSD1 | chưa có bản máy kiểm để đọc | BT4 giao |
| BT18 | Test của cổng không nhập mã đường ống | khép chặng 2 | chưa có hợp đồng đọc có phiên bản | BT14 giao |
| BT19 | Đóng năm tài nguyên API dữ liệu trong cổng | khép chặng 2 | chưa đo ai còn gọi | có số lượt gọi 30 ngày của từng tài nguyên |
| BT20 | Agent vận hành thử một việc | MSD5 | chưa có sổ lượt chạy để đọc | BT6 giao |
| BT23 | Lượt đêm rút tin trùng và tin hết hạn | MSD3 | cổng đã ẩn tin theo số ngày kể từ lần thấy cuối; chưa đo còn bao nhiêu tin đáng rút mà vẫn hiện; luật rút là phán xét sản phẩm | GT5, GT6 giao, có số đo, và Mạnh cho lời về luật rút |
| BT24 | Báo cáo sáng của lượt đêm | MSD3 | chưa biết sổ lượt chạy và màn lượt chạy đã đủ chưa | BT6b giao mà người vận hành còn phải đọc log |
| BT25 | Bước phân xử khi hai lần đọc lệch | MSD4 | model trọng tài nằm ngoài ba model được nhận chữ bài (luật 6) | Mạnh cho lời về model trọng tài |

## 7. Không làm

- Tách hai cổng Invest và Ops thành hai ứng dụng (ADR-0020, «Lối đã bỏ»).
- Một gói hợp đồng chung cho mọi khối.
- Hàng đợi hay bộ điều phối chạy ngoài cơ sở dữ liệu đang có.
- Sinh mã từ sổ thực thể.
- Nâng nấc tự chủ của bất kỳ loại việc nào.
- Màn mới cho kết quả mà người nhận là làn thu hay agent.

## 8. Ra khỏi kho

Việc của người, không thành hàng. Mỗi việc cần lời riêng của Mạnh lúc làm.

| Việc | Gắn với | Ai làm |
|---|---|---|
| Đổi lịch chạy trên máy thu cho đường mới của S06 | BT8 | làn thu, theo lời giao triển khai riêng |
| Sửa bảng phân làn trong `AGENTS.md` theo điểm cắt «sau snapshot, trước nạp» | BT8, BT13 | điều phối liên làn soạn, Mạnh duyệt |
| Áp cột quyền dùng lên cơ sở dữ liệu cloud, nếu BT11 cần | BT11 | theo hồ sơ áp, cần lời riêng về cloud |
| Tạo kho thu mới và chọn chế độ của nó | BT16 | Mạnh |
| Đưa trang nguồn của đợt vào kho tri thức và điền băm vào dòng `nguon` | lượt cắt | phiên cắt lượt |

## 9. Điều chưa rõ

- **Công của cả đợt chưa ước được,** và dự báo ngày của kho lệch nhiều (§10). Sáu mốc không gắn ngày.
- **Thứ tự các mốc là đề nghị.** MSD1 đứng đầu vì lý do Mạnh nêu khi chốt tách khối thu: phần thu đổi thường xuyên. Nếu làn thu
  chưa có sức, MSD3 đi trước vì thuộc làn sản phẩm.
- **Sức của làn thu chưa được hỏi.** MSD1 gần như trọn ở làn thu; làn thu còn khoảng 11 việc chưa giao (đếm theo tiền tố mã).
- **Vài số đo là của bản thử 11/12,** chưa đo trên `main`: 4 chỗ khối thu gọi ra, 46 chỗ gọi vào.
- **Số hôm nay của vòng phút chưa đo lại.** Số gần nhất là 26/11 và 05/12; BT22 là việc đo.
- **BT6b và TV18 kề nhau.** TV18 là lịch thu (nhịp, lần cuối, lần kế); BT6b là lịch sử lượt chạy. Vòng của BT6b quyết gộp hay không.

## 10. Rà lộ trình 15/12

Rà bằng công cụ lộ trình của kho trên `main` tại `100a8ab62`.

**Lộ trình hôm nay:**

| Điều đo | Số |
|---|---|
| Việc trên lộ trình | 455: đã giao 306, đang dở 4, chưa bắt đầu 145 |
| Đã giao nhưng chờ phiên nghiệm thu | 174 (73 cắt từ tháng 10); đã nghiệm thu giá trị: 1 |
| Mốc có ngày | 9: sáu mốc đã giao đủ việc (năm chưa ghi ngày khép); ba mốc còn việc |
| Việc còn lại của ba mốc lõi | 9: MS4 còn 2 (GT5, GT6), MS5b còn 3 (DS2, DN4, DA7), MSB còn 4 (NG2, NG3, NG5, NG7) |
| Việc còn lại của tám mốc «phần sau» | 42, không mốc nào có ngày |
| Việc chưa giao không thuộc mốc nào | 98 (78 việc nền; 36 từ đợt nạp bù 29/11) |
| Việc chưa giao chạy được ngay | 125 trên 149 |
| Việc chờ điều kiện | 192 (89 cắt từ tháng 10); 40 việc có điều kiện nhắc «MS3 đạt», và MS3 đã giao đủ |
| Chỗ lệch giữa kế hoạch và hồ sơ mà công cụ báo | 63 |
| Giờ máy ước cho 51 việc còn trong mốc | 126 đến 678 |

**Độ tin của dự báo.** Trong tám mốc đã khép, sáu mốc trễ 3 đến 17 ngày so với dự báo lúc đóng băng, hai mốc sớm 15 và 17 ngày. Giờ máy đo thường vượt cận trên của ước
(ví dụ CG16 ước 1,5–7,7 đo 84,5; PL20 ước 0,5–3,8 đo 136,6). Giờ chờ ước 5 đến 16, đo 0 đến 482 (sáu trên tám mốc đo từ 32 trở lên). Sáu
trên tám mốc có 1 đến 5 việc thêm sau khi đóng băng. Nhịp theo hạng mà công cụ đọc ra có trung vị 0 ngày nên không cho ngày: bản
này không đặt ngày cho hàng nào.

**Cỡ vòng đo trên kho:** vòng dưới 8 tiêu chí chạm trần lượt chấm 14%; vòng 8–10 là 27%; vòng 11–12 là 42%. Vì vậy mười chín việc
ở trên giữ từ 6 đến 10 tiêu chí.

**Không có việc trùng.** Soát chữ trên 455 hàng và 192 mục chờ không thấy hàng nào cùng kết quả với một việc `BT`. Có chín việc
kề: TV18, TV7, ZC7, TT6 (lịch và tín hiệu thu), PL31b, CM.3 (sổ cuộc gọi và Gateway), NB2 (nấc lúc lưu), TV19, HT49 (sổ nguồn).

**Việc dọn lộ trình mà lượt rà thấy** (ngoài đợt này, thuộc quyền giám sát): ghi ngày khép cho năm mốc đã giao đủ; xét hai đề
xuất dời mốc của GT5, GT6; xét lại 40 mục chờ có điều kiện «MS3 đạt»; 63 chỗ lệch công cụ báo; 174 việc chờ phiên nghiệm thu.
