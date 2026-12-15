# Bản phạm vi — nền ba tầng, chặng 2 (15/12/2026)

**NHÁP — chưa qua Cổng Phạm vi, chưa cắt lượt.** Mạnh giao soạn 15/12 ở phiên «Refactor onehub-invest repo», nguyên văn «Soạn bản
phạm vi chặng 2, có sổ thực thể». Căn cứ: ADR-0020 và ROADMAP §3 mục 77 (sáu điều chốt 15/12). Việc: chưa có mã · tên ngắn «quy
hoạch nền dữ liệu».

Bản này biến chặng 2 của ADR-0020 thành mười lăm việc cắt được và sáu việc chờ điều kiện. Không việc nào đổi ô trên màn của nhà
đầu tư: tất cả là hàng nền, đo bằng sáu số của ADR-0020 cộng một số cho sổ thực thể. Không việc nào đổi luật an toàn hay nâng nấc
tự chủ.

Tiền tố `BT` (ba tầng) còn trống trên lộ trình lúc soạn; mã do phiên kế hoạch xác nhận ở lượt cắt. Dòng `nguon` dưới đây chưa có
băm: trang nguồn của đợt phải vào kho tri thức trước khi cắt lượt, lúc đó mới điền băm.

Việc vận hành không vào bản này, liệt ở mục «Ra khỏi kho».

