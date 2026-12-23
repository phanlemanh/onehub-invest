# Luật loại hình nhà ở: chủ kho ĐÃ CHỐT ngày 23/12/2026

> Bản chép ngày 23/12/2026 từ ghi chú của phiên hỏi đáp bên onehub-inventory, gửi kèm [README](README.md) của thư mục này.
> Phần «đã chốt» là lời Mạnh; phần còn lại là căn cứ và đề xuất. Đường dẫn dạng `ontology/…`, `src/…`, `wiki/…` là của kho
> onehub-inventory; mã hàng như 3i, NT-D, DT-9, DT-11, DT-12, DTH4–DTH7, BHH2 cũng của kho ấy. Đã bỏ liên kết và tên của trang rao tin thương mại.

Ghi ngày 23/12/2026 cho phiên điều phối, từ phiên hỏi đáp về định danh căn, tin và dự án. Phiên ấy chỉ đọc: chưa đổi ontology, mã hay lộ trình.

**Ba điều cần biết trước**

- NT-D, DT-9 và DT-11 **không phải đổi gì** vì luật này (mục 5).
- Hàng **3i** có một điều phải giữ từ đầu, nếu không các góc nhìn đã lưu sẽ ra trống khi chữ đổi (mục 4).
- Chủ kho chốt lúc 08:45 (mục 7). Năm câu ở mục 1 là phần đã chốt; các mục khác là căn cứ và đề xuất cách làm.

## 1. Lời chủ kho và luật đã chốt

Lời lúc 07:52, chép đúng chữ trong bản ghi phiên:

> «Tạm chốt. Một điểm nữa đó là loại hình nhà ở và tôi muốn rà lại giữ RESO là chuẩn, chỉ chấp nhận bổ sung thêm nếu đặc trưng riêng của thị trường Việt Nam mà RESO không có, về từ nhãn để hiển thị thì có thể thiết lập trong ứng dụng để hiển thị theo cách gọi ngôn ngữ riêng của mỗi sàn, địa phương. Hãy rà soát.»

Chữ trong bản ghi là **«giữ RESO là chuẩn»**, không phải «giữa». Đã soi từng ký tự; ai trích lại thì dùng chữ này.

Luật đã chốt, đúng như đã gửi chủ kho lúc 08:29:

1. **Loại chuẩn lấy đúng từ RESO**, không thêm gì vào danh sách ấy.
2. **Tên Việt Nam mà RESO không có thì nằm ở tầng dưới**, mỗi tên gắn với đúng một loại chuẩn. Ngày 10/12 chủ kho đã duyệt năm tên: liền kề, shophouse, song lập, tứ lập, đơn lập. Thêm officetel và condotel khi có sàn bán.
3. **Nhà phố hay biệt thự là do cách xây.** Sát nhau thành dãy là nhà phố; đứng riêng, ghép hai hay ghép bốn là nhóm biệt thự. Mặt phố hay trong ngõ không đổi loại, vì loại đường đã có ô riêng.
4. **Đất nhận bằng nhóm Đất của RESO**, bỏ tên con đang mượn sai.
5. **Chữ hiển thị do mỗi sàn đặt**, có gợi ý sẵn theo miền. Trang khách giữ chữ chung.

## 2. Từng loại hình và ô RESO nhận nó

Mọi liên kết là trang RESO Data Dictionary 2.1, mở được ngày 23/12.

### Căn trong toà

