# Bản phạm vi — Luật cấu trúc danh bạ, mục 71 (02/12/2026)

Nguồn: ROADMAP §3 mục 71; bảng luật L1–L12 ở `docs/architecture/mo-hinh-danh-ba-du-an.md` §3.2; báo cáo
`docs/research/audit-cap-du-an-phan-khu-0212.md` §5 (sổ quyết định), §6 (kiểm RESO DD 2.1, bảng phủ ca). Cả ba đang ở PR #655.

Lời Mạnh ở phiên audit cấp dự án, nguyên văn (02/12):
- 04:26Z «Theo khuyến nghị», trả lời bốn câu ở §6.6 của bản audit;
- «Báo giám sát mở PR và giao phiên phân tích các mã lộ trình hiện nay để cắt/điều chỉnh cập nhật hàng theo mục 71».

Lời này không phủ, mỗi việc đi cổng riêng:
- tách 25 «toà» thấp tầng (15.187 căn) trên DB máy thu: hồ sơ áp và Cổng Bằng chứng của DA12;
- field cho dãy, lô (`TaxBlock`, `TaxLot` của DD 2.1 hay extension): Cổng Phạm vi của DA12;
- tách `house` thành `Townhouse` và `SingleFamilyResidence`: vẫn chờ Q7 (mã chờ PH5);
- mọi DDL hay ghi dữ liệu trên cloud;
- nhà, đất, phòng, mặt bằng ngoài dự án (114.497 tin): ngoài bộ luật (L12), vẫn theo mục 22.

Bản 2 (02/12, sau phán của GS): LC10 gộp vào CG11; thêm LC19 (câu đếm «Có hạng cấp dự án», cần lời Mạnh ở Cổng Phạm vi); DB2
không mở trong đợt này; LC1 nhận bảng phủ ca 28.713 căn chưa rõ loại. Bản này đi cùng các hàng đã ghi vào `lo-trinh.json`.

Phạm vi rà: 422 hàng và 185 mục chờ của `docs/plan/lo-trinh.json` tại `9ad3a93b5`. Lọc theo từ khoá cấu trúc (danh bạ, dự án,
phân khu, cụm, toà, trục, căn, thửa, thấp tầng, S07–S16, bảng nối, hạng cấp, mức gắn, UPI…) ra 267 mã; đọc từng mã. Trạng thái
hàng suy từ `_acceptance/<slug>/` trên nhánh này, nên hàng đang chạy ở nhánh khác (CG11, VT1, DA43) hiện là «chưa mở».

## Xem ngay: lượt đêm có thêm căn thấp tầng không

**Không.** Đo chỉ đọc trên DB máy thu, 02/12:

- 25 «toà» thấp tầng và cả 15.187 căn của chúng đều tạo trong một ngày, 17/11 (lượt áp DA33). Từ đó không thêm toà hay căn nào
  vào nhóm này.
- 10 ngày gần nhất danh bạ chỉ thêm: 547 toà S09 ngày 27/11 và 82 toà S09 ngày 30/11 (đều chưa có căn, không tên nào mang dáng
  thấp tầng), 1 toà và 24 căn S08 ngày 29/11.
- 64 toà cỡ dãy của S09 ở Ocean Park 1 tạo ngày 14/11 (DA31), không tăng.

Bộ đúc S08 đã tự lọc `project_type = 'high_rise'` (`pipeline/danh-ba-vat-the.mjs`). Bộ đúc S16 (`pipeline/lib/s16-dung.mjs`) và
S09 (`pipeline/lib/s09-dung.mjs`) không lọc. S10 chỉ vào `stg` và bảng nối dự án, chưa đúc toà. Rủi ro còn lại: một lượt nối
thêm dự án S16 hay nạp gói thấp tầng S09 sẽ lại đúc toà cỡ khu. `LC1` chặn chỗ đó.

## Mã của bản phạm vi