<!-- <<<PHAM-VI-MA -->
```
dot: nen-ba-tang-1512
dang: chuoi
nguon: onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#CHUA-CO-BAM

- `BT1` — rào ranh giới ở chế độ chỉ đo: một lệnh đếm nhập mã chéo giữa các khối theo bảng luật của ADR-0020 (tách nhập mã thật khỏi chuỗi đường dẫn, đếm riêng test), và in sáu số của chặng 2 — xong khi: sáu số có mốc nền ghi trong kho, chạy lại ra cùng số, CI in số mà không đỏ
- `BT2` — sổ thực thể: một tệp máy đọc khai các thực thể lõi (nguồn, snapshot, tin, căn, toà, phân khu, dự án, khu vực, người, tổ chức, ảnh, phát biểu), mỗi thực thể có định nghĩa, khoá, bảng giữ, quan hệ, tên RESO, ADR căn cứ và thuật ngữ trong CONTEXT.md — xong khi: lệnh kiểm đỏ khi sổ nhắc bảng, cột, khoá không có trong DB dựng từ migration, hoặc thuật ngữ không có trong CONTEXT.md; một quan hệ cấy sai bị bắt có tên
- `BT3` — hợp đồng thu thành bản máy kiểm: khuôn manifest và bản ghi thô của từng nguồn đang thu, mọi schemaVersion còn hợp lệ, cùng một lệnh kiểm một snapshot — xong khi: snapshot thật gần nhất của mọi nguồn đang thu qua bộ kiểm; snapshot cấy lỗi bị từ chối kèm tên trường
- `BT4` — test hợp đồng ở hai phía và luật chỉ thêm: khối thu chỉ ghi thứ hợp lệ, bước nạp đọc được mọi phiên bản hợp lệ; một thay đổi sửa nghĩa trường cũ làm đỏ — xong khi: hai bộ test xanh trên CI trên snapshot mẫu của từng phiên bản; ca sửa nghĩa cũ và ca bỏ trường bắt buộc đều đỏ
- `BT5` — sổ lượt chạy cho S06: mỗi bước của mỗi lượt là một dòng trong DB máy thu (job, nguồn, bước, bắt đầu, kết thúc, mã thoát), nạp từ dòng JOB STEP sẵn có trong log, không thêm lệnh ghi vào job — xong khi: 100% dòng JOB STEP của S06 trong 7 ngày có trong sổ; câu «lượt nào hỏng ở bước nào» trả lời bằng một truy vấn; job không đổi một dòng
- `BT6` — sổ lượt chạy phủ mọi job đang chạy trên máy thu — xong khi: 100% lượt của mọi job trong 7 ngày tra được bằng truy vấn theo nguồn, bước, kết quả, thời lượng; job chưa in JOB STEP được liệt tên
- `BT7` — hàng việc chạy bóng cho S06: luật xác định đọc sổ lượt chạy, thấy snapshot mới thì ghi «sẽ chạy bước chế biến nào» mà không chạy — xong khi: 7 ngày chạy bóng, quyết định của hàng việc khớp 100% thứ tự mà lệnh cũ đã chạy; ca lệch được ghi lý do
- `BT8` — cắt đôi lệnh chạy hằng ngày của S06: bước thu dừng ở «đã ghi snapshot», bước chế biến do hàng việc khởi; có một lệnh lùi về lệnh cũ — xong khi: trên cùng snapshot, đường mới và đường cũ ra cùng số tin nạp và chuẩn hoá (đo trên bản chép); lệnh lùi đã chạy thử; lệnh hằng ngày nối thu với chế biến giảm từ 4 xuống 3
- `BT9` — một cửa gọi model: bốn tệp chạy thật trong đường ống gọi model qua bộ chạy chung của agent (model theo cấu hình, trần tiền, ghi sổ lời gọi) — xong khi: rào đếm 0 tệp chạy thật gọi ngoài cửa; mỗi tệp chuyển có so kết quả trước và sau trên cùng mẫu; mỗi lời gọi có một dòng trong ai_calls
- `BT10` — sổ loại việc: mỗi việc agent một dòng (đầu vào, đầu ra, nấc hiện tại, thước lên nấc, cách lùi), lời gọi qua cửa phải mang mã loại việc — xong khi: lời gọi thiếu mã hay mã ngoài sổ bị từ chối; nấc trong sổ chỉ đổi qua migration có ghi lời duyệt; không nấc nào được nâng trong hàng này
- `BT11` — quyền dùng của nguồn thành dữ liệu một chỗ: mỗi nguồn S0x mang quyền (lên cổng, ra API, chỉ hiệu chuẩn, chỉ nội bộ) trong sổ nguồn; cổng và API đọc từ đó — xong khi: cấy một nguồn «chỉ hiệu chuẩn» vào sổ thì cổng và API không trả nó mà không sửa mã; các bộ soát tên nguồn hiện có vẫn xanh
- `BT11b` — đường lên cloud đọc quyền dùng từ sổ nguồn thay vì danh sách trong mã — xong khi: cấy một nguồn «chỉ nội bộ» thì lượt chạy thử của đường cloud không mang dòng nào của nó; bộ soát đường cloud vẫn xanh
- `BT12` — khối thu hỏi «nguồn này có được thu không» qua một hợp đồng đọc thay vì đọc thẳng bảng của đường ống — xong khi: khối thu chạy đúng khi DB đường ống vắng (dùng bản quyền thu gần nhất, có ghi tuổi); nguồn bị tạm dừng ngừng thu trong không quá một nhịp
- `BT13` — gom sáu tệp thu đang nằm trong đường ống về khối thu, sửa mọi chỗ gọi — xong khi: rào đếm 0 tệp thu ngoài khối thu; bộ kiểm đường ống giữ đúng số ca xanh của mốc nền; lệnh hằng ngày chạy thử được trên bản chép
- `BT14` — nhập mã chéo trái bảng luật về 0 và rào chuyển từ chỉ đo sang chặn — xong khi: 20 chỗ hôm nay còn 0; cấy một chỗ nhập mã chéo thì CI đỏ kèm tên tệp
- `BT15` — cắt đôi ba lệnh chạy hằng ngày còn lại (S02, S05, S03) — chờ BT8 chạy ổn
- `BT16` — dời khối thu sang kho riêng, giữ lịch sử; máy thu chạy từ bản của kho thu — chờ bốn việc chuẩn hoá xong và lời riêng của Mạnh
- `BT17` — các chỗ kiểm schemaVersion rải ở 62 tệp đọc từ bản máy kiểm, không còn danh sách phiên bản viết tay — chờ BT4
- `BT18` — test của cổng không còn nhập mã đường ống (187 chỗ ở 85 tệp), kiểm qua hợp đồng đọc có phiên bản — chờ BT14
- `BT19` — đóng năm tài nguyên API dữ liệu còn nằm trong cổng, bên ngoài chỉ còn một cửa — chờ đo ai còn gọi
- `BT20` — agent vận hành thử đúng một việc «nguồn ngừng thu»: đọc sổ lượt chạy, chẩn đoán, đề xuất bước xử ở nấc 1 — chờ BT6
```
<!-- PHAM-VI-MA>>> -->

## 1. Mỗi việc đẩy số nào

Sáu số của ADR-0020, cộng một số cho sổ thực thể. Hôm nay là số đo ngày 15/12 trên `main`; mỗi hàng đo lại ở S1 trước khi viết mã.

| Số | Hôm nay | Đích | Việc đẩy |
|---|---|---|---|
| Lượt chạy tra được bằng truy vấn | 0% | 100% | BT5, BT6 |
| Tệp chạy thật gọi model ngoài cửa agent | 4 | 0 | BT9 |
| Tệp thu nằm ngoài khối thu | 6 | 0 | BT13 |
| Nhập mã thật giữa các khối trái bảng luật | 20 | 0 | BT1 (đo), BT14 (về 0) |
| Hợp đồng thu có bản máy kiểm và test hai phía | chưa có | có | BT3, BT4 |
| Lệnh hằng ngày nối thu với chế biến trong một tệp | 4 | 0 | BT8 (còn 3), BT15 (về 0) |
| Thực thể lõi có định nghĩa máy đọc, khớp DB | 0 | khoảng 12 | BT2 |

