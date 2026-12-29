# Rà kho onehub-invest theo bốn luật dữ liệu chung (PR 844), 23/12/2026

Mạnh giao ngày 23/12: «Mở phiên mới để rà soát hiện trạng hiện nay so với pr 844». Phần rà chỉ đọc, không sửa mã,
`pipeline/mappings.yaml`, `CONTEXT.md`, ROADMAP hay lộ trình; phần sửa tài liệu là DA82, nêu ở gạch đầu dòng cuối.

- **Mã đọc ở** `main` `88b4d0cd3`, tức sau khi PR 844 gộp. So với mốc `10fe98185` của lời giao chỉ thêm bốn tệp của PR ấy.
- **Số đếm** lấy từ DB máy thu, chỉ đọc, từ 11:53 tới 13:10 giờ Việt Nam ngày 23/12. Số lấy từ hồ sơ khác thì ghi nguồn và ngày.
- **Gói** là bốn tệp trong [bon-luat-chung-2312](bon-luat-chung-2312/README.md).
- **Mạnh đã trả lời bốn câu hỏi** lúc 14:06 ngày 23/12: «Theo khuyến nghị», tức lối 1 ở cả bốn (mục 7).
- **Cùng PR này có DA82 sổ luật theo bốn luật chung**, tức hàng 1 ở mục 6: ghi luật mới vào ROADMAP §3 mục 81, `CONTEXT.md`, ba ADR, các tài liệu
  nền và mục đính chính của gói. Phần rà dưới đây giữ như lúc đọc: số dòng và chữ «lệch» ở tầng Quyết định là của `88b4d0cd3`, trước DA82.

## 1. Trả lời ngay

### Kho khớp tới đâu

**Trong 27 ý của bốn luật đã chốt, kho khớp 8, lệch 15, chưa có 3, không áp dụng 1.** «Lệch» nghĩa là ít nhất một tầng của kho đang
làm ngược ý ấy, không phải mọi tầng.

| Nhóm | Số ý | Khớp | Lệch | Chưa có | Không áp dụng |
|---|---:|---:|---:|---:|---:|
| Luật dự án | 11 | 2 | 8 | 0 | 1 |
| Luật phân vùng địa lý | 6 | 3 | 3 | 0 | 0 |
| Luật loại hình | 5 | 1 | 3 | 1 | 0 |
| Luật nhà đã, chưa hình thành | 5 | 2 | 1 | 2 | 0 |
| **Bốn luật đã chốt** | **27** | **8** | **15** | **3** | **1** |
| Danh bạ phường, xã dùng chung (đề xuất, chưa chốt) | 4 | 1 | 1 | 1 | 1 |
| Bốn thứ Inventory cần từ API (yêu cầu) | 4 | 0 | 1 | 3 | 0 |

### Những chỗ lệch đáng kể nhất

| Chỗ | Đang thế nào | Theo luật |
|---|---|---|
| Cụm (S1, S2, R1…) | API trả `complexName` là tên cụm cho 31 toà, 18.674 căn. Trang Ocean Park 1 liệt 25 tên phân khu, trang Grand Park 23 tên | Toà S1.05 thuộc The Sapphire. Hai trang còn 13 và 11 tên |
| Shophouse thấp tầng | Trang Danh bạ ở Ops ghi 3.845 căn là mặt bằng; API trả trống. Bản thu S16 có 7.005 căn | Nhà phố. Shop chân toà (529 căn) vẫn là mặt bằng |
| Đất | 4.378 tin bán đất trả loại con `Unimproved Land`, từ RESO dành cho đất thương mại chưa xây | Nhóm `Land`, loại con để trống |
| Tên «Ocean Park» đứng trơn | 84 tin đang gắn Ocean Park 1 chỉ nhờ cái tên ấy | Khu lớn, chỉ để tìm và lọc |
| Dự án của chủ đầu tư khác | 7 dự án, 42 toà, 23.284 căn nằm trong khu lớn mà không nói nằm trong dự án nào. Masteri Waterfront không có tin nào đứng tên | Dự án riêng, có dự án mẹ, tin đứng đúng tên |
| Nhà đã, chưa hình thành | 0 trên 938 toà có tình trạng xây. 150 toà có ngày bàn giao trong dữ liệu đã thu nhưng chưa dùng | Ghi ở toà; nhà chưa xong thì có ngày dự kiến nhận nhà |

### PR 844

**PR đã gộp lúc 11:56:56 giờ Việt Nam ngày 23/12, do Mạnh tự gộp. Không cần lùi.** Gói chỉ là tài liệu và tự ghi là chưa đổi luật nào của
kho. Các câu ghi là đã chốt đều đúng chữ với ba trang quyết định bên Inventory.

Cần một PR nối tiếp, vì ba lẽ. DA82 sổ luật theo bốn luật chung làm việc này, cùng PR với báo cáo:

1. Gói có 4 chỗ sai và bỏ sót 16 chỗ (mục 4).
2. Gói mới nói hai lời cũ của Mạnh bị thay (mã số doanh nghiệp, shophouse). Đếm đủ là mười (mục 3).
3. ROADMAP, `CONTEXT.md` và ba ADR vẫn nói luật cũ. Phiên mới đọc vào sẽ làm theo luật cũ.

### Việc sắp ký hoặc sắp trình

Không việc nào đang chờ ký bị bốn luật chặn. Mạnh đã trả lời ở mục 7, nên DA81 và PB42 đi tiếp được sau khi sửa như trong bảng.
Cột «Đang ở đâu» là lúc rà, trưa 23/12; PB41 đường tìm dự án cho Inventory đã gộp sau đó, lúc 15:21 cùng ngày.

| Việc | Đang ở đâu | Trả lời |
|---|---|---|
| DA77 chuẩn hoá thuộc tính căn | chờ ký Cổng Bằng chứng | **Ký kèm ghi chú.** Nhánh vẫn xếp Shophouse của S10 là mặt bằng (`pipeline/lib/thuoc-tinh-can-chuan.mjs:82` ở nhánh `feat/chuan-hoa-thuoc-tinh-can`). 723 ô sẽ ghi đều từ S08 và không ô nào là loại nhà, nên chữ ký không chốt lại chuyện shophouse. Hồ sơ đã ghi câu này |
| PB41 đường tìm dự án cho Inventory (PR 843) | đã ký 23/12, chờ lượt gộp | **Giữ nguyên.** Luật mới chỉ thêm việc phía sau: mã phường, dự án mẹ |
| GT17 bật đổi giá cùng căn | đã duyệt phạm vi 23/12, đang làm | **Giữ nguyên.** Không chạm luật nào |
| PB42 gán dự án cho toà treo sâu | đã duyệt phạm vi 22/12, chưa viết mã | **Đi tiếp, sửa hai tiêu chí trước khi viết mã.** AC-1, AC-9 đòi `complexName` là tên cụm; theo câu cụm ở mục 7 thì phải là tên phân khu |
| DA81 ghi thuộc tính S16 còn thiếu | nháp, chưa trình | **Đo lại rồi trình, sau khi ký DA77.** 519 căn shophouse vẫn để trống loại nhà, nay vì chờ DA12 chứ không phải chờ chốt loại |

PR 845, 840, 836, 830, 827 không chạm bốn luật.

### Hàng trong lộ trình phải viết lại câu giao trước khi mở

Chưa hàng nào có hợp đồng nghiệm thu, nên sửa bây giờ ít tốn công.

| Hàng | Vì sao |
|---|---|
| DA8 ba nút Grand Park và dự án cha | Câu giao đòi «Ocean Park 1, 2, 3 có dự án cha Ocean Park» và «tin chỉ nêu tên dự án cha gắn dự án cha» (`docs/plan/lo-trinh.json:4331`). Luật mới coi Ocean Park là khu lớn |
| DA38 dự án con từ hậu tố khu | Câu giao coi có hậu tố khu là đủ thành dự án con. Luật đòi chủ đầu tư khác đứng tên mở bán hoặc quyết định đầu tư riêng; ghi chú của hàng cũng đã nhắc phải viết lại (`docs/plan/lo-trinh.json:5343`). Phần đưa toà của Masteri Lakeside, The Senique về dự án con thì đúng (`:5335`) |
| DA11 dự án S07 vào bảng nối | Câu giao xếp dự án con «theo luật Q2», tức lời 08/11 còn cho «mở bán riêng» (`docs/plan/lo-trinh.json:4404`) |
| DA47 phân khu Senique và toà treo | Định đúc The Senique thành phân khu của Ocean Park 1 (`docs/plan/lo-trinh.json:5697`). Theo luật đó là dự án riêng. PR 844 chưa nêu hàng này |
| DA16 thuộc tính danh mục thành phát biểu đúng cấp | Bàn giao phải ghi ở toà, không ghi ở dự án (`docs/plan/lo-trinh.json:11844`) |
| DA12 thấp tầng mỗi nhà một toà | Đích là tách 41 «toà» cỡ khu, không phải 25 (đo 23/12 cho DA81). Phải xong trước khi đổi shophouse sang nhà phố, và phải xem lại view `v_toa_l4` cùng lượt (câu shophouse, mục 7) |

## 2. Bảng đối chiếu

### 2.1 Cách đọc

Mỗi ý có một mã để tra: A là luật dự án, B địa lý, C loại hình, D đã và chưa hình thành, E danh bạ phường xã dùng chung, F nhu cầu API.
Bảy tầng:

1. **Quyết định:** ROADMAP, ADR, `CONTEXT.md`, `pipeline/mappings.yaml`, lộ trình.
2. **Lược đồ:** `db/migrations`.
3. **Đường ống:** nạp nguồn, danh bạ, gom tin, so giá.
4. **Model:** lời nhắc đọc tin và agent.
5. **API:** `data-api`.
6. **Màn:** `app/src`.
7. **Test:** test và hồ sơ đã ký đang khoá hành vi.

Một ý là «lệch» khi có tầng làm ngược, «khớp» khi không tầng nào làm ngược, «chưa có» khi chưa tầng nào làm.

Vài chữ dùng trong bảng. **Nút** là một dòng của cây danh bạ (`asset_nodes`). **Cụm** là nhóm toà chung phần đầu tên, như S1 gồm S1.01 và
S1.05. **Khu lớn** là tên gom nhiều dự án. Tệp biến đổi tin của từng nguồn được gọi bằng mã nguồn, kèm số dòng.

### 2.2 Ma trận 35 ý × 7 tầng

