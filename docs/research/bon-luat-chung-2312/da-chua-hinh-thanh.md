# Luật nhà đã hình thành và chưa hình thành: chủ kho ĐÃ CHỐT ngày 23/12/2026

> Bản chép ngày 23/12/2026 từ ghi chú của phiên hỏi đáp bên onehub-inventory, gửi kèm [README](README.md) của thư mục này.
> Phần «đã chốt» là lời Mạnh; phần còn lại là căn cứ và đề xuất. Đường dẫn dạng `ontology/…`, `src/…`, `wiki/…` là của kho
> onehub-inventory; mã hàng như 3i, NT-D, DT-9, DT-11, DT-12, DTH4–DTH7, BHH2 cũng của kho ấy. Đã bỏ liên kết và tên của trang rao tin thương mại.

Ghi ngày 23/12/2026 cho phiên điều phối, từ phiên hỏi đáp về định danh căn, tin và dự án. Phiên ấy chỉ đọc: chưa đổi ontology, mã hay lộ trình.

**Bốn điều cần biết trước**

- NT-D, DT-9 và DT-11 **không phải đổi gì** vì luật này (mục 8). Không gấp cho ngày 25/12.
- Đã rà các ô có sẵn: không ô nào trả lời được câu này (mục 2). Chưa hàng nào trong lộ trình nhắc tới.
- RESO có gần đủ, chỉ thiếu một giá trị (mục 4).
- Chủ kho chốt lúc 09:22 (mục 12). **Năm câu ở mục 1 là phần đã chốt.** Các mục khác là căn cứ và đề xuất, đừng ghi thành quyết định của chủ kho.

## 1. Lời chủ kho và luật đã chốt

Lời lúc 08:45, chép đúng chữ trong bản ghi phiên:

> «Chốt và còn hạng mục cuối tôi cũng muốn làm rõ đó là Nhà đã hình thành và Nhà chưa hình thành (Hay gọi dự án) Hãy dùng nguyên tắc gốc, chuẩn reso, luật việt nam, thông lệ thị trường để đề xuất.»

Chữ «Chốt» trả lời luật loại hình nhà. Phần sau là việc của tệp này.

Luật đã chốt, đúng như trong tin gửi chủ kho ngay trước lời chốt:

1. **Một phép thử: nhà đã xây xong và nghiệm thu chưa?** Rồi thì «Đã hình thành», chưa thì «Chưa hình thành». Không biết thì để trống, máy không đoán.
2. **«Dự án» chỉ là nơi chốn.** Không dùng chữ ấy để gọi nhà chưa hình thành.
3. **Ghi ở toà hoặc dãy, căn lấy theo.** Căn nào khác thì ghi riêng. Không gán một tình trạng cho cả dự án.
4. **Giấy tờ và người bán là chuyện riêng.** Chưa có sổ không có nghĩa là chưa hình thành.
5. **Nhà chưa hình thành thì hỏi ngày dự kiến nhận nhà, không hỏi Hiện trạng.** Trang khách nói rõ nhà chưa hình thành. Đất không dùng ô này.

## 2. Nguyên tắc gốc: tách bốn trục

Một căn đi qua bốn mốc, theo thứ tự: **khởi công → nghiệm thu → bàn giao → ra sổ**. Trước nghiệm thu là chưa hình thành, từ nghiệm thu trở đi là đã hình thành. Bán lại thì xảy ra lúc nào cũng được.

Chữ «dự án» của thị trường đang gánh bốn câu hỏi. Chúng thuộc về những thứ khác nhau và đổi vào những lúc khác nhau, nên mỗi câu cần một ô:

| Trục | Câu hỏi | Thuộc về | Đổi khi nào | Ô ở Inventory | Luật định nghĩa hay cách gọi |
| --- | --- | --- | --- | --- | --- |
| **Tình trạng xây** | Xây xong chưa? | Toà hoặc dãy. Căn lấy theo, khác thì ghi riêng | Một lần, lúc nghiệm thu | **Chưa có.** Ô mới của luật này | **Luật định nghĩa** «có sẵn» và «hình thành trong tương lai» |
| **Giấy tờ** | Người bán đang cầm giấy gì? | Căn. Sàn ghi ở tin, và nên giữ như vậy | Vài lần: phiếu giữ chỗ, hợp đồng, sổ | Có: Pháp lý (`ontology/entities/Listing.yaml:40`) | **Luật quy định** giấy chứng nhận, hợp đồng, chuyển nhượng hợp đồng. «Sổ đỏ», «sổ hồng», «HĐMB» là cách gọi |
| **Nguồn hàng** | Mua của chủ đầu tư hay của người mua trước? | Tin | Mỗi lần bán lại | Chưa có, để sau (mục 10) | **Chỉ là cách gọi.** Cả bốn luật ở mục 5 không có chữ «sơ cấp», «thứ cấp» |
| **Nơi chốn** | Có thuộc dự án không, dự án nào? | Căn | Không đổi | Có: Dự án, Phân khu, Toà | **Luật định nghĩa** «dự án bất động sản» là dự án đầu tư được nhà nước chấp thuận. Gọi nhà chưa hình thành là «hàng dự án» chỉ là cách gọi |

- **Vì sao mốc là nghiệm thu, không phải bàn giao:** luật lấy nghiệm thu. Bàn giao đến sau và tính theo từng căn. Toà đã xong mà chủ đầu tư còn căn chưa bán thì căn ấy chưa bàn giao cho ai, nhưng đã hình thành.
- **Vì sao giấy tờ vẫn ghi ở tin:** mỗi sàn biết một phần, và tin cũ phải giữ giấy tờ của lúc ấy. Đúng nguyên tắc 27/11: tin giữ giá trị riêng.
- **Chữ «cọc» có hai nghĩa.** Khách của sàn cọc căn thì đó là trạng thái của tin. Chủ nhà mới có phiếu giữ chỗ hay mới cọc với chủ đầu tư thì đó là giấy tờ, ghi ở Pháp lý.
- **Chuyển nhượng hợp đồng không cần ô riêng.** Đó là cách bán khi giấy tờ mới là hợp đồng mua bán và người bán không phải chủ đầu tư.

### Đã rà các ô có sẵn trước khi đề xuất ô mới

| Ô có sẵn | Đang nói gì | Vì sao không trả lời được «xây xong chưa» |
| --- | --- | --- |
| Hiện trạng (`ontology/entities/Listing.yaml:32`) | Ai đang ở | «Để trống» là nhà có rồi mà không ai ở |
| Pháp lý (`ontology/entities/Listing.yaml:40`) | Giấy tờ, chữ tự do | «Hợp đồng mua bán» có ở cả nhà đang xây lẫn nhà đã bàn giao chờ sổ |
| Hoàn thiện (`ontology/labels.yaml:1489-1513`) | Nhận nhà thô hay hoàn thiện, chỉ ở căn thấp tầng | Nhà đang xây cũng đã biết sẽ giao thô hay hoàn thiện |
| Giá gốc hợp đồng (`ontology/entities/Listing.yaml:109`) | Giá trên hợp đồng mua bán gốc | Là số tiền, có ở cả hai loại nhà |
| Ngày nhận hàng (`ontology/entities/Listing.yaml:108`) | Ngày sàn nhận căn để chào | Tên gần giống «nhận nhà» nhưng khác nghĩa |

Trên bản chính, Bảng hàng và Nạp tệp không có ô nào về bàn giao nhà. Chữ «Bàn giao» trong ứng dụng là chuyển căn giữa nhân viên. Từ điển của kho đã ghi Hoàn thiện khác RESO `PropertyCondition` «mới xây, đang xây, cần sửa» (`ontology/glossary.md:62`), nên tên ấy còn trống cho đúng nghĩa này.

### Vì sao không gọi nhà chưa hình thành là «dự án»