<!-- <<<PHAM-VI-MA -->
```
dot: luat-cau-truc-0212
dang: chuoi
nguon: onehub-invest-tri-thuc:wiki/dot/luat-cau-truc-0212.md#8b8ed94e8e393ba5427ac9875024d04580917c9e

- `LC1` — bộ đúc toà của S16 và S09 bỏ qua dòng nguồn khai thấp tầng và đếm số bỏ theo nguồn — xong khi: nạp lại snapshot mới nhất của S16, S09 trên DB thử ra 0 toà mới chứa căn mà nguồn khai thấp tầng; toà và căn cao tầng không đổi (băm trước sau bằng nhau); số dòng bỏ in theo nguồn; S1 có bảng phủ ca cho 28.713 căn chưa rõ loại trong danh bạ, phân theo nguồn và theo trường cao, thấp của nguồn (có, thiếu), mỗi ô ghi lối xử
- `LC2` — mỗi nguồn danh mục (S08, S09, S10, S16) khai ánh xạ cấp theo cao tầng, thấp tầng ở `sources.<S0x>` của mappings.yaml, và bộ đúc đọc khoá cao, thấp từ bản khai — xong khi: `vocab --check` đỏ khi một nguồn có bảng stg mà thiếu khối cấp; bốn nguồn có khối cấp khớp bảng 6.4 của bản audit
- `LC3` — mỗi đêm tám kiểm luật cấu trúc L1–L8 ghi vào dq_check_results và hiện trên Ops — xong khi: số đêm đầu khớp cột «Mốc 02/12» của bảng luật (3 nút building, 0/660 dự án có cha, 25 toà thấp tầng, 5 cặp phân khu, 17 toà treo dự án, 7 tin lệch dự án, 0 tin vào nút ứng viên); cấy một vi phạm cho từng luật trên DB thử thì đúng kiểm đó đỏ; chạy lại cùng ngày không nhân dòng
- `LC4` — nhà thấp tầng của S16 vào danh bạ đúng mô hình: khu là phân khu, mỗi nhà nguyên căn là một toà (UPI không SubId, không trục), dãy và lô là thuộc tính; 25 «toà» cỡ khu hiện có được tách — xong khi: trên DB máy thu số toà chứa căn nguồn khai thấp tầng từ 25 về 0, số nhà-toà thấp tầng từ 0 lên đúng lệnh đếm (trần 15.187), mọi mã căn S16 cũ còn tra được qua bí danh, 0 UPI trùng, lùi được
- `LC6` — lô thấp tầng S08 (72 dự án, 162 dãy, 9.353 căn) và dãy của bảng hàng S10 (1.308 dãy) nối vào nhà-toà của danh bạ — xong khi: số căn thấp tầng S08, S10 có khoá nhà trong danh bạ từ 0 lên, đếm theo nguồn
- `LC11` — khối Số mốc S03 có bộ chọn Căn hộ · Thấp tầng · Tất cả, thêm ô «Tới phân khu», đổi «Khớp toà» thành «Khớp toà, nhà»; ô không áp dụng in «Không áp dụng» — xong khi: ba bộ số ghi mỗi ngày khớp đếm SQL độc lập (02/12: căn hộ 9.996 tin, tới phân khu 5.354; thấp tầng 375 tin, có dự án 309)
- `LC14` — tin nhà thấp tầng trong dự án gắn tới phân khu và tới nhà của danh bạ — xong khi: số tin nhà S03 có phân khu từ 6/375 lên, số gắn nhà từ 0 lên, đếm trên DB máy thu
- `LC15` — tin nhà thấp tầng có hạng giá trong nhóm phân khu × loại — xong khi: số tin nhà có hạng cấp phân khu từ 0 lên
- `LC16` — dự án không phải nhà ở của S07 (16 khu công nghiệp, 25 cao ốc văn phòng) có trạng thái nối rõ ràng thay vì đúc nút — xong khi: 41 dự án có trạng thái «ngoài phạm vi» kèm lý do
- `LC17` — khu thương mại và chỗ đỗ xe trong dự án (TMDV 22 toà, Parking zone 4 toà) có loại hình riêng thay vì «chưa rõ» — xong khi: căn đỗ xe mang loại `DeededParking`, đếm được
- `LC19` — ô «Có hạng cấp dự án» của Số mốc S03 đếm đúng cấp dự án (`cap = du_an`), bỏ hai vế phân khu và toà không bao giờ khớp — xong khi: câu đếm chỉ nhận cấp dự án và số trên màn không đổi (8.695 ngày 02/12); lệch AC-2 của SM1 đã ký nên cần lời Mạnh ở Cổng Phạm vi
```
<!-- PHAM-VI-MA>>> -->