| Ý | Tóm tắt | 1 Quyết định | 2 Lược đồ | 3 Đường ống | 4 Model | 5 API | 6 Màn | 7 Test | Kết |
|---|---|---|---|---|---|---|---|---|---|
| A1 | Chủ đầu tư khác đứng tên mở bán là dự án riêng | lệch | lệch | lệch | lệch | chưa có | lệch | khớp | **lệch** |
| A2 | Tên gom nhiều dự án là khu lớn, chỉ để tìm, lọc | lệch | lệch | lệch | chưa có | chưa có | chưa có | lệch | **lệch** |
| A3 | Khối nhà có dãy số căn riêng là toà | khớp | khớp | khớp | khớp | khớp | khớp | khớp | **khớp** |
| A4 | Phân khu một cấp, lấy nhóm gần toà nhất | lệch | lệch | lệch | khớp | lệch | lệch | lệch | **lệch** |
| A5 | Đợt mở bán, loại hàng không phải cấp | lệch | lệch | lệch | — | lệch | lệch | khớp | **lệch** |
| A6 | Chưa đủ căn cứ thì là dự án riêng của sàn | — | — | — | — | — | — | — | **—** |
| A7 | Căn là đơn vị bán riêng hoặc thuê riêng được | lệch | chưa có | khớp | — | chưa có | — | — | **lệch** |
| A8 | Dự án một toà vẫn lưu cả hai; mã không chứa tên | khớp | khớp | khớp | — | khớp | khớp | — | **khớp** |
| A9 | Dự án, phân khu, toà vào đúng ba ô RESO | lệch | lệch | lệch | — | lệch | — | lệch | **lệch** |
| A10 | «Chủ đầu tư khác» là bên đứng tên mở bán | lệch | chưa có | lệch | — | chưa có | — | lệch | **lệch** |
| A11 | Trả ra thì không có cụm: S1.05 thuộc The Sapphire | lệch | lệch | lệch | lệch | lệch | lệch | lệch | **lệch** |
| B1 | Chỉ hai cấp tỉnh và phường, xã | khớp | khớp | khớp | — | khớp | khớp | khớp | **khớp** |
| B2 | Đường ghi riêng | khớp | khớp | khớp | khớp | khớp | khớp | khớp | **khớp** |
| B3 | Mỗi nhà đúng một phường | khớp | khớp | lệch | — | lệch | chưa có | lệch | **lệch** |
| B4 | Nhà không bắt buộc có dự án | khớp | lệch | khớp | khớp | khớp | chưa có | — | **lệch** |
| B5 | Địa chỉ là tên gọi, không phải mã | khớp | khớp | khớp | — | khớp | — | — | **khớp** |
| B6 | Số nhà chỉ dùng trong sàn | — | khớp | lệch | — | lệch | lệch | chưa có | **lệch** |
| C1 | Loại chuẩn lấy đúng từ RESO | lệch | khớp | — | — | lệch | khớp | lệch | **lệch** |
| C2 | Tên Việt Nam nằm ở tầng dưới | chưa có | chưa có | chưa có | chưa có | chưa có | chưa có | — | **chưa có** |
| C3 | Nhà phố hay biệt thự theo cách xây | lệch | lệch | lệch | lệch | chưa có | chưa có | lệch | **lệch** |
| C4 | Đất nhận bằng nhóm Đất | lệch | lệch | — | — | lệch | khớp | lệch | **lệch** |
| C5 | Chữ hiển thị do sàn đặt, trang khách giữ chữ chung | khớp | — | — | — | — | khớp | — | **khớp** |
| D1 | Một phép thử: xây xong và nghiệm thu chưa | chưa có | chưa có | chưa có | chưa có | chưa có | chưa có | — | **chưa có** |
| D2 | «Dự án» chỉ là nơi chốn | khớp | — | — | khớp | khớp | khớp | — | **khớp** |
| D3 | Ghi ở toà, căn khác thì ghi riêng, không gán cho cả dự án | lệch | lệch | chưa có | — | lệch | lệch | lệch | **lệch** |
| D4 | Giấy tờ là chuyện riêng | khớp | khớp | khớp | khớp | khớp | khớp | khớp | **khớp** |
| D5 | Nhà chưa hình thành thì hỏi ngày dự kiến nhận nhà | chưa có | chưa có | chưa có | chưa có | chưa có | chưa có | — | **chưa có** |
| E1 | VNRE giữ bản gốc danh bạ phường, xã | khớp | khớp | khớp | — | — | — | khớp | **khớp** |
| E2 | VNRE trả danh bạ qua API | — | chưa có | — | — | chưa có | — | — | **chưa có** |
| E3 | Inventory giữ một bản đồng bộ | — | — | — | — | — | — | — | **—** |
| E4 | Mọi nơi nối bằng mã nhà nước | khớp | khớp | lệch | lệch | lệch | lệch | — | **lệch** |
| F1 | Mã phường đủ danh sách và mã tỉnh của dự án | — | chưa có | — | — | chưa có | — | — | **chưa có** |
| F2 | Danh bạ phường, xã qua API | — | chưa có | — | — | chưa có | — | — | **chưa có** |
| F3 | Dự án mẹ, toà thuộc phân khu nào | — | chưa có | — | — | lệch | — | — | **lệch** |
| F4 | Tình trạng xây, ngày nhận nhà theo toà | — | chưa có | — | — | chưa có | — | — | **chưa có** |

### 2.3 Luật dự án: bằng chứng

#### A1. Có quyết định đầu tư riêng, hoặc do chủ đầu tư khác đứng tên mở bán, thì là dự án, kể cả khi nằm trong dự án khác · lệch

- **Quyết định, lệch.** Sáu chỗ còn cho «mở bán riêng» là đủ thành dự án con: `CONTEXT.md:56`, luật L2 ở
  `docs/architecture/mo-hinh-danh-ba-du-an.md:256`, `docs/adr/0011-reso-first-data-law.md:46`,
  `docs/adr/0013-kien-truc-du-lieu-tin-can-reso.md:53`, `docs/adr/0016-danh-ba-vat-the-va-nguoi.md:101`, câu của hàng DA8 ở
  `docs/plan/lo-trinh.json:4333`. Ngược chiều kia, hàng DA47 định đúc The Senique thành phân khu (`docs/plan/lo-trinh.json:5697`).
  Câu đúng luật đã có ở `docs/ROADMAP.md:633-634` và `docs/research/nguyen-tac-phan-loai-du-an-1012.md:17`, `:67`, `:95`.
- **Lược đồ, lệch.** `db/migrations/032_asset_buildings.sql:24-34` gieo Lumiere Boulevard và Lumiere Riverside làm nút `building` dưới
  Grand Park; `db/migrations/171_kho_thuoc_tinh_du_an.sql:152-154` coi các nút ấy là phân khu.
- **Đường ống, lệch.** Ba chỗ đúc dự án không ghi dự án mẹ: `pipeline/lib/s09-dung.mjs:424-428`, `pipeline/noi-du-an-s06.mjs:172-175`,
  `pipeline/noi-du-an-s08-luat.mjs:161-164`.
- **Model, lệch.** Lời nhắc đọc tin cho điền dự án của chủ đầu tư khác vào ô phân khu: Masteri Waterfront, Masteri Lakeside, Senique dưới Ocean
  Park 1; Masteri Trinity Square dưới Ocean Park 2; Masteri Era Landmark dưới Ocean Park 3
  (`agent/src/enrich/doc-gop-s03/prompt.ts:27`, `:50-51`, `:54`, `:58-62`).
- **API, chưa có.** `/v1/projects` không có ô dự án mẹ (`data-api/src/contract/project.ts:15-33`).
- **Màn, lệch nhưng chưa ai gặp.** Cây danh bạ chỉ dựng gốc là dự án không có cha (`app/src/lib/ops/registry/cay.ts:86-89`), nên trang của
  một dự án có cha sẽ báo không tìm thấy (`app/src/components/ops/registry/du-an-content.tsx:24-26`). Phải sửa trước khi có dự án con đầu tiên.
- **Test, khớp.** Tin của dự án con so giá theo dự án con (`_acceptance/gia-tot-cap-du-an/contract.md:33`, `:36`), căn nhận dự án con chứ
  không nhận gốc (`_acceptance/s06-du-an-len-tin-can/contract.md:27-31`), toà của dự án con gắn đúng toà
  (`_acceptance/bi-danh-toa-con-thieu/contract.md:33-36`).
- **Ai thấy khác, bao nhiêu:**
  - 0 trên 802 dự án có dự án mẹ. Bảy dự án của chủ đầu tư khác đã là nút riêng (42 toà, 23.284 căn): Masteri Waterfront, Masteri Lakeside,
    Masteri Trinity Square, Masteri Era Landmark, Masteri Centre Point, Masteri West Heights, Lumière Evergreen.
  - Người mua thấy tin ở toà của Masteri Waterfront dưới tên Vinhomes Ocean Park 1. Trong 30 ngày không tin nào đứng tên Masteri Waterfront.
    Hồ sơ 30/11 đo 180 tin ở Ocean Park 1 và 41 tin ở Smart City thuộc diện này
    (`docs/superpowers/specs/2026-11-30-bi-danh-toa-con-thieu-design.md:32`, `:34`).
  - Lumiere Boulevard có hai nút: nút `building` dưới Grand Park giữ 10 toà, 109 căn; nút dự án trùng tên không có toà nào nhưng có 51 tin S06.
    Tài liệu 10/12 ghi căn cứ dự án con của Lumière Boulevard và Masteri Centre Point còn phải xác minh
    (`docs/research/nguyen-tac-phan-loai-du-an-1012.md:73`).

#### A2. Chỉ là tên gom nhiều dự án thì là khu lớn, chỉ để tìm và lọc · lệch

- **Quyết định, lệch.** Ba lời đang coi Ocean Park là quy mô hoặc là dự án cha: mục 39 Hỏi-1 ngày 08/11 (`docs/ROADMAP.md:629`), lời của hàng
  DA8 ở mục 40 ngày 09/11 (`docs/plan/lo-trinh.json:4331`, chép ở `docs/research/audit-cap-du-an-phan-khu-0212.md:442`), mục 71 câu 4 ngày 02/12
  (`docs/ROADMAP.md:1526-1527`). Cùng ý ở `CONTEXT.md:49`, `:54`, L2 (`docs/architecture/mo-hinh-danh-ba-du-an.md:256`) và
  `docs/adr/0016-danh-ba-vat-the-va-nguoi.md:105-106`.
- **Lược đồ, lệch.** Cây chỉ có ba loại nút, không có khu lớn (`db/migrations/026_asset_nodes.sql:6`). Hai tên «ocean park», «vinhomes ocean
  park» đang là bí danh của Ocean Park 1 (`db/migrations/026_asset_nodes.sql:23-25`).
- **Đường ống, lệch.** Bí danh ấy kéo tin về Ocean Park 1: `pipeline/lib/noi-du-an-s06-lop.mjs:57-67` cho S06,
  `pipeline/lib/dia-chi-the-nhom.mjs:170-193` cho S03.
- **Model, API, màn, chưa có.** Lời nhắc chỉ biết ô dự án (`agent/src/enrich/doc-gop-s03/prompt.ts:26`), API không có khu lớn
  (`data-api/src/contract/project.ts:15-33`), ô tìm chỉ có tỉnh và phường (`app/src/lib/queries.ts:78-83`).
- **Test, lệch.** Bộ mẫu coi «Vinhomes Ocean Park» là một tên của Ocean Park 1 (`pipeline/lib/tap-mau.test.mjs:147`,
  `pipeline/lib/khuon-mau-ocp1.mjs:72`).
- **Đã đúng một nửa.** Từ 08/12 bảng nối dự án không nối «Ocean Park» vào Ocean Park 1 nếu thiếu căn cứ về quận cũ hay chủ đầu tư
  (`pipeline/lib/khop-du-an.mjs:5-6`, `:32-38`, `:67-68`).
- **Ai thấy khác, bao nhiêu:** 84 tin đang gắn Ocean Park 1 chỉ nhờ tên trơn phải xét lại, gồm 77 tin S06 ghi «Vinhomes Ocean Park» và 7 tin
  S03 theo chữ bài. 94 tin giữ nguyên vì có căn cứ khác: 52 tin S06 ghi thêm «Gia Lâm», 42 tin S03 theo thẻ nhóm. Số này đếm trên chữ bài, vì
  không nhãn nào của model ghi «Ocean Park» trơn: 18.173 bài mang nhãn «Vinhomes Ocean Park 1», mà chỉ 282 bài model khai là lấy từ chữ bài.

#### A3. Một khối nhà có dãy số căn riêng thì là toà · khớp

