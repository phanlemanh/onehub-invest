# Nguyên tắc phân loại dự án VN theo RESO DD 2.1 — thảo luận 10/12

> Trạng thái: **N1–N5 Mạnh tạm chốt 10/12** (lời «Tạm chốt», phiên thảo luận phân loại, chưa có mã). H1–H5, P1–P5 là
> khuyến nghị, **chưa chốt**. **10/12 Mạnh «Theo N5, là cụm»** (ca Park Hill Premium): N5 thắng vế «mở bán như dự án riêng»
> của Q2 mục 39 — đã ghi sửa đổi vào ROADMAP §3 mục 39. Ngoài câu đó, tài liệu chưa sửa ADR hay L1–L12.
> **23/12 Mạnh «Theo khuyến nghị»** (ROADMAP §3 mục 81) thay bốn chỗ của tài liệu này: N1 (căn không cần quyền sở hữu riêng); bậc
> cụm (S1, S2, R1 không vào `ComplexName`; cụm có tên riêng như Park Hill Premium là phân khu); Ocean Park (là khu lớn, không có ô
> RESO, không mượn `MLSAreaMajor`, `MLSAreaMinor`); câu so chủ đầu tư theo mã số doanh nghiệp ở §3.8. Các bảng ở §2, §3, §4 giữ
> nguyên chữ cũ để lưu vết: đọc chữ «cụm», «đại đô thị» và hai cột `MLSArea…` theo mục 81.
> Bản tra: `research-local/reso/dd-2.1.json` (generatedOn 2026-10-07), tra 10/12. Định nghĩa DD dưới đây là diễn giải,
> không chép nguyên văn (EULA RESO).

## 1. Năm nguyên tắc (tạm chốt)

| # | Nguyên tắc | RESO DD 2.1 |
|---|---|---|
| N1 | Đơn vị gốc là đơn vị được cấp quyền sở hữu riêng (căn hộ, nhà trên thửa, lô đất); phòng trọ là đơn vị thuê. **Đã thay bởi mục 81** (23/12): đơn vị gốc là đơn vị bán riêng hoặc cho thuê riêng được, kể cả căn chỉ cho thuê | `UniversalPropertyId` (bất động sản trọn) / `UniversalPropertySubId` (phần con) |
| N2 | Một cấp đứng trên đúng một trong ba căn cứ, mỗi căn cứ một chuỗi, không trộn: pháp lý · công trình · thị trường | Ba chuỗi của DD: `TaxTract → TaxBlock → TaxLot → ParcelNumber` · `Building` · `MLSAreaMajor/Minor → SubdivisionName → ComplexName` |
| N3 | Cấp xác định bằng căn cứ và quan hệ chứa, không bằng tên gọi; tên nguồn là bí danh | DD định nghĩa cấp bằng nghĩa; tên chỉ là field chữ |
| N4 | Hình thức sở hữu chia nhánh; loại hình là thuộc tính | `CommonInterest` (`Condominium` · `PlannedDevelopment` · `None`); `PropertySubType` là field |
| N5 | Giao dịch, trạng thái, thời gian không là cấp; một kỳ thành dự án con chỉ khi có căn cứ pháp lý hay chủ đầu tư riêng | `Property` là tin; `StandardStatus`; `DevelopmentStatus`, `PropertyCondition` |

Bằng chứng xuất phát: bốn nguồn kho dùng «toà», «khu», «dãy» cho bốn độ mịn (S16 «toà» thấp tầng là cả khu, S09 «toà» là dãy;
số đo 02/12, `audit-cap-du-an-phan-khu-0212.md` §6.4); 25 «toà» S16 chứa 15.187 căn. Phản chứng: phân cấp theo tên, theo
chiều cao hay lấy loại hình làm cấp đều sai ở ít nhất một ca (khu S16 COXANH, shophouse chân đế, dự án có nhiều loại hình).

Giới hạn: khung pháp lý (quyết định đầu tư, quy hoạch 1/500, cấp sổ căn hộ và thửa, thời hạn đất thương mại dịch vụ) mới nêu
theo nguyên tắc chung, chưa đối chiếu từng điều của Luật Nhà ở, Luật Kinh doanh BĐS, Luật Đất đai.