Khối trên chỉ mang 11 mã thành hàng hay mục chờ **của đợt này**: răng phủ chỉ đếm mục cùng `dot`. Tám việc còn lại là sửa lời
hàng và mục chờ của đợt khác; chúng giữ mã tham chiếu LC để trỏ từ `ghi_chu` của hàng được sửa, không nằm trong bảng phủ:

* `LC5` — khu và căn thấp tầng của S09 vào danh bạ theo mô hình của LC4, không sinh nhà trùng với S16; 64 toà cỡ dãy của S09 ở Ocean Park 1 nghỉ hoặc thành thuộc tính dãy — xong khi: 0 toà S09 cỡ dãy còn sống; số nhà S09 khớp nhà S16 thành bí danh, đếm trên DB máy thu
* `LC7` — dự án cha: Ocean Park 1, 2, 3 có cha; dự án cha vắt nhiều tỉnh không mang tỉnh, xã, UPI; tin chỉ nêu tên dự án cha gắn dự án cha; nhóm so giá cấp dự án vẫn theo dự án con — xong khi: 0/660 dự án có cha lên ít nhất 3; lệnh dựng danh bạ không dừng vì cha ra hai tỉnh; bảng hạng cấp dự án trước và sau bằng nhau trên tin đã có hạng (8.695 tin S03)
* `LC8` — bộ nối dự án của S06, S08, S09 không đúc gốc mới khi tên lồng tên một gốc đã có hay chỉ khác hậu tố loại hình (`_CT`, «THẤP TẦNG», «CT2»): ra thẻ «dự án con hay bí danh» hoặc nối về gốc — xong khi: kiểm L2 và L3 của LC3 không tăng sau một lượt nối trên snapshot mới; 4 gốc hậu tố loại hình hiện có nối về gốc hoặc có thẻ; 12 cặp tên lồng có thẻ
* `LC9` — năm cặp phân khu trùng tên còn sống (Ocean Park 1, 2, 3, Grand Park) được gộp hay ghi lý do giữ bằng công cụ sửa cây — xong khi: kiểm L5 của LC3 từ 5 về 0
* `LC10` — ô «Có hạng cấp toà» của Số mốc S03 đổi nhãn thành «Có hạng cấp phân khu, toà», định nghĩa «Số mốc S03» trong CONTEXT khớp — xong khi: nhãn trên /ops/data-flow khớp câu đếm toà hoặc phân khu của CG11
* `LC12` — tin S03 không mang phát biểu phân khu thuộc dự án khác dự án của tin — xong khi: kiểm L7 phần lệch dự án từ 7 tin về 0, chạy lại lượt đóng dấu không sinh lại
* `LC13` — bản chiếu Danh bạ lên cloud không mang toà vi phạm L4 — xong khi: cấy một toà chứa căn nguồn khai thấp tầng thì bộ soát của bản chiếu đỏ; 0 toà như vậy trên cloud
* `LC18` — kế thừa địa chỉ từ danh bạ xuống tin không lấy tỉnh, xã từ dự án cha — xong khi: 0 phát biểu kế thừa tỉnh hay xã có nguồn là nút dự án cha


## Mỗi mã đi đâu

Cột «Ai quyết»: GS là phiên giám sát (cắt, xếp, sửa lời). «Cổng» là cổng của chính hàng đó, có Mạnh.

### A. Cắt mới