- **Quyết định:** `CONTEXT.md:84`, `docs/ROADMAP.md:1521-1522`. **Lược đồ:** `db/migrations/082_danh_ba_vat_the.sql:10-20`.
  **Đường ống:** `pipeline/lib/danh-ba-vat-the.mjs:3-4`. **Model:** `agent/src/enrich/doc-gop-s03/prompt.ts:28`.
  **API:** `data-api/src/routes/properties.ts:154-169`. **Màn:** `app/src/lib/projects-public.ts:72-84`.
  **Test:** `data-api/test/properties.test.ts:200-206`.
- **Còn một khối nợ cũ:** 41 «toà» thấp tầng thực ra là cả khu (đo 23/12 cho DA81), chờ hàng DA12 thấp tầng mỗi nhà một toà.

#### A4. Nhóm toà hoặc nhà trong một dự án là phân khu, một cấp, lấy nhóm gần toà nhất · lệch

- **Quyết định, lệch.** Thứ bậc của kho có hai cấp dưới dự án, là phân khu rồi cụm: `docs/architecture/mo-hinh-danh-ba-du-an.md:250-251`,
  `:265`, `CONTEXT.md:92-96`, `docs/ROADMAP.md:1524-1525`.
- **Lược đồ, lệch.** View nút vùng của toà lấy cụm trước phân khu của S09 (`db/migrations/114_v_toa_nut_vung_s16_bam.sql:32-35`). Hồ sơ dự
  án đếm mọi nút `subzone`, kể cả cụm (`db/migrations/164_project_public_profiles.sql:126-130`).
- **Đường ống, lệch.** Bộ dựng tự đúc cụm khi hai toà trở lên chung phần đầu tên (tệp đọc dự án của S09 trong `pipeline/lib/`, dòng
  82–108; `pipeline/lib/s09-dung.mjs:88-107`). Luật khớp khu ghi rõ «cụm thắng phân khu» (`pipeline/phan-khu-s16.mjs:59`). Nhóm so giá đi lên nút
  `subzone` gần nhất, tức dừng ở cụm (`pipeline/sql/424_offer-price-rank-toa.sql:8-14`, `:30-38`).
- **Model, khớp.** Lời nhắc chỉ có một ô phân khu (`agent/src/enrich/doc-gop-s03/prompt.ts:27`).
- **API, lệch.** `complexName` là tên nút gần toà nhất, có thể là cụm (`data-api/src/routes/properties.ts:161-164`); `subzoneCount` đếm cả cụm
  (`data-api/src/routes/projects.ts:79`).
- **Màn, lệch.** Trang dự án liệt mọi nút `subzone` (`app/src/lib/projects-public.ts:86-96`, `app/src/components/project/project-body.tsx:39`);
  trang tin hiện tên nút đã gắn (`app/src/components/listing/offer-body.tsx:38-44`).
- **Test, lệch.** Hai hồ sơ đã ký khoá toà ở cụm: `_acceptance/danh-ba-toa-theo-phan-khu-hieu-luc/contract.md:48-49`,
  `app/tests/registry-toa-hieu-luc.test.tsx:171`.
- **Ai thấy khác, bao nhiêu:** xem A11, vì cụm là nguyên nhân chung.

#### A5. Chỉ là đợt mở bán hoặc loại hàng thì là tên gọi khác, không phải cấp · lệch

- **Quyết định, lệch.** «Mở bán riêng» vẫn là căn cứ thành dự án con ở các chỗ nêu trong A1. Riêng loại hàng thì đã đúng: L3 ghi loại hình
  không phải một cấp (`docs/architecture/mo-hinh-danh-ba-du-an.md:257`).
- **Lược đồ, lệch.** TMDV, TMDV1, Parking zone đang là nút `subzone` trong DB máy thu.
- **Đường ống, lệch.** Bộ dựng của S09 đúc phân khu cho mọi khu nguồn khai, không lọc loại hàng (`pipeline/lib/s09-dung.mjs:74-79`). Bộ nối
  S08 thì đã bỏ hậu tố loại hàng khỏi tên dự án (`pipeline/lib/noi-du-an-s08-lop.mjs:25-28`).
- **API, màn, lệch.** Hai nơi đếm và liệt cả nút loại hàng: `data-api/src/routes/projects.ts:79`, `app/src/lib/projects-public.ts:92`.
- **Test, khớp:** `pipeline/scripts/noi-du-an-s08-lop.test.mjs:42-43`.
- **Ai thấy khác, bao nhiêu:** dòng «Phân khu» trên trang công khai có ba tên loại hàng hay công trình ở Ocean Park 1 (TMDV, Parking zone,
  Technopark), hai ở Grand Park (TMDV, TMDV1), hai ở Smart City (TMDV, Nhà để xe). Technopark là một toà văn phòng, cần người xem lại.

#### A6. Chưa đủ căn cứ thì là dự án riêng của sàn, giữ chữ sàn gõ · không áp dụng

Đây là việc của phần mềm sàn. Thứ gần nhất ở kho này là nút ứng viên: chưa qua thẻ luật thì không nhận tin, không lên Invest (L8,
`docs/architecture/mo-hinh-danh-ba-du-an.md:262`).

#### A7. Căn là đơn vị bán riêng hoặc cho thuê riêng được, kể cả căn chỉ cho thuê · lệch

- **Quyết định, lệch.** Nguyên tắc N1 đòi quyền sở hữu riêng và xếp phòng trọ sang «đơn vị thuê»
  (`docs/research/nguyen-tac-phan-loai-du-an-1012.md:13`). `CONTEXT.md:117` thì đã đúng luật: «bán hoặc thuê được».
- **Lược đồ, API, chưa có.** Bảng căn đòi mỗi căn thuộc một toà của danh bạ (`db/migrations/082_danh_ba_vat_the.sql:33-37`), nên phòng và nhà
  cho thuê ngoài dự án chưa có chỗ.
- **Đường ống, khớp.** Lớp «căn nhà» gom từ tin nhận cả tin thuê (`pipeline/resolve-properties.mjs:84-90`).
- **Ai thấy khác, bao nhiêu:** hôm nay không dòng nào đổi. 16.982 tin phòng cho thuê đang hiện mà chưa có căn trong danh bạ.

#### A8. Dự án một toà vẫn lưu cả dự án lẫn toà; mã không chứa tên; cấp đổi được về sau · khớp

- **Quyết định:** N3 ở `docs/research/nguyen-tac-phan-loai-du-an-1012.md:15`; `CONTEXT.md:123` (khoá mờ cấp một lần).
- **Lược đồ:** `db/migrations/026_asset_nodes.sql:5`, `db/migrations/082_danh_ba_vat_the.sql:11`, `:14`. **Đường ống:**
  `pipeline/lib/danh-ba-vat-the.mjs:3-5`. **API:** `data-api/src/contract/project.ts:16`, `data-api/src/routes/properties.ts:167`.
- **Màn:** đường dẫn trang có mang tên, nhưng đó là slug chứ không phải khoá (`db/migrations/026_asset_nodes.sql:8`).
- Đổi cấp bằng tay trên Ops chưa làm được, chờ hàng DA19 sửa cây danh bạ.

#### A9. Dự án vào `SubdivisionName`, phân khu vào `ComplexName`, toà vào `BuildingName`; khu lớn không có ô · lệch

- **Quyết định, lệch.** L11 và mục 71 cho `ComplexName` là «phân khu hay cụm» (`docs/architecture/mo-hinh-danh-ba-du-an.md:265`,
  `docs/ROADMAP.md:1524-1525`). `pipeline/mappings.yaml:261-264` khai chữ phân khu theo tin vào `SubdivisionName`, trong khi `:447` của chính
  tệp ấy khai `ComplexName`. Ba dòng từ vựng thì đúng: `CONTEXT.md:50`, `:57`, `:85`.
- **Lược đồ, lệch.** `db/migrations/032_asset_buildings.sql:14` ghi toà là `ComplexName`; cột chữ phân khu của migration 159 mang tên
  `subdivision_name_post` (`db/migrations/159_nguyen_van_theo_tin.sql:12`).
- **Đường ống, lệch.** Phân khu và cụm đúc ra mang nhãn `SubdivisionName` (`pipeline/lib/s09-dung.mjs:76`, `:100`).
- **API, lệch** ở cụm (`data-api/src/routes/properties.ts:161-164`).
- **Test, lệch.** AC-1 và AC-9 của PB42 gán dự án cho toà treo sâu đòi tên cụm (ở nhánh của việc ấy). Hồ sơ PB6 danh bạ nhà qua API thì đúng:
  `_acceptance/data-api-property-danh-ba-nha/contract.md:77-78`, `data-api/test/properties.test.ts:207-208`.
- **Ai thấy khác, bao nhiêu:** Inventory nhận tên cụm ở 31 toà. 48 toà (23.183 căn, đo 22/12 cho PB42) chưa có dự án trên API. Nhãn RESO sai
  trong DB không hiện ra ngoài.

#### A10. «Chủ đầu tư khác» là bên đứng tên mở bán, không phải công ty đứng sau · lệch

- **Quyết định, lệch.** Bốn chỗ đòi so theo mã số doanh nghiệp: `docs/ROADMAP.md:635`,
  `docs/research/nguyen-tac-phan-loai-du-an-1012.md:239`, `docs/research/thong-le-quoc-te-phan-cap-du-an-1012.md:46`, và hàng DA22 chủ đầu tư
  thành thực thể (`docs/plan/lo-trinh.json:11236`).
- **Lược đồ, API, chưa có.** Chỉ có một ô chữ tên chủ đầu tư, không nói đó là bên đứng tên mở bán hay pháp nhân
  (`db/migrations/171_kho_thuoc_tinh_du_an.sql:111`, `data-api/src/contract/project.ts:22`).
- **Đường ống, lệch nhưng chưa chạy.** Căn cứ K1 nối hai dự án cùng mã số doanh nghiệp (`pipeline/lib/khop-du-an.mjs:64`), nhưng mọi bản ghi
  nguồn đều để trống mã số (`pipeline/lib/ban-ghi-nguon.mjs:83`). So theo tên đã có sẵn ở `pipeline/lib/khop-du-an.mjs:28-38`.
- **Test, lệch.** `pipeline/scripts/khop-du-an.test.mjs:23`, `:39`, `_acceptance/bang-noi-ma-du-an/evals.yaml:28`.
- **Ai thấy khác, bao nhiêu:** không dòng nào đổi. Máy chưa từng so được theo mã số.

#### A11. Trả ra thì không có cụm: S1 chỉ là phần đầu của tên toà S1.05, nên S1.05 thuộc The Sapphire · lệch

- **Quyết định, lệch.** `docs/architecture/mo-hinh-danh-ba-du-an.md:265`, `CONTEXT.md:92-96`,
  `docs/research/nguyen-tac-phan-loai-du-an-1012.md:64`, `:89`.
- **Lược đồ, lệch.** `db/migrations/114_v_toa_nut_vung_s16_bam.sql:32-35`, `db/migrations/164_project_public_profiles.sql:126-130`.
- **Đường ống, lệch.** `pipeline/lib/s09-dung.mjs:88-107`, `pipeline/sql/424_offer-price-rank-toa.sql:8-14`.
- **Model, lệch.** Lời nhắc ghi «The Sapphire 1» như một phân khu (`agent/src/enrich/doc-gop-s03/prompt.ts:30`, `:58`).
- **API, lệch.** `data-api/src/routes/properties.ts:161-164`.
- **Màn, lệch.** `app/src/lib/projects-public.ts:86-96`, `app/src/components/listing/offer-body.tsx:43`, nhãn «Phân khu hoặc cụm» ở trang gắn
  nhãn (`app/src/lib/labels-normalize.ts:137`).