| Môi giới gọi | Loại chuẩn | Phân biệt thêm bằng | RESO có từ riêng? |
| --- | --- | --- | --- |
| Căn hộ, nhà tập thể cũ, chung cư mini bán từng căn | [Condominium](https://dd.reso.org/DD2.1/lookups/PropertySubType/Condominium/) | | Có |
| Studio, penthouse | Condominium | Kiểu căn: [Studio](https://dd.reso.org/DD2.1/lookups/UnitTypeType/Studio/), [Penthouse](https://dd.reso.org/DD2.1/lookups/UnitTypeType/Penthouse/) | Có, là kiểu căn chứ không phải loại hình |
| Căn thông tầng («duplex») | Condominium | [Levels](https://dd.reso.org/DD2.1/Property/Levels/): hai tầng | Có, nhưng không phải từ `Duplex` |
| Căn hộ dịch vụ trong toà một chủ, từ năm căn, chỉ cho thuê | [Apartment](https://dd.reso.org/DD2.1/lookups/PropertySubType/Apartment/) | | Có. Inventory chưa có giá trị này |
| Officetel | Condominium | Công trình: [Office](https://dd.reso.org/DD2.1/lookups/StructureType/Office/) hoặc [Mixed Use](https://dd.reso.org/DD2.1/lookups/StructureType/Mixed%20Use/) | **Không.** Thêm tên ở tầng dưới |
| Condotel | Condominium | Công trình: [Hotel/Motel](https://dd.reso.org/DD2.1/lookups/StructureType/Hotel%2FMotel/) | **Không.** Thêm tên ở tầng dưới |

### Nhà thấp tầng

| Môi giới gọi | Loại chuẩn | Phân biệt thêm bằng | RESO có từ riêng? |
| --- | --- | --- | --- |
| Nhà phố, nhà ống, nhà mặt phố, nhà trong ngõ | [Townhouse](https://dd.reso.org/DD2.1/lookups/PropertySubType/Townhouse/) | Loại đường, đã có ô riêng | Có |
| Liền kề | Townhouse | Vách chung: [từ hai vách](https://dd.reso.org/DD2.1/lookups/CommonWalls/2%2B%20Common%20Walls/), [đầu dãy](https://dd.reso.org/DD2.1/lookups/CommonWalls/End%20Unit/) | Có |
| Shophouse có đất riêng | Townhouse | Công trình: [Mixed Use](https://dd.reso.org/DD2.1/lookups/StructureType/Mixed%20Use/) | **Không.** Tên đã duyệt 10/12 |
| Đơn lập, nhà vườn, nhà cấp bốn đứng riêng | [Single Family Residence](https://dd.reso.org/DD2.1/lookups/PropertySubType/Single%20Family%20Residence/) | [Không vách chung](https://dd.reso.org/DD2.1/lookups/CommonWalls/No%20Common%20Walls/) | Có |
| Song lập | Single Family Residence | [Một vách chung](https://dd.reso.org/DD2.1/lookups/CommonWalls/1%20Common%20Wall/) | **Không** cho nửa căn đang bán. Tên đã duyệt 10/12 |
| Tứ lập | Single Family Residence | [Từ hai vách chung](https://dd.reso.org/DD2.1/lookups/CommonWalls/2%2B%20Common%20Walls/) | **Không** cho một phần tư đang bán. Tên đã duyệt 10/12 |

### Đất

| Môi giới gọi | Loại chuẩn | Phân biệt thêm bằng | RESO có từ riêng? |
| --- | --- | --- | --- |
| Đất nền, đất ở | Nhóm [Land](https://dd.reso.org/DD2.1/lookups/PropertyType/Land/), loại con để trống | Mục đích đất: [Residential](https://dd.reso.org/DD2.1/lookups/CurrentOrPossibleUse/Residential/) | Có |
| Đất nông nghiệp | Nhóm Land, loại con để trống | Mục đích đất: [Agricultural](https://dd.reso.org/DD2.1/lookups/CurrentOrPossibleUse/Agricultural/) | Có |
| Đất thương mại chưa xây | [Unimproved Land](https://dd.reso.org/DD2.1/lookups/PropertySubType/Unimproved%20Land/) | | Có. Đây mới là nghĩa đúng của từ này |

### Hàng thương mại và loại khác, ngoài phạm vi hôm nay

| Môi giới gọi | Loại chuẩn |
| --- | --- |
| Shop chân toà, ki-ốt, mặt bằng bán hàng | [Retail](https://dd.reso.org/DD2.1/lookups/PropertySubType/Retail/) |
| Văn phòng | [Office](https://dd.reso.org/DD2.1/lookups/PropertySubType/Office/) |
| Kho, xưởng | [Warehouse](https://dd.reso.org/DD2.1/lookups/PropertySubType/Warehouse/), [Industrial](https://dd.reso.org/DD2.1/lookups/PropertySubType/Industrial/) |
| Khách sạn, nhà nghỉ | [Hotel/Motel](https://dd.reso.org/DD2.1/lookups/PropertySubType/Hotel%2FMotel/) |
| Cả toà từ năm căn, bán nguyên toà | [Multi Family](https://dd.reso.org/DD2.1/lookups/PropertySubType/Multi%20Family/) |
| Chỗ đậu xe | [Deeded Parking](https://dd.reso.org/DD2.1/lookups/PropertySubType/Deeded%20Parking/) |
| **Phòng trọ, phòng cho thuê lẻ** | **RESO thiếu hẳn.** VNRE đã tự khai `Room` |

### RESO thiếu ở đâu

- **Thiếu hẳn:** chỉ có phòng trọ. Để tới khi làm cho thuê phòng.
- **Thiếu từ riêng nhưng ghép được:** officetel, condotel, shophouse, song lập, tứ lập. Vì vậy chúng nằm ở tầng dưới, không thêm vào danh sách RESO.

### Ba từ RESO dễ dùng sai nghĩa

- **`Unimproved Land`**: RESO chỉ dùng cho đất thương mại, còn cả ba kho đang ghi mọi loại đất bằng từ này. Đây là chỗ sai duy nhất đang có trong dữ liệu.
- **[`Duplex`](https://dd.reso.org/DD2.1/lookups/PropertySubType/Duplex/), [`Quadruplex`](https://dd.reso.org/DD2.1/lookups/PropertySubType/Quadruplex/)**: là cả ngôi nhà có hai hay bốn căn độc lập. Không dùng cho song lập, tứ lập hay căn thông tầng.
- **`Apartment`**: chỉ dùng cho thuê, không dùng cho căn hộ để bán.

### Hai lưu ý cho người dựng

- **Officetel, condotel xếp cùng căn hộ là theo cách bán, không theo pháp lý.** RESO chỉ đặt `Condominium` ở nhóm nhà ở, còn quy chuẩn chung cư của ta không coi hai loại này là căn hộ để ở. Tên ở tầng dưới giữ phần khác ấy, nên khi có sàn bán thì phải thêm tên, không gộp im lặng vào căn hộ.
- **Chú thích ở `ontology/entities/Unit.yaml:28-30` nói `CommonWalls` và `LotFeatures` mang nghĩa khác.** Đọc lại RESO thì `CommonWalls` đếm đúng số vách chung của căn đang bán, và [`LotFeatures`](https://dd.reso.org/DD2.1/Property/LotFeatures/) có sẵn lô góc, lô giữa. Hai ô riêng của ta vẫn dùng được, nhưng quy đổi sang RESO được khi trao đổi ra ngoài. Sửa chú thích khi có hàng chạm tệp ấy.

## 3. Nhãn riêng theo sàn

### Hôm nay, trên bản chính

| Chỗ | Có theo chữ của sàn? | Căn cứ |
| --- | --- | --- |
| Tiêu đề cột ở Bảng hàng, hồ sơ căn, Hôm nay | Có, với tám tên | `src/modules/company-config/layer-types.ts:12-21` |
| Tên trường «Loại hình» và tên từng loại | **Không** | `src/app/(app)/unit-attribute-words.ts:12-19`, `src/app/(app)/inventory/page.tsx:152-157` |
| Nạp tệp, tên cột | Có, với tám tên ấy | `src/modules/imports/mark.ts:518-529` |
| Nạp tệp, chữ trong ô | Có, qua từ điển giá trị của sàn; chỉ một chiều đọc vào | `src/modules/imports/cell-value.ts:126-153` |
| Trang khách và bài chép | Không, và phải giữ như vậy | `ontology/entities/CompanyLabel.yaml:2-4`, `src/app/(app)/public-unit-words.ts:8-14` |
| Bộ lọc và góc nhìn đã lưu theo loại hình | Chưa có cột này trên Bảng hàng | xem mục 4 |

Quỹ hàng đã cho sàn đặt tên từng loại hình, chủ kho duyệt 09/11 (`_acceptance/loai-hinh-trong-cach-goi/contract.md:23-61`). Inventory chép được luật ấy.

### Còn thiếu

1. **Thêm tên vào danh sách được đổi:** «Loại hình», bốn loại chuẩn, năm tên thấp tầng, và hai tên ngõ. Bảng nhãn nhận sẵn mọi khái niệm (`db/migrations/010_lop_rieng_cua_san.sql:12`), nên không cần migration.
2. **Các màn đọc tên loại qua chữ của sàn.**
3. **Chặn tên trùng.** Tên riêng của một loại không được trùng tên chung hay tên đang dùng của loại khác.
4. **Nạp tệp hiểu tên riêng của loại hình**, như đang hiểu tên riêng của cột.
5. **Bộ gợi ý theo miền**, ví dụ ngõ và hẻm. Chỉ là chữ điền sẵn để sàn nhận hoặc sửa.

Giới hạn: mỗi sàn một bộ chữ. Sàn có chi nhánh ở hai miền dùng chung một bộ (`design/language.md:39`).

### Đổi nhãn thì các chỗ khác đi theo ra sao (đề xuất)

- **Dữ liệu:** không đổi. Căn vẫn lưu loại chuẩn, nên làm lúc nào cũng được.
- **Tệp nhập:** đọc được cả chữ chung lẫn chữ của sàn. Hôm nay máy đọc chữ chung trước chữ của sàn, nên nếu cho đặt tên trùng thì ô sẽ vào nhầm loại mà không hỏi. Vì vậy cần ý 3 ở trên.
- **Trang khách và bài chép:** luôn dùng chữ chung.
- **Bộ lọc, góc nhìn đã lưu, đường dẫn chia sẻ:** giữ loại chuẩn, chỉ phần hiện ra là chữ của sàn.

## 4. Điều hàng 3i phải giữ

**Cột Loại hình phải giữ loại chuẩn trong ô và hiện chữ qua bảng nhãn của cột, như cột Đầu chủ của BH-6.**

- **Hôm nay:** bản dựng sẵn của cột này, mới bật được khi phát triển, đặt thẳng chữ «Biệt thự» vào ô (`src/modules/listings/ui/attribute-cells.ts:62-67, 89`).
- **Hệ quả nếu dùng nguyên bản ấy:** bộ lọc so đúng chữ trong ô (`src/components/candidate/grid-view.ts:230-234`), và góc nhìn đã lưu cất bộ lọc (`db/migrations/011_goc_nhin_bon_thu.sql:8-16`). Sau này sàn đổi tên, hay ta sửa chữ «Biệt thự», thì các góc nhìn ấy ra trống.
- **Khuôn có sẵn:** `valueLabels` ở `src/modules/listings/ui/inventory-rows.ts:111-130` và `src/modules/listings/ui/filter-address.ts:44-49`.

Hệ quả trên suy ra từ mã, chưa chạy thử. 3i mở ngay sau NT-D, nên đây là chỗ gần nhất.

## 5. Ba hàng đang chạy: không phải đổi

| Hàng | Chạm loại hình ở đâu | Có khớp luật không |
| --- | --- | --- |
| NT-D | Nhớ loại hình của dự án sàn hay làm, bằng đúng bốn giá trị hiện có. Chữ «shophouse», «liền kề» trong tệp đọc ra nhà phố | Khớp |
| DT-9 | Thêm ràng buộc: căn hộ luôn có toà, loại khác thì không bắt buộc | Khớp. Officetel, condotel là căn trong toà; nhà phố, biệt thự, đất thì không cần |
| DT-11 | Không chạm | Khớp |

Đọc ở đầu nhánh: NT-D `b94c9f7aa`, DT-9 `1cbe34f3c`, DT-11 `6b98c0266`.

**Một điều để nhớ, không chặn:** NT-D thêm một chỗ nữa ghi `Unimproved Land`. Hàng sửa ô Đất phải đổi cùng lúc:

- ba bảng: `007_danh_muc_nhu_invest.sql:70`, `020_tin_rao_gia_tri_rieng.sql:20`, và `066_boi_canh_va_vung_lam_viec.sql:16-17` của NT-D;
- hai khuôn trao đổi: `docs/contracts/catalog-source/v1.schema.json:173`, `docs/contracts/catalog-confirmation/v1.schema.json:91`;
- ontology: `Unit.yaml:23, 113-114`, `Listing.yaml:64`, `CompanyWorkArea.yaml:21` của NT-D, `labels.yaml:536-540`.

## 6. Giá nếu làm sau

- **Đất: càng để càng đắt.** Nên sửa trước DT-12, vì hàng ấy đưa đất nền thật vào. Để sau thì phải đổi cả dữ liệu của sàn lẫn khuôn trao đổi với VNRE.
- **Shophouse: hai kho nói khác nhau.** VNRE xếp mọi shophouse vào hàng thương mại (chủ kho duyệt 18/11). Inventory xếp shophouse thấp tầng vào nhà phố (chủ kho duyệt 10/12). Cần khớp trước khi Inventory lấy loại hình từ VNRE; DT-11 chưa lấy.
  *(VNRE đính chính 23/12, DA82: kho có hai cách chứ không xếp mọi shophouse là hàng thương mại, xem [README mục 8](README.md#8-đính-chính-của-kho-này).
  Từ 14:06 ngày 23/12 luật hai bên đã khớp; mã VNRE đổi sau DA12 thấp tầng mỗi nhà một toà.)*
- **Officetel, condotel: chưa vội.** Căn nào lỡ ghi là căn hộ thì sau phải hỏi lại từng căn.
- **Tên theo sàn: lúc nào cũng được**, miễn 3i giữ đúng mục 4.

## 7. Lời chốt của chủ kho

Câu đã hỏi: **Chốt luật loại hình năm câu ở mục 1, hay Sửa thêm?** Khuyên: **Chốt**.

Lời đáp lúc 08:45 ngày 23/12, chép đúng chữ trong bản ghi phiên:

> «Chốt và còn hạng mục cuối tôi cũng muốn làm rõ đó là Nhà đã hình thành và Nhà chưa hình thành (Hay gọi dự án) Hãy dùng nguyên tắc gốc, chuẩn reso, luật việt nam, thông lệ thị trường để đề xuất.»

Phần sau chữ «Chốt» là việc mới, trả lời ở tệp [da-chua-hinh-thanh.md](da-chua-hinh-thanh.md).

Từ lời chốt này trả lời luôn được câu còn treo của BHH2: liền kề và shophouse vào thẻ Nhà phố; song lập, tứ lập, đơn lập vào thẻ Biệt thự.

## 8. Chắc tới đâu

- **Đọc thấy trong mã:** mọi điều có kèm đường dẫn. Bản chính là `baa0d969c`.
- **Suy ra:**
  - Góc nhìn ra trống khi đổi chữ (mục 4).
  - Danh mục chung gần như chưa có lô đất nào, vì đường nạp chỉ ghi nhà ở (`src/modules/catalog/catalog-file.ts:253-254`). Chưa mở cơ sở dữ liệu để đếm.
  - Nhà ống có tường riêng vẫn tính là nhà dãy. RESO viết «chung vách», tiêu chuẩn của ta viết «sát nhau thành dãy».
- **Chưa đọc được bản gốc:** quy chuẩn chung cư đọc qua [bản chép](https://thietbipcccbinhduong.com/qcvn-04-2021-bxd-quy-chuan-nha-chung-cu/), tiêu chuẩn nhà liền kề qua [trang trích lại](https://luatvietnam.vn/dat-dai-nha-o/nha-lien-ke-la-gi-567-90237-article.html). Luật Nhà ở mới có hiệu lực từ 01/7/2027, mới đọc qua [bản tóm lược](https://luatvietnam.vn/dat-dai/luat-nha-o-2026-so-56-2026-qh16-459284-d1.html).
- **Ví dụ chữ theo miền** là hiểu biết chung, chưa có nguồn. Người ở sàn phải soát.