| Mã | Hàng đề xuất | Hạng · cỡ | Mốc | Đứng trên | Ai quyết |
|---|---|---|---|---|---|
| `LC1` + `LC2` | Một hàng nền: «Bộ đúc toà của S16 và S09 không đúc toà cho dòng nguồn khai thấp tầng, khoá cao, thấp đọc từ bản khai ánh xạ cấp của từng nguồn». Vùng: `pipeline/lib/s16-dung.mjs`, `pipeline/lib/s09-dung.mjs`, `pipeline/mappings.yaml`, `pipeline/vocab.mjs` | T2 · 9 | không gắn mốc; **làm trước mọi lượt nối thêm dự án S16 hay nạp gói thấp tầng S09** | DA33, DA42 (đã giao) | GS |
| `LC3` | Một hàng nền: «Mỗi đêm tám kiểm luật cấu trúc ghi vào dq_check_results và hiện trên Ops». Vùng: `pipeline/sql/450_dq_checks.sql` hoặc bộ đo riêng, màn `/ops/quality` | T2 · 9 | không gắn mốc; trước DA8 để DA8 có số trước, sau | — | GS |
| `LC10` | **Đã gộp vào CG11** `gia-tot-cap-toa`: nhãn «Có hạng cấp phân khu, toà» đã có trên nhánh của CG11 (đang chấm vòng 2). Chỉ ghi mã LC10 ở `ghi_chu` của CG11, không hàng mới | — | MS3, theo CG11 | — | GS (phán 02/12) |
| `LC19` | Một hàng nhỏ sau CG11: «Ô Có hạng cấp dự án đếm đúng cấp dự án». Vùng: `pipeline/sql/600_data_flow.sql`, `pipeline/tests/so-moc-s03.itest.mjs`, `CONTEXT.md` | T2 · 4 (dưới mục tiêu, giữ riêng vì đổi câu đếm đã ký) | không gắn mốc; sau CG11 | CG11 | **Cổng Phạm vi cần lời Mạnh**: lệch AC-2 của SM1 đã ký (GS phán 02/12) |
| `LC11` | Một hàng: khối Số mốc S03 theo loại hình. Vùng: `600_data_flow.sql`, `milestone-trend*.tsx`, `CONTEXT.md` | T2 · 9 | không gắn mốc; sau CG11 và LC19 | CG11, LC19 | GS. Ô thấp tầng có lên thước mốc hay không: Mạnh, khi lập mốc kế |

### B. Mở từ mục chờ

| Mã | Mục chờ | Thay đổi | Hạng · cỡ | Mốc | Đứng trên | Ai quyết |
|---|---|---|---|---|---|---|
| `LC4` | **DA12** | Mở thành hàng mã `DA12`, đợt này, `phu: LC4`, với lời mới là dòng `LC4`. Bỏ điều kiện «DB2 thành hàng và giao»: thấp tầng trong dự án dựng từ danh mục chủ đầu tư, không cần vật thể tạm từ tin. Phần «lô S08» của lời cũ chuyển sang `LC6`. Slug đề xuất `thap-tang-moi-nha-mot-toa` | T3 · 11–12 (migration, ghi lớn trên DB máy thu; không tách vì toà mới và việc cho nghỉ 25 toà cũ phải cùng một lượt, nếu không sẽ có nhà trùng) | ngay sau MS3, theo câu 2 của mục 71 | LC1 + LC2, DA33, DA37 (đã giao) | GS mở. Cổng Phạm vi (Mạnh): field cho dãy, lô; cách tách. Cổng 1.5 vì T3. Cổng Bằng chứng kèm lời áp |

### C. Sửa lời hàng đang có (mã tham chiếu, ngoài bảng phủ)