Sáu số chỉ đạt đủ khi BT15 xong, và BT15 đang là việc chờ điều kiện.

## 2. Thứ tự và làn

```
làm sớm được (chỉ thêm tài liệu, lệnh chỉ đọc):   BT1   BT2
hợp đồng thu:                                      BT3 → BT4
điều phối:                                         BT5 → BT6
                                                   BT5 → BT7 → BT8   (BT8 cần cả BT4)
cửa agent:                                         BT9 → BT10
sổ nguồn:                                          BT11 → BT11b      BT12
gom và rào:                                        BT13 → BT14  (BT14 cần cả BT1)
```

| Việc | Hạng ước | Tiêu chí ước | Làn | Ghi chú |
|---|---|---|---|---|
| BT1 | T2 | 8 | sản phẩm | công cụ đếm đã có ở bản thử 11/12, chưa vào `main` |
| BT2 | T2 | 9 | sản phẩm | xem §3 |
| BT3 | T2 | 9 | thu | hợp đồng dữ liệu thuộc làn thu; đi qua điều phối liên làn; ba việc chưa mở sắp tăng phiên bản hợp đồng (ZC7, ZC21, EN3) |
| BT4 | T2 | 9 | thu và sản phẩm | nửa bên thu ở làn thu, nửa bên nạp ở làn sản phẩm |
| BT5 | T2 | 8 | sản phẩm | có migration mới; đứng trên ZC29 (dòng JOB STEP có giờ) |
| BT6 | T2 | 8 | sản phẩm | cấp dữ liệu cho TV18 (lịch thu trên Ops, đang chờ) |
| BT7 | T2 | 9 | sản phẩm | hàng việc nằm trong DB đang có, không thêm hạ tầng (luật 11) |
| BT8 | T3 | 10 | thu và sản phẩm | đổi cách máy thu chạy; lịch chạy đổi ở bước triển khai riêng; cỡ ở trần mục tiêu, lượt cắt xét tách |
| BT9 | T2 | 9 | sản phẩm | nối MH1 (đổi model bằng cấu hình), PL31b (sổ cuộc gọi AI, chưa mở), CM.3 (nối Gateway, đang chờ) |
| BT10 | T3 | 9 | sản phẩm | chạm nấc tự chủ; đứng trên NB2 (ai lưu, nấc lúc lưu), NB2 chưa mở |
| BT11 | T3 | 8 | sản phẩm | chạm bề mặt của luật 5 và luật 6; hôm nay S02, S08 khai ở sổ từ vựng; nối TV19 |
| BT11b | T3 | 6 | sản phẩm | tách riêng vì đường cloud là lớp khó đảo thứ hai (luật cắt 3) |
| BT12 | T2 | 8 | thu | điểm hợp đồng thứ hai giữa khối thu và đường ống |
| BT13 | T2 | 8 | thu | bản thử 11/12 đã dời 6 tệp, sửa 23 chỗ gọi, bộ kiểm đường ống giữ 1.460 ca xanh |
| BT14 | T2 | 9 | sản phẩm | 20 chỗ: đường ống → lệnh 11, cổng → đường ống 3, agent → cổng 2, đường ống → cổng 2, đường ống → API 2 |

Hạng và số tiêu chí là ước lượng để cắt; lượt cắt quyết theo sáu luật.

## 3. Sổ thực thể (BT2)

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

## 4. Việc chờ điều kiện

| Mã | Việc | Vì sao chưa cắt | Mở lại khi |
|---|---|---|---|
| BT15 | Cắt đôi ba lệnh hằng ngày còn lại | chưa có số đo của đường mới trên một nguồn; lệnh của S03 chạm gateway (luật 8) | BT8 chạy đủ 7 đêm không lùi |
| BT16 | Dời khối thu sang kho riêng | ADR-0020 buộc bốn việc chuẩn hoá làm trước; tạo kho và đổi lịch cần lời riêng | BT3, BT4, BT13, BT15 xong và có lời của Mạnh |
| BT17 | Gom chỗ kiểm phiên bản ở 62 tệp | chưa có bản máy kiểm để đọc | BT4 xong |
| BT18 | Test của cổng không nhập mã đường ống | chưa có hợp đồng đọc có phiên bản | BT14 xong |
| BT19 | Đóng năm tài nguyên API dữ liệu trong cổng | chưa đo ai còn gọi | có số lượt gọi 30 ngày của từng tài nguyên |
| BT20 | Agent vận hành thử một việc | chưa có sổ lượt chạy để đọc | BT6 xong |