## 2. Thang cấp và ánh xạ RESO (khuyến nghị P1–P5, chưa chốt)

| Cấp VN | Chuỗi (N2) | RESO |
|---|---|---|
| Dự án cha (đại đô thị) | thị trường | `MLSAreaMinor` khi xuất (P1); cha–con là extension. **Đã thay bởi mục 81** (23/12): tên gom nhiều dự án là khu lớn, không có ô; chỉ dự án cha thật là extension |
| Dự án (dự án con nếu có) | pháp lý | `SubdivisionName`; mã quy hoạch 1/500 → `TaxTract` (P2) |
| Phân khu, cụm | thị trường | `ComplexName`/`ComplexId` (cấp gần toà nhất). **Đã thay bởi mục 81** (23/12): chỉ phân khu |
| Toà | công trình | `BuildingName`/`BuildingKey`, UPI |
| Tầng · trục · căn | công trình | `UnitFloorLocation` · extension `Stack` · `UnitNumber` + SubId |
| Loại căn, mẫu | thuộc tính | `BuilderModel`, `PropertyUnitTypes` (P4) |
| Dãy · lô · thửa (thấp tầng) | pháp lý | `TaxBlock` · `TaxLot` · `ParcelNumber` (P3) |
| Nhà trên lô | công trình | một `Building`, UPI không SubId |
| Loại dự án | thuộc tính | extension, bí danh `PropertyCategory`/`CurrentUse` (P5) |

## 3. Áp vào bốn dự án

Cấu trúc lấy từ danh bạ kho (Ocean Park 1, Grand Park: `audit-cap-du-an-phan-khu-0212.md` B5) và nguồn công khai (Ecopark,
Celadon City — các trang rao và báo lệch nhau về tên, số toà; phải đối chiếu với nguồn danh mục trước khi nạp).

### 3.0 Bảng mapping tổng (bản 10/12, thay các bảng con 3.1–3.4 khi lệch)

Luật gập đề xuất (sửa P1, chưa chốt) — mỗi toà, mỗi tin điền theo đường từ gốc cây xuống:

| Field RESO | Lấy cấp nào | Luôn có? |
|---|---|---|
| `MLSAreaMajor` | gốc cây (đại đô thị, hoặc chính dự án khi không có cha) | có |
| `MLSAreaMinor` | dự án cha ở giữa, khi cây có ba cấp dự án | chỉ ca ba cấp |
| `SubdivisionName` | dự án gần toà nhất (dự án con nếu có) | có |
| `ComplexName`, `ComplexId` | phân khu hay cụm gần toà nhất | khi có |
| extension phân khu cha | phân khu đứng trên cụm | khi có |
| `BuildingName`, `BuildingKey`, `UniversalPropertyId` | toà; nhà thấp tầng là một toà | có |
| `UnitNumber`, `UniversalPropertySubId` | căn trong toà | chỉ cao tầng |
| `TaxBlock`, `TaxLot` | dãy, lô theo quy hoạch | chỉ thấp tầng, đất |
| `CommonInterest` | `Condominium` cao tầng · `PlannedDevelopment` thấp tầng trong dự án | có |