| Mã | Hàng | Trạng thái | Sửa gì | Mốc | Ai quyết |
|---|---|---|---|---|---|
| `LC7` | **DA8** `ba-nut-grand-park-q2` | mới có `opportunity.md` | Thêm vào `cau_giao`, `bat_khi`: dự án cha vắt nhiều tỉnh không mang tỉnh, xã, UPI (Ocean Park 1 ở VN-HN, 2 và 3 ở VN-66; bộ dựng hiện thoát 2 khi khu ra hai tỉnh); tin chỉ nêu tên dự án cha gắn dự án cha; nhóm so giá của `422` theo dự án con, bảng hạng trước sau bằng nhau; `subdivisionName` của data-api vẫn là dự án gần toà nhất (L11). Cỡ 6 → 10. Ghi mã LC7 ở `ghi_chu` | giữ ngoài mốc; trước DA13 (MS5b) | GS. Câu «theo dự án con» đã chốt ở mục 71 câu 4, không hỏi lại |
| `LC8` | **DA62** (đợt `nap-bu-2911`) | chưa mở | Thêm: ca tên lồng và hậu tố loại hình ra thẻ hoặc nối về gốc; 4 gốc hậu tố loại hình và 12 cặp tên lồng hiện có được xử. `tenGoc` của `noi-du-an-s08-lop.mjs` hôm nay chỉ bỏ `_TT` và `TMDV`. Cỡ 8 → 10. Ghi mã LC8 ở `ghi_chu` | không gắn mốc; trước DA39 | GS |
| `LC9` | **DA19** `sua-cay-danh-ba` | mới có `opportunity.md` | Thêm vào `bat_khi`: năm cặp phân khu trùng tên của mục 71 gộp hay ghi lý do giữ, kiểm L5 về 0. Cỡ giữ 10. Ghi mã LC9 ở `ghi_chu` | MS5b-sau (mục 72 đưa khỏi hàng lõi của MS5b, 02/12) | GS. Người vận hành quyết từng cặp trên Ops |
| `LC12` | **DA49** (đóng dấu bỏ nút phân khu nghỉ) | chưa mở | Thêm: lượt đóng dấu không ghi phân khu thuộc dự án khác dự án của tin; 7 tin hôm nay về 0. Cỡ 4 → 6 | không gắn mốc | GS |
| `LC13` | **DN4** `danh-ba-len-cloud` | mới có `opportunity.md` | Thêm một tiêu chí: toà vi phạm L4 không lên cloud. Cỡ 9 → 10 | giữ MS5b | GS. DDL và ghi cloud vẫn cần lời riêng của Mạnh |
| `LC18` | **KT1** (kế thừa danh bạ → tin) | chưa mở | Thêm một tiêu chí: kế thừa tỉnh, xã lấy từ dự án gần nhất có xã, không từ dự án cha. Cỡ 9 → 10 | MS5b-sau (mục 72 đưa khỏi hàng lõi của MS5b, 02/12) | GS |
| `LC5` | **DA50** (mục chờ) | chờ | Sửa lời thành dòng `LC5`; `mo_lai_khi` thành «làn thu báo xong bản thu bù thấp tầng S09 **và** hàng của LC4 đã giao» | — | GS |

Sửa kèm, không thêm mã:

- **DA38** `du-an-con-tu-hau-to-khu`: giữ lời. `ghi_chu` thêm «loại hình không phải hậu tố khu: `_CT`, `_TT`, «THẤP TẦNG» đi DA62 (LC8),
  không đúc dự án con». Vẫn đứng sau DA8.
- **DA39** `nut-ung-vien-s08-s09-ha-noi`: `dung_tren` thêm DA62; `bat_khi` thêm «0 nút ứng viên mới làm tăng kiểm L2, L3». Lý do: đúc
  hàng loạt trước khi có luật tên lồng sẽ sinh thêm gốc sai.
- **PX2** `danh-ba-du-an-toa-s08`: `bat_khi` cập nhật số đo 02/12 (S08: 93 dự án cao tầng, 72 dự án thấp tầng); «lô chờ DA12» đổi
  thành «lô chờ LC6»; 306 cặp dự án × phân khu áp thêm L3.
