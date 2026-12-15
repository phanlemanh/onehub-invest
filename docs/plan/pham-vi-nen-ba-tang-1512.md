# Bản phạm vi — nền ba tầng, chặng 2 (15/12/2026)

**NHÁP — chưa qua Cổng Phạm vi, chưa cắt lượt.** Mạnh giao soạn 15/12 ở phiên «Refactor onehub-invest repo», nguyên văn «Soạn bản
phạm vi chặng 2, có sổ thực thể». Căn cứ: ADR-0020 và ROADMAP §3 mục 77 (sáu điều chốt 15/12). Việc: chưa có mã · tên ngắn «quy
hoạch nền dữ liệu».

**Bản này cắt theo kết quả đầu ra** (Mạnh nêu 15/12: bắt đầu từ kết quả, rồi gom hàng và đặt mốc). Mỗi mốc là một kết quả có người
nhận và một phép thử nhận hàng; hàng là bước đi tới kết quả đó. Sáu số của ADR-0020 vẫn là điều kiện khép chặng, nhưng là thước
kiểm bộ phận, không phải đơn vị quản lý.

Có năm mốc, mười bảy việc cắt được và sáu việc chờ điều kiện. Không việc nào đổi luật an toàn hay nâng nấc tự chủ.

Tiền tố `BT` (ba tầng) và mã mốc `MSN` (mốc nền) còn trống trên lộ trình lúc soạn; mã do phiên kế hoạch xác nhận ở lượt cắt. Dòng
`nguon` dưới đây chưa có băm: trang nguồn của đợt phải vào kho tri thức trước khi cắt lượt.

Việc vận hành không vào bản này, liệt ở mục «Ra khỏi kho».

<!-- <<<PHAM-VI-MA -->
```
dot: nen-ba-tang-1512
dang: chuoi
nguon: onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#CHUA-CO-BAM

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
- `BT15` — cắt đôi ba lệnh chạy hằng ngày còn lại (S02, S05, S03) — chờ BT8 chạy ổn
- `BT16` — dời khối thu sang kho riêng, giữ lịch sử; máy thu chạy từ bản của kho thu — chờ mốc khối thu đứng riêng khép và lời riêng của Mạnh
- `BT17` — các chỗ kiểm schemaVersion rải ở 62 tệp đọc từ bản máy kiểm, không còn danh sách phiên bản viết tay — chờ BT4
- `BT18` — test của cổng không còn nhập mã đường ống (187 chỗ ở 85 tệp), kiểm qua hợp đồng đọc có phiên bản — chờ BT14
- `BT19` — đóng năm tài nguyên API dữ liệu còn nằm trong cổng, bên ngoài chỉ còn một cửa — chờ đo ai còn gọi
- `BT20` — agent vận hành thử đúng một việc «nguồn ngừng thu»: đọc sổ lượt chạy, chẩn đoán, đề xuất bước xử ở nấc 1 — chờ BT6
```
<!-- PHAM-VI-MA>>> -->

## 1. Năm kết quả đầu ra

Kết quả ở đây là thứ **có người nhận, nhận ra được bằng một phép thử, và có số đo trước–sau**. Người nhận là người thì phép thử
nằm trên màn; người nhận là làn thu hay agent thì phép thử là một lệnh. Không thêm màn chỉ để có cái mà nhìn (luật 11).

| Mốc | Kết quả | Người nhận | Phép thử nhận hàng | Việc |
|---|---|---|---|---|
| MSN1 | **Khối thu đứng riêng**: làn thu đổi mã thu mà không kéo đường ống theo | làn thu | chép riêng thư mục khối thu ra chỗ khác: cài, test và thu thử một lượt đều xanh, snapshot qua bộ kiểm hợp đồng | BT3, BT4, BT12, BT13, BT13b |
| MSN2 | **Đêm qua chạy thế nào**: mọi lượt chạy nhìn thấy được, lượt hỏng chỉ ra bước hỏng | người vận hành, giám sát | mở trang Thu thập trên Ops, đọc lượt chạy 7 ngày của từng nguồn; số trên màn khớp sổ | BT5, BT6, BT6b |
| MSN3 | **S06 thu và chế biến chạy rời nhau** | người vận hành | chế biến lại một snapshot S06 cũ bằng một lệnh mà không thu lại; ra cùng số tin với đường cũ | BT7, BT8 |
| MSN4 | **Việc của agent ở trên một bảng** | Mạnh (ký nấc), người vận hành | một lệnh in bảng: mỗi việc agent dùng model nào, nấc nào, tiền 30 ngày, cách lùi; không lời gọi nào ngoài bảng | BT9, BT10 |
| MSN5 | **Quyền dùng của nguồn ở một chỗ** | Mạnh (giữ luật 5, luật 6), người vận hành | đổi quyền của một nguồn ở sổ nguồn thì cổng, API và đường cloud theo, không sửa mã; trang Nguồn hiện quyền | BT11, BT11b |