Thị trường gọi gộp có lý do: luật buộc nhà chưa hình thành đem bán phải nằm trong dự án được duyệt ([luật kinh doanh](https://vbpl.vn/van-ban/chi-tiet/luat-kinh-doanh-bat-dong-san-so-29-2023-qh15--169027), Điều 24 khoản 5). Nhưng chiều ngược lại không đúng: nhà trong dự án phần lớn rồi sẽ xong, mà dự án thì vẫn là dự án.

- một trang danh mục dự án vẫn xếp Vinhomes Central Park ở mục Dự án, với trạng thái «Đã bàn giao».
- VNRE giữ nhãn «Dự án» suốt vòng đời, trạng thái là huy hiệu cạnh nhãn (`CONTEXT.md:76`).
- Luật dự án chủ kho chốt sáng nay đã dùng «Dự án» cho nơi chốn (`wiki/decisions/0097-luat-xep-cap-du-an.md`, trên [PR 386](https://github.com/phanlemanh/onehub-inventory/pull/386), chưa có trên bản chính). Một chữ hai nghĩa thì bộ lọc Dự án trả lời sai.

Sàn vẫn đổi nhãn theo thói quen được, trừ đúng chữ «Dự án», vì trùng tên ô Dự án.

## 3. Thử luật trên các ca khó

| Ca | Tình trạng | Ghi thêm |
| --- | --- | --- |
| Toà đang xây, chủ đầu tư bán | Chưa hình thành | Pháp lý: HĐMB |
| Toà đang xây, người mua trước bán lại | Chưa hình thành | Pháp lý: HĐMB. Khác ca trên ở người bán, không ở căn nhà |
| Người bán mới có phiếu giữ chỗ với chủ đầu tư | Theo toà, thường là Chưa hình thành | Pháp lý: giữ chỗ. Khác «đã cọc» ở trạng thái tin |
| **Toà đã bàn giao, chưa ra sổ** | **Đã hình thành** | Pháp lý: HĐMB, chờ sổ. Ca dễ ghi sai nhất |
| Toà đã xong, chủ đầu tư còn căn chưa bán | Đã hình thành | |
| Căn «sẵn sàng bàn giao» | Đã hình thành nếu biết toà đã nghiệm thu; chưa rõ thì để trống | VNRE cũng để trống chữ này (`pipeline/mappings.yaml:1056`) |
| Toà cho dân vào ở khi chưa nghiệm thu | Chưa hình thành | Trái luật nhưng có thật. Đầu chủ biết thì ghi tay |
| Nhà phố, biệt thự nhận thô | Đã hình thành | Hoàn thiện: Thô |
| Nhà riêng đang xây, ngoài dự án | Chưa hình thành | Dự án: «Ngoài dự án», theo luật địa lý. Không để trống, vì để trống là chưa rõ |
| Nhà cũ trong ngõ | Đã hình thành | Nhà tự xây thì hỏi: đã xây xong, dọn vào ở được chưa |
| Nhà cũ đang sửa, nâng tầng | Đã hình thành | Nhà vẫn còn đó |
| Nhà cũ đã đập, đang xây lại | Chưa hình thành | |
| Dự án nhiều đợt, toà xong toà chưa | Theo từng toà | Không ghi ở dự án |
| Đã qua ngày dự kiến mà chưa ai xác nhận | Giữ Chưa hình thành | Máy nhắc hỏi lại, không tự đổi, vì dự án hay chậm |
| Căn cho thuê | Đã hình thành | Luật đòi nhà cho thuê có đủ điện nước. Rao trước khi nhận nhà thì theo phép thử, vẫn là chưa hình thành |
| Đất nền | Không dùng ô | |

## 4. RESO nhận phần nào

| Ý | Ô RESO | Giá trị |
| --- | --- | --- |
| Căn chưa hình thành | [PropertyCondition](https://dd.reso.org/DD2.1/Property/PropertyCondition/) | [Under Construction](https://dd.reso.org/DD2.1/lookups/PropertyCondition/Under%20Construction/) (đang xây), [To Be Built](https://dd.reso.org/DD2.1/lookups/PropertyCondition/To%20Be%20Built/) (chưa xây) |
| Căn đã hình thành, còn mới | PropertyCondition | [New Construction](https://dd.reso.org/DD2.1/lookups/PropertyCondition/New%20Construction/) |
| Căn đã hình thành nói chung | PropertyCondition | **RESO không có.** Bổ sung đúng một giá trị |
| Toà đã nghiệm thu chưa | [CertificateOfOccupancyYN](https://dd.reso.org/DD2.1/Building/CertificateOfOccupancyYN/) | Có, không. Đây chính là phép thử của luật |
| Ngày dự kiến nhận nhà | [AvailabilityDate](https://dd.reso.org/DD2.1/Property/AvailabilityDate/) | Dùng chung được cho ngày trống của căn thuê |

RESO để danh sách `PropertyCondition` mở, nên bổ sung một giá trị là đúng cách dùng.

**Ba tên RESO dễ dùng nhầm**

- [`NewConstructionYN`](https://dd.reso.org/DD2.1/Property/NewConstructionYN/) hỏi «mới xây và chưa ai ở». Trả lời «không» thì vẫn chưa biết là nhà cũ hay nhà chưa xây, nên không thay được ô này.
- [`DevelopmentStatus`](https://dd.reso.org/DD2.1/Building/DevelopmentStatus/) nói về tiến độ phát triển khu đất, công trình. VNRE dùng cho dự án. Không dùng cho căn.
- [`Vacant`](https://dd.reso.org/DD2.1/lookups/OccupantType/Vacant/), chữ «Để trống» ở ô Hiện trạng, là nhà có rồi mà không ai ở. Không dùng cho nhà chưa xây.

## 5. Luật Việt Nam

### Văn bản và ngày hiệu lực

| Văn bản | Hiệu lực | Đọc ở |
| --- | --- | --- |
| Luật Kinh doanh bất động sản số 29/2023/QH15 | Từ 01/8/2024, hết hiệu lực từ 01/7/2027 | [Cơ sở dữ liệu quốc gia về pháp luật](https://vbpl.vn/van-ban/chi-tiet/luat-kinh-doanh-bat-dong-san-so-29-2023-qh15--169027) |
| Luật Nhà ở số 27/2023/QH15 | Từ 01/8/2024, hết hiệu lực từ 01/7/2027 | [Cơ sở dữ liệu quốc gia về pháp luật](https://vbpl.vn/van-ban/chi-tiet/169032), đối chiếu [bản hợp nhất ngày 26/3/2026](https://congbao.chinhphu.vn/van-ban/van-ban-hop-nhat-so-79-vbhn-vpqh-469209.htm) |
| Luật Kinh doanh bất động sản mới, thông qua 21/11/2026 | Từ 01/7/2027 | [Báo điện tử Chính phủ](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-kinh-doanh-bat-dong-san-119261217170822265.htm) |
| Luật Nhà ở mới, số 56/2026/QH16 | Từ 01/7/2027 | [Báo điện tử Chính phủ](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-nha-o-119261217183935185.htm) |

Hai luật 2023 ban đầu ghi hiệu lực 01/01/2025; [Luật số 43/2024/QH15](https://vbpl.vn/van-ban/chi-tiet/170509) dời lên 01/8/2024. Các luật sửa đổi mà tôi đọc được không chạm các điều dẫn dưới đây. Còn một điểm chưa rõ, ghi ở mục 13.

### Luật trả lời gì

| Câu hỏi | Luật nói gì | Điều đang áp dụng | Điều áp dụng từ 01/7/2027 |
| --- | --- | --- | --- |
| Thế nào là nhà có sẵn? | Xây xong **và** đã nghiệm thu. Thiếu một trong hai là hình thành trong tương lai | Kinh doanh, Điều 3 khoản 4–5. Nhà ở, Điều 2 khoản 23–24 | Kinh doanh, Điều 2 khoản 4–5. Nhà ở, Điều 2 khoản 24–25 |
| Chưa có sổ thì có phải chưa hình thành? | Không. Hai định nghĩa trên không nhắc tới sổ. Luật mới còn kể riêng loại nhà có sẵn mà chưa có giấy chứng nhận | Kinh doanh, Điều 3 khoản 4 | Kinh doanh, Điều 38 khoản 1 điểm b |
| Bàn giao được khi nào? | Chỉ sau khi nghiệm thu | Nhà ở, Điều 37 khoản 4. Công trình không phải nhà ở: Kinh doanh, Điều 27 khoản 2 | Nhà ở, Điều 25 khoản 3. Công trình không phải nhà ở: Kinh doanh, Điều 22 khoản 2 |
| Nhà chưa hình thành đem bán cần gì? | Đã khởi công, chung cư xong móng, nằm trong dự án được duyệt | Kinh doanh, Điều 24 khoản 1, 3, 5 | Kinh doanh, Điều 19 khoản 1, 3, 5 |
| Chủ đầu tư được nhận cọc tới đâu? | Không quá 5% giá, và chỉ khi nhà đã đủ điều kiện bán | Kinh doanh, Điều 23 khoản 5 | Kinh doanh, Điều 18 khoản 5 |
| Nhà cho thuê? | Không cần sổ, nhưng phải an toàn và đủ điện nước, trừ khi hai bên thoả thuận khác | Nhà ở, Điều 160 khoản 2–3 | Nhà ở, Điều 118 khoản 3–4 |
| Môi giới phải nói gì với khách? | Cung cấp thông tin đầy đủ, trung thực | Kinh doanh, Điều 65 | Kinh doanh, Điều 43 khoản 3 |
| Sơ cấp, thứ cấp là gì? | Luật không có hai chữ ấy, chỉ phân theo người bán: chủ đầu tư bán, hay người mua chuyển nhượng hợp đồng | Kinh doanh, Điều 23 khoản 1 và Điều 49 | Kinh doanh, Điều 18 khoản 1 và Điều 38 |
| «Dự án bất động sản» là gì? | Dự án đầu tư xây dựng được nhà nước chấp thuận để kinh doanh | Kinh doanh, Điều 3 khoản 3 | Kinh doanh, Điều 2 khoản 3 |

Cả bốn luật đều lấy mốc nghiệm thu, nên luật này không phải sửa khi hai luật mới có hiệu lực. Hai luật mới đổi một chữ: «nghiệm thu đưa vào sử dụng» thành «nghiệm thu hoàn thành». Phép thử của ta chỉ hỏi đã nghiệm thu chưa, nên đúng với cả hai cách viết.

## 6. Thông lệ thị trường

- **Việt Nam:** trang dự án lọc theo «Đã bàn giao, Đang mở bán, Sắp mở bán» (một trang danh mục dự án). Đó là trạng thái của dự án, không phải của căn. Sơ cấp, thứ cấp được hiểu là bán lần đầu hay bán lại (một trang rao tin).
- **Dubai:** chưa xây hay sẵn ở là một trục, mua của chủ đầu tư hay mua lại là trục khác ([Property Finder](https://www.propertyfinder.ae/blog/off-plan-properties)).
- **Mỹ:** nhà mới xây và năm xây tính theo giấy cho phép sử dụng ([Canopy MLS](https://support.canopymls.com/kb/article/96-how-to-list-new-construction-in-canopy-mls/)).

## 7. Inventory hôm nay vướng ở đâu với nhà chưa hình thành

| Chỗ | Hôm nay | Căn cứ trên bản chính |
| --- | --- | --- |
| Gửi cho khách, nút «Đưa lên Đang bán» | Thiếu Hiện trạng thì không gửi được. Căn chưa xây phải ghi «Để trống», lẫn với căn trống thật | `src/modules/listings/ready.ts:10`, `src/modules/sharing/pick.ts:14-19`, `src/modules/sharing/create-share-link.ts:86-92` |
| Mức đủ của hồ sơ | Tính Hiện trạng cho mọi căn, nên căn chưa xây luôn thiếu một mục | `src/modules/listings/record.ts:8-14, 60-74` |
| Trang khách | Có chín ô, không ô nào nói nhà chưa xây xong | `src/modules/sharing/public-unit.ts:15-25` |
| Nạp tệp | Từ điển chưa có chữ nào về bàn giao hay nhận nhà. Cột «Đã/Chưa bàn giao» thành trường riêng kiểu có, không của sàn | `src/modules/imports/known-words.ts:78-83`, `src/modules/imports/guess.ts:63-68, 381-386` |

Nội thất thì không vướng: nhà chưa xây vẫn trả lời được theo chuẩn bàn giao trong hợp đồng.

## 8. Ba hàng đang chạy: không phải đổi

| Hàng | Chạm việc này ở đâu | Có khớp luật không |
| --- | --- | --- |
| NT-D | Tệp không có cột hoàn thiện thì tìm số tầng ở cột có chữ «bàn giao» (`src/modules/imports/supplement.ts:80-85`). Chỉ lấy con số đứng trước chữ «tầng», nên cột «Đã/Chưa bàn giao» không bị đọc sai | Khớp |
| DT-9 | Không chạm | Khớp |
| DT-11 | Lấy tên, phường, chủ đầu tư, số toà từ VNRE; không lấy tình trạng | Khớp |

Đọc ở đầu nhánh: NT-D `0636ce7fa`, DT-9 `1cbe34f3c`, DT-11 `6b98c0266`. Sau đó NT-D lên `8c2228f15` và DT-9 lên `3073837b1`; đã xem lại, các commit mới chỉ thêm tài liệu và ảnh nghiệm thu, không đổi mã.

## 9. Đề xuất cách dựng, chưa phải luật

- **Màn chỉ có hai chữ.** Ai nói rõ hơn thì lưu thêm: chưa xây, đang xây, mới xây xong. Chỉ nghe «chưa hình thành» thì lưu là đang xây, vì luật buộc khởi công rồi mới được bán.
- **Máy chỉ điền «Đã hình thành» khi có một trong ba dấu hiệu:** đã bàn giao, đang có người ở, căn hộ đã có sổ. Người sửa được.
- **Không suy từ các chữ này:** «HĐMB», «chờ sổ», «chưa bàn giao», «đã hoàn thiện», «sẵn sàng bàn giao», và sổ chỉ ghi đất. VNRE cũng không tính «Đã hoàn thiện» là xong (chủ kho chốt 05/12, `pipeline/mappings.yaml:1051`).
- **Lấy theo toà:** dùng khuôn «đường của dãy, căn ghi riêng khi khác» đã có (`ontology/entities/Building.yaml:31-35`). Giá trị sàn gõ thắng danh mục (`ontology/entities/Listing.yaml:146-148`). Toà xong thì sửa một chỗ, mọi căn lấy theo đổi cùng.
- **Nạp tệp phân biệt theo chữ trong ô, không theo tên cột:** «bàn giao thô» là Hoàn thiện; «đã bàn giao», «nhận nhà quý 3/2027» là ô này.
- **Nhãn gợi ý:** ô «Tình trạng xây»; hai giá trị «Đã hình thành», «Chưa hình thành»; ngày «Dự kiến nhận nhà». Đều trong 17 ký tự (`design/language.md:19`). Tránh nhãn «Bàn giao», vì đang là nút chuyển căn giữa nhân viên (`ontology/labels.yaml:837-866`).
- **Văn bản pháp lý** dùng đúng chữ của luật: «nhà ở có sẵn», «nhà ở hình thành trong tương lai».

**Câu để dành cho Cổng Phạm vi của hàng làm việc này**

1. Chưa có ngày dự kiến thì có được gửi cho khách không?
2. Sàn đặt tình trạng cho cả toà một lần ở màn nào?
3. Chữ trên trang khách là gì?

## 10. Việc cho lộ trình

1. **Một hàng cho ô này:** khái niệm, nhãn, hồ sơ căn, lọc ở Bảng hàng, luật Sẵn sàng bán, mức đủ, trang khách.
2. **Nạp tệp hiểu chữ bàn giao và ngày nhận nhà.** Nên xong trước NT-R, để NT-R tách được «HĐMB, chưa bàn giao» vào hai ô.
3. **Xin VNRE tình trạng theo toà.** VNRE đã có chỗ ghi ở cấp toà (`pipeline/mappings.yaml:1093, 1098, 1105`), còn cửa dự án chỉ trả ở cấp dự án (`data-api/src/routes/projects.ts:83`). Xin cùng lúc với dữ liệu toà để khỏi xin hai lần.

DT-12 không phải chờ, vì nhà ngoài dự án phần lớn đã xây xong (suy ra).

**Để sau: sơ cấp, thứ cấp.** RESO không có. VNRE đã có khái niệm riêng (`CONTEXT.md:485-486`). Người dùng đầu của ta làm hàng thứ cấp (Quỹ hàng, `docs/product/tham-chieu.md:15`), nên chỉ thêm khi có sàn bán hàng của chủ đầu tư.

## 11. Giá nếu làm sau

- **«Để trống» mất nghĩa.** Mỗi căn chưa xây gửi cho khách phải ghi «Để trống». Sau này không tách được chúng khỏi căn trống thật, phải hỏi lại từng căn.
- **Khách không được báo** nhà chưa xây xong, trừ khi người gửi tự viết thêm.
- **Cột bàn giao nằm rải ở từng sàn.** Mỗi sàn một trường riêng, sau phải ghép lại từng sàn.

Giá này nhỏ khi sàn chỉ làm khu đã bàn giao. Nó tăng ngay khi có sàn đưa hàng đang xây vào.

## 12. Lời chốt của chủ kho

Câu đã hỏi: «Bạn **Chốt** luật nhà đã hình thành, chưa hình thành năm câu ở trên, hay **Sửa thêm**? Tôi khuyên Chốt.»

Lời đáp lúc 09:22 ngày 23/12, chép đúng chữ trong bản ghi phiên:

> «Chốt»

Không còn câu nào chờ chủ kho ở phần này. Ba câu ở cuối mục 9 để dành cho Cổng Phạm vi của hàng làm việc này.

**Dòng `sources` gợi ý cho trang quyết định:**

- `user, 2026-12-23 08:45 (phiên hỏi đáp: yêu cầu làm rõ «Nhà đã hình thành và Nhà chưa hình thành»)`
- `user, 2026-12-23 09:22 (cùng phiên: «Chốt», trả lời câu chốt luật nhà đã hình thành, chưa hình thành năm câu)`

## 13. Chắc tới đâu

- **Đọc thấy trong mã:** mọi điều có kèm đường dẫn. Bản chính là `baa0d969c`, VNRE là `10fe98185`. Chưa chạy thử màn nào.
- **Suy ra:**
  - Cột «Đã/Chưa bàn giao» thành trường có, không (mục 7), đọc từ luật đoán kiểu cột.
  - Khách không thấy tình trạng xây: đọc từ danh sách ô được ra trang khách.
  - Chưa đếm được sàn đang có bao nhiêu căn chưa xây, vì không mở cơ sở dữ liệu.
- **Luật:**
  - Cả bốn luật đọc toàn văn từ nguồn của Nhà nước (mục 5). Trang đăng luật kinh doanh mới không ghi số hiệu. Số 56/2026/QH16 của Luật Nhà ở mới lấy từ tiêu đề một trang trong kết quả tìm kiếm, chưa mở được trang ấy.
  - **Điểm chưa rõ:** cơ sở dữ liệu quốc gia ghi hai luật 2023 «hết hiệu lực một phần» từ 01/6/2026 mà không nêu phần nào.
  - Những gì đã đọc đều không chạm các điều ở mục 5. Luật Nhà ở: bản hợp nhất gồm đủ các luật đã sửa nó, hai định nghĩa còn nguyên. Luật kinh doanh: Luật 43/2024 chỉ đổi ngày hiệu lực, Luật 47/2024 chỉ đổi chữ về quy hoạch ở các điều khác ([bản đọc ở caselaw.vn](https://caselaw.vn/van-ban-phap-luat/411490-luat-quy-hoach-do-thi-va-nong-thon-so-47-2024-qh15-ngay-26-11-2024-cua-quoc-hoi)).
  - Dù phần chưa rõ ấy là gì, phép thử vẫn đứng, vì hai luật mới vẫn lấy mốc nghiệm thu.
  - Đọc để đặt tên và đặt ô, không thay ý kiến luật sư.