- **Test, lệch.** `app/tests/registry-toa-hieu-luc.test.tsx:171` và AC-1 của PB42.
- **Ai thấy khác, bao nhiêu:**
  - **Danh bạ:** 12 cụm, cả 12 đều chỉ là phần đầu tên toà. Ba cụm ở Ocean Park 1 giữ 31 toà, 18.674 căn. Chín cụm ở Grand Park chưa có toà nào.
  - **Tin S03:** 2.323 tin chạm cụm (1.000 ở Ocean Park 1, 1.323 ở Grand Park). Trong đó 629 gắn toà nằm dưới cụm, 1.694 gắn thẳng vào cụm
    vì bài chỉ nêu «S1».
  - **Trang công khai** (mở lúc 12:33 ngày 23/12): Ocean Park 1 liệt 25 tên phân khu. Bỏ 3 cụm, 5 nút đã nghỉ, 1 tên trùng và 3 loại hàng hay
    công trình thì còn 13. Grand Park liệt 23 tên, còn 11.
  - **Hạng giá trên Ops:** 1.655 trên 2.671 tin có hạng cấp phân khu (62%) đang so trong cụm; 424 trên 661 nhãn «giá tốt» cấp phân khu ra từ
    nhóm cụm. Người mua không thấy bảng này.

### 2.4 Luật phân vùng địa lý: bằng chứng

#### B1. Chỉ có hai cấp là tỉnh và phường, xã, theo danh sách nhà nước · khớp

- **Quyết định:** `CONTEXT.md:30-37`. **Lược đồ:** `db/migrations/084_danh_ba_dvhc.sql:8-10`. **Đường ống:** `pipeline/nap-dvhc.mjs:53`,
  `:84`, `:94`, `pipeline/lib/dvhc.mjs:43-47`. **API:** `data-api/src/contract/listing.ts:37-39`, `data-api/src/contract/project.ts:19`.
  **Màn:** `app/src/lib/queries.ts:78-83`. **Test:** `pipeline/scripts/nap-dvhc.test.mjs:145-165`.
- **Vướng nhỏ:** ô tìm vẫn mời gõ «quận» (`app/src/components/shell/search-command.tsx:71`, `:112`) trong khi chỉ mục chỉ có tỉnh và phường.

#### B2. Đường ghi riêng, không nằm dưới phường · khớp

- **Quyết định:** `pipeline/mappings.yaml:137-139`. **Lược đồ:** `db/migrations/030_matching_signals.sql:6`. **Đường ống:**
  `pipeline/sync-cloud.mjs:130`. **Model:** `agent/src/agents/enrich-text.ts:25`. **API:** `data-api/src/contract/listing.ts:45`.
  **Màn:** `app/src/lib/offers-public.ts:231`. **Test:** `data-api/test/truong-vi-tri.test.ts:48`.

#### B3. Mỗi nhà thuộc đúng một phường · lệch

Phần giải nghĩa của gói thêm hai điều: máy không đoán, và chưa biết thì ghi «Chưa rõ phường» (`docs/research/bon-luat-chung-2312/dia-ly.md:35`).
Chỗ lệch nằm ở phần giải nghĩa này.

- **Quyết định, lược đồ, khớp.** `docs/ROADMAP.md:682`; phường phải là một mã có thật (`db/migrations/171_kho_thuoc_tinh_du_an.sql:144-146`).
- **Đường ống, lệch.** Bảy kiểu máy tự chọn một phường khi có hơn một:
  1. Dự án đúc từ S06 lấy xã nhiều tin nhất, hoà thì lấy mã nhỏ (`pipeline/noi-du-an-s06.mjs:42-43`).
  2. Bài S05 của nhóm chưa rõ thành phố: thử Hà Nội rồi TP.HCM, lấy phường khớp trước (tệp biến đổi của S05, dòng 67–73).
  3. Bài S03 nêu nhiều phường: lấy tên dài nhất (tệp biến đổi của S03, dòng 828–850).
  4. Tin S06 không khai phường, hay tên khai không khớp danh bạ: tìm tên dài nhất trong chữ gộp của tiêu đề, ô phường và ô quận (tệp biến
     đổi của S06, dòng 47–48).
  5. Bài S03 có hai tên dài bằng nhau trong cùng thị trường: lấy tên gặp trước (cùng hàm ấy, dòng 846–847).
  6. Căn gom từ nhiều tin: lấy phường của tin thấy sau cùng (`pipeline/resolve-properties.mjs:60`).
  7. Điểm nằm trong hai ranh giới: lấy mã nhỏ (`pipeline/noi-du-an-s08-luat.mjs:26-29`, `pipeline/lib/ban-ghi-nguon.mjs:90-94`).

  Hai chỗ làm đúng để noi theo: toà chỉ nhận phường khi nút vùng có đúng một phường (`pipeline/lib/danh-ba-vat-the.mjs:187-198`), và một
  tin gom từ hai bài khai hai khu vực thì bỏ trống (tệp biến đổi của S03, dòng 890–900).
- **API, lệch nhẹ.** `city` của dự án hai phường là phường có mã nhỏ nhất (`db/migrations/164_project_public_profiles.sql:54-60`,
  `data-api/src/routes/projects.ts:69-72`).
- **Màn, chưa có.** Trang tin không có chữ «Chưa rõ phường» mà đổi sang dòng «Thị trường» (`app/src/components/listing/offer-body.tsx:133`).
  Thẻ căn cho thuê ngắn hạn thì có (`app/src/components/listing/listing-card.tsx:155`).
- **Test, lệch.** `pipeline/tests/noi-du-an-s06.itest.mjs:130`, `:224-225` khoá cách chọn phường của dự án S06.
- **Ai thấy khác, bao nhiêu:** ít. Lớn nhất là kiểu 6: 1.037 căn gom từ tin ở hai phường trở lên, 748 căn trong đó còn tin trong 30 ngày qua.
  Kiểu 1: 3 trên 466 dự án, 205 tin. Kiểu 4: 105 tin, trong đó 27 tin chỉ có tên phường ở tiêu đề. Kiểu 3: 12 tin, đếm trên bài đầu của mỗi tin.
  Kiểu 2, 5 và 7 hôm nay không chạm ai: S05 không có tin nào trong 30 ngày qua, hai kiểu kia đếm ra 0 (kiểu 7 đếm ở S07, S08).
  Ở `city`, 1 dự án. 2.074 trên 102.594 tin 30 ngày qua chưa có phường.

#### B4. Nhà không bắt buộc có dự án · lệch

- **Quyết định, khớp.** L12 (`docs/architecture/mo-hinh-danh-ba-du-an.md:266`), `docs/ROADMAP.md:1535`.
- **Lược đồ, lệch.** Danh bạ bắt mỗi toà phải có một nút vùng (`db/migrations/082_danh_ba_vat_the.sql:14`), nên nhà ngoài dự án không vào được.
  Lớp «căn nhà» gom từ tin thì cho trống (`db/migrations/027_properties.sql:11-12`).
- **Đường ống, model, API, khớp.** `pipeline/resolve-properties.mjs:84-90`, `agent/src/enrich/doc-gop-s03/prompt.ts:17`, `:26`,
  `data-api/src/contract/listing.ts:48`.
- **Màn, chưa có.** Tin không có dự án thì ẩn dòng «Dự án» (`app/src/components/listing/offer-body.tsx:120`), không phân biệt «Ngoài dự án» với
  «Chưa rõ».
- **Ai thấy khác, bao nhiêu:** 82.714 trên 93.289 tin đang hiện (88,7%) không gắn dự án. Kho không trả lời được bao nhiêu tin trong đó thật sự
  ở ngoài dự án.

#### B5. Địa chỉ là tên gọi, không phải mã · khớp

- **Quyết định:** `CONTEXT.md:123`. **Lược đồ:** `db/migrations/082_danh_ba_vat_the.sql:11`. **Đường ống:** `pipeline/resolve-properties.mjs:17-21`,
  `pipeline/lib/danh-ba-vat-the.mjs:3`. **API:** `data-api/src/routes/properties.ts:167`.
- **Vướng nhỏ, ở tin chứ không ở căn:** mã tin S03, S05 tính từ phường (tệp biến đổi của S03, dòng 945–948; S05, dòng 90–93), nên sửa phường
  thì tin đổi mã.

#### B6. Số nhà chỉ dùng trong sàn · lệch

Gói ghi luật này là của phần mềm sàn, bên này chỉ cần biết khi trao đổi dữ liệu (`docs/research/bon-luat-chung-2312/README.md:51`).

- **Lược đồ, khớp.** Số nhà có cột riêng, không lên cloud (`db/migrations/061_dac_trung_nha.sql:3-5`).
- **Đường ống, lệch.** Ô đường còn lẫn số nhà (`pipeline/mappings.yaml:139`) và lên cloud nguyên ô (`pipeline/sync-cloud.mjs:130`).
- **API, lệch.** `streetName` trả nguyên ô ấy (`data-api/src/routes/listings.ts:86`, `:146`).
- **Màn, lệch một phần.** Trang tin chỉ cắt số ở đầu chuỗi (`app/src/lib/offers-public.ts:230-231`); số ngõ, số nhà nằm sau chữ thì còn.
- **Test, chưa có.** Ca thử chỉ có «Nguyễn Trãi» (`data-api/test/truong-vi-tri.test.ts:53`).
- **Ai thấy khác, bao nhiêu:** trong 87.864 tin S06 có tên đường, 1.332 tin bắt đầu bằng chữ số (gồm cả tên đường như «3 Tháng 2»). Sau khi cắt
  số đầu chuỗi vẫn còn 413 tin có số nhà và 2.463 tin có số ngõ, hẻm.

### 2.5 Luật loại hình: bằng chứng

#### C1. Loại chuẩn lấy đúng từ RESO, không thêm · lệch

- **Quyết định, API, test, lệch** ở một từ: `Room`, giá trị kho tự thêm cho phòng trọ (`pipeline/mappings.yaml:509`,
  `data-api/src/contract/listing.ts:110`, `data-api/test/listing-reso.test.ts:65`, `:67`).
- **Lược đồ, khớp.** Bảng tra để trống ô RESO và ghi là giá trị riêng (`db/migrations/043_ref_vocabulary.sql:32`).
- **Màn, khớp:** `app/src/lib/vocab.generated.ts:129`.
- **Ai thấy khác, bao nhiêu:** 16.982 tin phòng cho thuê. Gói biết chỗ này và để lại tới khi làm cho thuê phòng
  (`docs/research/bon-luat-chung-2312/loai-hinh.md:79`), nên không cần sửa bây giờ. Chỉ nên khai rõ trong tài liệu API rằng `Room` không phải từ của RESO.

#### C2. Tên Việt Nam nằm ở tầng dưới, mỗi tên đúng một loại chuẩn · chưa có

- Kho chỉ có sáu loại, không có ô cho liền kề, shophouse, song lập, tứ lập, đơn lập (`CONTEXT.md:690`, `app/src/lib/vocab.generated.ts:129`).
  Việc này đang chờ hàng PH5 `property_subtype` theo RESO (`docs/plan/lo-trinh.json:10791-10794`).
- **Dữ liệu đã có sẵn nhưng bị gộp:** S16 khai mười một mã, bộ nạp gộp về ba (`pipeline/lib/thuoc-tinh-can-s16.mjs:18-30`). S06 khai bốn kiểu nhà ở ô
  `house_type` (migration 022, dòng 29; migration 025, dòng 6).