| Dự án | Nhánh | `MLSAreaMajor` | `MLSAreaMinor` | `SubdivisionName` | Phân khu cha (ext) | `ComplexName` | `BuildingName` (ví dụ) | `CommonInterest` | Xác minh |
|---|---|---|---|---|---|---|---|---|---|
| Ocean Park 1 | Vinhomes, cao tầng | Ocean Park | — | Vinhomes Ocean Park 1 | — | The Zurich · The Paris · The London · The Beverly · The Pavilion | toà của phân khu | Condominium | kho |
| | Vinhomes, cao tầng có cụm | Ocean Park | — | Vinhomes Ocean Park 1 | The Sapphire · Ruby (The Zenpark) | S1 · S2 · R1 | S1.03 · R1.01 | Condominium | kho |
| | Vinhomes, thấp tầng | Ocean Park | — | Vinhomes Ocean Park 1 | — | Ngọc Trai · San Hô · Sao Biển · Hải Âu · Biển Hồ · Hải Đăng | một nhà; `TaxBlock`/`TaxLot` | PlannedDevelopment | kho |
| | Masterise | Ocean Park | Vinhomes Ocean Park 1 | Masteri Waterfront | — | Miami · Hawaii | M1–M3 · H1–H3 | Condominium | công khai |
| | CapitaLand | Ocean Park | Vinhomes Ocean Park 1 | The Senique Hanoi | — | (chưa rõ) | (chưa rõ) | Condominium | công khai |
| | Masteri Lakeside | Ocean Park | Vinhomes Ocean Park 1 | Masteri Lakeside | — | — | — | Condominium | **chủ đầu tư chưa xác minh** |
| Ocean Park 2, 3 | Vinhomes | Ocean Park | — | Vinhomes Ocean Park 2 / 3 | — | phân khu thấp tầng (Sao Biển, Cọ Xanh… / Vịnh Tây, Phố Biển…) | một nhà | PlannedDevelopment | kho |
| Grand Park | Vinhomes, cao tầng | Vinhomes Grand Park | — | Vinhomes Grand Park | The Rainbow · The Origami | S1… · S5–S10 | S1.01 | Condominium | kho, công khai |
| | Vinhomes, cao tầng không cụm | Vinhomes Grand Park | — | Vinhomes Grand Park | — | The Beverly · The Beverly Solari · Glory Heights | toà của phân khu | Condominium | công khai |
| | Vinhomes, thấp tầng | Vinhomes Grand Park | — | Vinhomes Grand Park | — | The Manhattan · The Manhattan Glory | một nhà | PlannedDevelopment | công khai |
| | Masterise | Vinhomes Grand Park | — | Lumière Boulevard · Masteri Centre Point | — | (theo nguồn danh mục) | E1, E2 … | Condominium | **căn cứ dự án con cần xác minh** |
| Ecopark | cao tầng | Ecopark | — | Ecopark | Quận Đảo · Aqua Bay … | Sky Oasis · Solforest · Haven Park … | toà trong cụm | Condominium | **công khai, lệch nhau** |
| | thấp tầng | Ecopark | — | Ecopark | — | khu biệt thự, nhà phố | một nhà | PlannedDevelopment | **công khai, lệch nhau** |
| Celadon City | cao tầng | Celadon City | — | Celadon City | Diamond | Diamond Alnata · Alnata Plus · Centery · Brilliant | toà trong cụm | Condominium | công khai |
| | cao tầng không cụm | Celadon City | — | Celadon City | — | Ruby · Emerald · The Glen | toà của phân khu | Condominium | công khai |

Đọc bảng: lọc «mọi tin của Ocean Park» là `MLSAreaMajor = Ocean Park`; «chỉ căn Vinhomes của OP1» là `SubdivisionName =
Vinhomes Ocean Park 1`; nhóm so giá theo `SubdivisionName` (mục 71 câu 4), trừ khi Mạnh quyết khác cho dự án con trong OP1.

### 3.1 Vinhomes Ocean Park 1 — đại đô thị nhiều kỳ, vắt hai tỉnh

| Cấp | Nút | Chuỗi | RESO |
|---|---|---|---|
| Dự án cha | Ocean Park (OP1 + OP2 + OP3) | thị trường | `MLSAreaMinor = Ocean Park` |
| Dự án | Ocean Park 1 (VN-HN); OP2, OP3 (VN-66) là anh em | pháp lý | `SubdivisionName = Vinhomes Ocean Park 1` |
| Phân khu | The Sapphire, Ruby, The Zurich, The Paris, The London, The Beverly, The Pavilion | thị trường | `ComplexName` khi toà treo thẳng |
| Cụm | S1, S2 (trong The Sapphire), R1 | thị trường | `ComplexName = S1` (gần toà nhất); The Sapphire thành extension |
| Toà | S1.03 … | công trình | `BuildingName = S1.03`, UPI |
| Căn | S1.03-xx11 | công trình | `UnitNumber`, SubId `<trục>:<tầng>`, `CommonInterest = Condominium` |
| Phân khu thấp tầng | Ngọc Trai, San Hô, Sao Biển, Hải Âu, Biển Hồ, Hải Đăng | thị trường | `ComplexName` |
| Dãy · lô | mã quy hoạch của dãy, số lô | pháp lý | `TaxBlock` · `TaxLot` |
| Nhà | một liền kề, biệt thự | công trình | một `Building`, UPI không SubId, `CommonInterest = PlannedDevelopment` |
| Dự án con, chủ đầu tư khác | **Masteri Waterfront** (Masterise; hai phân khu Miami, Hawaii; toà M1–M3, H1–H3) · **The Senique Hanoi** (CapitaLand, pháp nhân riêng) · Masteri Lakeside (thương hiệu Masteri, chủ đầu tư chưa xác minh) | pháp lý, chủ đầu tư | `SubdivisionName = Masteri Waterfront`; OP1 lùi thành cha |
| Phân khu của dự án con | Miami, Hawaii | thị trường | `ComplexName = Miami` |