- **DA11** `du-an-s07-vao-bang-noi`: `ghi_chu` thêm «loại dự án của S07 là thuộc tính (L3); dự án không phải nhà ở theo LC16».
- **DA47** (The Senique, toà treo dưới dự án): số mốc đổi từ 14 toà (19/11) thành 17 toà, 14 có căn (02/12, qua view hiệu lực).
- **DA15** `kho-thuoc-tinh-du-an`: `ghi_chu` thêm «dự án cha là extension (L11); loại hình dự án là thuộc tính (L3)».
- **DA13** (trang dự án Invest): `ghi_chu` thêm «trang dự án cha liệt kê dự án con; cần DA8».
- **TG3**, **GCQ1**, **GCQ2**: `ghi_chu` thêm «nhóm phủ nhiều dự án con trỏ dự án cha khi DA8 xong (mục 71 câu 4)».
- **DS2**, **DV3**: `ghi_chu` thêm «mã nguồn và mã toà quy về dự án con».
- **TC4** (mục chờ, thu bù thuộc tính căn S16): `ghi_chu` thêm «LC1 cần trường cao, thấp của nguồn; 28.713 căn trong danh bạ chưa rõ
  loại. Bảng phủ ca cho các căn này là điều kiện xong của LC1» (GS phán 02/12).
- **DB2** (mục chờ, ADR-0016 Đợt 2): `mo_lai_khi` đang ghi «DB1 đã cắt thành hàng và giao», điều kiện này đã thoả. GS phán 02/12:
  không mở trong đợt này; `mo_lai_khi` đổi thành «khi lập mốc kế, Mạnh chọn mở hay để ngoài mốc».
- **DN3** (mục chờ, lưới trục × tầng): `ghi_chu` thêm «thấp tầng không có lưới».

### D. Vào mục chờ

| Mã | Lý do | Mở lại khi |
|---|---|---|
| `LC6` | Cần mô hình nhà-toà đã có trên dữ liệu thật | hàng của LC4 đã giao và áp lên DB máy thu |
| `LC14` | Bộ ghép tin vào danh bạ (PL20, PL36) chỉ chạy cho căn hộ; chưa có nhà trong danh bạ để gắn | hàng của LC4 đã giao; số tin nhà trong dự án có mã lô đọc được đủ để đo (S1 đếm) |
| `LC15` | Cần tin nhà đã gắn phân khu | LC14 giao |
| `LC16` | Chưa có câu hỏi sản phẩm cho dự án không phải nhà ở; S07 chưa nối (DA11) | DA11 mở vòng, hoặc sản phẩm cần khu công nghiệp, văn phòng |
| `LC17` | Từ vựng `property_type` chưa có chỗ đỗ xe; chưa có số tin rao chỗ đỗ xe | có tin rao chỗ đỗ xe đếm được, hoặc DA16 mở |

### E. Đã rà, giữ nguyên

Các mã dưới đây chạm cấu trúc danh bạ nhưng mục 71 không đổi lời hay phụ thuộc của chúng.

- **Đang chạy:** CG11 (gánh thêm LC10), VT1, DA43 (chỉ căn cao tầng), PL37, API1.
- **Hàng chưa mở:** PL13, GC2, GCH1, DA75, GT5, GT7, GT8, GT10, DV2, DO2, DO1b, DA3, DA7, DA10, DA14, DA18, DA34, DA35, DA41, DA44,
  DA54, DA57, DA58, DA59, DA60, DA61, DA71, DA74, DA76, DAZ1, DAZ2, DN2, VT2, ON27, ZC21, PL10b, VM1, TS1, FR1.
  Ghi chú cho hai mã: DA14 và DN2 đọc số toà qua view hiệu lực và bỏ nút nghỉ (L9); DA18 không đúc toà ứng viên từ tin nhà thấp tầng.
- **Mục chờ:** PH5 (Q7), DA16, DA17, DA21, DA24, DA24a, DA25, DA27, DA28, NB4, NK3, TL7, YC3, CH5, GCH2, CGP1, SH4, DN5.

### F. Hàng đã giao mà mục 71 đòi việc nối tiếp