Ba việc không thuộc mốc nào:

- **BT1 bảng sáu số** là thước chung của cả đợt, mọi mốc dùng nó để đo.
- **BT2 sổ thực thể** tự nó là một kết quả một việc, người nhận là agent và người mới vào kho (xem §5).
- **BT14 ranh giới được máy giữ** là việc khép chặng. Hôm nay không ai đang chờ nó: 20 chỗ nhập mã chéo không chỗ nào nằm ở khối
  thu. Làm sau cùng.

## 2. Số đo của từng mốc

Hôm nay là số đo ngày 15/12 trên `main`, trừ dòng ghi «bản thử» là đo trên bản thử kiến trúc 11/12. Mỗi hàng đo lại ở bước đầu.

| Mốc | Số đo | Hôm nay | Đích |
|---|---|---|---|
| MSN1 | Hợp đồng thu có bản máy kiểm và test hai phía | chưa có | có |
| MSN1 | Tệp thu nằm ngoài khối thu | 6 | 0 |
| MSN1 | Bản chép chỉ có khối thu cài, test, thu thử được | chưa đo | được |
| MSN1 | Chỗ khối thu gọi hay nhập mã của khối khác | 4 (bản thử) | 0 |
| MSN1 | Chỗ bên ngoài gọi vào khối thu không qua điểm vào đã khai | 46 ở 31 tệp (bản thử) | 0 |
| MSN1 | Lượt thu vào `main` có kéo theo đường ống (số theo dõi, 30 ngày) | 19 trên 33 | theo dõi, không đặt đích |
| MSN2 | Lượt chạy tra được bằng truy vấn | 0% | 100% |
| MSN2 | Nguồn có lượt chạy 7 ngày trên Ops | 0 | mọi nguồn đang thu |
| MSN3 | Lệnh hằng ngày nối thu với chế biến trong một tệp | 4 | 3 (về 0 ở BT15) |
| MSN3 | Chế biến lại một snapshot S06 mà không thu lại | không được | được |
| MSN4 | Tệp chạy thật gọi model ngoài cửa agent | 4 | 0 |
| MSN4 | Loại việc agent có dòng trên bảng | 0 | mọi loại việc đang gọi model |
| MSN5 | Chỗ khai quyền dùng của nguồn | rải ở sổ từ vựng, lời luật và mã từng đường | 1 |

**Sáu số của ADR-0020 nằm ở đâu:** lượt chạy tra được ở MSN2; tệp gọi model ngoài cửa ở MSN4; tệp thu ngoài khối thu và hợp đồng
máy kiểm ở MSN1; lệnh nối thu với chế biến ở MSN3 rồi BT15; nhập mã trái bảng luật ở BT14. Chặng 2 khép khi cả sáu đạt, tức sau
BT14 và BT15.

**Vì sao sáu số chưa đủ để quản kết quả.** Chúng đo bộ phận. Ví dụ «tệp thu ngoài khối thu» về 0 mà khối thu vẫn chưa đứng riêng
được: trên bản thử, sau khi đã gom đủ sáu tệp, khối thu còn 4 chỗ gọi ra ngoài và bên ngoài còn 46 chỗ gọi thẳng vào. Phép thử
nhận hàng của MSN1 (chép riêng mà chạy được) mới bắt được chỗ đó, và sinh ra việc BT13b.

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