Ca ba cấp dự án (thêm 10/12, câu hỏi của Mạnh): Ocean Park (đại đô thị) → Vinhomes Ocean Park 1 → Masteri Waterfront. Theo N5,
dự án con nằm trong quy hoạch của OP1 nhưng có chủ đầu tư, pháp nhân riêng. Theo L11, `SubdivisionName` là dự án gần toà nhất
(Masteri Waterfront), nên OP1 và Ocean Park đều là cấp cha. Đề xuất (chưa chốt): khi có hai cấp cha, Ocean Park →
`MLSAreaMajor`, OP1 → `MLSAreaMinor`, thay cho P1. The Zenpark là phân khu của Vinhomes (tra 10/12 không thấy đối tác đầu tư).
Hiện trạng kho: nút Masteri Waterfront là gốc riêng, không có cha (`docs/superpowers/specs/2026-11-30-bi-danh-toa-con-thieu-design.md` §1).

### 3.2 Vinhomes Grand Park — khu đô thị chứa dự án của chủ đầu tư khác

| Cấp | Nút | Chuỗi | RESO |
|---|---|---|---|
| Dự án cha | Grand Park (chỉ khi có dự án con) | thị trường | `MLSAreaMinor = Grand Park` |
| Dự án | Vinhomes Grand Park (phần của Vinhomes) | pháp lý | `SubdivisionName = Vinhomes Grand Park` |
| Dự án con | Lumière Boulevard, Masteri Centre Point (thương hiệu Masterise) | pháp lý, chủ đầu tư | `SubdivisionName = Lumière Boulevard` |
| Phân khu cao tầng | The Rainbow, The Origami, The Beverly, The Beverly Solari, Glory Heights | thị trường | `ComplexName` |
| Cụm | S1 … (The Rainbow), S5–S10 (The Origami) | thị trường | `ComplexName = S1` |
| Toà · căn | S1.01 … | công trình | `BuildingName`, SubId, `Condominium` |
| Phân khu thấp tầng | The Manhattan, The Manhattan Glory | thị trường | `ComplexName` |
| Nhà | liền kề, biệt thự | công trình | UPI không SubId, `PlannedDevelopment` |

### 3.3 Ecopark — một dự án pháp lý lớn, một chủ đầu tư

| Cấp | Nút | Chuỗi | RESO |
|---|---|---|---|
| Dự án | Ecopark (một dự án khoảng 499 ha, một chủ đầu tư) | pháp lý | `SubdivisionName = Ecopark` |
| Dự án cha | — (không có: một dự án, một chủ đầu tư) | — | — |
| Phân khu | Quận Đảo, Aqua Bay, West Bay, Rừng Cọ … (cần đối chiếu) | thị trường | `ComplexName` |
| Cụm, toà | Sky Oasis, Solforest, Haven Park; toà trong cụm | thị trường; công trình | `ComplexName` (cụm), `BuildingName` |
| Nhà | biệt thự đảo, nhà phố thương mại | công trình | UPI không SubId, `PlannedDevelopment`; shophouse thấp tầng `StructureType = MixedUse` |

### 3.4 Celadon City — khu đô thị chỉ cao tầng, kỳ trong phân khu