## 5. Không làm

- Tách hai cổng Invest và Ops thành hai ứng dụng (ADR-0020, «Lối đã bỏ»).
- Một gói hợp đồng chung cho mọi khối.
- Hàng đợi hay bộ điều phối chạy ngoài cơ sở dữ liệu đang có.
- Sinh mã từ sổ thực thể.
- Nâng nấc tự chủ của bất kỳ loại việc nào.

## 6. Ra khỏi kho

Việc của người, không thành hàng. Mỗi việc cần lời riêng của Mạnh lúc làm.

| Việc | Gắn với | Ai làm |
|---|---|---|
| Đổi lịch chạy trên máy thu cho đường mới của S06 | BT8 | làn thu, theo lời giao triển khai riêng |
| Sửa bảng phân làn trong `AGENTS.md` theo điểm cắt «sau snapshot, trước nạp» | BT8, BT13 | điều phối liên làn soạn, Mạnh duyệt |
| Áp cột quyền dùng lên cơ sở dữ liệu cloud, nếu BT11 cần | BT11 | theo hồ sơ áp, cần lời riêng về cloud |
| Tạo kho thu mới và chọn chế độ của nó | BT16 | Mạnh |
| Đưa trang nguồn của đợt vào kho tri thức và điền băm vào dòng `nguon` | lượt cắt | phiên cắt lượt |

## 7. Điều chưa rõ

- **Công của cả đợt chưa ước được.** Kho chưa có nhịp đo cho loại hàng nền này; lượt cắt đọc đồng hồ cỡ rồi mới đặt ngày.
- **Chỗ đứng so với các mốc đang mở.** ADR-0020 ghi chặng 2 vào lộ trình sau khi đường găng hiện tại khép; BT1 và BT2 được làm
  sớm hơn. Xếp xen kẽ với các mốc «phần sau» là việc của giám sát.
- **Làn thu nhận bốn việc** (BT3, BT12, BT13 và nửa của BT4, BT8). Sức của làn thu trong lúc nó còn giữ các nguồn đang chạy chưa
  được hỏi.
- **Số đo hôm nay của vài dòng cần đo lại ở S1:** bốn tệp gọi model và sáu tệp thu là số của ngày 15/12; cách đếm phải ghi thành
  lệnh trong BT1 để các hàng sau dùng chung một thước.

## 8. Rà lộ trình 15/12 và đề xuất cắt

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

**Cỡ vòng đo trên kho:** vòng dưới 8 tiêu chí chạm trần lượt chấm 14%; vòng 8–10 là 27%; vòng 11–12 là 42%. Vì vậy mười lăm việc
ở trên giữ từ 6 đến 10 tiêu chí.

**Không có việc trùng.** Soát chữ trên 455 hàng và 192 mục chờ không thấy hàng nào cùng kết quả với một việc `BT`. Có chín việc
kề: TV18, TV7, ZC7, TT6 (lịch và tín hiệu thu), PL31b, CM.3 (sổ cuộc gọi và Gateway), NB2 (nấc lúc lưu), TV19, HT49 (sổ nguồn).

**Đề xuất cắt:**

1. **Mười lăm việc thành hàng, không gắn ngày.** Sáu việc chờ thành mục chờ điều kiện như §4.
2. **Một mốc mới không ngày «S06 chạy qua đường mới»** gồm BT3, BT4, BT5, BT7, BT8, BT13: đây là chuỗi ra được một kết quả
   nhìn thấy. Các việc còn lại không gắn mốc.
3. **BT1 và BT2 mở vòng được ngay** (ADR-0020: phần chỉ thêm tài liệu và rào chỉ đo làm sớm). Mười ba việc còn lại không mở
   vòng trước khi chín việc của ba mốc lõi khép.
4. **Hỏi sức làn thu trước khi gắn thứ tự** cho BT3, BT12, BT13 và nửa của BT4, BT8: làn thu còn khoảng 11 việc chưa giao
   (đếm theo tiền tố mã).
5. **BT3 đi trước ZC7, ZC21, EN3** hoặc cùng lúc: ba việc này sắp tăng phiên bản hợp đồng; bản máy kiểm chụp phiên bản đang
   chạy, luật «chỉ thêm» áp từ BT4.

**Việc dọn lộ trình mà lượt rà thấy** (ngoài đợt này, thuộc quyền giám sát): ghi ngày khép cho năm mốc đã giao đủ; xét hai đề
xuất dời mốc của GT5, GT6; xét lại 40 mục chờ có điều kiện «MS3 đạt»; 63 chỗ lệch công cụ báo; 174 việc chờ phiên nghiệm thu.