- **Ai thấy khác, bao nhiêu:** trong bản thu S16 có 14.527 căn liền kề, 2.455 đơn lập, 4.436 song lập, 419 tứ lập, 7.005 shophouse thấp tầng. Người
  mua chỉ thấy «Nhà riêng» ở 35.371 tin nhà đang hiện. Trong đó tin S06 đều đã có kiểu nhà nguồn khai: 20.448 nhà trong ngõ hẻm, 12.173 nhà mặt tiền,
  1.538 liền kề, 991 biệt thự. Theo luật thì mặt tiền hay trong ngõ không đổi loại, nên chừng ấy đủ để tách 34.159 tin nhà phố với 991 tin biệt
  thự mà không thu thêm gì. Biệt thự thì nguồn không khai đơn lập, song lập hay tứ lập.

#### C3. Nhà phố hay biệt thự là do cách xây; shophouse có đất riêng là nhà phố · lệch

- **Quyết định, lệch.** `pipeline/mappings.yaml:507` ghi mọi nhà riêng là `Townhouse`; `:1208` để trống vì chưa phân biệt được; `:473` ghi
  shophouse là mặt bằng. Mục 71 để việc tách nhà phố với biệt thự chờ câu Q7 (`docs/ROADMAP.md:1533`).
- **Lược đồ, lệch.** `db/migrations/043_ref_vocabulary.sql:30`.
- **Đường ống, hai cách.** Lệch: shophouse của S16 là mặt bằng (`pipeline/lib/thuoc-tinh-can-s16.mjs:7`, `:25-28`), yêu cầu mua có chữ shophouse là
  mặt bằng (`pipeline/lib/yeu-cau.mjs:125`). Khớp: chữ bài S03 (tệp biến đổi của S03, dòng 902–911), thước đo nhãn
  (`pipeline/scripts/do-s03-len-cong.mjs:64`).
- **Model, hai cách.** Lệch: `agent/src/agents/context-resolver.ts:76`, nhưng chỉ khớp chữ «shop house» viết rời. Khớp:
  `agent/src/enrich/doc-gop-s03/prompt.ts:24`, `agent/src/enrich/cham-bong/prompt.ts:23`.
- **API, màn, chưa có.** API để trống loại con của nhà (`data-api/src/contract/listing.ts:107`, `data-api/src/contract/property.ts:77`).
- **Test, lệch.** `pipeline/tests/thuoc-tinh-can-s16.test.mjs:26-27`, `app/tests/thuoc-tinh-can.test.tsx:102`,
  `agent/tests/context-resolver-chung.ts:12`. Khớp: `pipeline/scripts/s03-len-cong.test.mjs:118`.
- **Ai thấy khác, bao nhiêu:**
  - Bản thu S16 có 7.005 căn shophouse thấp tầng và 529 shop chân toà. Nguồn khai sẵn thấp tầng hay cao tầng nên máy tách được, không phải đoán.
    15 căn mang mã `SHOP_VILLA` chưa có trong bảng ánh xạ nên đang để trống.
  - Trong danh bạ, 3.845 căn shophouse thấp tầng đã ghi mặt bằng, trong đó 295 căn đang trên cloud. 519 căn còn trống: 109 ở hai khu Kinh Đô Ánh
    Sáng và Vịnh Thiên Đường 2A, 338 ở toà khác đang trên cloud, 72 ở toà ngoài cloud (DA81 đo ngày 23/12 trên bản chép DB). Hôm nay chỉ người vận
    hành thấy, ở trang Danh bạ. API trả trống cho cả nhà lẫn mặt bằng (`data-api/src/contract/property.ts:77-78`) nên Inventory chưa nhận sai.
  - 430 căn thấp tầng khác được nguồn khai thẳng là dịch vụ thương mại, không phải shophouse. Luật mới không buộc đổi: gói để hàng thương mại ngoài
    phạm vi (`docs/research/bon-luat-chung-2312/loai-hinh.md:65-69`).
  - **Không đổi ngay được.** 12 khu shophouse (1.177 căn) còn ở trên cloud nhờ đang xếp là mặt bằng. View `v_toa_l4` loại mọi toà có căn «nhà»
    (`db/migrations/173_danh_ba_len_cloud.sql:23-30`), nên đổi loại trước khi DA12 tách khu thì 12 khu ấy rời API. Tách xong mà nhà vẫn còn
    một căn thì view ấy vẫn loại, nên phải xem lại view cùng lượt với DA12.
  - Với tin S03, cách đọc của model đã gần đúng luật: trong 358 bài có chữ «shophouse» được đọc là nhà hay mặt bằng, 348 bài là nhà. Trong 187
    bài chỉ có chữ «shop», 171 bài là mặt bằng. 34.499 bài khác có chữ «shophouse» mà model đọc là căn hộ. Đó chưa phải bằng chứng đọc sai:
    34.420 bài là câu liệt kê từ ba loại hàng trở lên, và 30 câu lặp nhiều nhất đã phủ 20.256 bài.

#### C4. Đất nhận bằng nhóm Đất của RESO, bỏ tên con đang mượn sai · lệch

- **Quyết định, lệch.** `pipeline/mappings.yaml:508`, `:1210`, `docs/adr/0013-kien-truc-du-lieu-tin-can-reso.md:117`,
  `docs/architecture/reso-khung-phan-loai.md:155`.
- **Lược đồ, lệch.** `db/migrations/043_ref_vocabulary.sql:31`, và bản đã áp lên cloud `docs/ops/cloud-schema-catchup-2026-10-26-043.sql:68`.
- **API, lệch.** `data-api/src/contract/listing.ts:108`, `data-api/src/contract/property.ts:79`, `data-api/README.md:173`.
- **Màn, khớp.** Người mua chỉ thấy chữ «Đất» (`app/src/lib/vocab.generated.ts:129`).
- **Test, lệch.** `data-api/test/listing-reso.test.ts:64`; ba test của `app` đọc loại từ chữ ấy (`app/tests/can-gia-cung-loai-db.test.tsx:166`,
  `app/tests/gia-tot-du-an-doc.test.tsx:213`, `app/tests/hang-gia-doc.test.tsx:200`); hợp đồng API đã ký
  (`_acceptance/data-api-hop-dong-reso-dd-2-1/contract.md:57-62`).
- **Ai thấy khác, bao nhiêu:** Inventory nhận loại con sai ở 4.378 tin bán đất. 268 tin cho thuê đất không bị, vì API đã để trống.

#### C5. Chữ hiển thị do mỗi sàn đặt; trang khách giữ chữ chung · khớp

- `CONTEXT.md:690`; mọi trang đọc nhãn từ một chỗ (`app/src/lib/vocab.generated.ts:127-129`).

### 2.6 Luật nhà đã, chưa hình thành: bằng chứng

#### D1. Một phép thử: nhà đã xây xong và nghiệm thu chưa; không biết thì để trống · chưa có

- **Chỗ ghi đã có, chưa có dòng nào.** `certificate_of_occupancy_yn` ghi được ở toà (`db/migrations/171_kho_thuoc_tinh_du_an.sql:123-127`,
  `pipeline/mappings.yaml:1098`). DB máy thu có 0 phát biểu về tình trạng xây, hoàn công hay ngày bàn giao.
- **Model chưa hỏi.** 17 ô đọc tin không có ô này (`agent/src/enrich/doc-gop-s03/prompt.ts:14-39`).
- **Ai thấy khác, bao nhiêu:** 0 trên 938 toà có tình trạng. Người mua không biết căn đang xem đã xây xong chưa.

#### D2. «Dự án» chỉ là nơi chốn · khớp

- `CONTEXT.md:49`, `agent/src/enrich/doc-gop-s03/prompt.ts:26`, `data-api/src/contract/project.ts:17`,
  `app/src/components/listing/offer-body.tsx:122`. Kho không chỗ nào gọi nhà chưa hình thành là «dự án».

#### D3. Ghi ở toà hoặc dãy, căn khác thì ghi riêng, không gán một tình trạng cho cả dự án · lệch

- **Quyết định, lệch.** Ba trường tình trạng, hoàn công, bàn giao được ghi ở cả dự án và phân khu (`pipeline/mappings.yaml:1093`, `:1098`,
  `:1105`).
- **Lược đồ, lệch cả hai đầu.** Cho ghi ở dự án, phân khu (`db/migrations/171_kho_thuoc_tinh_du_an.sql:110-122`), mà cấm ghi ở căn
  (`:128-133`). Vế «căn nào khác thì ghi riêng» hôm nay không làm được.
- **API, màn, lệch.** Tình trạng trả ở cấp dự án (`data-api/src/routes/projects.ts:83`, `app/src/components/project/project-body.tsx:38`).
- **Test, lệch.** `pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs:44`, `:50`, `:57` khoá ba nơi ghi; `:740` khoá việc cấm ghi ở tin.
- **Ai thấy khác, bao nhiêu:** chưa ai. 0 trên 559 hồ sơ dự án có giá trị, nên đổi bây giờ không phải dọn dữ liệu.

#### D4. Giấy tờ và người bán là chuyện riêng; chưa có sổ không có nghĩa là chưa hình thành · khớp

- **Quyết định:** `pipeline/mappings.yaml:1094`. **Lược đồ:** `db/migrations/171_kho_thuoc_tinh_du_an.sql:112`, `:134`. **Đường ống:**
  `pipeline/lib/dac-diem-chu.mjs:44-55`, `pipeline/lib/dac-trung-s06.mjs:57-62`. **Model:** `agent/src/agents/enrich-text.ts:16`.
  **API:** `data-api/src/contract/project.ts:23`, `:25`. **Màn:** `app/src/components/project/project-body.tsx:36-38`.
  **Test:** `pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs:742`.
- **Vướng nhỏ:** chữ «Nhận sổ hồng ngay» của S08 được hiểu là dự án đã xong (`pipeline/mappings.yaml:1048`). Gói chấp nhận chiều này với căn hộ,
  vì đã có sổ là một dấu hiệu đã hình thành (`docs/research/bon-luat-chung-2312/da-chua-hinh-thanh.md:170`).

#### D5. Nhà chưa hình thành thì hỏi ngày dự kiến nhận nhà; trang khách nói rõ · chưa có

- **Chỗ ghi đã có, chưa có dòng nào:** `db/migrations/171_kho_thuoc_tinh_du_an.sql:114`, `:127`.
- **Dữ liệu đã thu mà chưa dùng.** S09 có ngày bàn giao theo toà; bộ đọc lấy ra rồi không ghi đâu (tệp đọc dự án của S09, dòng 76). Ngày của
  S10 không dùng được: 10.319 dòng có ngày, không ngày nào ở tương lai.
- **Ai thấy khác, bao nhiêu:** 150 trên 938 toà danh bạ có ngày từ S09, trong đó 145 ngày đã qua, 5 ngày ở tương lai. Theo gói, ngày đã qua mà
  chưa ai xác nhận thì chưa được coi là đã xong (`docs/research/bon-luat-chung-2312/da-chua-hinh-thanh.md:89`).

### 2.7 Danh bạ phường, xã dùng chung (đề xuất, chưa phải quyết định): bằng chứng

- **E1. VNRE giữ bản gốc · khớp.** Danh bạ đủ 3.321 đơn vị ở `pipeline/data/dvhc/`, nạp bằng `pipeline/nap-dvhc.mjs:82-96`, có test đếm đủ
  (`pipeline/scripts/nap-dvhc.test.mjs:145-165`), hàng PX1 danh bạ phường xã toàn quốc đã ký (`docs/plan/lo-trinh.json:4096`).