| Hàng đã giao | Hành vi hôm nay | Mã nối tiếp |
|---|---|---|
| DA33 `nap-s16-vao-danh-ba` | đúc một toà cho mỗi `toa_id` có căn, không xét cao, thấp | LC1, LC4 |
| DA31, DA42 (toà S09) | đúc toà từ mọi block của nguồn, gồm dãy thấp tầng | LC1, LC5 |
| DA37, DA46, DA53 (phân khu S16) | phân khu trùng tên không có toà chung thành nút mới | LC9 |
| DA32, DA55, DA65, DA66 (nối dự án S06, S08, S09) | mỗi «dự án» của nguồn một gốc; chỉ bỏ hậu tố `_TT`, `TMDV` | LC8 |
| DV7, CG10 (`offer_project`, `422`) | dừng ở nút `project` đầu tiên; hôm nay mọi nút là gốc | LC7 |
| SM1, ON25, ON26 (Số mốc S03) | sáu ô một chuỗi căn hộ | LC10 (trong CG11), LC19, LC11 |
| TG2, DV6 (đóng dấu địa chỉ) | 7 tin mang phân khu khác dự án | LC12 |
| PB6 (data-api Property) | `complexName` là nút vùng gần toà, `subdivisionName` là dự án: đã khớp L11 | kiểm lại ở LC7 |
| DA29 (bảng hàng S10) | chỉ vào `stg` và bảng nối, chưa đúc | LC6 |

## Thứ tự đề xuất

1. **LC1 + LC2** (chặn bộ đúc) và **LC3** (kiểm hằng đêm), song song. Cả hai là hàng nền, không buộc DB máy thu khi viết mã.
2. **LC19** sau CG11 (LC10 đã nằm trong CG11).
3. **DA12 = LC4** mở Cổng Phạm vi ngay sau MS3 (07/12, hạn theo mục 72).
4. **DA8 (LC7)** rồi **DA38**, **DA62 (LC8)**, **DA39**.
5. **DA19 (LC9)**, **DA49 (LC12)**, **LC11** (sau LC19), **DN4 (LC13)**, **KT1 (LC18)** theo mốc sẵn có của chúng.

Hai dãy không cùng sửa một tệp: LC1 và DA12 cùng chạm `s16-dung.mjs`, nên nối tiếp. LC3 và LC19, LC11 cùng chạm vùng số đo của
Ops nhưng khác tệp. LC19 và LC11 cùng chạm `600_data_flow.sql`, nên nối tiếp.

## Việc cần Mạnh quyết

1. **Cổng Phạm vi của DA12:** dãy, lô dùng `TaxBlock`, `TaxLot` của DD 2.1 hay khai extension; và cách tách 25 «toà» (khuyến nghị:
   sự kiện `tach`, căn cũ thành bí danh của nhà-toà mới). DA12 là T3 nên còn Cổng 1.5 và Cổng Bằng chứng kèm lời áp.
2. **Ô thấp tầng có lên thước mốc không** (LC11): hôm nay không mốc nào đo thấp tầng. Khuyến nghị: chưa; hiện trên màn trước, xét
   khi lập mốc kế.
3. **DB2** (nhà, đất ngoài dự án, 114.497 tin): mở hay để ngoài mốc. GS đưa vào danh sách câu cho Mạnh ở lần lập mốc kế.
4. **Cổng Phạm vi của LC19:** đổi câu đếm ô «Có hạng cấp dự án» sang đúng cấp dự án. Số không đổi, nhưng lệch AC-2 của SM1 đã ký.

Câu «so giá theo dự án con» (DA8) và «loại hình không là cấp» (DA62) đã chốt ở mục 71, không trình lại.

## Ra khỏi kho

- Người vận hành quyết năm cặp phân khu trùng tên trên Ops khi DA19 có công cụ (việc dùng tính năng, không phải hàng).
- Làn thu thu bù thấp tầng S09 (điều kiện mở của DA50), do điều phối liên làn giao.