Giá phải trả: thêm hai việc (15 lên 17), và BT3, BT4 phục vụ cả MSN1 lẫn MSN3 nên gắn vào MSN1, mốc cần chúng trước.

## 4. Thứ tự và làn

```
làm sớm được (chỉ thêm tài liệu, lệnh chỉ đọc):   BT1   BT2
MSN1 khối thu đứng riêng:   BT3 → BT4 → BT13 → BT13b        BT12 (song song, trước BT13b)
MSN2 đêm qua chạy thế nào:  BT5 → BT6 → BT6b
MSN3 S06 chạy rời:          BT7 → BT8        (BT7 đứng trên BT5; BT8 đứng trên BT4)
MSN4 việc của agent:        BT9 → BT10
MSN5 quyền dùng của nguồn:  BT11 → BT11b
khép chặng:                 BT14             (đứng trên BT1, BT13)
```

MSN1 và MSN2 chạy song song được vì thuộc hai làn. MSN3 đứng trên cả hai. MSN4 và MSN5 độc lập với ba mốc đầu.

| Việc | Mốc | Hạng ước | Tiêu chí ước | Làn | Ghi chú |
|---|---|---|---|---|---|
| BT1 | — | T2 | 8 | sản phẩm | công cụ đếm đã có ở bản thử 11/12, chưa vào `main` |
| BT2 | — | T2 | 9 | sản phẩm | xem §5 |
| BT3 | MSN1 | T2 | 9 | thu | đi qua điều phối liên làn; ba việc chưa mở sắp tăng phiên bản hợp đồng (ZC7, ZC21, EN3) |
| BT4 | MSN1 | T2 | 9 | thu và sản phẩm | nửa bên thu ở làn thu, nửa bên nạp ở làn sản phẩm |
| BT12 | MSN1 | T2 | 8 | thu | điểm hợp đồng thứ hai giữa khối thu và đường ống |
| BT13 | MSN1 | T2 | 8 | thu | bản thử 11/12 đã dời 6 tệp, sửa 23 chỗ gọi, bộ kiểm đường ống giữ 1.460 ca xanh |
| BT13b | MSN1 | T2 | 9 | thu và sản phẩm | khối thu bỏ 4 chỗ gọi ra; 46 chỗ gọi vào nằm ở lệnh chạy và đường ống |
| BT5 | MSN2 | T2 | 8 | sản phẩm | có migration mới; đứng trên ZC29 (dòng JOB STEP có giờ) |
| BT6 | MSN2 | T2 | 8 | sản phẩm | |
| BT6b | MSN2 | T2 | 8 | sản phẩm | trang Thu thập đã có; thêm một vùng dữ liệu theo luật ReUI |
| BT7 | MSN3 | T2 | 9 | sản phẩm | hàng việc nằm trong DB đang có, không thêm hạ tầng (luật 11) |
| BT8 | MSN3 | T3 | 10 | thu và sản phẩm | đổi cách máy thu chạy; lịch chạy đổi ở bước triển khai riêng; cỡ ở trần, lượt cắt xét tách |
| BT9 | MSN4 | T2 | 9 | sản phẩm | nối MH1, PL31b (sổ cuộc gọi AI, chưa mở), CM.3 (nối Gateway, đang chờ) |
| BT10 | MSN4 | T3 | 10 | sản phẩm | chạm nấc tự chủ; đứng trên NB2 (ai lưu, nấc lúc lưu), NB2 chưa mở |
| BT11 | MSN5 | T3 | 9 | sản phẩm | chạm bề mặt của luật 5 và luật 6; nối TV19 |
| BT11b | MSN5 | T3 | 6 | sản phẩm | tách riêng vì đường cloud là lớp khó đảo thứ hai (luật cắt 3) |
| BT14 | — | T2 | 9 | sản phẩm | 20 chỗ: đường ống → lệnh 11, cổng → đường ống 3, agent → cổng 2, đường ống → cổng 2, đường ống → API 2 |

Hạng và số tiêu chí là ước lượng để cắt; lượt cắt quyết theo sáu luật.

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