- **E2. VNRE trả danh bạ qua API · chưa có.** Mã nhà nước và bảng tên cũ còn ở máy thu, chờ áp lên cloud (`db/migrations/084_danh_ba_dvhc.sql:5-6`).
- **E3. Inventory giữ một bản đồng bộ kèm ngày và mã băm · không áp dụng.** Đây là việc ở kho Inventory.
- **E4. Mọi nơi nối bằng mã nhà nước · lệch.**
  - **Đã có mã:** `db/migrations/084_danh_ba_dvhc.sql:9-10`.
  - **Đường ống vẫn nối phường bằng tên:** tệp biến đổi của S03, dòng 797–850; của S06, dòng 42–52.
  - **Agent so hai căn bằng tên phường:** `agent/src/agents/judge-entity.ts:59-66`.
  - **API trả mã riêng của kho, không trả mã nhà nước:** `data-api/src/routes/markets.ts:28-38`.
  - **Trang khu vực tìm phường bằng tên bỏ dấu:** `app/src/lib/queries.ts:55-66`. Có 10 cặp xã, phường trong cùng tỉnh ra cùng một đường dẫn,
    như Văn Lang và Văn Lăng ở Thái Nguyên, nên mỗi cặp chỉ mở được một nơi (đếm từ `pipeline/data/dvhc/xa.json`; chưa mở trang).

### 2.8 Bốn thứ Inventory cần từ API: bằng chứng

- **F1. Mã phường đủ danh sách và mã tỉnh nhà nước của dự án · chưa có.** `/v1/projects` chỉ trả một tên phường
  (`data-api/src/routes/projects.ts:68-72`). 147 trên 706 dự án đang công bố chưa có phường; 558 có một; 1 có hai. Tỉnh thì cả 706 dự án đều suy ra
  được một (đo 21/12 cho PB41).
- **F2. Danh bạ phường, xã qua API · chưa có.** Như E2.
- **F3. Dự án mẹ, và toà thuộc phân khu nào · lệch.** Dự án mẹ chưa có. Phân khu của toà thì đã có ở `/v1/properties`, nhưng chỉ là tên, có thể là
  tên cụm, và toà dưới cụm bị trả không kèm dự án (`data-api/src/routes/properties.ts:157-164`).
- **F4. Tình trạng xây và ngày dự kiến nhận nhà theo toà · chưa có.** Như D1 và D5.

## 3. Luật mới thay lời cũ nào

Gói mới nêu hai lời bị thay (dòng 1 và 7 dưới đây). Mười lời dưới đây đều phải ghi vào ROADMAP cùng lúc với bốn luật, không thì phiên sau đọc lời cũ
mà làm.

| # | Lời cũ, chép nguyên văn | Ngày, chỗ ghi | Phần bị thay | Nếu đổi thì sao |
|---|---|---|---|---|
| 1 | «So chủ đầu tư theo mã số doanh nghiệp, không theo tên.» | 10/12, mục 39, `docs/ROADMAP.md:635` | Cả câu; nay so theo bên đứng tên mở bán | 0 dòng đổi: máy chưa từng có mã số để so. Câu này do người ghi rút từ tài liệu nghiên cứu, không phải lời Mạnh gõ |
| 2 | «đợt bán cùng chủ đầu tư là phân khu hay cụm» | 10/12, mục 39, `docs/ROADMAP.md:634-635` | Vế «hay cụm» | Park Hill Premium vẫn không là dự án con, nhưng từ cụm thành phân khu. 0 nút đổi vì danh bạ chưa có |
| 3 | «`ComplexName`, `ComplexId` là phân khu hay cụm gần toà nhất. Dự án cha và phân khu đứng trên cụm là extension.» | 02/12, mục 71 câu 3, `docs/ROADMAP.md:1524-1525`; L11; `docs/adr/0013-kien-truc-du-lieu-tin-can-reso.md:58-59` | Vế «hay cụm»; phân khu đứng trên cụm nay vào thẳng `ComplexName` | 31 toà, 18.674 căn đổi tên trả ra từ S1, S2, R1 sang The Sapphire, The Zenpark |
| 4 | «Tin chỉ nêu tên dự án cha («Ocean Park») gắn dự án cha, và chỉ có hạng khi cha đủ 10 phiếu.» | 02/12, mục 71 câu 4, `docs/ROADMAP.md:1526-1527`; cùng ý ở lời của hàng DA8, mục 40, 09/11 (`docs/plan/lo-trinh.json:4331`) và `docs/adr/0016-danh-ba-vat-the-va-nguoi.md:105-106` | Cả câu với tên chỉ gom nhiều dự án. Dự án mẹ thật, như Ocean Park 1 của Masteri Waterfront, vẫn đứng | Không đúc nút cha Ocean Park. 84 tin phải xét lại |
| 5 | «khu đô thị, đại đô thị là quy mô của dự án» | 08/11, mục 39 Hỏi-1, `docs/ROADMAP.md:629` | Với tên gom nhiều dự án: là khu lớn, không phải quy mô. Grand Park, Smart City vẫn là một dự án | Thêm khái niệm «Khu lớn» vào `CONTEXT.md` |
| 6 | «Thứ bậc chung hai khu: Dự án → Phân khu → Cụm (khi có) → Toà → Trục → Căn» | 24/11, `CONTEXT.md:93` | Cụm thôi là một cấp khi trả ra. Kho vẫn được giữ bên trong để đọc bài chỉ nêu «S1» | Ba màn và hai ô API đổi, xem A11 |
| 7 | «năm mã shophouse/thương mại phát biểu commercial ngay» (Mạnh trả lời «duyệt» cho thẻ có bốn câu, đi theo khuyến nghị) | 18/11, `_acceptance/thuoc-tinh-can-s16/decisions.jsonl:13`; câu hỏi ở `:10` | Bốn mã shophouse, phần nhà thấp tầng. Mã dịch vụ thương mại và shop chân toà giữ mặt bằng | 3.845 căn phải ghi lại, 519 căn đang trống. Câu hỏi hôm ấy là ghi ngay hay chờ, chưa hỏi nhà phố hay mặt bằng |
| 8 | «`Condominium`, `Unimproved Land`; `Room` cho phòng trọ» | 27/11, `_acceptance/data-api-hop-dong-reso-dd-2-1/contract.md:60` | `Unimproved Land` cho đất. `Room` để lại | 4.378 tin bán đất trả loại con trống |
| 9 | «Đơn vị gốc là đơn vị được cấp quyền sở hữu riêng (căn hộ, nhà trên thửa, lô đất); phòng trọ là đơn vị thuê» | 10/12, ghi là «tạm chốt», `docs/research/nguyen-tac-phan-loai-du-an-1012.md:13` | Điều kiện sở hữu riêng | 0 dòng đổi hôm nay |
| 10 | «`complexName` là tên cụm (phân khu hay cụm gần toà nhất)» | 22/12, hợp đồng PB42 AC-1, cùng ý ở AC-9 (nhánh của việc ấy) | Vế cụm | Sửa hai tiêu chí trước khi viết mã. Phần gán dự án giữ nguyên |

Bốn câu ở mục 7 quyết đủ mười dòng này: câu shophouse quyết dòng 7; câu cụm quyết dòng 2, 3, 6, 10; câu Ocean Park quyết dòng 4, 5; câu lời cũ quyết
dòng 1, 8, 9. Mạnh chọn lối 1 ở cả bốn câu, nên cả mười lời đều bị thay.

**Không bị thay**, đã soi: ba huy hiệu trạng thái của dự án (08/11, `docs/ROADMAP.md:649-650`); mục 71 câu 1 và câu 2 về loại hình và nhà thấp tầng;
mục 54 Q-A về dự án con từ hậu tố khu (17/11, `docs/ROADMAP.md:972-973`), vì dự án mẹ ở đó là Ocean Park 1, 2 thật, chỉ thêm điều kiện chủ đầu tư khác đã
có từ 10/12; «Mở rộng hệ sang OP1» cho Masteri Waterfront (18/11, chép ở `pipeline/lib/ghep-tin-danh-muc-doc.mjs:22`); ca «Ocean Park» ngày 08/12, vốn đã
hợp với luật khu lớn.

## 4. Kiểm lại gói PR 844

### 4.1 Đã kiểm, đúng

| Khẳng định của gói | Kiểm bằng gì | Kết quả |
|---|---|---|
| Các câu «đã chốt» đúng lời Mạnh | So từng câu với trang 0097, 0098, 0099 ở PR 386 của Inventory | Đúng chữ, trừ các chỗ ở 4.4 |
| Ba tệp danh bạ trùng bản gốc | Băm sha256 hai bên | Trùng cả ba |
| 34 tỉnh; 3.321 đơn vị = 709 phường + 2.599 xã + 13 đặc khu | Đếm từ tệp | Đúng |
| 10.033 tên cũ, 441 tên bị tách (95,6% ra đúng một nơi) | Đếm từ tệp | Đúng |
| Mã `06325` dính chữ «xã» | `pipeline/data/dvhc/xa.json:673` | Đúng |
| 52 trên 168 tên ở TP.HCM, 35 trên 126 ở Hà Nội trùng tên với nơi ở tỉnh khác | Đếm từ tệp | Đúng |
| 147 trên 706 dự án chưa có phường; 1 dự án nằm trên hai xã | DB máy thu 23/12 | Đúng |
| Bảy dòng lệch ở mục 6 | Mở từng `tệp:dòng` | Có thật cả bảy; dòng 5 và 7 sai một phần, xem 4.2 |
| Các lời về RESO: `Unimproved Land`, `Townhouse`, `ComplexName`, `PropertyCondition`, `CertificateOfOccupancyYN`, thiếu từ cho phòng trọ | Tệp RESO DD 2.1 bản máy đọc | Đúng |
| Bốn nhu cầu API còn thiếu | Đọc mã `data-api` | Đúng, trừ nhu cầu 3 đã có một nửa |

### 4.2 Bốn chỗ sai

1. **`developmentStatus` không phải «chữ tự do của nguồn»** (dòng 7, `docs/research/bon-luat-chung-2312/README.md:110`). View chỉ ra `Complete` hoặc
   trống (`db/migrations/164_project_public_profiles.sql:21-24`), và hôm nay 0 trên 559 dự án có giá trị. Gói chép theo lời khai cũng sai của
   chính API (`data-api/src/contract/project.ts:25`).
2. **VNRE không xếp «mọi shophouse» vào hàng thương mại** (`docs/research/bon-luat-chung-2312/loai-hinh.md:154`). Tin S03 và hai lời nhắc model xếp là
   nhà. README của chính gói nói đúng: kho có hai cách (`docs/research/bon-luat-chung-2312/README.md:108`).
3. **`agent/src/agents/context-resolver.ts:76` không bắt chữ «shophouse»** viết liền, chỉ bắt «shop house» viết rời. Nó ít gây hại hơn gói nói.
4. **`city` không có khái niệm phường chính** (`docs/research/bon-luat-chung-2312/README.md:118-119`). Dự án nhiều phường được lấy phường có mã nhỏ nhất
   (`db/migrations/164_project_public_profiles.sql:54-60`), không để trống. Hôm nay chạm 1 dự án.

### 4.3 Mười sáu chỗ thiếu

**Luật dự án**

1. Không nói «Khu lớn» thay lời cũ về dự án cha Ocean Park (mục 3, dòng 4 và 5), không nêu bí danh «ocean park» của Ocean Park 1 và hàng DA8.
2. Không nói luật căn thay nguyên tắc N1 (mục 3, dòng 9).
3. Dòng 2 về «mở bán riêng» thiếu ba ADR, hàng DA8 và hàng DA11.
4. Dòng 3 về cụm thiếu: hợp đồng PB42 vừa duyệt 22/12, `subzoneCount`, trang dự án công khai, view 114, bảng so giá 424, lời nhắc model.
5. Không nêu hàng DA47, đang định làm ngược luật.
6. Không nêu lời nhắc model đang dạy rằng dự án của chủ đầu tư khác là phân khu.
7. Không nêu nút loại hàng (TMDV, Parking zone) đang hiện là phân khu.