| Cấp | Nút | Chuỗi | RESO |
|---|---|---|---|
| Dự án | Celadon City (khoảng 82 ha, Gamuda Land) | pháp lý | `SubdivisionName = Celadon City` |
| Phân khu | Ruby, Emerald, Diamond, The Glen | thị trường | `ComplexName` khi toà treo thẳng |
| Cụm | Diamond Alnata, Diamond Alnata Plus, Diamond Centery, Diamond Brilliant (kỳ trong Diamond) | thị trường | `ComplexName = Diamond Alnata Plus`; Diamond thành extension |
| Toà · căn | toà trong cụm | công trình | `BuildingName`, SubId, `Condominium` |
| Trung tâm thương mại liền kề | chủ đầu tư khác | pháp lý, chủ đầu tư | dự án riêng (hoặc dự án con nếu xác minh cùng khu quy hoạch) |

### 3.5 The Sapphire (Ocean Park 1) — phân khu hai cụm, mã cụm trùng với Grand Park

Nguồn: danh bạ kho (`audit-cap-du-an-phan-khu-0212.md` B5; `2026-11-19-noi-phan-khu-trung-s16-design.md`) và nguồn công khai
(Sapphire 1: 11 toà S1.01–S1.12, không có S1.04, toà cuối mở bán 28/7/2020; Sapphire 2: 16 toà trong dải S2.01–S2.19, ví dụ
S2.15 cao 26 tầng). Quy mô từng toà lấy từ trang rao, cần đối chiếu nguồn danh mục.

| Cấp | Nút | Căn cứ (N2) | Vì sao ở cấp này | RESO |
|---|---|---|---|---|
| Đại đô thị | Ocean Park | thị trường | gốc cây | `MLSAreaMajor = Ocean Park` |
| Dự án | Vinhomes Ocean Park 1 | pháp lý | dự án gần toà nhất | `SubdivisionName` |
| Phân khu | The Sapphire | thị trường | cùng chủ đầu tư, cùng pháp lý với OP1 (N5; mục 39 câu Q2 lấy chính Sapphire làm ví dụ phân khu) | extension phân khu cha |
| Cụm | S1 «The Sapphire 1» · S2 «The Sapphire 2» | thị trường | đợt bán trong phân khu, chứa toà; «The Sapphire 1» là tên, S1 là mã của cùng một nút (N3) | `ComplexName = S1`, `ComplexId` |
| Toà | S1.01 … S1.12 · S2.01 … S2.19 | công trình | một công trình (N2) | `BuildingName = S2.15`, `BuildingKey`, UPI |
| Căn | S2.15-1508 | pháp lý (sổ riêng) | nguyên tử (N1) | `UnitNumber = 1508`, UPI SubId, `CommonInterest = Condominium` |
| Không là cấp | đợt mở bán từng toà, bàn giao, tin rao | — | giao dịch, trạng thái, thời điểm (N5) | `Property`, `StandardStatus`, `DevelopmentStatus` |

Ba điểm ca này thử được:

1. **Tên ≠ cấp (N3).** «Sapphire 1» nghe như dự án nhưng là cụm: không có pháp lý hay chủ đầu tư riêng, chỉ chứa toà. Mở bán
   rầm rộ không đổi cấp (N5).
2. **Mã cụm không duy nhất.** Grand Park cũng có S1, S2…, toà S1.01. Khoá cụm và khoá toà phải mang dự án
   (`ComplexId` = id nút trong danh bạ; UPI của toà đã chứa thửa nên không trùng). So tên trơn «S1.01» khi chưa biết dự án là
   gắn nhầm được.
3. **Nút trùng do nguồn đúc.** Kho còn nút 398 «Sapphire 2» (tầng 1, S16, 0 toà) song song với cụm S2. Theo N3 đây là bí danh
   của S2, không phải phân khu thứ hai; DA46 chưa nối vì không có toà để chứng.

Hiện trạng kho (02/12): The Sapphire › S1 có 11 toà (106 tin gắn toà), › S2 có 16 toà (186 tin gắn toà); cấu trúc khớp bảng
trên, chỉ lệch nút 398.

### 3.6 Vinhomes Times City — một dự án, không cha, tên dự án trùng tên phân khu

Danh bạ kho chưa có nút Times City (tra 10/12). Nguồn công khai: chủ đầu tư CTCP Phát triển Đô thị Nam Hà Nội (thành viên
Vingroup), 458 Minh Khai, 36 ha, 23 toà căn hộ = khu Times City 12 toà (T1–T11, T18) + Park Hill 7 toà + Park Hill Premium
4 toà (Park 9–Park 12, 34 tầng, kèm khu shophouse). Danh sách toà của Park Hill (Park 1…) chưa đối chiếu nguồn danh mục.

