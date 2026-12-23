# Bốn luật dữ liệu chung của Inventory và VNRE, chốt ngày 23/12/2026

Mạnh chốt bốn luật này ở kho onehub-inventory và yêu cầu gửi sang đây để hai sản phẩm nói cùng một điều. Gói này chỉ là tài liệu:
**chưa đổi mã, `pipeline/mappings.yaml`, `CONTEXT.md` hay ROADMAP của kho này.** Mục 6 là danh sách chỗ đang lệch, để kho này xếp hàng.

> **Kho này thêm, 23/12 (DA82 sổ luật theo bốn luật chung).** Bốn luật nay đã vào ROADMAP §3 mục 81, `CONTEXT.md` và ba ADR; mã và
> `pipeline/mappings.yaml` chưa đổi. Gói có bốn chỗ sai và vài câu dễ hiểu nhầm, đính chính ở [mục 8](#8-đính-chính-của-kho-này). Mục 1–7 giữ
> nguyên chữ lúc gửi.

Lời Mạnh ngày 23/12, chép đúng chữ:

- Yêu cầu gửi: «vnre cũng là một dự án của tôi họ onehub nên gửi tất cả luật đã chốt cùng dữ liệu hành chính kèm những tài liệu
  liên quan (nếu có) đến kho để vnre đồng bộ.»
- Danh bạ phường, xã: «Nên dùng chung danh bạ phường xã để khi đồng bộ nhất quán.»
- Luật dự án và luật địa lý, 09:24: «Chốt luôn hai luật dự án và phân vùng địa lý»
- Luật loại hình, 08:45: tin mở đầu bằng «Chốt». Luật nhà đã, chưa hình thành, 09:22: «Chốt»

| Tệp | Có gì |
| --- | --- |
| Trang này | Luật dự án đầy đủ, ba luật kia rút gọn, danh bạ phường xã, chỗ lệch |
| [dia-ly.md](dia-ly.md) | Phân vùng địa lý: sáu ý, ánh xạ RESO, nguồn danh sách, cách đọc địa chỉ cũ |
| [loai-hinh.md](loai-hinh.md) | Loại hình: năm câu, bảng từng loại sang RESO |
| [da-chua-hinh-thanh.md](da-chua-hinh-thanh.md) | Nhà đã, chưa hình thành: năm câu, ca khó, điều luật kèm ngày hiệu lực |

Trang quyết định bên Inventory: 0097 (dự án, địa lý), 0098 (loại hình), 0099 (đã, chưa hình thành), ở
[PR 386 của onehub-inventory](https://github.com/phanlemanh/onehub-inventory/pull/386). Lúc gửi gói này PR ấy còn nháp và 0099 đang viết.

## 1. Luật dự án (đã chốt)

«Dự án» là tên thị trường gọi, không phải một cấp. Với mỗi tên, hỏi lần lượt và dừng ở câu «có» đầu tiên:

| | Hỏi | Có thì là | Ví dụ |
| --- | --- | --- | --- |
| 1 | Có quyết định đầu tư riêng, hoặc do chủ đầu tư khác đứng tên mở bán? | **Dự án**, kể cả khi nằm trong dự án khác | Ocean Park 1, Masteri Waterfront |
| 2 | Chỉ là tên gom nhiều dự án? | **Khu lớn**, chỉ để tìm và lọc | Ocean Park |
| 3 | Là một khối nhà có dãy số căn riêng? | **Toà** | S1.05 |
| 4 | Là nhóm toà hoặc nhà trong một dự án? | **Phân khu**, một cấp, lấy nhóm gần toà nhất | The Sapphire, The Sakura |
| 5 | Chỉ là đợt mở bán hoặc loại hàng? | Tên gọi khác, không phải cấp | «… Thấp tầng» |
| 6 | Chưa đủ căn cứ? | Dự án riêng của sàn, giữ chữ sàn gõ | Khu tập thể cũ |

- Căn là đơn vị bán riêng hoặc cho thuê riêng được, kể cả căn chỉ cho thuê.
- Dự án một toà vẫn lưu cả dự án lẫn toà. Mã không chứa tên, và cấp đổi được về sau.
- Sang RESO: dự án vào `SubdivisionName`, phân khu vào `ComplexName`, toà vào `BuildingName`. Khu lớn không có ô riêng.
- **«Chủ đầu tư khác» là bên đứng tên mở bán, không phải công ty đứng sau.** Câu này thay câu ngày 10/12 «So chủ đầu tư theo mã số
  doanh nghiệp». Tên và mã số công ty vẫn lưu, như một thông tin.
- Inventory không dùng cấp cụm: S1 chỉ là phần đầu của tên toà S1.05, nên S1.05 thuộc The Sapphire.

## 2. Luật phân vùng địa lý (đã chốt)

1. Chỉ có hai cấp là tỉnh và phường, xã, theo danh sách nhà nước.
2. Đường ghi riêng, không nằm dưới phường.
3. Mỗi nhà thuộc đúng một phường.
4. Nhà không bắt buộc có dự án.
5. Địa chỉ là tên gọi, không phải mã.
6. Số nhà chỉ dùng trong sàn. *(Luật cho phần mềm của sàn môi giới; bên này chỉ cần biết khi trao đổi dữ liệu.)*

## 3. Luật loại hình (đã chốt)

1. Loại chuẩn lấy đúng từ RESO, không thêm gì vào danh sách ấy.
2. Tên Việt Nam mà RESO không có thì nằm ở tầng dưới, mỗi tên gắn với đúng một loại chuẩn: liền kề, shophouse, song lập, tứ lập, đơn
   lập. Thêm officetel và condotel khi có sàn bán.
3. Nhà phố hay biệt thự là do cách xây. Sát nhau thành dãy là nhà phố (`Townhouse`); đứng riêng, ghép hai hay ghép bốn là nhóm biệt thự
   (`Single Family Residence`). Mặt phố hay trong ngõ không đổi loại.
4. Đất nhận bằng nhóm Đất của RESO (`PropertyType` = `Land`), bỏ tên con đang mượn sai.
5. Chữ hiển thị do mỗi sàn đặt, có gợi ý sẵn theo miền. Trang khách giữ chữ chung.

## 4. Luật nhà đã hình thành, chưa hình thành (đã chốt)

1. Một phép thử: nhà đã xây xong và nghiệm thu chưa? Rồi thì «Đã hình thành», chưa thì «Chưa hình thành». Không biết thì để trống, máy
   không đoán.
2. «Dự án» chỉ là nơi chốn. Không dùng chữ ấy để gọi nhà chưa hình thành.
3. Ghi ở toà hoặc dãy, căn lấy theo. Căn nào khác thì ghi riêng. Không gán một tình trạng cho cả dự án.
4. Giấy tờ và người bán là chuyện riêng. Chưa có sổ không có nghĩa là chưa hình thành.
5. Nhà chưa hình thành thì hỏi ngày dự kiến nhận nhà, không hỏi Hiện trạng. Trang khách nói rõ nhà chưa hình thành. Đất không dùng ô này.

## 5. Danh bạ phường, xã dùng chung

**Dữ liệu đã có sẵn ở kho này và đúng bản gốc, nên gói không chép thêm bản thứ hai.** Đo ngày 23/12:

| Phép so | Kết quả |
| --- | --- |
| `pipeline/data/dvhc/` (`xa.json`, `xa-cu.json`, `tinh-cu.json`) với bản gốc ở onehub-quy-hang `packages/core/src/address/du-lieu/` | Trùng từng byte cả ba tệp (sha256) |
| Số đơn vị | 34 tỉnh, thành phố; 3.321 đơn vị dưới tỉnh: 709 phường, 2.599 xã, 13 đặc khu |
| So với danh sách bản 01/07/2025 mà Mạnh gửi ngày 23/12 | Khớp đủ 3.321 mã và mã tỉnh, không thừa không thiếu |
| Khác ở bản 01/07/2025 | 22 nơi còn ghi là xã, nay là phường (12 ở Bắc Ninh, 10 ở Đồng Nai). Bản ở kho này mới hơn |

Bản 01/07/2025 không được chép vào đây: nó cũ hơn, và có thêm một cách chia khu thị trường chưa rõ ai có quyền, trong khi kho này công khai.

**Việc của danh bạ**

- **Sửa một tên:** mã `06325` (Lạng Sơn) đang là «xã Bắc Sơn», dính chữ «xã»; tên đúng là «Bắc Sơn». Lỗi có ở cả hai kho, nên sửa ở chỗ sinh
  tệp, đừng sửa một bên.
- **Lấy lại danh sách trước khi dùng cho việc mới:** Vĩnh Long đang trình lập 16 phường.

**Đề xuất cách dùng chung, chưa phải quyết định của Mạnh.** Lời Mạnh là nên dùng chung; đặt ở đâu và nối thế nào do Cổng Phạm vi chọn.

1. VNRE giữ bản gốc. Inventory hiện chưa có danh bạ phường, xã nên chưa phải gỡ gì.
2. VNRE trả danh bạ qua API: mã nhà nước, tên, loại, mã tỉnh, tên cũ kèm nơi nhận, và ngày của danh sách.
3. Inventory giữ một bản đồng bộ kèm ngày và mã băm, đọc phần đổi như cách làm với danh sách dự án.
4. Mọi nơi nối bằng mã nhà nước. Tên không đủ: 52 trên 168 phường, xã của TP.HCM và 35 trên 126 của Hà Nội trùng tên với một nơi ở tỉnh khác.

## 6. Chỗ kho này đang lệch với bốn luật

Đọc ở `main` ngày 23/12/2026. Chỉ đọc mã và tài liệu, chưa chạy thử và chưa đếm trong DB.

| | Chỗ | Đang ghi | Theo luật mới |
| --- | --- | --- | --- |
| 1 | `docs/ROADMAP.md:635` (§3 mục 39 Hỏi-2, sửa 10/12); `docs/research/nguyen-tac-phan-loai-du-an-1012.md:239`; `docs/research/thong-le-quoc-te-phan-cap-du-an-1012.md:46` | So chủ đầu tư theo mã số doanh nghiệp | So theo bên đứng tên mở bán |
| 2 | `CONTEXT.md:56`; L2 ở `docs/architecture/mo-hinh-danh-ba-du-an.md:256` | «mở bán riêng» đủ để thành dự án con | Chỉ là đợt mở bán của cùng chủ đầu tư thì không thành dự án |
| 3 | L11, `docs/architecture/mo-hinh-danh-ba-du-an.md:265`; `data-api/src/routes/properties.ts:161-164` | `ComplexName` là phân khu hay cụm gần toà nhất; toà nằm dưới cụm thì trả không kèm dự án | `ComplexName` là phân khu. Kho này giữ cấp cụm bên trong được, nhưng khi trả ra thì S1.05 thuộc The Sapphire và có dự án |
| 4 | `pipeline/mappings.yaml:508`, `:1210`; `data-api/src/contract/property.ts:79`; `data-api/src/contract/listing.ts:108`; `data-api/README.md:173`; ADR-0013 dòng 117 | Mọi loại đất ghi `Unimproved Land` | Nhóm `Land`, loại con để trống. RESO chỉ dùng `Unimproved Land` cho đất thương mại chưa xây |
| 5 | `pipeline/lib/thuoc-tinh-can-s16.mjs:7` (Mạnh duyệt Hỏi-4, 18/11), `pipeline/lib/yeu-cau.mjs:125`, `agent/src/agents/context-resolver.ts:76` xếp shophouse là mặt bằng; hai lời nhắc trong `agent/src/enrich/` xếp là nhà | Hai cách trong cùng một kho | Shophouse có đất riêng là nhà phố; shop chân toà là hàng thương mại |
| 6 | `pipeline/mappings.yaml:507` ghi nhà riêng là `Townhouse`; `:1208` để trống vì chưa phân biệt được | Hai chỗ khác nhau, chờ Q7 | Câu 3 của luật loại hình trả lời được Q7: phân theo cách xây |
| 7 | `developmentStatus` ở `/v1/projects` | Chữ tự do của nguồn, ở cấp dự án | Giữ làm huy hiệu của dự án được, nhưng không suy ra tình trạng của căn. Tình trạng nằm ở toà: `certificate_of_occupancy_yn` (`pipeline/mappings.yaml:1098`) đúng là phép thử của luật, nhưng dòng ấy đang cho ghi ở cả dự án và phân khu; theo luật thì chỉ ghi ở toà |

Dòng 5 đụng một quyết định cũ của Mạnh (18/11), nên khi mở hàng cần nêu lại cho Mạnh, không tự đổi.

## 7. Inventory cần gì từ API

[PR 843](https://github.com/phanlemanh/onehub-invest/pull/843) đã thêm tên khác và tỉnh (mã ISO). Còn thiếu:

1. **Mã phường của dự án**, đủ danh sách khi dự án nằm trên nhiều phường, và mã tỉnh của nhà nước. Hiện `city` chỉ là tên một phường, và để
   trống khi dự án nhiều phường mà chưa có phường chính. Mã đã có ở `areas.admin_code` (`db/migrations/084_danh_ba_dvhc.sql`), nhưng theo ghi chú
   của migration ấy thì cột còn ở máy thu tới khi được áp lên cloud.
2. **Danh bạ phường, xã** như mục 5.
3. **Dự án mẹ**, và **toà thuộc phân khu nào**.
4. **Tình trạng xây và ngày dự kiến nhận nhà theo toà.** Xin cùng lúc với dữ liệu toà để khỏi mở hai lần.

Không việc nào ở đây chặn PR 843.

## 8. Đính chính của kho này

Ghi ngày 23/12/2026 ở DA82, theo mục 4 của [bản rà kho](../ra-soat-bon-luat-chung-2312.md).

**Bốn chỗ sai**

| Chỗ | Gói ghi | Đúng là |
| --- | --- | --- |
| Mục 6 dòng 7 | `developmentStatus` là chữ tự do của nguồn | View chỉ trả `Complete` hoặc để trống (`db/migrations/164_project_public_profiles.sql:21-24`); ngày 23/12 cả 559 dự án đều trống. Từ đúng của RESO là `Completed` |
| Mục 6 dòng 5 | `agent/src/agents/context-resolver.ts:76` xếp shophouse là mặt bằng | Dòng ấy chỉ bắt chữ «shop house» viết rời, không bắt «shophouse» viết liền |
| Mục 7 ý 1 | `city` để trống khi dự án nhiều phường mà chưa có phường chính | Kho không có khái niệm phường chính: view lấy phường có mã nhỏ nhất, không để trống (`db/migrations/164_project_public_profiles.sql:54-60`). Ngày 23/12 chỉ chạm một dự án |
| [loai-hinh.md](loai-hinh.md) mục 6 | VNRE xếp mọi shophouse vào hàng thương mại | Kho có hai cách: tin S03 và hai lời nhắc model xếp là nhà, đúng như mục 6 dòng 5 ở trên |

**Nên đọc cho đúng**

- Mục 1: «không phải một cấp» là chữ người chép, không có trong lời chốt.
- Mục 1 dòng 4: nhóm mà tên chỉ là phần đầu tên toà thì không tính là nhóm gần toà nhất. S1.05 thuộc The Sapphire, không thuộc «The Sapphire 1».
  The Sakura là ví dụ suy ra.
- Mục 1: khu lớn không có ô riêng, và lời chốt còn vế «không mượn trường khác».
- Mục 6 dòng 5: «shop chân toà là hàng thương mại» là cách hiểu của người chép lúc gửi. Mạnh chọn đúng như vậy cho kho này lúc 14:06 ngày 23/12.

**Chỗ thiếu.** Mười sáu chỗ, liệt ở mục 4.3 của bản rà. Ba chỗ nặng nhất:

- Luật mới thay mười lời cũ của kho này, không phải hai. Bảng đủ ở ROADMAP §3 mục 81.
- Đổi loại của shophouse trước khi xong DA12 thấp tầng mỗi nhà một toà thì 12 khu, 1.177 căn, rời API.
- Hai kho mô hình nhà thấp tầng khác nhau: Inventory coi một dãy là toà và mỗi nhà là căn, kho này coi mỗi nhà là một toà. Hợp đồng API phải nói rõ
  cách quy đổi; chưa chốt.