**Luật địa lý**

8. Không nêu bảy kiểu máy tự chọn phường (B3).
9. Không nêu danh bạ bắt mỗi toà phải có nút vùng, nên nhà ngoài dự án không có chỗ (B4).
10. Không nêu số nhà, số ngõ còn lọt ra `streetName` (B6).

**Luật loại hình**

11. Dòng 4 về đất thiếu bảng tra `db/migrations/043_ref_vocabulary.sql:31`, bản đã áp trên cloud, khung RESO, bốn tệp test và hợp đồng API đã ký;
    và không nói chỉ tin bán bị.
12. Dòng 5 về shophouse thiếu `pipeline/mappings.yaml:473`, nhánh DA77, và chỗ khó nhất: đổi trước DA12 thì 12 khu rời API (C3).
13. **Một ca chưa phân xử.** 111 căn shophouse của S16 được xây kiểu song lập, đơn lập hay biệt thự (61, 35, 15). Câu 3 của luật theo cách xây thì
    ra nhóm biệt thự; bảng ánh xạ của gói thì xếp mọi shophouse có đất riêng vào nhà phố (`docs/research/bon-luat-chung-2312/loai-hinh.md:52`).

**Luật đã, chưa hình thành**

14. Dòng 7 của README chỉ nêu trường hoàn công; hai trường tình trạng và bàn giao cũng cho ghi ở dự án, phân khu (`pipeline/mappings.yaml:1093`,
    `:1105`). Tệp con dẫn đủ. Cả hai không nêu DB đang cấm ghi ở căn (D3).
15. Không nêu `Complete` không có trong RESO; từ đúng là `Completed`.

**Trao đổi dữ liệu**

16. Hai kho mô hình nhà thấp tầng khác nhau: Inventory coi một dãy là toà và mỗi nhà là căn; kho này coi mỗi nhà là một toà, không có căn
    (`docs/ROADMAP.md:1521-1522`). Hợp đồng API phải nói rõ, không thì hai bên đếm lệch.

### 4.4 Nên nói rõ hơn

- **«không phải một cấp»** ở `docs/research/bon-luat-chung-2312/README.md:26` là chữ người chép thêm, không có trong lời chốt.
- **«lấy nhóm gần toà nhất»** đọc thẳng thì ra «The Sapphire 1», vì tài liệu 10/12 coi đó là một nhóm có tên
  (`docs/research/nguyen-tac-phan-loai-du-an-1012.md:148`), trong khi ví dụ của luật là The Sapphire. Nên thêm một câu: nhóm mà tên chỉ là phần đầu
  của tên toà thì không tính.
- **The Sakura** là ví dụ suy ra, theo chính trang 0097 của Inventory.
- **Khu lớn «không có ô riêng»** bỏ mất vế sau của lời chốt: «không mượn trường khác». Vế ấy quan trọng ở đây, vì tài liệu 10/12 từng đề xuất mượn
  `MLSAreaMajor` (`docs/research/nguyen-tac-phan-loai-du-an-1012.md:79`, `:100-101`).
- **«shop chân toà là hàng thương mại»** ở dòng 5 là cách hiểu của người chép; gói con xếp hàng thương mại ngoài phạm vi
  (`docs/research/bon-luat-chung-2312/loai-hinh.md:65-69`).

### 4.5 Tên thật của nguồn

Soát bằng bộ nạp tên của kho, chỉ in cờ và số đếm: 42 tên của 17 nguồn. Bốn tệp bản cuối: **0 chỗ dính**. Kết quả soát từng commit gửi riêng cho
giám sát, không ghi ở đây.

## 5. Kho này tự mâu thuẫn

Ngoài chỗ gói đã nêu, đây là các cặp nói ngược nhau ngay trong kho.

| # | Chuyện | Chỗ này nói | Chỗ kia nói |
|---|---|---|---|
| 1 | «Mở bán riêng» có thành dự án con | Có: `CONTEXT.md:56`, L2, ba ADR, `docs/plan/lo-trinh.json:4333` | Không: `docs/ROADMAP.md:633-635`; và là phân khu: `pipeline/mappings.yaml:175`, `:1082` |
| 2 | The Senique | Phân khu của Ocean Park 1: `docs/plan/lo-trinh.json:5697` | Dự án con: `docs/plan/lo-trinh.json:5335`, `docs/research/nguyen-tac-phan-loai-du-an-1012.md:67` |
| 3 | Ô RESO của phân khu | `SubdivisionName`: `pipeline/lib/s09-dung.mjs:76`, `pipeline/mappings.yaml:262` | `ComplexName`: `CONTEXT.md:57`, `pipeline/mappings.yaml:447` |
| 4 | `MLSAreaMajor` là gì | Mã thị trường: `data-api/src/contract/listing.ts:39`, `pipeline/mappings.yaml:351` | Ocean Park: `docs/research/nguyen-tac-phan-loai-du-an-1012.md:79`. Tài liệu ấy tự ngược ở `:86` (`MLSAreaMinor`) |
| 5 | Nhà riêng là từ RESO nào | `Townhouse`: `pipeline/mappings.yaml:507` | Để trống: `pipeline/mappings.yaml:1208` |
| 6 | Shophouse | Mặt bằng: `pipeline/lib/thuoc-tinh-can-s16.mjs:25-28` | Nhà: `agent/src/enrich/doc-gop-s03/prompt.ts:24` |
| 7 | Dự án đã xong ghi là gì | `Complete`: `pipeline/mappings.yaml:1047`, `app/src/lib/projects-public.ts:175` | `completed`: `db/migrations/171_kho_thuoc_tinh_du_an.sql:236`, `pipeline/lib/vocab.generated.mjs:39` |
| 8 | Căn là gì | Bán hoặc thuê được: `CONTEXT.md:117` | Phải có quyền sở hữu riêng: `docs/research/nguyen-tac-phan-loai-du-an-1012.md:13` |
| 9 | Nút `building` dưới dự án có là phân khu | Có: `db/migrations/171_kho_thuoc_tinh_du_an.sql:152-154`, `pipeline/sql/430_dien_tich_suy_ra.sql:27-28` | Không: `pipeline/sql/424_offer-price-rank-toa.sql:38`, `db/migrations/164_project_public_profiles.sql:128` |
| 10 | Nút đã nghỉ có hiện | Ops ẩn: `app/src/lib/ops/registry/doc.ts:130` | Trang công khai vẫn liệt: `app/src/lib/projects-public.ts:92` |
| 11 | LBV là gì | Phân khu Lumière Boulevard: `agent/src/enrich/doc-gop-s03/prompt.ts:62` | Mã toà viết tắt: `agent/src/agents/context-resolver.ts:35-40` |
| 12 | Tìm theo quận | Ô tìm mời gõ «quận»: `app/src/components/shell/search-command.tsx:71` | Chỉ mục không có quận: `app/src/lib/queries.ts:82` |

## 6. Hàng việc đề xuất

Chỉ là đề xuất; mã hàng do giám sát cấp. Tầng rủi ro theo `_acceptance/config.yaml:1763-1796`. Bốn câu ở mục 7 đã có trả lời, nên phụ thuộc nào ghi
«câu …» thì đã gỡ.

| # | Tên ngắn | Làm ra cái gì | Tầng | Phụ thuộc | Hàng sẵn có đã phủ |
|---|---|---|---|---|---|
| 1 | sổ luật theo bốn luật chung | ROADMAP có một mục mới nói luật nào thay lời nào; `CONTEXT.md`, ba ADR, L2, L11, N1 nói cùng một điều, có thêm «Khu lớn»; gói sửa các chỗ ở mục 4 | T1; phần `pipeline/mappings.yaml` T2 | bốn câu ở mục 7 | **DA82, cùng PR này.** Phần `pipeline/mappings.yaml` chưa làm, để các hàng 3, 4 và 9 mang theo |
| 2 | trả ra phân khu thay cụm | API và trang dự án chỉ nói phân khu; bỏ cụm, nút nghỉ, loại hàng khỏi dòng «Phân khu»: Ocean Park 1 từ 25 còn 13 tên, Grand Park từ 23 còn 11 | T2; T3 nếu sửa view 164 | câu cụm | PB42 một phần; LC17 khu thương mại và chỗ đỗ xe có loại hình riêng một phần |
| 3 | đất chỉ nhận nhóm Land | 4.378 tin bán đất trả `Land`, loại con trống; bảng tra và hợp đồng API nói theo | T3, vì bảng tra đổi qua migration | câu lời cũ | chưa |
| 4 | loại nhà theo cách xây | Nhà có loại chuẩn (`Townhouse` hay `Single Family Residence`) và tên Việt Nam ở tầng dưới, gồm shophouse; `v_toa_l4` thôi loại nhà vừa tách. 35.150 tin nhà S06 đang hiện đã đủ để tách nhà phố với biệt thự | T3 | câu shophouse; DA12 | PH5 `property_subtype` theo RESO, cần viết lại câu giao |
| 5 | so giá theo phân khu | 1.655 tin trên Ops so trong The Sapphire, The Rainbow thay vì trong S1, S5 | T2 | câu cụm | chưa; CG11 căn giá tốt cấp toà, phân khu đã ký với cách cũ |
| 6 | khu lớn để tìm, lọc | Tìm «Ocean Park» ra cả ba dự án; tên ấy thôi là bí danh của Ocean Park 1; 84 tin được xét lại | T3 | câu Ocean Park | DA8, viết lại |
| 7 | dự án khác chủ đầu tư | Bảy dự án có dự án mẹ; tin ở toà của Masteri Waterfront đứng đúng tên; hai nút Lumiere về một chỗ; trang Ops mở được dự án con | T2 | phần ba nút Grand Park của DA8 | DA38 viết lại; bỏ phần Senique của DA47; DA19 cho nút trùng |
| 8 | lời nhắc model theo luật | Model thôi xếp dự án của chủ đầu tư khác làm phân khu, thôi ghi «The Sapphire 1» | T2 | câu Ocean Park, câu cụm | chưa |
| 9 | tình trạng xây theo toà | Tình trạng và ngày dự kiến nhận nhà ghi ở toà, căn khác thì ghi riêng; bắt đầu từ 150 toà có ngày của S09; `Complete` thành `Completed` | T3 | hàng 1 | DA16 một phần |
| 10 | API danh bạ phường xã | API trả 3.321 phường, xã theo mã nhà nước; dự án trả đủ mã phường, mã tỉnh, dự án mẹ | T3; cần lời riêng của Mạnh cho lược đồ cloud | PB41; hàng 7 | PX1 đã xong phần máy thu |
| 11 | máy không tự chọn phường | Bảy kiểu ở B3 để trống khi có hơn một phường, và đếm số để trống. Chỗ lớn nhất là 1.037 căn gom từ tin ở hai phường | T2 | không | chưa |
| 12 | số nhà không ra ngoài | `streetName` và trang tin bỏ số nhà, số ngõ ở mọi vị trí | T2; T3 nếu cắt ở bước đẩy cloud | không | chưa |
| 13 | danh bạ nhà ngoài dự án | Toà không bắt buộc có dự án; tin nói được «Ngoài dự án» hay «Chưa rõ» | T3 | DA12 | DB2 nhà phố, đất thành vật thể tạm |
| 14 | hợp đồng API nhà thấp tầng | Tài liệu nói một nhà thấp tầng trả ra là toà hay căn, và Inventory quy đổi thế nào | T2 | DA12 | chưa |
| 15 | ô tìm bỏ chữ quận | Ô tìm chỉ mời gõ thứ tìm được | T2 | không | chưa |
| 16 | sửa tên xã Bắc Sơn | Mã `06325` là «Bắc Sơn» ở cả hai kho, sửa ở chỗ sinh tệp | T2 | kho onehub-quy-hang | chưa |