| Cấp | Nút | Căn cứ (N2) | Vì sao ở cấp này | RESO |
|---|---|---|---|---|
| Dự án (gốc) | Vinhomes Times City | pháp lý | một chủ đầu tư, một pháp lý; không có cha | `MLSAreaMajor` = `SubdivisionName` = Vinhomes Times City |
| Phân khu | khu Times City (toà T) · Park Hill | thị trường | cùng chủ đầu tư, cùng pháp lý (N5) | `ComplexName` khi toà treo thẳng; extension phân khu cha khi có cụm |
| Cụm | Park Hill Premium | thị trường | đợt bán trong Park Hill, chỉ chứa toà Park 9–12 | `ComplexName = Park Hill Premium` |
| Toà | T1 … T18 · Park 1 … Park 12 | công trình | một công trình | `BuildingName = Park 12`, UPI |
| Căn | Park 12-1508 | sổ riêng | nguyên tử (N1) | `UnitNumber`, UPI SubId, `CommonInterest = Condominium` |
| Shophouse Park Hill Premium | **chưa xác minh** nhà liền đất hay căn khối đế | — | N4 quyết theo hình thức sở hữu | nhà liền đất → nhánh `PlannedDevelopment`; căn khối đế → căn của toà |
| Không là cấp | Park 12 «căn hộ dịch vụ cho thuê, bàn giao nội thất»; Vincom, Vinmec, Vinschool, văn phòng | — | công năng, giao dịch (N5); không phải chỗ ở bán theo căn | thuộc tính căn hoặc tin; tiện ích là điểm, không là nút |

Ba điểm ca này thử được:

1. **Gốc cây trùng dự án.** Không có đại đô thị, nên `MLSAreaMajor` và `SubdivisionName` cùng một giá trị, `MLSAreaMinor` rỗng —
   giống Ecopark.
2. **Một tên ở hai cấp (N3).** «Times City» vừa là tên dự án vừa là tên khu toà T. Phải giữ hai nút: dự án «Vinhomes Times City»
   và phân khu «khu Times City»; tin chỉ ghi «Times City» gắn vùng dự án, không gắn phân khu.
3. **Chỗ Q2 và N5 cho kết quả khác nhau.** Park Hill Premium được ra mắt như một dự án («Vinhomes Times City – Park Hill
   Premium»). Theo Q2 (08/11, «mở bán như dự án riêng → dự án») nó là dự án con; theo N5 (cùng chủ đầu tư, cùng pháp lý) nó là
   cụm. **Mạnh chốt 10/12: theo N5, là cụm**; vế «mở bán như dự án riêng» của Q2 bỏ.

### 3.7 Ecopark Hưng Yên — chi tiết (bổ sung 3.3)

Nguồn: kho (`audit-cap-du-an-phan-khu-0212.md` B4: 108 tin S03, 38 căn hộ, **70 loại khác**, 0 toà trong danh bạ; nút dự án
còn ghi `meta.city = hanoi`, đúng là Hưng Yên) và nguồn công khai: chủ đầu tư CTCP Tập đoàn Ecopark (tiền thân Vihajico),
khoảng 499 ha ở Văn Giang. Aqua Bay 74 ha có cả căn hộ (Aqua Bay Sky Residences) lẫn liền kề, biệt thự; Haven Park 2 toà
H1, H2 (41 tầng); Sky Oasis, Solforest, Haven Park dọc phố Vịnh Đảo; Swan Lake Residences do Ecopark làm cùng Nomura Real
Estate. Tên phân khu lệch giữa các nguồn («Quận Đảo» / «The Island Bay»), số tháp Sky Oasis lệch (2 hay 3).