| Mã | Việc | Nối sau mốc | Vì sao chưa cắt | Mở lại khi |
|---|---|---|---|---|
| BT15 | Cắt đôi ba lệnh hằng ngày còn lại | MSN3 | chưa có số đo của đường mới trên một nguồn; lệnh của S03 chạm gateway (luật 8) | BT8 chạy đủ 7 đêm không lùi |
| BT16 | Dời khối thu sang kho riêng | MSN1 | tạo kho và đổi lịch cần lời riêng | MSN1 khép, BT15 xong và có lời của Mạnh |
| BT17 | Gom chỗ kiểm phiên bản ở 62 tệp | MSN1 | chưa có bản máy kiểm để đọc | BT4 xong |
| BT18 | Test của cổng không nhập mã đường ống | khép chặng | chưa có hợp đồng đọc có phiên bản | BT14 xong |
| BT19 | Đóng năm tài nguyên API dữ liệu trong cổng | khép chặng | chưa đo ai còn gọi | có số lượt gọi 30 ngày của từng tài nguyên |
| BT20 | Agent vận hành thử một việc | MSN2 | chưa có sổ lượt chạy để đọc | BT6 xong |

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

- **Công của cả đợt chưa ước được,** và dự báo ngày của kho lệch nhiều (§10). Năm mốc không gắn ngày; lượt cắt đặt ngày sau khi
  đọc đồng hồ cỡ.
- **Thứ tự năm mốc là đề nghị.** MSN1 đứng đầu vì lý do Mạnh nêu khi chốt tách khối thu: phần thu đổi thường xuyên. Nếu làn thu
  chưa có sức, MSN2 đi trước vì thuộc làn sản phẩm.
- **Sức của làn thu chưa được hỏi.** MSN1 gần như trọn ở làn thu; làn thu còn khoảng 11 việc chưa giao (đếm theo tiền tố mã).
- **Vài số đo là của bản thử 11/12,** chưa đo trên `main`: 4 chỗ khối thu gọi ra, 46 chỗ gọi vào. BT1 ghi cách đếm thành lệnh
  để các hàng sau dùng chung một thước.
- **BT6b và TV18 kề nhau.** TV18 là lịch thu (nhịp, lần cuối, lần kế); BT6b là lịch sử lượt chạy. Lượt cắt quyết gộp hay không.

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

**Cỡ vòng đo trên kho:** vòng dưới 8 tiêu chí chạm trần lượt chấm 14%; vòng 8–10 là 27%; vòng 11–12 là 42%. Vì vậy mười bảy việc
ở trên giữ từ 6 đến 10 tiêu chí.

**Không có việc trùng.** Soát chữ trên 455 hàng và 192 mục chờ không thấy hàng nào cùng kết quả với một việc `BT`. Có chín việc
kề: TV18, TV7, ZC7, TT6 (lịch và tín hiệu thu), PL31b, CM.3 (sổ cuộc gọi và Gateway), NB2 (nấc lúc lưu), TV19, HT49 (sổ nguồn).

**Đề xuất cắt:**

1. **Năm mốc không gắn ngày, mỗi mốc một kết quả có người nhận** như §1; mười bảy việc thành hàng; sáu việc chờ thành mục chờ
   điều kiện như §6.
2. **BT1 và BT2 mở vòng được ngay** (ADR-0020: phần chỉ thêm tài liệu và rào chỉ đo làm sớm). Các việc còn lại không mở vòng
   trước khi chín việc của ba mốc lõi khép.
3. **MSN1 và MSN2 đi đầu, song song;** MSN3 sau cả hai; MSN4, MSN5 xếp theo sức; BT14 cuối.
4. **Hỏi sức làn thu trước khi gắn thứ tự** cho MSN1.
5. **BT3 đi trước ZC7, ZC21, EN3** hoặc cùng lúc: ba việc này sắp tăng phiên bản hợp đồng; bản máy kiểm chụp phiên bản đang
   chạy, luật «chỉ thêm» áp từ BT4.

**Việc dọn lộ trình mà lượt rà thấy** (ngoài đợt này, thuộc quyền giám sát): ghi ngày khép cho năm mốc đã giao đủ; xét hai đề
xuất dời mốc của GT5, GT6; xét lại 40 mục chờ có điều kiện «MS3 đạt»; 63 chỗ lệch công cụ báo; 174 việc chờ phiên nghiệm thu.