**Thứ tự đề nghị.** Hàng 1 trước hết, vì mọi hàng sau dựa vào nó. Rồi tới các hàng làm đổi thứ Inventory sắp nhận: 2, 3, 12. Kế đó 6, 7, 8, 5. DA12
đi trước hàng 4. Hàng 9 và 10 làm chung một lượt, đúng ý gói là để Inventory khỏi mở hai lần.

## 7. Bốn câu đã hỏi Mạnh và lời trả lời

**Mạnh trả lời lúc 14:06:28 giờ Việt Nam ngày 23/12 (07:06:28Z), nguyên văn: «Theo khuyến nghị».** Mạnh gõ ở phiên rà này; giờ lấy từ bản ghi phiên.
Tức lối 1 ở cả bốn câu.

| Câu | Từ nay | Việc đang bị giữ thì sao |
|---|---|---|
| Shophouse | Có đất riêng là nhà phố. Shop chân toà vẫn là mặt bằng. Thứ tự: DA12 thấp tầng mỗi nhà một toà, xem lại `v_toa_l4`, rồi mới đổi mã | DA81 ghi thuộc tính S16 còn thiếu: để trống loại nhà của 519 căn shophouse tới lúc đổi mã, đo lại rồi trình. 3.845 căn đã ghi mặt bằng cũng giữ tới lúc ấy |
| Cụm | Trả ra ngoài chỉ có phân khu. Cụm giữ bên trong để đọc tin | PB42 gán dự án cho toà treo sâu: AC-1, AC-9 đổi từ tên cụm sang tên phân khu |
| Ocean Park | Tên đứng trơn là khu lớn, chỉ để tìm và lọc. Thay câu 4 của mục 71 trong ROADMAP | DA8 ba nút Grand Park và dự án cha: viết lại câu giao |
| Lời cũ | Thay cả ba: so chủ đầu tư theo bên đứng tên mở bán; căn không cần quyền sở hữu riêng; tin bán đất trả nhóm `Land`, loại con để trống | Không giữ việc nào |

Hai điều cần giữ đúng khi dẫn lại lời này:

- **Một vế chưa tính là đã chốt:** 111 căn shophouse xây kiểu song lập, đơn lập, biệt thự. Lối 1 ở dưới xếp chúng vào nhóm biệt thự, nhưng tin hỏi ở chat
  chỉ nói gọn «căn có đất riêng là nhà phố». Hàng nào làm loại nhà thì hỏi lại vế này ở Cổng Phạm vi.
- **Lời này chưa phủ:** đổi mã, dữ liệu hay `pipeline/mappings.yaml` (hàng ở mục 6 làm, qua cổng của từng hàng); lược đồ và dữ liệu trên cloud; chữ ký
  Cổng Bằng chứng của DA77; việc đẩy và gộp báo cáo này. Ghi luật vào ROADMAP thì đã nằm trong lối 1 của câu lời cũ.

Phần dưới giữ nguyên các câu như lúc hỏi. Ba câu đầu đang giữ việc khác nên đứng trước.

### Câu shophouse: shophouse có đất riêng là nhà phố hay mặt bằng?

Đang giữ DA81 ghi thuộc tính S16 còn thiếu. Lời «duyệt» 18/11 đi theo khuyến nghị «mặt bằng»; bên Inventory, Mạnh duyệt nhà phố ngày 10/12.

- **Lối 1, khuyến nghị: nhà phố; shop chân toà vẫn là mặt bằng.** Chạm 7.005 căn thấp tầng của S16; 529 shop chân toà giữ nguyên. Phải ghi lại 3.845
  căn, trong đó 295 căn đang trên cloud, và điền 519 căn còn trống. 111 căn xây kiểu song lập, đơn lập, biệt thự thì theo câu 3 của luật, vào nhóm
  biệt thự.
- **Lối 2: giữ mặt bằng cho cả hai.** 0 căn phải sửa, 519 căn điền mặt bằng. Cùng một căn, hai kho nói hai loại.
- **Lối 3: để trống tới khi làm PH5 `property_subtype` theo RESO.** Rút 3.845 căn đã ghi. API vẫn trả trống như hôm nay, Ops cũng trống.

Mỗi lối làm khu nào rời cloud và API? View `v_toa_l4` loại mọi toà có căn ghi là nhà, mà hôm nay mỗi khu thấp tầng còn là một «toà» lớn.

| Lối | Khu rời cloud và API |
|---|---|
| 1, làm sau DA12 thấp tầng mỗi nhà một toà | Không khu nào, nếu xem lại `v_toa_l4` cùng lượt |
| 1, làm ngay | 12 khu shophouse, 1.177 căn. Điền cả 109 căn trống ở Kinh Đô Ánh Sáng và Vịnh Thiên Đường 2A thì thêm hai khu ấy, 1.139 căn |
| 2 hoặc 3 | Không khu nào rời vì shophouse |

Vì vậy lối 1 phải theo thứ tự: DA12 tách khu, xem lại `v_toa_l4`, rồi mới đổi mã. Số căn rời API suy từ mã, chưa gọi thử. Ở cả ba lối, 430 căn mà nguồn
khai thẳng là dịch vụ thương mại vẫn là mặt bằng.

### Câu cụm: có bỏ cấp cụm (S1, S2, R1) khi trả ra ngoài?

Đang giữ hai tiêu chí của PB42 gán dự án cho toà treo sâu.

- **Lối 1, khuyến nghị: trả ra chỉ có phân khu; cụm giữ bên trong để đọc tin.** `complexName` của toà S1.05 trả The Sapphire: 31 toà, 18.674 căn đổi
  tên, đều ở Ocean Park 1. Hai trang dự án bớt 3 và 8 tên. Trên Ops, 1.655 tin và 424 nhãn «giá tốt» so lại trong nhóm rộng hơn. Cụm có tên riêng như
  Park Hill Premium thành phân khu. Sửa hai tiêu chí của PB42, duyệt 22/12.
- **Lối 2: giữ như hôm nay.** 0 dòng đổi. Inventory phải tự hiểu S1 là The Sapphire.
- **Lối 3: bỏ hẳn cụm trong kho.** 1.694 tin chỉ nêu «S1» mất chỗ gắn, lùi lên The Sapphire hay The Rainbow.

### Câu Ocean Park: là khu lớn, hay là dự án cha như Mạnh chốt 02/12?

Đang giữ DA8 ba nút Grand Park và dự án cha. Lối 1 thay câu 4 của mục 71 trong ROADMAP.

- **Lối 1, khuyến nghị: khu lớn, chỉ để tìm và lọc.** 94 tin giữ Ocean Park 1 vì có căn cứ khác. 84 tin phải xét lại, không có căn cứ thì để trống dự
  án. Viết lại câu giao của DA8.
- **Lối 2: dự án cha.** Đúc nút cha cho Ocean Park 1, 2, 3; 84 tin ấy gắn cha và chỉ có hạng giá khi cha đủ 10 phiếu. Hôm nay 0 trên 802 dự án có
  cha. Khác Inventory.

### Câu lời cũ: ghi bốn luật vào ROADMAP và cho thay ba lời cũ?

(a) so chủ đầu tư theo mã số doanh nghiệp; (b) căn phải có quyền sở hữu riêng; (c) đất trả `Unimproved Land` trên API.

- **Lối 1, khuyến nghị: thay cả ba.** (a) và (b) đổi 0 dòng. (c) đổi 4.378 tin bán đất, loại con thành trống. `Room` của 16.982 tin phòng cho thuê
  giữ tới khi làm cho thuê phòng, đúng ghi chú của gói.
- **Lối 2: giữ lại một lời**, nêu chữ a, b hay c. Giữ (c) thì Inventory nhận 4.378 tin mang loại sai và phải tự đổi.

Trả lời mẫu, theo khuyến nghị cả bốn: `shophouse 1 · cụm 1 · Ocean Park 1 · lời cũ 1`

Chưa hỏi ở đây: áp lược đồ danh bạ phường xã lên cloud (hàng 10). Việc ấy cần lời riêng, xin khi mở hàng.

## 8. Cách kiểm và phần chưa kiểm

- **Trích dẫn:** mọi `tệp:dòng` đã mở lại ở `88b4d0cd3`, trừ tệp trên nhánh chưa gộp thì ghi rõ nhánh. Vài tệp theo nguồn được
  gọi bằng mã nguồn kèm số dòng.
- **Số đếm:** bốn tệp `.sql` chỉ đọc (`BEGIN READ ONLY`, mỗi câu giới hạn 40 hoặc 60 giây), 34 khối, 0 lỗi, chạy trên máy thu dưới khoá máy. Tệp và kết quả nằm ở thư mục
  ghi chú `ra-bon-luat-2312/` của phiên giám sát, ngoài kho.
- **«Tin đang hiện»** (93.289) đếm bằng điều kiện gần đúng: bán hoặc thuê dài hạn, có loại hình, giá, diện tích, khu vực, trong ngưỡng giá, thấy trong
  30 ngày, trừ S02 và S08. Tin chỉ có dải diện tích không được tính, nên số thật cao hơn một chút. Các đợt đếm cách nhau hơn một giờ, nên tổng có thể
  lệch vài chục tin.
- **Lời gốc của Mạnh** đọc qua ba trang quyết định ở PR 386 của Inventory, không đọc được bản ghi phiên. «Đúng chữ» nghĩa là đúng với ba trang ấy.
- **Chưa kiểm được:** 278 tên cũ ra nhầm nơi (2,8%); phép so với danh sách 01/07/2025 (22 nơi), vì tệp ấy không có trong kho.
- **Tên nguồn trong báo cáo này:** soát bằng sổ đủ 42 tên trong DB máy thu, trên báo cáo, từng commit chưa đẩy và lời commit. Kết quả
  từng lượt ở các tệp `ket-qua-soat-ten-bao-cao*.txt`, thư mục ghi chú nói trên. Mỗi lượt chỉ đúng cho commit ghi trong tệp; sửa thêm thì soát lại trước
  khi đẩy.
- **Không chạy bộ test nào.** Việc này không sửa mã.

## 9. Thấy ngoài phạm vi

Liệt kê để giám sát xếp, chưa sửa gì.

- Trang dự án công khai liệt nút đã nghỉ và tên trùng: Ocean Park 1 có 5 nút nghỉ, và có cả «Sapphire 2» lẫn «The Sapphire 2».
- Nhiều cặp nút trùng tên, việc của DA19 sửa cây danh bạ: Lumiere EverGreen và Lumière Evergreen, Masteri Rivera ở Đà Nẵng, Lumiere Riverside vừa là nút
  `building` dưới Grand Park vừa là dự án riêng.
- Tệp đọc bảng hàng của S10 trong `pipeline/lib/` gọi một cột là «ngày bàn giao» (dòng 10) nhưng ghi vào ô ngày sửa (dòng 100).
- Chú thích ở `db/migrations/105_offer_project.sql:9` và `pipeline/lib/du-an-can.mjs:3` nói view `offer_project` quy tin về dự án gốc, trong khi câu
  lệnh của view dừng ở dự án gần nhất (`db/migrations/105_offer_project.sql:17`).
- Tên dự án ở trang tin lấy từ bảng hạng giá (`app/src/lib/offers-public.ts:148-154`), còn danh sách tin ở trang dự án lấy từ bảng nối. Hai nơi có thể nói
  khác nhau.
- Mọi căn hộ trả `Condominium` (`data-api/src/contract/listing.ts:106`). Bảng của gói xếp căn hộ dịch vụ của toà một chủ vào `Apartment`; kho chưa phân
  biệt được.