| Cấp | Nút | Căn cứ (N2) | Vì sao ở cấp này | RESO |
|---|---|---|---|---|
| Dự án (gốc) | Ecopark | pháp lý | một chủ đầu tư, một pháp lý; không cha | `MLSAreaMajor` = `SubdivisionName` = Ecopark |
| Phân khu | Aqua Bay, Quận Đảo, … | thị trường | cùng chủ đầu tư (N5); tên khác nhau giữa nguồn là bí danh (N3) | `ComplexName`, hoặc extension phân khu cha khi có cụm |
| Cụm | Sky Oasis, Solforest, Haven Park, Aqua Bay Sky Residences | thị trường | đợt bán, chỉ chứa toà | `ComplexName` |
| Toà | H1, H2 … | công trình | | `BuildingName`, UPI |
| Căn | H1-1508 | sổ riêng (N1) | | `UnitNumber`, SubId, `Condominium` |
| Nhà | liền kề, biệt thự trong Aqua Bay | sổ riêng (N1) | nhà là toà (L4) | UPI không SubId, `TaxBlock`/`TaxLot`, `PlannedDevelopment` |
| Chờ xác minh | Swan Lake Residences (Ecopark + Nomura) | pháp lý? | dự án con chỉ khi pháp nhân riêng đứng tên chủ đầu tư (N5) | `SubdivisionName = Swan Lake Residences`, Ecopark lên `MLSAreaMajor` |

Ba điểm ca này thử được:

1. **N4 tách nhánh dưới phân khu, không ở phân khu.** Aqua Bay chứa cả căn hộ lẫn nhà liền kề. Hình thức sở hữu quyết định
   nhánh tại toà; phân khu không mang loại hình. Đây là dự án có tin thấp tầng chiếm đa số (70/108), nên luật L4 «nhà là toà»
   phải chạy được trước khi Ecopark có toà trong danh bạ.
2. **Có đối tác không có nghĩa là dự án con.** Swan Lake có Nomura góp vốn; N5 chỉ tách dự án con khi pháp nhân đứng tên chủ
   đầu tư khác Ecopark. Chưa tra được pháp nhân, nên để chờ.
3. **Thương hiệu lặp giữa dự án.** «Swanlake Residences» cũng là tên một dự án Ecopark ở Nghệ An. Tên không quyết định cấp
   hay dự án (N3); khoá phải mang dự án.

### 3.8 Celadon City — chi tiết (bổ sung 3.4)

Nguồn: kho (nút dự án có từ S06, khoảng 250 tin S06 theo `danh-ba-du-an-0811.md`; phường chưa chốt ở
`2026-11-10-nut-du-an-tro-xa-moi-design.md`) và nguồn công khai: chủ đầu tư Gamuda Land, tên pháp nhân lệch giữa nguồn
(«CTCP Gamuda Land (HCMC)» sau đổi tên, «Gamuda Land Việt Nam», «CTCP Đầu tư Gamuda Land»), 82,6–86 ha ở Sơn Kỳ, Tân Phú.
Emerald, Diamond Alnata Plus, The Glen đều do Gamuda Land làm chủ đầu tư; Ruby, Centery, Alnata, Brilliant chưa tra riêng.

| Cấp | Nút | Căn cứ (N2) | Vì sao ở cấp này | RESO |
|---|---|---|---|---|
| Dự án (gốc) | Celadon City | pháp lý | một chủ đầu tư; không cha | `MLSAreaMajor` = `SubdivisionName` = Celadon City |
| Phân khu | Ruby, Emerald («Emerald Precinct» là bí danh), Diamond, The Glen | thị trường | cùng chủ đầu tư (N5) | `ComplexName`, hoặc extension phân khu cha khi có cụm |
| Cụm | Diamond Centery, Diamond Alnata, Diamond Alnata Plus, Diamond Brilliant | thị trường | đợt bán trong Diamond, chỉ chứa toà; nguồn gọi «phân khu» không đổi cấp (N3) | `ComplexName = Diamond Alnata Plus` |
| Toà | toà của từng cụm (chưa đối chiếu danh sách) | công trình | | `BuildingName`, UPI |
| Căn | căn trong toà | sổ riêng (N1) | | `UnitNumber`, SubId, `Condominium` |
| Không phải nút | trung tâm thương mại liền kề (chủ đầu tư khác) | — | không có căn ở có sổ để bán (N1) | điểm tiện ích, không vào cây |

Ba điểm ca này thử được:

1. **Một chủ đầu tư đổi tên không thành hai chủ đầu tư (N5).** Ba tên pháp nhân của Gamuda Land trong nguồn là một pháp nhân
   qua các lần đổi tên. So chủ đầu tư phải theo mã số doanh nghiệp, không theo tên, kẻo tách nhầm dự án con.
   **Đã thay bởi mục 81** (23/12): so theo bên đứng tên mở bán. Ba tên pháp nhân ấy đều mở bán dưới tên Gamuda Land nên ca này
   vẫn ra một chủ đầu tư.
2. **Nguồn gọi «phân khu» nhưng là cụm (N3).** Diamond Alnata Plus được rao là «phân khu» nhưng nằm trong Diamond và chỉ chứa
   toà, nên là cụm — giống S1/S2 trong The Sapphire.
3. **Chủ đầu tư khác chưa đủ để thành dự án con (N1).** Trung tâm thương mại có chủ đầu tư riêng nhưng không có căn ở có sổ,
   nên không vào cây dự án. N5 chỉ xét khi nút có nguyên tử. **Chưa chốt** từ khi N1 đổi (mục 81): gian hàng cho thuê riêng được
   thì trung tâm thương mại có vào cây không.

## 4. Chứng minh ánh xạ đúng tiêu chí

| Phép thử | Ocean Park 1 | Grand Park | Ecopark | Celadon City |
|---|---|---|---|---|
| N1 đơn vị gốc | căn hộ có SubId; liền kề không | như OP1 | căn hộ; biệt thự đảo | chỉ căn hộ |
| N2 mỗi nút một căn cứ | dự án pháp lý; phân khu, cụm thị trường; toà công trình | như OP1; dự án con có chủ đầu tư riêng | như OP1 | như OP1 |
| N3 cấp theo quan hệ chứa | khu S16 «SAOBIEN» chứa hàng nghìn nhà → phân khu, không là toà | «S1» chứa S1.01… → cụm, không là toà | Sky Oasis chứa nhiều toà → cụm | Diamond Alnata Plus chứa bốn toà → cụm |
| N4 sở hữu chia nhánh | `Condominium` + `PlannedDevelopment` trong cùng dự án | như OP1 | như OP1 | chỉ `Condominium` |
| N5 kỳ không là cấp, trừ khi có căn cứ riêng | OP1, OP2, OP3 có pháp lý và tỉnh riêng → dự án con | Beverly Solari, Glory Heights cùng chủ đầu tư → phân khu; Lumière Boulevard: dự án con vì chủ đầu tư khác (Masterise), không vì mở bán riêng — cần xác minh pháp nhân | không có kỳ pháp lý riêng → không có cha | Ruby, Emerald, Diamond cùng chủ đầu tư → phân khu; Alnata Plus là kỳ → cụm |
| Gập RESO (L11) | `SubdivisionName = OP1`, `ComplexName = S1`, The Sapphire extension | `SubdivisionName` = Vinhomes Grand Park hoặc dự án con; `ComplexName` = cụm | `SubdivisionName = Ecopark`, `ComplexName` = cụm | `SubdivisionName = Celadon City`, `ComplexName` = cụm |

Bốn dự án phủ bốn hình cây khác nhau: có cha nhiều tỉnh (OP1) · cha chứa dự án khác chủ đầu tư (Grand Park) · một dự án lớn
không cha (Ecopark) · chỉ cao tầng, kỳ trong phân khu (Celadon City). Cả bốn đều gán được cấp duy nhất cho mọi nút bằng N1–N5,
không cần cấp mới, và mọi cấp gập được về field DD 2.1 hoặc extension đã có trong sổ ADR-0013 §9.

## 5. Còn mở

- Xác minh «khác chủ đầu tư hay mở bán riêng» của Lumière Boulevard, Masteri Centre Point bằng nguồn danh mục hay hồ sơ pháp
  lý, không bằng tên thương hiệu.
- Ocean Park 1: chủ đầu tư của Masteri Lakeside; tin so giá của Masteri Waterfront, The Senique theo dự án con hay theo OP1
  (mục 71 câu 4 nói theo dự án con); dùng `MLSAreaMajor`/`MLSAreaMinor` cho hai cấp cha.
- Danh sách phân khu Ecopark, Celadon City: nguồn công khai lệch nhau, cần nguồn danh mục chủ đầu tư.
- H1–H5, P1–P5: chờ Mạnh.
- Đối chiếu điều luật cụ thể cho khung pháp lý ở §1.
