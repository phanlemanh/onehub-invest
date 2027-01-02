# CONTEXT — ngôn ngữ chuẩn onehub-invest

> Bộ từ vựng chung cho UI, code, tài liệu và tiêu chí nghiệm thu. Mạnh duyệt 2026-10-23
> (bảng chốt: `_acceptance/glossary-context/bang-chot.html`). Bối cảnh sản phẩm:
> `docs/product/CONTEXT-PRODUCT.md`. Luật đặt tên: `AGENTS.md` › Quy ước.

Cách đọc — mỗi khối một thuật ngữ:

- Dòng in đậm là **nhãn tiếng Việt chuẩn** — chữ dùng trên UI, trong văn xuôi và trong tiêu chí
  `_acceptance/*/contract.md`. Tên code/API/route đặt trong `backtick` (máy đọc bỏ qua code span).
- `Code` là tên tiếng Anh trong code; `RESO` là field/resource Data Dictionary tương ứng — bản tra chuẩn **DD 2.1**
  (ADR-0011, ADR-0013, `pipeline/mappings.yaml`).
- `Slug URL` là đoạn URL tiếng Anh của trang. Test `app/eslint-plugin-onehub-ui/tests/route-slugs.test.mjs`
  đòi mọi đoạn tĩnh của route nằm trong các dòng này. Tên riêng địa lý (`hanoi`, `vn-hanoi-tay-ho`) và mã quốc gia (`vn`) là slug động — không cần tiếng Anh.
- `Neo URL` (đoạn `#…`) và `Tham số URL` (`?…=`) cũng tiếng Anh; tham số camelCase theo tên code.
- `Slug cũ` là route tiếng Việt còn chạy — đổi sang slug đích trong đợt dọn của nhóm trang, kèm
  redirect vĩnh viễn trong `app/next.config.ts`.
- `_Avoid_` liệt tên lệch đã loại. Kit nghiệm thu đọc dòng này: lint W6 cảnh báo khi tiêu chí của
  hợp đồng dùng tên bị loại. Thêm thuật ngữ mới: thêm khối ở đây cùng commit với nhãn/route mới.

_Allow_: phạm vi dự án, entry dự án, thông tin đăng nhập, thông tin đăng ký, điện nước, nước ngoài, thành phố trực thuộc trung ương, thành phố thuộc tỉnh, rao vặt công khai, danh mục dự án

## Địa lý

**Quốc gia**: Cấp gốc của cây khu vực (`areas.region_type = country`). Phạm vi sản phẩm hiện chỉ có Việt Nam (ADR-0008).
- Code: `country` · RESO: Country (ISO 3166-1)
- Slug URL: `vn`
_Avoid_: nước

**Thị trường**: Một tỉnh/thành phố trực thuộc trung ương — cấp `areas.region_type = market` (34 đơn vị sau sáp nhập 2025). Là đơn vị Finder xếp hạng và trang Insight trình bày.
- Code: `market` · RESO: StateOrProvince (ISO 3166-2:VN)
_Avoid_: tỉnh thành, thành phố, city, province

**Phường**: Đơn vị hành chính cấp xã (phường, xã, đặc khu) — cấp `areas.region_type = submarket`, con trực tiếp của thị trường. Trang hiện tên riêng ("Xã Bát Tràng"), nhãn chung ghi "Phường".
- Code: `submarket` · RESO: City (địa chỉ VN từ 07/2025 chỉ còn phường/xã + tỉnh — ADR-0013 §4)
- Ghi chú: Cấp huyện đã bỏ từ 07/2025: "quận" chỉ còn trong dữ liệu thô (`district_raw`).
_Avoid_: quận, quận/huyện, huyện, ward, tiểu thị trường

**Khu vực theo tin**: Chữ khu vực cấp trên phường mà người đăng ghi trong tin, giữ nguyên văn để người vận hành đối chiếu; không phải đơn vị hành chính hiện hành.
- Code: `district_raw`, `district`
_Avoid_: quận, huyện

**Khu vực**: Một nút bất kỳ của cây địa lý (`areas`, khoá `area_id`, vd. `vn-hanoi-tay-ho`): quốc gia, thị trường hoặc phường. Dùng khi câu nói về mọi cấp (So sánh, Đã lưu).
- Code: `area` · RESO: Country / StateOrProvince / City tuỳ cấp
- Tham số URL: `area` · `areas`
- Ghi chú: Tham số URL `area` luôn là mã khu vực địa lý — diện tích căn dùng `livingArea`.
_Avoid_: địa bàn, region

**Dự án**: Một dự án bất động sản do một chủ đầu tư phát triển và mở bán (Ocean Park 1, Grand Park, Ecopark) — `asset_nodes.node_type = project`. Trục song song với khu vực, không thay phường (ADR-0011 Qđ 2). Khu đô thị, đại đô thị là quy mô của dự án, không phải một cấp riêng; tên chỉ gom nhiều dự án («Ocean Park») là «Khu lớn», không phải quy mô của một dự án. Phần có quyết định đầu tư riêng hoặc khác chủ đầu tư là dự án con, trỏ dự án cha qua `parent_id`; «khác chủ đầu tư» là bên khác đứng tên mở bán, không so theo mã số doanh nghiệp. Phần cùng chủ đầu tư là phân khu (ROADMAP §3 mục 81; vế «mở bán riêng» của mục 39 Hỏi-2 đã thay bởi câu này). Chỉ đổi chữ hiển thị: mã `project`, tên bảng, cột, URL không đổi (mục 39 Hỏi-1). Loại hình (cao tầng, thấp tầng, shophouse) không tạo thành dự án hay phân khu riêng; dự án cha được vắt nhiều tỉnh, tỉnh và xã chỉ suy từ dự án con trở xuống (mục 71; bảng luật cấu trúc ở `docs/architecture/mo-hinh-danh-ba-du-an.md` §3.2).
- Code: `project` · RESO: SubdivisionName
- Slug URL: `projects`
- Ghi chú: trạng thái theo vòng đời là huy hiệu («Trạng thái dự án»), nhãn «Dự án» không đổi; dự án hiện trên Invest khi đạt tiêu chí của mục 39 (kế hoạch thi công bản 2).
- Tham số URL: `project` — bộ lọc «Dự án» trên trang Bán, Cho thuê (CG14), chỉ trong chế độ «Chỉ căn giá tốt»: mã nút dự án, nhiều giá trị phân cách dấu phẩy; mỗi lựa chọn ghi «N căn giá tốt» (số tin trước gom); chế độ thường bỏ qua tham số nhưng giữ trên URL.
_Avoid_: đại đô thị

**Khu lớn**: Tên gom nhiều dự án («Ocean Park» gồm Ocean Park 1, 2 và 3), chỉ để tìm và lọc. Không phải dự án cha, không phải quy mô của một dự án: tin chỉ nêu tên khu lớn thì để trống dự án, trừ khi có căn cứ khác. Dự án cha thật vẫn là dự án, như Ocean Park 1 của Masteri Waterfront (Mạnh chốt 23/12, ROADMAP §3 mục 81).
- Code: chưa có, chốt ở hàng DA8 ba nút Grand Park và dự án cha · RESO: không có ô riêng, không mượn trường khác (kể cả `MLSAreaMajor`)
- Slug URL: —
- Ghi chú: tới 23/12 «ocean park» còn là bí danh của Ocean Park 1 trong danh bạ, gỡ ở hàng ấy.
_Avoid_: siêu dự án, cụm dự án

**Phân khu**: Một nhóm toà hoặc nhà trong một dự án, do cùng chủ đầu tư phát triển (The Sapphire, The Rainbow) — `node_type = subzone`. Chỉ một cấp: lấy nhóm gần toà nhất, không tính nhóm mà tên chỉ là phần đầu tên toà (S1, xem «Cụm»). Khác chủ đầu tư thì là dự án con, không phải phân khu; chỉ là đợt mở bán hay loại hàng thì là tên gọi khác, không phải cấp (ROADMAP §3 mục 81, thay vế cũ «mở bán riêng thì là dự án con»). Tên phân khu trùng giữa các dự án nên chỉ resolve qua matcher 2 tầng. Khu thấp tầng do chủ đầu tư công bố là phân khu, không phải toà (mục 71).
- Code: `subzone` · RESO: Building.ComplexName / ComplexId (DD 2.1 — ADR-0013 §2)
_Avoid_: phase

**Danh mục dự án**: Danh sách dự án, toà, căn mà một nguồn danh mục công bố (chủ đầu tư hay nhà nước; hôm nay S08, sau thêm S07, S09) — là bằng chứng để dựng danh bạ và nối dự án, không phải danh bạ. Thông tin dự án trong danh mục là công khai (mục 38); tên nguồn thật vẫn tầng A.
- Code: `stg_s08_inventory`, `s08_project_links` · RESO: không có (bản ghi nguồn, nối vào resource local của danh bạ)
_Avoid_: giỏ hàng

**Mức gắn**: Mức sâu nhất một tin gắn được vào danh bạ: căn · trục · toà · phân khu · dự án · xã/phường. Gắn dự án hay toà chỉ tăng mức gắn, chưa phải B2 (B2 là gắn được căn — FRAMING). Chỉ số chính của danh bạ dự án là phân bố tin theo mức gắn, mỗi đêm theo nguồn × loại nhà (DA9).
- Code: phát biểu `UniversalPropertySubId` · `UniversalPropertyId` (`universal_property_id`) · `subzone_node_id` · `project_node_id` · `area_id` trên tin; view `offer_building` (`status` `gan` · `xung_dot`, một tin một nơi gắn) · RESO: UPI + SubdivisionName / ComplexName + City
_Avoid_: mức khớp

**Chỉ tới tỉnh**: Tin có khu vực nhưng khu ấy là tỉnh/thành, chưa xuống xã/phường. Không tính là có phường, không tính là đủ trường lõi trên Dòng chảy dữ liệu (DF7); là một ô «chưa gắn» của phân bố mức gắn, cạnh «Chưa có khu vực».
- Code: `areas.region_type = 'market'` trên `sale_offers.area_id`; ô `chi_tinh` của dòng `do1-muc-gan` · Slug URL: —
_Avoid_: có phường (khi khu là tỉnh)

**Tỉ lệ cộng dồn**: Phần trăm tin của một ô gắn tới một mức hoặc sâu hơn (vd «Dự án trở xuống» gồm dự án, phân khu, toà, trục, căn). Cảnh báo mức gắn so tỉ lệ này với trung bình 7 ngày, nên tin đi sâu hơn không làm tụt.
- Code: `congDon` (`pipeline/lib/muc-gan.mjs`) · Slug URL: —
_Avoid_: tỉ lệ mức sâu nhất (khi nói về cảnh báo)

**Trạng thái dự án**: Huy hiệu vòng đời cạnh nhãn «Dự án»: «Sắp mở bán» · «Đang mở bán» · «Đã bàn giao». URL, tìm kiếm và bộ lọc không đổi theo trạng thái (mục 39).
- Code: phát biểu trên nút dự án · RESO: DevelopmentStatus + extension SalesStatus, HandoverDate
_Avoid_: tình trạng dự án

**Mã định danh nhà nước**: Mã do cơ quan nhà nước cấp và công bố cho một vật thể: mã công trình cho toà (`BuildingId`), mã nhà ở cho căn (bí danh `ma_nha_nuoc`), số thửa (`ParcelNumber`). Thu từ phần công khai của nguồn nhà nước (DA24); là bí danh của danh bạ, không thay khoá mờ.
- Code: `BuildingId`, bí danh `ma_nha_nuoc`, `ParcelNumber` · RESO: BuildingId, ParcelNumber; `ma_nha_nuoc` không có (bí danh local)
_Avoid_: mã nhà nước

**Tòa nhà**: Một công trình — tòa chung cư (S1.03, BE02), nhà phố, nhà trọ; cấp `building` của danh bạ vật thể (ADR-0016; 3 dòng `asset_nodes.node_type = building` thực là phân khu Grand Park, ở lại họ Vùng — ADR-0016 §3 sửa 07/11). Mã tòa thô trong tin nằm ở `block_raw`. Nhà phố nguyên căn gắn ở mức tòa. Trong dự án thấp tầng, mỗi nhà nguyên căn (liền kề, biệt thự, shophouse thấp tầng) là một tòa, không có trục; khu, dãy, lô không phải tòa (mục 71).
- Code: `building` · RESO: resource Building (BuildingName, BuildingKey, BuilderName) (ADR-0013 §2, ADR-0016 §2)
_Avoid_: block, chung cư

**Trục căn**: Các căn cùng toà, cùng vị trí trên mặt bằng, khác tầng (cùng diện tích, số phòng). Môi giới thường lộ toà + trục mà che tầng («LD2xx11»), nên tin nhiều khi chỉ gắn được tới trục.
- Code: `stack` · RESO: không có — extension `Stack` (ADR-0013 §9)
_Avoid_: line căn, dòng căn

**Cụm**: Nhóm toà trong một phân khu có chung phần đầu tên toà — phần trước dấu chấm: cụm S1 gồm toà S1.01, S1.05; cụm R1 gồm
R1.01. Chỉ dùng bên trong kho để đọc bài: bài chỉ nêu «S1» gắn mức cụm, không đoán toà; cùng chữ ở hai dự án là hai cụm khác nhau
(Mạnh chốt 24/11). Trả ra ngoài thì không có cụm, chỉ có phân khu: toà S1.05 thuộc The Sapphire. Nhóm có tên riêng như Park Hill
Premium là phân khu. Thứ bậc khi trả ra: Dự án → Phân khu → Toà → Trục → Căn; câu cũ «Dự án → Phân khu → Cụm (khi có) → Toà → Trục
→ Căn» đã thay bởi ROADMAP §3 mục 81 (23/12), nay chỉ còn đúng bên trong kho. Toà không có cụm (LD2, BE3, GH3, BS10) gắn thẳng
phân khu.
- Code: `asset_nodes.node_type = subzone`, con của phân khu
- Ghi chú: tới 23/12 API, trang dự án và nhóm so giá còn dùng cụm; đổi ở các hàng của mục 81.
_Avoid_: block

**Mã căn**: Chuỗi định vị căn trong bài hay ở nguồn danh mục, đọc theo một quy ước cho cả hai khu (Mạnh chốt 24/11): khớp tên
toà dài nhất có trong danh bạ trước, phần còn lại là tầng rồi trục — trục là hai chữ số cuối của số căn, có thể kèm một chữ cái.
`S2.091710` → toà S2.09, tầng 17, trục 10; `S2.05.24.17` (cách ghi Grand Park) → toà S2.05, tầng 24, trục 17; `LD2XX03` → toà
LD2, trục 03, che tầng. «R1.01» là tên toà, không tách thành R1 + 01. Máy gắn và trợ lý gắn nháp dùng chung một hàm tách mã.
- Code: `unit_number`
_Avoid_: số căn (chỉ là phần trục), mã phòng

**Tầng (của tin)**: Tầng nơi căn rao nằm, đọc từ chữ bài («tầng 12», «lầu 5») hoặc từ mã căn đủ («S1.12.08»), lưu là số 1–999. Nhãn UI «Tầng».
- Code: `floor_raw` · RESO: UnitFloorLocation (DD 2.1)
_Avoid_: số tầng (đó là `stories` — tổng tầng của nhà), lầu

**Dải tầng**: Tầng nói theo khoảng khi môi giới không nêu số: «tầng thấp», «tầng trung», «tầng cao». Chỉ ghi khi bài không có số tầng. Nhãn UI «Dải tầng».
- Code: `floor_band` (`lower` · `middle` · `upper`) · RESO: không có — extension (ADR-0011)
_Avoid_: khoảng tầng, cao tầng (là loại toà)

**Thửa**: Một mảnh đất — cấp `parcel` của danh bạ vật thể; tin đất gắn ở thửa. Chưa nối thửa với tòa nhà phố khi chưa có số nhà, số thửa (ADR-0016 §2).
- Code: `parcel` · RESO: ParcelNumber; resource local `Parcel` (ADR-0016 §11)
_Avoid_: lô đất, mảnh, plot

**Căn**: Phần con bán hoặc thuê được trong một tòa (căn hộ, shophouse chân đế) — cấp `unit` của danh bạ vật thể, con của trục khi biết trục. Khác «Căn nhà»: căn nhà là đơn vị phân tích, có thể là căn, tòa hay thửa.
- Code: `unit` · RESO: UniversalPropertySubId + UnitNumber; resource local `Unit` (ADR-0016 §2, §11)
_Avoid_: unit (trong chữ UI), căn hộ (khi nói chung mọi loại)

## Tài sản & tin

**Danh bạ**: Bảng định danh bền của một loại thực thể của mình — vật thể (thửa, tòa, trục, căn) hoặc người: khoá mờ cấp một lần, bí danh, vòng đời gộp · tách · nghỉ; mọi thuộc tính đi qua phát biểu (ADR-0016 §3). Khác «danh mục»: danh mục là danh sách căn lấy từ một nguồn (S08), là bằng chứng để dựng danh bạ.
- Code: `registry` · RESO: không có (khung theo HistoryTransactional)
- Slug URL: `registry`
- Ghi chú: trang `/ops/registry` «Danh bạ» (máy thu, chỉ đọc) đi theo cây dự án → phân khu → toà → căn với số đếm, bậc danh mục, nguồn `S0x`, tin đang rao và mã dự án nguồn chưa nối; `/ops/registry/<id nút>` mở một dự án xuống tới căn.
_Avoid_: master data, MDM

**Danh bạ nhà**: Phần vật thể của danh bạ (toà, trục, căn) nhìn từ bên ngoài kho — tài nguyên Property của API dữ liệu: tra một toà hay một căn bằng mã OneHub (UPI của toà, `unitKey` của căn) hoặc bằng dự án + toà + mã căn khách đã biết; liệt kê toà của một dự án, không liệt kê căn (PB6, Mạnh ký Cổng Phạm vi 27/11). Tên trường theo RESO DD 2.1 (`Building.*`, `Property.UnitFloorLocation`, `LivingArea`…); không trả mã của nguồn, không trả mã trục:tầng. Hôm nay chỉ chạy tại máy thu — danh bạ chưa lên cloud.
- Code: `property` (API `/v1/properties`, tệp khoá `data-api/src/contract/property.ts`) · RESO: UPI (`UniversalPropertyId`) + resource Building — **không phải** resource Property của RESO (resource đó là một tin, ở `/v1/listings`)
- Slug URL: `properties`
_Avoid_: deals, asset, danh mục căn, «Property» theo nghĩa RESO khi nói về tin

**Không có vị trí**: Nhãn dòng riêng của một nguồn danh mục ở chân ô «Mã nguồn chưa nối» trên `/ops/registry` khi nguồn không có địa chỉ, điểm hay tỉnh (hôm nay là S10). Luật nối chặn cùng tỉnh nên dự án của nguồn ấy không nối được và không cộng vào ô. Code `NGUON_KHONG_VI_TRI` (`app/src/lib/ops/registry/doc.ts`), lý do `khong-vi-tri` trong `project_links`. _Avoid_: «thiếu tỉnh», «lỗi nguồn».

**Chưa chốt loại hình**: Nhãn ở cột «Loại hình» của lưới Toà và căn (`/ops/registry/<id nút>`) khi S16 có khai loại nhà của căn mà danh bạ chưa ghi: nhà trong khu thấp tầng chưa tách từng nhà (ghi vào thì cả khu rời danh bạ trên cloud) và shophouse thấp tầng (ROADMAP §3 mục 81). Hết khi DA12 tách khu xong và lệnh ghi thuộc tính S16 chạy lại. Căn mà nguồn không khai loại nhà vẫn là «—». Code `loaiHinhCho` (`app/src/lib/ops/thuoc-tinh-can.ts`). _Avoid_: «Chưa rõ» (đó là giá trị `unknown` của trục Loại hình), «thiếu loại hình».

**Danh bạ người**: Phần người của danh bạ — mỗi người một khoá mờ `pty_…` cấp một lần, thuộc đúng một nguồn (chưa nối xuyên nguồn); định danh tại nguồn là bí danh, quan hệ với tin là vai trò (ADR-0016 §8). Chỉ ở DB local.
- Code: `party` · RESO: resource Member (khung), khoá local
- Slug URL: `people`
- Ghi chú: trang `/ops/people` «Danh bạ người» (máy thu) liệt người theo nguồn, số tin, bí danh; nhãn «Có thể là môi giới» là suy luận chỉ hiển thị (ngưỡng ở mục **Môi giới**).
_Avoid_: hồ sơ người bán

**Hồ sơ người**: Trang một người trên `/ops/people/[partyKey]` (máy thu): bảy vùng — thẻ liên hệ, hàng số, vùng hoạt động, danh sách tin, lịch sử, chân dung, bằng chứng. Mọi số đọc theo chuỗi gộp (người cuối cùng mọi khoá đã gộp vào nó); người đã gộp chỉ hiện thẻ «Đã gộp vào …» và bằng chứng. Hàng số, chân dung, biểu đồ tuần đọc bảng tổng hợp theo người (NG1), không tự đếm.
- Code: `PersonBody` (`app/src/components/ops/people/person-body.tsx`) · bộ đọc `app/src/lib/ops/people-ho-so.ts` · hồ sơ `ho-so-360-nguoi`
- Slug URL: — (dưới `people`)
_Avoid_: hồ sơ 360, profile môi giới

**Vùng hoạt động**: Vùng của hồ sơ người cho thấy người ấy đang rao ở đâu: phường và dự án theo số tin đang rao, bản đồ tô phường theo số tin (chỉ phường có hình), dòng «N tin chưa biết phường». Tin đã nghỉ không tính.
- Code: `docVungHoatDong`, `SQL_PHAN_RA` (`people-ho-so.ts`) · vùng `vung-hoat-dong`
_Avoid_: địa bàn, khu vực hoạt động

**Chân dung**: Vùng của hồ sơ người tóm cách người ấy rao: tỉ lệ bán/thuê, khoảng giá p25–p75 của NG1, khu và dự án chính, phân bố loại nhà đếm trên tin đang rao, kèm một câu gợi ý mở lời. Là mô tả, không phải đánh giá.
- Code: `VungChanDung`, `cauGoiY` · vùng `chan-dung`
_Avoid_: persona, phân khúc

**Môi giới**: Người của danh bạ đang có từ 5 tin sống trở lên — tin còn rao cộng tin trạng thái chưa rõ, đếm bằng NG1 trên chuỗi gộp; trang danh sách cũ (chưa có NG1) đếm tin còn sống, cùng ngưỡng. Là suy luận chỉ hiển thị, không ghi vai vào cột (ADR-0016 §8), không khẳng định người ấy hành nghề. Nhãn UI: ô «Môi giới» của hàng số, công tắc «Chỉ môi giới», «Danh sách môi giới» và nhãn «Có thể là môi giới · suy luận» trên `/ops/people`.
- Code: `NGUONG_MOI_GIOI` (`app/src/lib/ops/people.ts`) · `LA_MOI_GIOI` (`app/src/lib/ops/people-loc.ts`) · lọc `brokers` · hồ sơ `danh-sach-moi-gioi`
- Slug URL: — (tham số `brokers=1` dưới `people`)
_Avoid_: broker, đầu chủ, môi giới chuyên nghiệp

**Điểm tiềm năng**: Số 0–1 của NG1 (`potential_score`) xếp người theo độ đáng liên hệ — tin mới 30 ngày, số tuần có tin mới trong 13 tuần, mức liên hệ; hiện trên thẻ liên hệ kèm lời giải các vế (`potential_evidence`). Chỉ để xếp, không phải nhãn vai.
- Code: `party_activity_stats.potential_score` (migration 151) · `loiGiaiDiem`
_Avoid_: điểm môi giới, lead score

**Điểm theo khu**: Thứ tự của danh sách môi giới khi lọc khu (phường, thị trường) hay dự án: điểm tiềm năng nhân tỉ lệ tin sống của người nằm trong phạm vi đã lọc; lọc khu cùng dự án dùng một tỉ lệ trên tin thoả cả hai. Nhãn cạnh tiêu đề bảng «Xếp theo điểm theo khu». «Chưa biết khu» xếp theo điểm.
- Code: hằng `XEP_DIEM_THEO_KHU` (`app/src/lib/ops/people-loc.ts`) · hồ sơ `danh-sach-moi-gioi`
_Avoid_: điểm khu vực, điểm địa phương

**Chưa biết khu**: Mục cuối của bộ lọc khu trên danh sách môi giới: người có tin sống mà không tin sống nào gắn được phường. Không đi cùng lọc dự án (trang báo đã bỏ lọc dự án) và xếp theo điểm tiềm năng, không theo điểm theo khu.
- Code: `KHU_CHUA_BIET`, `loaiKhu = "chua_biet"` (`app/src/lib/ops/people-loc-url.ts`, `people-loc.ts`)
- Slug URL: — (tham số `area=unknown` dưới `people`)
_Avoid_: khu trống, vô khu

**Sẵn sàng gọi**: Môi giới (từ 5 tin sống, gồm tin trạng thái chưa rõ) có số để gọi, tách hai mức theo căn cứ của số: «số xác minh» và «số suy ra». Là hai ô của hàng số trên `/ops/people`, đếm bằng NG1 ở máy chủ.
- Code: `hangSo` (`people-loc.ts`) · `PeopleStats`
_Avoid_: lead nóng, khách sẵn sàng

**Số xác minh**: Mức liên hệ `xac_minh` của NG1: người có bí danh số gốc còn dùng trên chuỗi gộp. Nhãn cạnh số chính ở bảng môi giới và ô «Sẵn sàng gọi · số xác minh».
- Code: `contact_level = 'xac_minh'` · `NHAN_SO.xac_minh`
_Avoid_: số chuẩn, số thật

**Số suy ra**: Mức liên hệ `suy_ra` của NG1: chưa có bí danh số gốc nhưng có tin ghi số người bán. Nhãn cạnh số chính và ô «Sẵn sàng gọi · số suy ra».
- Code: `contact_level = 'suy_ra'` · `NHAN_SO.suy_ra`
_Avoid_: số đoán, số phụ

**Chưa có số**: Mức liên hệ `khong` của NG1: không bí danh số gốc, không tin nào ghi số. Ô cuối của hàng số đếm môi giới ở mức này.
- Code: `contact_level = 'khong'` · `CHUA_CO_SO`
_Avoid_: không liên hệ được

**Đang hoạt động**: Người có ít nhất một tin mới trong 30 ngày tính tới ngày tổng hợp (`n_offers_new_30d ≥ 1` của NG1). Là ô thứ hai của hàng số và lọc «Đang hoạt động» (`?activity=active`).
- Code: `party_activity_stats.n_offers_new_30d` · `people-loc.ts`
- Slug URL: — (tham số `activity=active` dưới `people`)
_Avoid_: người còn sống, active (chữ «còn sống» dành cho tin, không cho người)

**Tổ chức**: Một pháp nhân trên thị trường — chủ đầu tư, sàn phân phối. Hôm nay chưa có bảng và chưa có khoá riêng: chủ đầu tư là phát biểu `builder_name` (nhãn «Chủ đầu tư») trên toà, phân khu, dự án; ADR-0016 §8 ghi chủ đầu tư trước mắt là `Building.BuilderName`, thành `parties` khi cần thực thể tổ chức. Sổ thực thể (`pipeline/so-thuc-the/so-thuc-the.yaml`) khai nó với nơi giữ «phát biểu».
- Code: chưa có — phát biểu `builder_name` · RESO: Building.BuilderName (DD 2.1)
_Avoid_: công ty, doanh nghiệp

**Bí danh**: Một định danh của thực thể danh bạ tại một nguồn — tài khoản tại nguồn, SĐT số gốc hay tên hiển thị. Bí danh tài khoản và SĐT thuộc đúng một người sống của nguồn ấy; SĐT luôn là người riêng, không gắn vào người tài khoản (DB2b, Hỏi-4). Từ SD3 SĐT lưu số gốc dạng `+84…` (bí danh `sdt`); bí danh «SĐT băm» đời trước nghỉ. Trên `/ops/people` ở máy thu, số gốc hiện tách nhóm và gọi được cho vai Vận hành trở lên; vai Người xem không thấy và không tìm được theo số (Hỏi-B).
- Code: `registry_alias` · RESO: không có
_Avoid_: alias (trên UI)

**Căn nhà**: "Một Căn Nhà" — đơn vị phân tích của nền tảng: nút vật thể trong danh bạ mà listing gắn vào — căn (căn hộ, phòng), tòa (nhà phố nguyên căn) hay thửa (đất); nhiều listing từ nhiều nguồn gộp về một căn nhà, nguồn chỉ là bằng chứng (ROADMAP §1.7, ADR-0016). Bảng `properties` hiện chứa cụm tin S06 do máy tự dựng (gom cụm) — cụm không phải căn đã gắn; bảng chuyển dần thành view trên danh bạ (FRAMING §3.4, 08/11).
- Code: `property` · RESO: định danh UPI (`UniversalPropertyId` + `UniversalPropertySubId`) + resource Building — **không phải** resource Property, vốn là một tin (ADR-0013 §1)
- Ghi chú: `asset_nodes` là cây dự án/phân khu, không phải căn nhà — vì thế "asset" bị loại.
_Avoid_: tài sản, bất động sản, BĐS, asset

**Gắn căn**: Tin khớp đúng một căn của danh bạ bằng định danh duy nhất — dự án + toà + mã căn, hoặc số nhà + đường + phường; là bậc B3 (FRAMING §3.4, Mạnh chốt 08/11: «gắn được căn là đã nhận diện duy nhất, như có số nhà, có mã căn»). Mã căn hay số nhà có trong chữ tin là điều kiện cần, chỉ tính khi khớp một căn có thật trong danh bạ; tin mang định danh mà chưa khớp là «chờ khớp». Gom trùng và gom cụm không phải gắn căn.
- Code: `unitLinked` (khối `dataFlow`), chờ khớp: `uniqueIdPending` · RESO: `UnitNumber`, `StreetNumber` + UPI của căn
- Slug URL: — (không có trang riêng; số hiện trên trang Dòng chảy dữ liệu)
_Avoid_: gắn cụm, linked (trên UI)

**Định vị**: Tin gắn vào một nút dự án, toà hoặc trục có trong danh bạ, kèm bằng chứng — biết tin nói về toà nào, trục nào mà chưa tới đúng một căn; là bậc B2 (FRAMING §3.4). Toà hay trục ghi trong chữ tin mà chưa khớp danh bạ là «chờ khớp».
- Code: `located` (khối `dataFlow`), chờ khớp: `locatedPending` · RESO: `SubdivisionName`, `BuildingName`
- Slug URL: — (không có trang riêng; số hiện trên trang Dòng chảy dữ liệu)
_Avoid_: gắn toà, căn suy ra

**Toà · theo tin đăng**: Chữ toà người đăng viết trong tin (mã tòa thô), hiện nguyên văn trên Trang tin, chưa đối chiếu Danh bạ — khác toà «theo danh bạ» của tin đã định vị (VT0; PL37 dùng cùng nhãn cho chữ toà đọc từ bài).
- Code: `block_raw`; chữ toà đọc từ bài khi `block_raw` trống: `building_name_post` (PL37) · hằng nhãn `OFFER_BLOCK_LABEL` · RESO: `BuildingName`
- Slug URL: — (dòng Thông số của Trang tin)
_Avoid_: Block

**Phân khu · theo tin đăng**: Tên phân khu, cụm người đăng viết trong bài, đọc ra có câu trích thật và tên nằm trong câu trích, hiện nguyên văn trên Trang tin cho tin chưa gắn Danh bạ — khác phân khu «theo Danh bạ» của tin đã định vị (PL37). Mỗi tin tối đa một dòng.
- Code: `subdivision_name_post` · hằng nhãn `OFFER_SUBZONE_LABEL` · RESO: `SubdivisionName`
- Slug URL: — (dòng Thông số của Trang tin)
_Avoid_: phân khu chưa biết, khu (khi nói phân khu)

**Tầng · theo tin đăng**: Tầng của căn người đăng điền trong tin (số nguyên 1–100), hiện nguyên văn trên Trang tin, chưa đối chiếu Danh bạ (TS1 đổi nhãn dòng «Tầng» sẵn có).
- Code: `floor_raw` · hằng nhãn `OFFER_FLOOR_LABEL` · RESO: `UnitFloorLocation` (DD 2.1)
- Slug URL: — (dòng Thông số của Trang tin)
_Avoid_: tầng thật, tầng đã xác minh

**Hướng · theo tin đăng**: Hướng người đăng chọn trong tin, hiện bằng tám nhãn hướng; căn hộ lấy hướng ban công, chỉ có hướng cửa thì không hiện (TS1).
- Code: `direction_faces` (cột `sale_offers.direction_faces`) · hằng nhãn `OFFER_DIRECTION_LABEL` · RESO: `DirectionFaces`
- Slug URL: — (dòng Thông số của Trang tin)
_Avoid_: hướng nhà (khi là căn hộ), hướng cửa

**Nội thất · theo tin đăng**: Mức nội thất người đăng chọn trong tin, hiện nguyên văn chữ của nguồn (năm mức, TS1 Hỏi-3).
- Code: `furnished` (cột `sale_offers.furnished`, miền `furnished_level`) · hằng nhãn `OFFER_FURNISHED_LABEL` · RESO: `Furnished` (bảng giá trị local)
- Slug URL: — (dòng Thông số của Trang tin) · lọc ở `/ops/deals`: tham số `furnished`, ba mức của trục `furnished` gom từ năm chữ nguồn (CG12)
_Avoid_: tình trạng nhà, full đồ

**Pháp lý · theo tin đăng**: Giấy tờ pháp lý người đăng chọn trong tin, hiện nguyên văn chữ của nguồn (chín mức), chưa ai kiểm giấy tờ thật (TS1 Hỏi-4).
- Code: `documents_available` (cột `sale_offers.documents_available`) · hằng nhãn `OFFER_DOCUMENTS_LABEL` · RESO: `DocumentsAvailable`
- Slug URL: — (dòng Thông số của Trang tin) · lọc ở `/ops/deals`: tham số `legal`, mã `documents_available` (CG12)
_Avoid_: pháp lý đã kiểm, sổ đỏ (khi nói chung)

**Định vị (cấp dự án)**: Mức định vị hiện có từ 15/11: tin có đúng một dự án gốc trong nguồn chung «dự án của tin» — S03, S05 qua phát biểu dự án trên bài, S06 qua mã dự án nguồn đã nối nút. Tin có bài mang hai dự án gốc khác nhau là «xung đột», không định vị. Nút phân khu, toà quy về dự án gốc. Từ 28/11 (ON25) «chờ khớp» đếm tin ghi toà, trục mà chưa có dòng gắn toà mức toà của bộ ghép toà (`offer_building`), kể cả tin đã định vị cấp dự án; số mốc «Khớp toà» đọc cùng bảng.
- Code: view `offer_project` (`status` `mot_du_an` · `xung_dot`), `offer_located()`; trên màn: cột `located` · RESO: `SubdivisionName`
- Slug URL: — (số hiện trên trang Dòng chảy dữ liệu)
_Avoid_: định vị toà (khi mới tới dự án), gắn dự án

**Số mốc S03**: Sáu con số đo tiến độ của tin S03 đang rao, chốt mỗi ngày VN ở lượt làm tươi cuối ngày: «Có dự án» (đúng ô Định vị cấp dự án của S03), «Khớp toà» (tin khớp một nút toà của danh bạ), «Khớp trục» (tin khớp tới trục hoặc tới căn — cộng dồn như Khớp toà, từ 28/11 ON26), «Gắn căn» (tin khớp tới một căn của danh bạ, ON26), «Có hạng cấp dự án» (có điểm hạng ở cấp dự án, phân khu hoặc toà), «Có hạng cấp phân khu, toà» (tin S03 căn hộ gắn toà hay phân khu có điểm hạng ở bảng hạng cấp toà — xếp trong toà, lùi phân khu khi toà thiếu căn; CG11, nhãn cũ «Có hạng cấp toà» đổi 02/12). Dòng của ngày trước ON26 không có hai khoá mới — trang hiện «—», không 0.
- Code: `dq_check_results.check_name = 's03-moc-ngay'`, `facts.milestones` (`project_linked`, `building_linked`, `stack_linked`, `unit_linked`, `project_ranked`, `building_ranked`, mẫu số `offers_total`); Khớp trục, Gắn căn đọc `offer_unit` (PL36)
- Slug URL: — (số hiện trên trang Dòng chảy dữ liệu)
_Avoid_: KPI S03, chỉ số mốc

**Gom cụm**: Máy gom các tin trông giống nhau (cùng vùng, loại, diện tích, giá) thành một cụm — công cụ gợi ý cho bước định vị, **không phải một bậc** và không đưa tin lên bậc nào. Trên trang Dòng chảy chỉ đếm tin nằm trong cụm có từ hai tin sống; cụm một tin không tính. Khác gom trùng (bài đăng lại, trùng nội dung gộp thành một tin — nằm trong B1).
- Code: `clustered` (khối `dataFlow`), cụm ở bảng `properties` · RESO: không có
- Slug URL: — (không có trang riêng; số hiện trên trang Dòng chảy dữ liệu)
_Avoid_: căn tự dựng, cụm căn

**Listing**: Một tin niêm yết lấy từ nguồn — chào bán, cho thuê dài hạn hay cho thuê ngắn hạn; là bên bán, đối xứng với **Yêu cầu** (bên mua). Là lớp giữa của kiến trúc «listing → căn» (ADR-0013 §1): nhiều listing từ nhiều nguồn, có thể trùng, cùng trỏ về một căn nhà. Dịch vụ (bán · thuê dài hạn · thuê ngắn hạn) ở cột `kind` («Loại tin»), loại hình ở `property_type`. Trường thuộc listing (giá, dịch vụ, người đăng, trạng thái chào) gắn với listing; trường thuộc căn gắn với căn.
- Code: `listing` · RESO: resource Property — mỗi bản ghi là một lần niêm yết, khoá `ListingKey`; bán/thuê qua PropertyType, tần suất thuê qua LeaseAmountFrequency
- Slug URL: `listings` · `listing`
- Tiếng Việt: «tin» là cách gọi thường của listing; trên UI «Tin» là nhãn ngắn khi chỗ đó chỉ có một loại listing (cột bảng tin, thẻ duyệt «Tin A» / «Tin B»).
- Ghi chú: Chốt 27/10 (ROADMAP §3 #21, hướng B — theo RESO): «listing» là khái niệm cha của mọi tin. Hiện trạng còn lệch, đổi ở hàng tái cấu trúc riêng: dữ liệu nằm ở hai bảng — `sale_offers` (tin rao: bán + thuê dài hạn) và `listings` (listing thuê ngắn hạn); bảng `listings` mang tên cha mà chỉ chứa thuê ngắn hạn, và nhãn UI «Listing» trên Insight, Finder, So sánh, Lợi suất, `/ops/quality`, `/ops/collections` hiện chỉ nói loại thuê ngắn hạn.
_Avoid_: tin đăng, offer, sale offer, rao vặt

**Tin rao**: Listing bán hoặc cho thuê dài hạn (`kind` ∈ `sale`, `rent_lt`) đã chuẩn hoá, hiện ở bảng `sale_offers`. Khoá theo ADR-0013: id gốc tại nguồn (`OriginatingSystemKey`); tin nhóm (P1, S03/S05) từ PL14 mang khoá dính theo post (`pipeline/lib/offer-key.mjs`), còn nội dung chỉ để **gộp trùng**.
- Code: `sale_offer` (bảng `sale_offers`; cột `offer_id`, `offer_status`; API `/api/v1/offers`) — tên theo bảng hiện tại, đổi ở hàng tái cấu trúc listing · RESO: resource Property + ListPrice; bán/thuê qua PropertyType
- Nhãn ngắn: «Tin» — chỉ khi chỗ đó chỉ có tin rao.
_Avoid_: tin đăng, offer, rao vặt, sale offer

**Trang tin**: Trang chi tiết của một tin rao, code `OfferBody`, slug `/listing/<offer_id>` dùng chung route với listing thuê ngắn hạn. Tin không hiện thì 404 chung câu «Tin này không còn hiện». _Avoid_: trang listing (nghĩa đó là thuê ngắn hạn), trang nguồn.

**Trang dự án**: Trang công khai của một dự án trên Invest: tên, phường, huy hiệu trạng thái, bốn ô số (tin đang rao, toà, căn chủ đầu tư còn, giá chủ đầu tư), Thông tin dự án, Toà và tin bán hoặc cho thuê gắn dự án. Chỉ dự án có dòng hồ sơ công khai (`project_public_profiles`, đạt tiêu chí mục 39) có trang; phân khu, dự án chưa đạt và slug lạ ra 404 «Không tìm thấy dự án». Chưa vào chỉ mục tìm kiếm (`noindex`).
- Code: `project-page` · `ProjectBody`, `getPublicProject` · RESO: không có (trang tổng hợp, field theo SubdivisionName)
- Slug URL: `projects` (`/<quốc gia>/<thị trường>/projects/<slug dự án>`)
_Avoid_: trang phân khu, landing dự án

**Tin cùng tiêu chí**: Tin đang hiện cùng phường, loại tin, loại hình, diện tích chênh không quá 25%, tối đa 6 tin, trên Trang tin. Code `getOfferComps`. _Avoid_: tin tương tự (là nhóm gom «+N tin tương tự» của Căn giá tốt), comps.

**Chưa xác minh**: Nhãn trên thẻ tin rao từ nguồn chưa đối chiếu với nguồn khác; hiện tại là tin từ nhóm cộng đồng. Tin vẫn lên cổng, người xem biết cần tự kiểm. Bấm hoặc rê chuột lên nhãn ra lời giải thích, tên «Tin chưa xác minh»; mục `/methodology#chua-xac-minh`. Thẻ không nhãn không có nghĩa là đã kiểm chứng.
- Code: `unverified` (cờ trong phản hồi tin rao, thay cho mã nguồn) · RESO: không có, local extension.
_Avoid_: chưa kiểm duyệt, tin chưa duyệt

**Listing thuê ngắn hạn**: Listing cho thuê theo đêm tự thu (bảng `listings`, id `abnb_…`): nguyên căn hoặc phòng riêng, có lịch đêm và giá niêm yết. Mọi chỉ số ADR, công suất, «Listing hoạt động», «Listing so sánh», «Listing tự thu» đều nói về loại này.
- Code: `listing` (bảng `listings`; `kind = rent_st` khi gộp bảng) · RESO: thuê theo ngày (PropertyType = ResidentialLease + LeaseAmountFrequency = Daily); lịch đêm, công suất, ADR là local extension (reso-standards.md)
- Ghi chú: Trang chỉ có loại này được ghi trơn «Listing»; trang có cả tin rao thì viết đủ «listing thuê ngắn hạn».
_Avoid_: chỗ ở, phòng cho thuê, homestay

**Yêu cầu**: Một nhu cầu cần mua hoặc cần thuê — bên mua, đối xứng với **listing** bên bán (Mạnh chốt 27/10). Dịch vụ ở `kind` cùng bộ mã với listing (`sale` = mua · `rent_lt` = thuê dài hạn · `rent_st` = thuê ngắn hạn, nhãn theo phía), loại hình ở `property_type` (cùng sổ), giá là khoảng ngân sách. Không gắn một căn mà gắn tiêu chí (khu vực, loại hình, số PN, ngân sách), khớp được với nhiều listing. Hiện mới là một giá trị của «Ý định tin»: bài cần mua, cần thuê giữ ở raw + stg làm tín hiệu cầu (review phân loại Q8); bảng lưu yêu cầu và ghép với listing là tính năng sau, cần số đo trước (luật 11).
- Code: `listing_intent = inquiry` · RESO: không có bản ghi ngang hàng `Property` — gần nhất SavedSearch (tiêu chí người mua); local extension dùng lại trường RESO phía bán
_Avoid_: tin tìm mua, wanted

**Rổ hàng, quảng cáo**: Bài S03 không phải tin rao một căn — **rổ hàng** liệt kê nhiều căn trong một bài, **bảng giá quảng cáo**
nêu giá theo khoảng hay giá sàn của quỹ căn chủ đầu tư. Nhận nhãn trước khi gom (luật xác định `nhanBaiS03`), không thành tin, không
tính vào số tin trên cổng; đếm riêng theo ngày trên `/ops/data-flow` (Mạnh chốt 10/11, ROADMAP §3 mục 41). Tách rổ thành từng căn là
PL18 E2.
- Code: `nhanBaiS03` → `ro` · `quang-cao`; khối data-flow `basket` · `ad` · không có slug riêng
_Avoid_: giỏ hàng (trùng tên nhóm bán), tin rao nhiều căn, tin quảng cáo

**Đối chiếu**: Khối trong thẻ duyệt nêu chỗ AI và bộ đọc khác nhau về ý định tin, giá rao, diện tích, kèm câu trích. Duyệt hay bỏ chỉ ghi nhật ký, không đổi tin.
- Code: `evidence.doi_chieu` · không có slug riêng
_Avoid_: so khớp, kiểm chéo

**Yêu cầu mua**: Yêu cầu có `kind = sale`.
- Code: `kind = sale` (phía yêu cầu) · RESO: tiêu chí SavedSearch với PropertyType ∈ Residential, Land

**Yêu cầu thuê**: Yêu cầu có `kind` ∈ `rent_lt`, `rent_st`.
- Code: `kind = rent_lt | rent_st` (phía yêu cầu) · RESO: tiêu chí SavedSearch với PropertyType = ResidentialLease

**Tin bán**: Tin rao có `kind = sale`. Mục «Bán» trên header cổng Invest.
- Code: `kind = sale` · RESO: PropertyType ∈ Residential, Land, ResidentialIncome
- Slug URL: `sale`

**Cho thuê**: Nhóm listing cho thuê, gồm thuê dài hạn và thuê ngắn hạn; mục trên header cổng Invest, chọn thời hạn bằng ô «Dài hạn | Ngắn hạn» (`?term=short`, mặc định dài hạn).
- Code: `kind` ∈ `rent_lt`, `rent_st` · RESO: PropertyType = ResidentialLease
- Slug URL: `rent`

**Tin cho thuê**: Tin rao cho thuê dài hạn, giá theo tháng (`kind = rent_lt`). Nhãn ô thời hạn: «Dài hạn».
- Code: `kind = rent_lt` · RESO: PropertyType = ResidentialLease + LeaseAmountFrequency = Monthly

**Thuê dài hạn**: Nhãn đầy đủ của tin cho thuê theo tháng; trên dòng đếm và tiêu đề trang. Ô thời hạn ghi gọn «Dài hạn».
- Code: `kind = rent_lt`

**Thuê ngắn hạn**: Nhãn đầy đủ của listing cho thuê theo đêm, chỉ đọc ở `/listings/rent?term=short`. Ô thời hạn ghi gọn «Ngắn hạn».
- Code: `kind = rent_st` · RESO: PropertyType = ResidentialLease + LeaseAmountFrequency = Daily

**Xem số**: Nút trên thẻ tin: bấm một lần mới lấy số của người đăng, nên số không nằm trong HTML hay danh sách API.
- Code: `OfferContact` · API `/api/v1/listings/{id}/contact` · RESO: ListAgentDirectPhone

**Chưa có số**: Chữ thay nút Xem số khi tin không có SĐT hoặc route trả 404.
- Code: `hasPhone = false`

**Chưa xác minh**: Nhãn cạnh nút Xem số khi số không lấy trực tiếp từ chính tin: suy từ tin hoặc bài khác của cùng tài khoản (số ghép S06, số qua người đăng S03), hoặc thiếu bằng chứng. Không chặn việc xem số. Bấm hoặc rê chuột lên nhãn ra lời giải thích, tên «Số chưa xác minh»; mục `/methodology#so-chua-xac-minh`.
- Code: `seller_phone_inferred` (view `sale_offers`, migration 070, 079) · `phoneInferred` · `inferred` · RESO: không có — đặc trưng VN, khai ở `pipeline/mappings.yaml`
_Avoid_: chưa kiểm chứng, số nghi ngờ

**Liên lạc của Người**: Số điện thoại (sau này link hồ sơ kênh S03) mà một Người dùng để được liên hệ, ghi thành phát biểu có bằng chứng: số người đăng ghi trên tin của chính họ, hoặc số họ nêu trong bài khác như bài trả lời trong nhóm. Khác bí danh: một số dùng chung liên lạc được nhiều Người mà không làm họ thành một. Số dùng chung giữa nhiều người gửi không thành liên lạc của ai. Tin không có số nhận số qua người đăng, kèm nhãn «Chưa xác minh».
- Code: `party_contacts` (migration 079) · `contact_kind` (`sdt`, `chat_profile`) · `contact_rule` (`so_tren_tin`, `so_trong_bai`) · dấu tin `s03-qua-nguoi-dang` · RESO: `Contacts.MobilePhone`, `SocialMedia` — extension local
_Avoid_: bí danh SĐT (đó là khoá định danh), số phụ

**Tài khoản nhiều tên**: Chữ thay tên người đăng khi một tài khoản nguồn mang từ ba tên trở lên, nên không tên nào đáng tin. Tin không có tên thì ghi «Chưa có tên».
- Code: `sellerManyNames`, `OFFER_MANY_NAMES`

**Căn giá tốt**: Tin rao bán hay cho thuê (P1 và P2) mang nhãn hạng giá: giá nằm trong 20% thấp nhất của nhóm so sánh và thấp hơn trung vị nhóm từ 5%, nhóm từ 10 căn (ROADMAP §3 mục 42 Q1–Q3). Nhóm cấp phường mang nhãn «Rẻ trong phường»; nhãn «Giá tốt» chỉ từ cấp dự án trở xuống (CG10). Danh sách ở cổng Ops; bảng hạng chưa có thì danh sách lùi về thước giá cùng phường × loại hình của CG8. Trên cổng Invest (CG7) thẻ tin hiện Badge «Giá tốt», dòng «So với N căn ở {dự án} · thấp hơn trung vị X%» và Badge «Chưa xác minh» (đội chưa gọi người bán); tin rẻ hơn trung vị quá 50% không mang nhãn trên Invest, cùng ngưỡng loại của Ops; mục `/methodology#gia-tot`.
- Code: `deal` · `offer_price_rank.nhan` · RESO: không có — chỉ số nội bộ
- Slug URL: `deals`
_Avoid_: deal tốt, kèo

**Chỉ căn giá tốt**: Công tắc trên trang Bán, Cho thuê của cổng Invest, ghi kèm số dòng «Chỉ căn giá tốt (N)»: bật thì danh sách chỉ còn căn giá tốt cấp dự án (sau gom «+N tin tương tự»), các bộ lọc khác vẫn áp, sắp mặc định «Giá tốt nhất» (rẻ hơn trung vị nhiều nhất trước), tin cần xác minh luôn đứng cuối. Khi bật có thêm công tắc «Ẩn tin cần xác minh». Mặc định tắt.
- Code: `deal` · `hideSuspect` (`OfferFilters`) · `countDealOffers` · query `?deal=1`, `?hide_suspect=1`, `sort=best-deal` · RESO: không có — chỉ số nội bộ
_Avoid_: lọc deal, chỉ deal

**+N tin tương tự**: Trong chế độ «Chỉ căn giá tốt», các tin giá tốt cùng người bán (băm số điện thoại, không có thì tài khoản), cùng dự án, cùng loại tin, cùng số phòng ngủ, cùng m² làm tròn gom thành một thẻ đại diện; nút «+N tin tương tự» mở danh sách tối đa 10 tin còn lại (giá, m², «Thấy từ …»), rồi «và M tin khác». Khác «Tin cùng tiêu chí» (tin khác người bán, so cùng phường trên Trang tin).
- Code: `OfferDeal.similar`, `similarCount` · `DEAL_GROUP` (`lib/offers-public.ts`) · `OFFER_SIMILAR_MAX = 10` · RESO: không có — chỉ số nội bộ
_Avoid_: tin trùng, tin lặp (chưa chắc là cùng căn)

**Tin cùng căn**: Các tin bán S03 mang nhãn giá tốt mà máy nhận là rao cùng một căn, kể cả của nhiều người rao: cùng dự án, loại hình, số phòng ngủ, giá lệch tới 5%, m² lệch tới 3%, chung mã căn hay mã hàng của môi giới hoặc chữ bài giống từ 80%, và không trái nhau về mã căn, toà, trục, tầng, phân khu, mã hàng hay hướng. Trên Căn giá tốt của cổng Ops nhóm ấy là một dòng, ghi «3 tin · 2 người rao», là tin thấy sau cùng; mục «Tin cùng căn» trong sheet liệt kê từng tin, kể cả các tin của một căn S06 đã nối nhà. Đây là suy luận của máy từ chữ bài, không phải Gắn căn và không nâng bậc dữ liệu. Khác «+N tin tương tự» (một người bán, có thể nhiều căn).
- Code: `offer_price_rank.same_home_group` (mã tin nhỏ nhất của nhóm) · `pipeline/lib/nhom-cung-can.mjs` · `getTinCungCan` · RESO: không có — đặc trưng VN (`pipeline/mappings.yaml` mục `price_rank`)
_Avoid_: tin trùng, tin lặp

**Hạng giá**: Vị trí giá của một tin trong nhóm so sánh, tính sẵn ở pipeline cho mọi tin đang rao (bán và thuê): số căn của nhóm, trung vị, p20, phần trăm hạng (0 = rẻ nhất), phần trăm dưới trung vị, nhãn và lý do lùi cấp hay không chấm. Nhóm từ 10 căn có nhãn; 5–9 căn chỉ có số; dưới 5 không chấm.
- Code: `offer_price_rank` (migration 104) · `pipeline/sql/420_price_rank.sql` · `xep-hang-gia.mjs` · `rank` (API) · RESO: không có — chỉ số nội bộ
_Avoid_: điểm giá, xếp loại

**Nhóm so sánh**: Tập căn mà một tin được so giá: cùng nút vị trí sâu nhất đủ căn (hôm nay là phường; dự án, phân khu, toà ở CG10, CG11), cùng loại hình, cùng bán hay thuê, thêm cùng số phòng ngủ khi nhóm ấy đủ 10 căn. Mỗi căn một phiếu, chung P1 và P2. Tin thuê thiếu m² so giá thuê tháng trong nhóm cùng số phòng ngủ.
- Code: `cap`, `nut`, `pn_nhom`, `thuoc` (`gia-m2`, `gia-thang-pn`) của `offer_price_rank` · RESO: không có — chỉ số nội bộ
_Avoid_: thước phường (đã là nhóm), bucket

**Rẻ trong phường**: Nhãn hạng giá ở nhóm cấp phường — cùng điều kiện với Căn giá tốt (20% thấp nhất, dưới trung vị từ 5%, nhóm từ 10 căn) nhưng chênh giá cấp phường còn gồm chênh giữa các dự án, nên chưa gọi là «Giá tốt».
- Code: `re-trong-phuong` (`offer_price_rank.nhan`) · `NHAN_HANG` · RESO: không có — chỉ số nội bộ
_Avoid_: giá tốt (dành cho cấp dự án trở xuống)

**Kiểm chất lượng**: Một phép kiểm dữ liệu chạy định kỳ ở pipeline (độ tươi, từ vựng enum, số tham chiếu…), ghi kết quả theo từng đối tượng (bảng, nguồn, thị trường). Bảng «Kiểm chất lượng» trên `/ops/quality` hiện bản mới nhất của mỗi kiểm cho từng đối tượng trong 7 ngày; đầu trang đếm «n kiểm» (loại kiểm) và «m đối tượng» (dòng).
- Code: `dq_check_results` · `check_name` · `entity` · RESO: không có — chỉ số nội bộ
- Nhãn kết quả: «Đạt» · «Cảnh báo» · «Không đạt» · «Bỏ qua»
_Avoid_: DQ check, test dữ liệu

**Luật cấu trúc danh bạ**: Tám luật L1–L8 về cách xếp dự án, phân khu, toà và chỗ tin trỏ vào (`docs/architecture/mo-hinh-danh-ba-du-an.md` §3.2), đếm mỗi ngày một lần từ 06:00 ở máy thu. Khối cùng tên trên `/ops/quality` hiện mỗi luật một ô: số vi phạm, số mới và cũ, ví dụ, đường theo ngày; mức phải về là 0. «Cũ» là vi phạm đã có từ lần đo đầu của cách đếm đang dùng, «mới» là vi phạm sinh sau đó. Kiểm chỉ báo, không tự sửa.
- Code: `dq_check_results.check_name` = `luat-danh-ba:L1`…`luat-danh-ba:L8` · `pipeline/do-luat-danh-ba.mjs` · RESO: không có — chỉ số nội bộ
- Nhãn kết quả: «Đạt» (không vi phạm) · «Còn vi phạm cũ» (chỉ còn vi phạm cũ) · «Không đạt» (có vi phạm mới) · «Không đo được»
_Avoid_: lỗi danh bạ, kiểm cây

**Chuẩn đầu ra của nguồn**: Kiểm chất lượng chạy một lần mỗi ngày từ 11:00 cho từng nguồn đang thu, gồm bốn ô: «đúng khuôn» (bản thu khớp hợp đồng dữ liệu), «tươi» (lần thu mới nhất trong hạn), «đủ» (số thu được so với mức), «nhịp và trần» (không thu quá trần). Mỗi ô có số đo, mức và kết luận «đạt», «lệch», «chưa khai chuẩn» hay «không đo được»; nguồn chỉ «Đạt» khi cả bốn ô đạt.
- Code: `scorecard:chuan-dau-ra` (`dq_check_results.check_name`) · `scripts/chuan-dau-ra/` · RESO: không có — chỉ số nội bộ
_Avoid_: scorecard, điểm nguồn, độ khoẻ nguồn

**Có số tham chiếu**: Nhãn kết quả của kiểm độ phủ tham chiếu (`truthful-coverage`) khi thị trường có số tham chiếu tươi để đối chiếu. KHÔNG có nghĩa là độ phủ đạt — độ phủ thật đọc ở cột «Chi tiết». Khi thiếu số tham chiếu (hoặc số cũ) nhãn là «Thiếu số tham chiếu». Kiểm này không bao giờ mang «Đạt» xanh lá.
- Code: `dqResult("truthful-coverage", "pass")` (`app/src/lib/dq-checks.ts`) · RESO: không có — chỉ số nội bộ
_Avoid_: «Đạt» (cho kiểm này), độ phủ đạt

**Tin cần xác minh**: Căn giá tốt rẻ hơn trung vị nhóm so sánh quá 35% — vẫn mang nhãn và vẫn hiện trên danh sách (mỏ neo 14/11 QĐ3: không giấu), đứng sau mọi căn giảm đến 35%, hàng mang nhãn «Cần xác minh»; người vận hành gọi xác minh trước khi tin số. Tin rao có diện tích hay số phòng phi lý không phải tin cần xác minh: chúng không được chấm hạng, lý do `phi-ly:<lý do>`. Trên cổng Invest (CG7) tin mang Badge «Cần xác minh» cạnh «Giá tốt», đứng cuối chế độ «Chỉ căn giá tốt» và ẩn được bằng «Ẩn tin cần xác minh».
- Code: `suspect` · `can_xac_minh` (`offer_price_rank`) · `NGHI_NGO_PCT = 35` (`app/src/lib/deals-chi-tiet.ts`, `deals.ts` xuất lại) · RESO: không có — chỉ số nội bộ
- Nhãn số lần đăng: «đăng 1 lần», «đăng n lần» (`repostLabel`)
_Avoid_: tin nghi ngờ, tin ảo, «mới» (để chỉ tin chưa đăng lại)

**Đủ để gọi**: Tab của bảng Căn giá tốt: căn không cần xác minh và không thiếu mục nào, người vận hành có thể gọi ngay. Hai tab còn lại là «Cần xác minh» (giảm trên 35%) và «Còn thiếu» (thiếu loại hình, địa chỉ, ảnh, chữ bài, SĐT…). Mỗi căn đúng một tab.
- Code: `tabCua`, `TabDeal` = `du` · `xac-minh` · `thieu` (`app/src/lib/deals-chi-tiet.ts`) · RESO: không có — chỉ số nội bộ
_Avoid_: căn đẹp, căn sạch

**Một căn**: Trang riêng của một căn trong Căn giá tốt, cùng phần thân với sheet, có đường dẫn để gửi cho nhau. Mục trống thì bỏ dòng.
- Code: `DealBody` beMat `"trang"` (`app/src/components/ops/deal-body.tsx`) · slug trang: `/ops/deals/<offerId>` · RESO: không có — chỉ số nội bộ
_Avoid_: chi tiết deal

**Căn cùng tiêu chí**: Tab trong sheet của Căn giá tốt: các căn cùng phường, cùng loại hình, diện tích trong ±25% quanh căn đang xem, để so giá. Căn cần xác minh đứng cuối.
- Code: `canCungTieuChi` (`app/src/lib/deals-chi-tiet.ts`) · slug trang: không có — tab trong sheet · RESO: không có — chỉ số nội bộ
_Avoid_: căn tương tự, comps

**Đã rời danh sách**: Nhãn trên trang một căn khi căn không còn trong bảng Căn giá tốt, kèm lý do: quá 45 ngày chưa thấy lại, giảm dưới 5%, giảm trên 50%, hoặc không tính được mức giảm. Căn vẫn mở được để xem lại; chỉ mã không có mới báo «Không tìm thấy».
- Code: `roiDanhSach`, `lyDoRoi` (`app/src/lib/deals-chi-tiet.ts`) · slug trang: `/ops/deals/<offerId>` · RESO: không có — chỉ số nội bộ
_Avoid_: tin hết hạn, tin chết

**Phát biểu**: Một lời khai về một trường của một tin: giá trị + lớp căn cứ + phương pháp + bằng chứng + ai/khi nào. Chỉ thêm, không sửa, không xoá; rút một phát biểu là đặt lúc rút + lý do (PL15, review phân loại §3.4).
- Code: `field_assertions` · RESO: extension `FieldAssertion` (khuôn HistoryTransactional, ADR-0013 §6)
_Avoid_: assertion, claim

**Lớp căn cứ**: Thang ba lớp của phát biểu: sự thật (người quyết, trường có cấu trúc của nguồn) › quan sát có trích dẫn (bộ đọc tin, luật, LLM có trích) › suy luận (ngữ cảnh, không trích). Suy luận không bao giờ tự vào cột.
- Code: `evidence_tier` · RESO: không có — extension local
_Avoid_: confidence, bậc H0–H5

**Phân xử**: Hàm xác định gom các phát biểu còn hiệu lực của mọi bài trong một tin thành giá trị các cột chuẩn (12 cột từ migration 061: loại hình, phòng ngủ, WC, đường, toà…, xem `mo-hinh-pipeline-mot-can-nha.md`). Lớp cao nhất thắng; trong lớp theo thứ tự tạm của phương pháp; bất đồng thì gắn cờ. Xoá cột rồi phân xử lại ra y nguyên.
- Code: `resolve_offer_fields` · RESO: không có — bộ phân xử local
_Avoid_: fill-gap, ghi đè

**Nguồn gốc**: Ô nào của tin lấy từ phát biểu nào: lớp, phương pháp, id phát biểu, cờ bất đồng, «chưa đo». Chỉ ở máy local (chưa lên cloud).
- Code: `field_provenance` · RESO: `*Source` khi field có (năm trường này không có)
_Avoid_: provenance (trên UI)

**Số ghép theo tài khoản**: SĐT một tin S06 nhận từ tin khác cùng tài khoản, khi tài khoản đó có đúng một số trong dữ liệu thu. Khác số trên tin, là số nguồn trả cho chính tin ấy. Tin ẩn số không bao giờ nhận số ghép.
- Code: `field_provenance.seller_phone` với `rule_id` = `s06-cung-tai-khoan` (số trên tin: `s06-so-tren-tin`), `pipeline/gan-sdt-s06.mjs` · RESO: resource Member
_Avoid_: số suy đoán, số đoán

**Trạng thái chào**: Tin còn đang chào hay không — Đang chào · Đã cọc · Đã bán · Đã gỡ · Chưa rõ. Chỉ đổi theo bằng chứng. Bằng chứng là phát biểu trường `offer_status`: tin S06 còn trên sàn, bài nhóm S03/S05 được đọc, tin S06 vắng khỏi lượt nạp, và tin không thấy lại quá 21 ngày trong khi nguồn hay nhóm của nó vẫn đang thu (bằng chứng suy luận ngừng rao — xem «Ngừng rao»; thấy lại thì về Đang chào). Phát biểu mới nhất thắng, cùng lúc mới xét phương pháp (PL19, 085). Căn có tin ngừng rao tụt khỏi bậc B5.
- Code: `sale_offer_records.offer_status`, `ghi_bang_chung_chao`, `ghi_khong_thay_lai`, `ngung_rao_sau_ngay`, `resolve_offer_status`, `pipeline/trang-thai-chao.mjs` · RESO: StandardStatus
_Avoid_: tin hết hạn, expired, tình trạng tin

**Ngừng rao**: Tin không thấy lại ở nguồn quá N ngày trong khi nguồn vẫn đang thu — S06 đo từ lần quét cuối tới lần quét mới nhất của cùng vùng × loại tin, S03 tới bài mới nhất của các nhóm mà tin đã đăng, S05 tới tin mới nhất của nguồn. N = 21 ngày cho S03, S05, S06 (Mạnh duyệt 09/11). Tin ngừng rao không bị xoá hay nghỉ: nó thành lịch sử của căn, giữ tên và SĐT người bán, và thấy lại thì tự về Đang chào. Hiện nhãn «Đã gỡ» như tin nguồn gỡ; phân biệt bằng phát biểu. Bước ba của vòng đời tin là «rút» (nghỉ bản ghi: rác, gộp nhầm), không phải ngừng rao.
- Code: `offer_status = withdrawn` + phát biểu `inferred`/`e1_rule` `rule_id khong-thay-lai:<offer_id>` (migration 085, `ghi_khong_thay_lai`), N ở `ngung_rao_sau_ngay(source)` · RESO: StandardStatus Withdrawn
- Slug URL: —
_Avoid_: tin hết hạn, expired, tin chết, tin hết rao (dùng «ngừng rao»); rút (là nghỉ bản ghi)

**Phân bố bậc**: Số đơn vị ở mỗi bậc dữ liệu B0–B5 (FRAMING §3.4) theo thị trường × loại hình, chụp mỗi ngày ở máy thu. Đơn vị là mỗi tin rao S03/S05/S06 chưa gắn căn (kể cả tin nằm trong cụm — gom cụm không cho bậc) cộng mỗi căn của danh bạ có tin gắn; B0–B2 đếm tin, B3–B5 đếm căn. Đơn vị không có phường đếm ở thị trường «chưa rõ». Mỗi ảnh chụp mang thang của nó (`thang-2310` trước 08/11, `thang-0811` sau): hai ảnh chụp khác thang không so với nhau, ngày đổi thang là lần hạ một lần, không phải tụt bậc. Kiểm «Đề xuất có phát biểu» giữ bất biến mọi đề xuất enrich đã áp có phát biểu tương ứng.
- Code: `data_level_snapshot.scale`, `data_level_units()`, `offer_data_level`, `unit_data_level`, vị từ chờ bảng nối `offer_located`, `offer_unit_key` (087), `pipeline/bac-du-lieu.mjs`, kiểm `data-level:distribution` và `enrich:proposal-assertion` · RESO: không có — extension `DataLevel`
- Slug URL: —
_Avoid_: điểm tin cậy, confidence, độ chắc (dùng cho nhãn hiển thị ba mức, không phải thang sáu bậc)

**Mức hồ sơ dự án**: Thang tổng sáu mức của một nút dự án trong danh bạ: M0 Có tên → M1 Có nguồn → M2 Có xã → M3 Đối chiếu (≥ 2 nguồn khớp) → M4 Có pháp lý (nguồn nhà nước) → M5 Đang bán. Là thước phụ ở Ops, đặt cạnh độ đủ hồ sơ bảy nhóm (DA20); không thành north star. Mã M, khác bậc dữ liệu B0–B5 của tin và căn (ROADMAP §3 mục 44 Hỏi-3, `docs/architecture/mo-hinh-danh-ba-du-an.md` §7).
- Code: `project_profile_level` (chưa có cột — dựng ở DA20) · RESO: không có — extension local
- Slug URL: —
- Ghi chú: «mốc M2» của DA20 (≥ 80% dự án S08 đủ năm nhóm đầu) là mốc độ đủ, không phải mức M2.
_Avoid_: bậc hồ sơ, bậc dự án

**Danh bạ SĐT**: Năm kiểm đo trục số điện thoại của danh bạ Người theo nguồn, mỗi ngày một dòng: cặp một–một (một SĐT, một người gửi) mà người theo SĐT chưa gộp; người theo SĐT không có tin; bảng người bán so với số SĐT trên tin; tin nhiều số và tin trống số dù bài có số; số bộ bóc bỏ sót so với bộ dò rộng. Chỉ số đếm — không SĐT, không khoá băm.
- Code: `pipeline/do-danh-ba-sdt.mjs`, kiểm `danh-ba-sdt:n1`…`n5` ở `dq_check_results` · RESO: không có
- Slug URL: —
_Avoid_: sổ điện thoại

**Độ đủ thẻ duyệt**: Bốn kiểm đo thẻ ghép căn đang chờ duyệt mỗi ngày: thẻ có bên đã rời kho; thẻ có bên không có ảnh cho vai Vận hành (chỉ ảnh đã tải về máy thu); thẻ có bên không có ảnh nào (vai quản trị viên, gồm URL gốc); độ đầy mười trường của bảng so cộng người đăng trên các tin còn sống, theo nguồn — chỉ báo, không ngưỡng. Chỉ số đếm — không mã tin, không chữ tin, không URL.
- Code: `pipeline/do-the-duyet.mjs`, kiểm `the-duyet:roi-kho`, `the-duyet:anh-ops`, `the-duyet:anh-admin`, `the-duyet:do-day` ở `dq_check_results` · RESO: không có
- Slug URL: —
_Avoid_: độ hoàn chỉnh thẻ

**Độ đúng cách đọc**: Tỉ lệ tin mà một cách đọc (bộ đọc theo luật, sau này luật E1, AI) đọc đúng một trường so với nhãn người, tính trên tập chấm của một lát cho từng phân khúc (thị trường × loại hình), so với ngưỡng tự áp F3 bằng cận dưới Wilson 95% chứ không bằng tỉ lệ thô (nhóm A 0,95 · nhóm B 0,90). Ô chưa có nhãn người hay chưa có cách đọc là «bỏ qua» có lý do.
- Code: `pipeline/eval-classify.mjs` (`npm run eval:classify`), `pipeline/lib/eval-classify.mjs`, kiểm `eval-classify` ở `dq_check_results` · RESO: không có
- Slug URL: —
_Avoid_: accuracy, độ chính xác

**Người bán**: Người đăng tin rao — chủ hoặc môi giới, không tự suy vai. Định danh xuyên nguồn bằng hash SĐT. Tên, SĐT, ID tài khoản người bán là tầng C — công khai, vì đăng rao là hoạt động bán hàng/môi giới (Mạnh chốt 23/10); tên và SĐT lên cloud và cổng Invest (Mạnh chốt 02/11), giá trị mang tên nguồn thật thì che.
- Code: `seller` · RESO: resource Member; `seller_phone_hash` ≈ ULI
- Ghi chú: thuộc danh bạ người (ADR-0016 §8); «chủ» chỉ là «tự nhận chính chủ» lấy từ tin — không thu chủ sở hữu ngoài tin.
_Avoid_: chủ nhà, broker

**ID người đăng**: Mã tài khoản của người đăng bài ở nguồn S03, hiện cạnh tên trên thẻ gắn nhãn để phân biệt những người trùng tên trong cùng nhóm. Tầng C như tên người bán; chỉ hiện ở `/ops/**`.
- Code: `sender_id` (stg) · `nguoiDangId` (thẻ gắn nhãn)
_Avoid_: UID

**Username người bán**: Tên tài khoản công khai của người đăng S03 trên kênh chat, lấy bằng cách tra hồ sơ theo ID người đăng (bộ tra trong gateway, chỉ đọc, có trần). Lưu trần — không phải link — thành liên lạc «Hồ sơ chat» của Người; link hồ sơ dựng lúc hiển thị từ sổ nguồn ở máy thu, kho không giữ mẫu link. Tầng C như tên người bán; chỉ ở máy thu, chưa hiện trên cổng hay `/ops`.
- Code: `party_contacts.kind = chat_profile`, `rule_id = s03_ho_so_theo_tai_khoan` · stg `stg_s03_ho_so.username` · hồ sơ `link-nguoi-ban-s03`
_Avoid_: link người bán, tên đăng nhập, nick

**Vai trò**: Quan hệ của một người với listing (người đăng, môi giới đại diện, sàn) hay với vật thể (chủ đầu tư), ghi bằng phát biểu. Vai suy luận (vd đăng nhiều căn → môi giới) không vào cột, chỉ hiện ở `/ops` (ADR-0016 §8).
- Code: `party_role` · RESO: ListAgentKey · CoListAgentKey · ListOfficeKey; chủ đầu tư → Building.BuilderName
- Ghi chú: vai đang ghi là «Người đăng» (`nguoi_dang`, DB2b) — từ trường tài khoản của nguồn hoặc từ SĐT trong tin.
_Avoid_: loại người bán

**Diện tích**: Diện tích sử dụng của căn, m² (`numeric`, ADR-0011 Qđ 4).
- Code: `area_m2` · RESO: LivingArea (LivingAreaUnits = sqm)
- Tham số URL: `livingArea`
- Ghi chú: Tham số URL của /yield đang là `m2` → đổi `livingArea` khi dọn nhóm trang.

**Phòng ngủ**: Số phòng ngủ của căn hoặc listing; UI viết tắt "PN" ("2 PN").
- Code: `bedrooms` · RESO: BedroomsTotal
- Tham số URL: `bedrooms`
- Ghi chú: Tham số URL của /yield đang là `pn` → đổi `bedrooms` khi dọn nhóm trang.

**Tin sơ cấp**: Một căn chủ đầu tư đang chào bán trực tiếp (quỹ căn trong danh mục S08), gắn đúng căn, mang giá chủ đầu tư và trạng thái quỹ (DA17). Không vào danh sách Bán, thước giá hay metrics; giá và quỹ căn hiện ở trang dự án, danh bạ (mục 39 Hỏi-3, mục 40 Q3). Khác tin thứ cấp do người bán, môi giới rao lại.
- Code: tin có `MarketTier = primary` · RESO: resource Property + extension MarketTier
_Avoid_: tin chủ đầu tư

**Căn CĐT đang bán**: Căn chủ đầu tư đang chào bán theo danh sách công khai của S09, kèm giá niêm yết và trạng thái nguồn (DA56). Hiện ở ô tổng của Danh bạ Ops và khối trên trang một dự án đã nối; chưa thành tin, chưa vào bảng căn của danh bạ (DA43).
- Code: view `v_s09_db_quy_can` (migration 130), `app/src/lib/ops/registry/quy-can.ts`
_Avoid_: quỹ căn

**Độ đủ hồ sơ**: Mức đầy đủ thông tin của một dự án theo bảy nhóm (danh tính, vị trí, phân loại và quy mô, pháp lý, tiến độ, sản phẩm sơ cấp và giá, mô tả và media); mỗi nhóm là trống, một nguồn, nhiều nguồn khớp hay mâu thuẫn; gộp thành mức hồ sơ M0 (có tên) tới M5 (đang bán) (DA20).
- Code: thước DA20 · RESO: không có
_Avoid_: điểm hồ sơ

**Bẫy tên RESO**: Bốn chỗ tên field RESO dễ hiểu sai — đọc trước khi khai field mới (mục 40, ADR-0011):
- `Duplex` của PropertySubType là nhà hai hộ (một toà hai căn), không phải căn hộ hai tầng; căn duplex là giá trị local của `UnitTypeType`.
- `YearBuilt` là năm công trình được phép đưa vào sử dụng, không phải năm khởi công hay năm bàn giao căn.
- `NewConstructionYN` chỉ công trình mới xây, khác sơ cấp/thứ cấp (tin sơ cấp là `MarketTier`).
- `PropertySubtype` (resource Building, chữ t thường) khác `PropertySubType` (resource Property) chỉ ở một chữ hoa; tra đúng resource trước khi dùng.

## Giá

**Giá rao**: Giá ghi trong tin rao, VND (bigint).
- Code: `price_vnd` · RESO: ListPrice (thuê: LeaseAmount)

**Lịch sử giá**: Các mốc giá và trạng thái của tin theo thời gian — tin mới, đổi giá (giá cũ → giá mới), gỡ tin, chào lại — gom theo căn qua mọi tin gắn căn. Ghi lại cùng giá không sinh mốc. Căn có ít nhất hai mốc giá là một điều kiện của bậc B5 (PL19 Hỏi-3).
- Code: bảng `history_transactional` (trigger trên `sale_offer_records`, chỉ local), view gom theo căn `property_price_history` · RESO: HistoryTransactional (ChangeType)
_Avoid_: nhật ký giá, biến động giá

**Bậc giá**: Độ gần giá giao dịch của một tin rao: P0 giá giao dịch, P1 giá nội bộ, P2 giá công khai.
- Code: `price_tier` · RESO: không có — đặc trưng VN (mappings.yaml)
_Avoid_: tier giá

**Giá giao dịch**: Giá đã chốt thật (P0) — hiếm, trễ; dự phòng.
- Code: `price_tier = P0` · RESO: ClosePrice (ngữ nghĩa)

**Giá nội bộ**: Giá rao trong nhóm khép (P1, S03 và S05) — sát giao dịch, kèm SĐT.
- Code: `price_tier = P1` · RESO: không có
_Avoid_: giá thật

**Giá công khai**: Giá rao trên kênh công khai (P2, S06) — độ phủ rộng nhưng có giá câu và tin treo.
- Code: `price_tier = P2` · RESO: không có
_Avoid_: giá vải

**Giá/m²**: Giá rao ÷ diện tích (`price_vnd / area_m2`). Chỉ cho tin có m² thật; tin thiếu m² có «Khoảng giá/m²».
- Code: `price_perm2` · RESO: SalePricePerArea / LeasePricePerArea + PricePerAreaUnit (DD 2.1) — vẫn tự tính
_Avoid_: đơn giá

**Khoảng giá/m²**: Hai đầu giá/m² của tin thiếu m², suy ra bằng giá rao ÷ dải m² thường gặp của dự án × số phòng ngủ: đầu rẻ =
giá ÷ p90, đầu đắt = giá ÷ p10 (dải dựng từ tin có m² thật). Chỉ tin căn hộ thiếu m², một dự án, có số phòng ngủ; tin có m² thật vẫn
một giá/m². Hiện kèm «· suy ra»; không ghi vào diện tích, không vào thước hay hạng (CG16, ROADMAP §3 mục 50 sửa 19/11).
Hai nguồn dải: ở Ops (`/ops/**`) là dải dự án × số phòng ngủ (CG16); trên Invest (thẻ tin bán, trang tin bán) là dải «Diện tích ·
suy ra» theo trục, toà hay phân khu × số phòng ngủ (GC2, GC3): giá ÷ cận trên … giá ÷ cận dưới, trang tin ghi «Khoảng giá/m² 45–60
tr/m² · suy ra». Tin thuê không hiện giá/m².
- Code: `price_perm2_low`, `price_perm2_high` (`offer_inferred_price_range`, migration 121) · `chuKhoangGiaM2`, `khoangGiaM2TuDai`
  (`lib/format.ts`) · RESO: không có — chỉ số nội bộ
- Slug URL: không có
_Avoid_: giá/m² ước, giá/m² trung bình

**Diện tích · suy ra**: Dải m² của tin căn hộ S03 không ghi diện tích, dựng từ tin có ghi số cùng trục, cùng toà hay cùng phân khu ×
cùng số phòng ngủ (nhóm từ 5 tin, phân vị 10–90; mức sâu nhất đủ mẫu). Hiện «≈ 51–64 m² · suy ra» thay cho «— m²» trên thẻ tin
Bán, Cho thuê của Invest; trang tin nêu thêm mức («theo trục», «theo toà», «theo phân khu»). Không phải m² thật: không vào lọc diện
tích, sắp giá/m² đứng cuối, không có tin tương tự, bậc dữ liệu vẫn B0. Tin có bài gắn nhãn đi tìm mua hay không phải tin rao không có
dải trên cổng (GC2, GC3, Cổng Phạm vi 02/12).
- Code: `areaBand` (`PublicOffer`, `{ low, high, muc }`) · `offer_area_band` (view máy thu 158, bảng cloud) · phát biểu
  `living_area` rule `dtsr-truc|dtsr-toa|dtsr-phan-khu` (`value_low`, migration 154) · `chuDienTichSuyRa`, `MUC_DAI_VI` · RESO:
  `LivingAreaSource` = `Estimated` (DD 2.0, lookup `AreaSource`)
- Slug URL: không có
_Avoid_: diện tích ước tính, m² ảo, diện tích gần đúng

**Giá tốt · suy ra**: Nhãn của tin bán thiếu m² khi cả đầu đắt của Khoảng giá/m² (giá ÷ p10 của dải dự án × số phòng ngủ) vẫn đạt
ngưỡng Căn giá tốt của nhóm cấp dự án × số phòng ngủ — nhóm dựng chỉ từ tin có m² thật, từ 10 căn: trong 20% thấp nhất và dưới trung
vị từ 5%, cả hai đầu khoảng trong 5–500 tr/m². Mỗi lượt chấm kiểm ngược trên tin có m² thật; độ đúng dưới 90% hay dưới 30 tin gắn
thì nhãn tự tắt (khoảng vẫn hiện). Trên danh sách đứng sau mọi căn có hạng thật. Tin thuê không mang nhãn này. Câu chứng minh trên
màn: «Kể cả khi căn nhỏ nhất trong dải, giá/m² vẫn trong 20% thấp nhất của dự án» — căn nhỏ nhất của dải cho giá/m² cao nhất, tức đầu đắt.
- Code: `gia-tot-suy-ra` (`offer_inferred_price_range.nhan`) · `NHAN_HANG` · `inferred_label_backtest` · RESO: không có — chỉ số nội bộ
- Slug URL: không có
_Avoid_: có thể rẻ, giá tốt ước

**Hạng cấp toà**: Hạng giá của tin S03 gắn toà khi toà có từ 10 căn cùng loại × bán/thuê (thêm số phòng ngủ khi nhóm cùng phòng
ngủ đủ 10): so với căn cùng toà, mỗi căn một phiếu, nhãn «Giá tốt» theo định nghĩa 09/11. Toà chưa đủ căn thì tin lùi sang Hạng cấp
phân khu. Bảng riêng cạnh hạng cấp dự án — mỗi tin có thể mang cả hai; chỉ ở máy thu (CG11).
- Code: `cap = 'toa'` (`offer_price_rank_toa`, migration 147) · `getHangToa`, `cauHangToa` · RESO: không có — chỉ số nội bộ
- Slug URL: tham số `?building=<khoá toà>` của `/ops/deals` (không thêm đoạn đường dẫn)
_Avoid_: hạng toà nhà, xếp hạng block

**Hạng cấp phân khu**: Hạng giá của tin trong nhóm mọi căn của một phân khu (nút subzone gần nhất của toà hay vùng), dùng khi toà
chưa đủ 10 căn hay tin chỉ gắn tới vùng; dòng ghi lý do «Toà chưa đủ 10 căn». Phân khu cũng chưa đủ thì trang đọc hạng cấp dự án.
- Code: `cap = 'phan_khu'`, `ly_do` `toa-duoi-10` · `toa-pk-duoi-10` (`offer_price_rank_toa`) · RESO: không có — chỉ số nội bộ
- Slug URL: tham số `?subzone=<id>` của `/ops/deals`
_Avoid_: hạng khu, hạng subzone

**Dải tầng**: Khoảng tầng «a–b» (0–99) để lọc danh sách căn theo toà hay phân khu; tầng lấy từ căn danh bạ đã gắn, không thì từ
tầng một–hai chữ số ghi trên tin. Chỉ là bộ lọc, không chia nhóm so sánh; căn chưa rõ tầng bị ẩn khi lọc và được đếm.
- Code: `tang`, `tang_nguon` (`offer_price_rank_toa`) · `parseFloor` · RESO: không dùng FloorNumber vì chỉ là bộ lọc nội bộ
- Slug URL: tham số `?floor=a-b` của `/ops/deals`
_Avoid_: tầng cao/thấp (là dải chữ, không phải dải số)

**Thước giá**: Trung vị của nhóm so sánh mà hạng giá dùng: giá/m² cho tin bán và tin thuê có m², giá thuê/tháng theo số phòng ngủ cho tin thuê thiếu m² (QĐ4 14/11); mỗi căn một phiếu, chung P1 và P2 (CG9, bảng `offer_price_rank`). Thước cũ của CG8 — trung vị giá/m² P2 cùng phường × loại hình, n ≥ 5 (view `v_ruler_p2`) — còn là lối lùi khi bảng hạng chưa có hay rỗng.
- Ghi chú: Sửa 14/11 (ROADMAP §3 mục 48, QĐ4); CG9 viết lại theo nhóm so sánh, CG10 thêm cấp dự án.
- Code: `ruler` · RESO: không có — chỉ số nội bộ
_Avoid_: ruler

**Chênh giá câu**: Chênh giữa giá công khai và giá nội bộ của cùng người bán, tính bằng %.
- Code: `bait_gap_pct` · RESO: không có — chỉ số P4
_Avoid_: bait gap

**Giá niêm yết**: Giá một đêm listing đang để trên kênh — không phải ADR (ADR chỉ tính trên đêm đã đặt). Với S01 là tổng tiền của kỳ trang in (sau giảm giá, trước thuế) chia số đêm trên nhãn «cho N đêm»; không có nhãn số đêm thì để trống, không đoán (HT76, `pipeline/lib/s01-gia.mjs`).
- Code: `price_listed` · RESO: không có mô hình STR

## Chỉ số

**Đêm đã đặt**: Số đêm trong kỳ lịch listing bị chặn (`nights.available = false`) — gồm cả đêm chủ tự chặn, vì lịch công khai không tách hai loại.
- Code: `booked_nights` · RESO: không có

**Đêm khả dụng**: Đêm đã đặt + đêm trống (`available_nights`) trong kỳ — mẫu số của công suất và RevPAR.
- Code: `booked_nights + available_nights` · RESO: không có

**Doanh thu**: Tổng giá các đêm đã đặt trong kỳ (`market_metrics.revenue`); đêm thiếu giá lấy giá niêm yết của listing, listing không có giá niêm yết bị loại khỏi mẫu (300_metrics.sql). "Doanh thu năm" ở Lợi suất = giá niêm yết × công suất 90 đêm × 365, lấy p25/trung vị/p75 trên listing so sánh.
- Code: `revenue` · RESO: không có
- Ghi chú: UI ghi "Doanh thu ước tính" khi số dựng từ lịch tương lai (giá niêm yết × đêm đã chặn) — vẫn là thuật ngữ này.
_Avoid_: doanh số, doanh thu brutto

**ADR**: Giá trung bình một đêm đã đặt: doanh thu ÷ đêm đã đặt.
- Code: `adr` · RESO: không có
- Ghi chú: Biến `adr` trong `lib/yield.ts` (Lợi suất) là trung vị giá niêm yết của listing so sánh, KHÔNG phải ADR — đổi tên khi dọn nhóm trang. UI đang có 4 nhãn cho hai khái niệm: "Giá phòng (ADR)", "Giá đêm (ADR)" (= ADR) và "Giá niêm yết", "Giá/đêm" (= giá niêm yết một listing) — tách khi dọn nhóm trang.
_Avoid_: giá phòng, giá đêm, giá/đêm

**Công suất**: Đêm đã đặt ÷ đêm khả dụng (`market_metrics.occupancy`).
- Code: `occupancy` · RESO: không có
_Avoid_: tỷ lệ lấp đầy, lấp đầy, occupancy

**Công suất 90 đêm**: Công suất trên 90 đêm đầu của lịch tương lai (`listing_stats`, 410) — đầu vào doanh thu năm ở Lợi suất và Mô phỏng đầu tư.
- Code: `booked90 / nights90` · RESO: không có

**RevPAR**: Doanh thu ÷ đêm khả dụng = ADR × công suất.
- Code: `revpar` · RESO: không có

**Listing hoạt động**: Số listing có ≥ 1 đêm đã đặt trong tháng.
- Code: `listing_count` · RESO: không có

**Listing so sánh**: Tập listing cùng phường + số phòng ngủ (≥ 5, không đủ thì lùi ra thị trường) dùng để ước tính một căn.
- Code: `comps` · RESO: không có
_Avoid_: comps, listing tương tự

**Lợi suất**: Thu nhập năm của một căn ÷ giá mua; luôn ghi rõ gộp hay ròng và ngắn hạn hay dài hạn.
- Code: `yield` · RESO: không có
- Slug URL: `yield`
- Ghi chú: `/compare` ghi "Lợi suất ngắn hạn"/"Lợi suất dài hạn" kèm chú thích gộp (đổi từ "Yield …" khi dọn nhóm trang, hồ sơ `compare-saved-trang-thai`).
_Avoid_: tỷ suất lợi nhuận, ROI, cap rate

**Lợi suất gộp**: Doanh thu năm ÷ giá mua (trước chi phí).
- Code: `grossYield` · RESO: không có
_Avoid_: gross yield, brutto, tổng lợi suất

**Lợi suất ròng**: Thu nhập ròng ÷ giá mua.
- Code: `netYield` · RESO: không có
_Avoid_: net yield, yield ròng

**Lợi suất vốn tự có**: (Thu nhập ròng tháng − trả nợ vay tháng) × 12 ÷ vốn tự có bỏ ra — chỉ có nghĩa khi có vay.
- Code: `cashOnCash` · RESO: không có
_Avoid_: cash-on-cash

**Thu nhập ròng**: Cho thuê ngắn hạn: doanh thu năm trừ phí quản lý, phí nền tảng, thuế và chi phí cố định. Cho thuê dài hạn: tiền thuê năm × (1 − thuế 10%). Cả hai chưa trừ trả nợ vay.
- Code: `noi` · RESO: không có
_Avoid_: lợi nhuận, NOI

**Độ tin cậy**: Mức chắc của một ước tính, theo cỡ mẫu, phạm vi lùi và độ phân tán giá — luôn hiện cạnh số ước tính.
- Code: `confidence (ước tính)` · RESO: không có
- Trên căn giá tốt (CG14): mức chắc của phép so giá, chỉ theo số căn của nhóm so cấp dự án (`n` của dòng hạng) — «cao» từ 50 căn, «trung bình» từ 20 tới 49, «thấp» từ 10 tới 19; ghi cuối dòng lý do «So với N căn ở {dự án} · thấp hơn trung vị X% · độ tin cậy {mức}» bằng chữ thường, không Badge (code `dealConfidence`).

**Độ tin trích xuất**: Độ chắc của parser khi đọc một tin rao (high | medium | low) — chỉ dùng ở Ops, khác độ tin cậy của ước tính.
- Code: `sale_offers.confidence` · RESO: không có

**Mô phỏng**: Số dựng từ mô hình chứ không quan sát trực tiếp; mọi số như vậy mang badge MÔ PHỎNG.
- Code: `badge warning-light "MÔ PHỎNG"` · RESO: —

**Điểm One Invest**: Điểm xếp hạng khu vực của riêng nền tảng, một thang cố định, kèm điểm thành phần (chưa ship).
- Code: `score` · RESO: không có
- Ghi chú: Market Score là của AirDNA (S02) — không lên cổng Invest (luật 5).
_Avoid_: Market Score, điểm thị trường

## Chiến lược đầu tư

**Cho thuê ngắn hạn**: Chiến lược cho thuê theo đêm qua listing thuê ngắn hạn; dòng tiền đo bằng ADR × công suất.
- Code: `str (kind rent_st khi gộp bảng listing)` · RESO: LeaseAmountFrequency = Daily; lịch đêm, công suất không có mô hình — local extension
_Avoid_: homestay

**Cho thuê dài hạn**: Chiến lược cho thuê theo tháng; dòng tiền đo bằng giá thuê tin cho thuê.
- Code: `ltr / kind rent_lt` · RESO: PropertyType = ResidentialLease

**Pipeline đầu tư**: North star sản phẩm, 4 giai đoạn: chọn thị trường → chọn căn → chi phí, vốn, dòng tiền → khai thác sau mua (`docs/research/investment-pipeline-4-stages.md`).
- Code: `investment pipeline (4 stages)` · RESO: —
_Avoid_: phễu đầu tư

## Từ vựng dữ liệu (máy sinh)

Mọi enum dữ liệu (loại tin, loại hình, trạng thái chào…) khai ở một chỗ duy nhất: khối `enums:` của
`pipeline/mappings.yaml` (PL6, khuôn RESO Lookup — ADR-0013 §8). Bảng dưới sinh từ sổ; sửa sổ rồi chạy
`node pipeline/vocab.mjs --write`. Nhãn UI của các giá trị lấy từ cột cuối.

<!-- VOCAB:BEGIN -->
<!-- MÁY SINH từ pipeline/mappings.yaml — sửa sổ rồi chạy node pipeline/vocab.mjs --write -->

| Thuật ngữ | Code | RESO | Cột bị ràng | Giá trị (code «nhãn») |
|---|---|---|---|---|
| Loại tin | `kind` | PropertyType | `sale_offers.kind`, `silver_labels.kind` | `sale` «Bán» · `rent_lt` «Cho thuê» |
| Loại hình | `property_type` | PropertySubType | `sale_offers.property_type`, `properties.property_type` | `apartment` «Căn hộ» · `house` «Nhà riêng» · `land` «Đất» · `room` «Phòng» · `commercial` «Mặt bằng» · `unknown` «Chưa rõ» |
| Độ tin trích xuất | `confidence` | local | `sale_offers.confidence` | `high` «cao» · `medium` «trung bình» · `low` «thấp» |
| Bậc giá | `price_tier` | local | `sale_offers.price_tier` | `P0` «giá giao dịch (P0)» · `P1` «giá nội bộ (P1)» · `P2` «giá công khai (P2)» |
| Trường làm giàu | `enrich_field` | local | `enrichment_proposals.field` | `property_type` «Loại hình» · `bedrooms` «Phòng ngủ» · `bathrooms` «WC» · `street_raw` «Đường» · `block_raw` «Toà» |
| Trường phát biểu | `assertion_field` | local | `field_assertions.field` | `property_type` «Loại hình» · `bedrooms` «Phòng ngủ» · `bathrooms` «WC» · `street_raw` «Đường» · `block_raw` «Toà» · `offer_status` «Trạng thái chào» · `street_number` «Số nhà» · `unit_number` «Mã căn» · `frontage_length` «Mặt tiền» · `lot_size_dimensions` «Ngang × dài» · `stories` «Số tầng» · `latitude` «Vĩ độ» · `longitude` «Kinh độ» · `builder_name` «Chủ đầu tư» · `area_id` «Phường» · `floor_raw` «Tầng» · `floor_band` «Dải tầng» · `project_node_id` «Dự án» · `subzone_node_id` «Phân khu» · `living_area` «Diện tích thông thuỷ» · `building_area_total` «Diện tích tim tường» · `direction_faces` «Hướng» · `lot_size_area` «Diện tích đất» · `universal_property_id` «Toà của tin» · `universal_property_sub_id` «Trục, căn của tin» · `furnished` «Nội thất» · `documents_available` «Pháp lý» · `view` «View» · `unparsed_address` «Địa chỉ đầy đủ» · `number_of_units_total` «Tổng số căn» · `number_of_buildings_total` «Tổng số toà» · `development_status` «Tiến độ» · `building_id` «Mã công trình» · `short_term_rental_allowed_yn` «Được cho thuê ngắn hạn» · `lease_restrictions_yn` «Hạn chế cho thuê» · `certificate_of_occupancy_yn` «Đủ điều kiện ở» · `parcel_number` «Số thửa đất» · `zoning` «Quy hoạch» · `common_interest` «Hình thức sở hữu» · `association_name` «Ban quản trị» · `project_scale` «Quy mô dự án» · `sales_status` «Tình trạng bán» · `handover_date` «Ngày bàn giao» · `construction_start_date` «Ngày khởi công» · `land_use_term` «Thời hạn sử dụng đất» · `land_use_expiration_date` «Ngày hết hạn sử dụng đất» · `delivery_standard` «Chuẩn bàn giao» · `building_coverage_ratio` «Mật độ xây dựng» |
| Lớp căn cứ | `evidence_tier` | local | `field_assertions.evidence_tier`, `party_roles.evidence_tier` | `fact` «Sự thật» · `observed` «Quan sát có trích dẫn» · `inferred` «Suy luận» |
| Phương pháp phát biểu | `assertion_method` | local | `field_assertions.method`, `party_roles.method` | `hitl` «Người quyết» · `source_field` «Trường có cấu trúc của nguồn» · `parser` «Bộ đọc tin» · `e1_rule` «Luật E1» · `e2_llm` «LLM E2» · `legacy` «Giá trị có trước» · `registry_inherit` «Kế thừa từ danh bạ» |
| Nguồn diện tích | `living_area_source` | LivingAreaSource | — | `estimated` «Ước tính (máy suy)» |
| Trạng thái danh bạ | `registry_status` | local | `parties.status`, `buildings.status`, `stacks.status`, `units.status` | `active` «Đang dùng» · `merged` «Đã gộp» · `split` «Đã tách» · `retired` «Đã nghỉ» |
| Loại bí danh | `alias_kind` | local | `registry_aliases.kind` | `tai_khoan_nguon` «Tài khoản tại nguồn» · `sdt_bam` «SĐT băm» · `ten` «Tên hiển thị» · `sdt` «SĐT số gốc» · `ma_nguon` «Mã tại nguồn» |
| Bậc dòng danh mục | `catalog_tier` | local | `buildings.catalog_tier`, `stacks.catalog_tier`, `units.catalog_tier` | `xac_minh` «Xác minh» · `suy_ra_manh` «Suy ra mạnh» · `mot_loi_khai` «Một lời khai» |
| Sự kiện danh bạ | `registry_event_kind` | local | `registry_events.kind` | `gop` «Gộp» · `tach` «Tách» · `nghi` «Nghỉ» |
| Vai của người | `party_role` | local | `party_roles.role` | `nguoi_dang` «Người đăng» |
| Loại liên lạc | `contact_kind` | local | `party_contacts.kind` | `sdt` «Số điện thoại» · `chat_profile` «Hồ sơ chat» |
| Luật liên lạc | `contact_rule` | local | `party_contacts.rule_id` | `so_tren_tin` «Số trên tin của chính người đăng» · `so_trong_bai` «Số trong bài khác của người đăng» · `s03_ho_so_theo_tai_khoan` «Hồ sơ chat theo mã tài khoản» |
| Ý định tin | `listing_intent` | local | `silver_labels.listing_intent` | `offer` «Tin rao» · `inquiry` «Yêu cầu» · `not_listing` «Không phải tin rao» · `unknown` «Chưa rõ» |
| Trạng thái chào | `offer_status` | StandardStatus | `sale_offer_records.offer_status` | `active` «Đang chào» · `active_under_contract` «Đã cọc» · `closed` «Đã bán» · `withdrawn` «Đã gỡ» · `unknown` «Chưa rõ» |
| Loại thay đổi | `change_type` | ChangeType | `history_transactional.change_type` | `new_listing` «Tin mới» · `price_change` «Đổi giá» · `withdrawn` «Gỡ tin» · `back_on_market` «Chào lại» · `active_under_contract` «Đã cọc» · `closed` «Đã bán» |
| Bậc dữ liệu | `data_level` | local | `data_level_snapshot.data_level`, `data_level_unit.data_level`, `data_level_change.from_level`, `data_level_change.to_level` | `B0` «Có lời khai» · `B1` «Tin» · `B2` «Định vị» · `B3` «Gắn căn» · `B4` «Làm giàu» · `B5` «Sống» |
| Bậc năng lực | `capability_level` | local | — | `N0` «Thu được» · `N1` «Đọc được» · `N2` «Đo được» · `N3` «Tự động ở ngưỡng» · `N4` «Tự duy trì» |
| Nội thất | `furnished` | Furnished | — | `furnished` «Đủ nội thất» · `partially` «Nội thất cơ bản» · `unfurnished` «Nhà trống» · `negotiable` «Thoả thuận» |
| Hướng | `direction_faces` | local | — | `east` «Đông» · `west` «Tây» · `south` «Nam» · `north` «Bắc» · `northeast` «Đông Bắc» · `southeast` «Đông Nam» · `northwest` «Tây Bắc» · `southwest` «Tây Nam» |
| Mức nội thất | `furnished_level` | local | — | `noi_that_cao_cap` «Nội thất cao cấp» · `noi_that_day_du` «Nội thất đầy đủ» · `hoan_thien_co_ban` «Hoàn thiện cơ bản» · `ban_giao_tho` «Bàn giao thô» · `nha_trong` «Nhà trống» |
| Pháp lý | `documents_available` | DocumentsAvailable | — | `da_co_so` «Đã có sổ» · `dang_cho_so` «Đang chờ sổ» · `so_hong_rieng` «Sổ hồng riêng» · `hop_dong_dat_coc` «Hợp đồng đặt cọc» · `hop_dong_mua_ban` «Hợp đồng mua bán» · `khong_co_so` «Không có sổ» · `so_chung_vi_bang` «Sổ chung / công chứng vi bằng» · `giay_to_viet_tay` «Giấy tờ viết tay» · `giay_to_khac` «Giấy tờ khác» |
| Dải tầng | `floor_band` | local | — | `lower` «Tầng thấp» · `middle` «Tầng trung» · `upper` «Tầng cao» |
| View | `view` | View | `sale_offers.view` | `city` «Thành phố» · `lake` «Hồ» · `river` «Sông» · `park_greenbelt` «Công viên» · `garden` «Vườn, nội khu» · `pool` «Bể bơi» · `panoramic` «Toàn cảnh» · `other` «Khác» |
| Kết quả kiểm ảnh | `media_check_result` | local | `media_anh_kiem.ket_qua` | `cong_khai` «Công khai» · `giay_to` «Giấy tờ» · `lo_nguon` «Lộ dấu nguồn» · `loi_doc` «Lỗi đọc tệp» · `loi_model` «Lỗi model» · `qua_nho` «Ảnh quá nhỏ» |
| Phí đã gồm | `rent_includes` | RentIncludes | — | `management` «Phí quản lý» · `electricity` «Điện» · `water` «Nước» · `internet` «Internet» · `none` «Không gồm gì» · `other` «Khác» |
| Cơ sở giá | `price_basis` | local | — | `net` «Thu về (NET)» · `gom_phi` «Đã gồm phí» · `chua_gom_phi` «Chưa gồm phí» |
| Quy mô dự án | `project_scale` | local | — | `dai_do_thi` «Đại đô thị» · `khu_do_thi` «Khu đô thị» · `cum_toa` «Cụm toà» · `toa_don` «Toà đơn» |
| Tình trạng bán | `sales_status` | local | — | `sap_mo_ban` «Sắp mở bán» · `dang_mo_ban` «Đang mở bán» · `da_ban_het` «Đã bán hết» |
| Thời hạn sử dụng đất | `land_use_term` | local | — | `lau_dai` «Lâu dài» · `co_thoi_han` «Có thời hạn» |
| Chuẩn bàn giao | `delivery_standard` | local | — | `tho` «Thô» · `co_ban` «Cơ bản» · `hoan_thien` «Hoàn thiện» · `day_du_noi_that` «Đầy đủ nội thất» |
| Tiến độ dự án | `development_status` | DevelopmentStatus | — | `proposed` «Đề xuất» · `site_plan_filed` «Đã nộp quy hoạch» · `site_plan_approved` «Đã duyệt quy hoạch» · `under_construction` «Đang xây» · `completed` «Đã hoàn thành» |
| Hình thức sở hữu | `common_interest` | CommonInterest | — | `condominium` «Sở hữu căn hộ» · `planned_development` «Khu quy hoạch chung» · `community_apartment` «Căn hộ sở hữu cộng đồng» |
| Giấy tờ dự án | `project_documents` | local | — | `so_hong` «Sổ hồng» · `so_do` «Sổ đỏ» · `hop_dong_mua_ban` «Hợp đồng mua bán» · `cho_so` «Chờ sổ» · `quyet_dinh_chu_truong` «Quyết định chủ trương» · `giay_phep_xay_dung` «Giấy phép xây dựng» · `du_dieu_kien_ban` «Đủ điều kiện bán» |

<!-- VOCAB:END -->

## Dữ liệu & nguồn

**Nguồn**: Nơi dữ liệu đến, luôn gọi bằng mã S01–S08 (SPL, ADR-0007). Tên thật là tầng A.
- Code: `source (source_registry.code)` · RESO: OriginatingSystemName
_Avoid_: kênh dữ liệu

**Trạng thái mã nguồn**: Vòng đời một mã nguồn trong danh mục nguồn (CHECK `source_registry_status_chk`, migration 047) — `draft` «Chưa thu» · `active` «Đang dùng» · `paused` «Tạm dừng» · `completed` «Đã xong» · `retired` «Đã ngừng». «Chưa thu» là mã đã đăng ký trong danh mục nhưng chưa thu; nhãn hiện ở `/ops/sources`.
- Code: `source_registry.status (sourceStatusLabel)` · RESO: —

**Quyền dùng của nguồn**: Nguồn được hiện ở mặt nào, khai theo từng loại dữ liệu: tin rao, ảnh tin, thông tin dự án, giá và quỹ căn chủ đầu tư, chỉ số tổng hợp. Giá trị: «Cổng và API» · «Chỉ cổng» · «Chỉ API» · «Chỉ hiệu chuẩn» · «Chỉ nội bộ» · «Chưa khai» (mã có trong danh mục nguồn mà sổ chưa khai: không mặt công khai nào nhận). «—» là nguồn không có loại dữ liệu ấy. Hiện ở `/ops/sources`.
- Code: `source_rights` (`pipeline/mappings.yaml`), `SOURCE_RIGHTS` · RESO: — (chính sách, không phải field dữ liệu)
_Avoid_: phân quyền nguồn (lẫn với vai người dùng), nguồn ẩn

**Snapshot**: Bản ghi thô collector thu được — bất biến, chỉ ghi mới (luật 1). Mọi diễn giải nằm ở pipeline.
- Code: `snapshot (raw)` · RESO: —
_Avoid_: bản chụp, dump

**Staging**: Bảng nạp từ snapshot (`stg_*`) — ranh giới làn ZCode (thu) ↔ Claude (phần còn lại), định nghĩa trong DATA-CONTRACT.
- Code: `stg_*` · RESO: —

**Hợp đồng dữ liệu**: `collector/docs/DATA-CONTRACT.md` — giao diện collector ↔ pipeline; thêm field phải tăng `schemaVersion`.
- Code: `DATA-CONTRACT (schemaVersion)` · RESO: —

**Canonical**: Lớp dữ liệu đã chuẩn hoá đa nguồn theo RESO-first, đầu vào của căn nhà và chỉ số.
- Code: `sale_offers, listings` · RESO: Data Dictionary là lớp canonical

**Thu thập**: Việc collector lấy dữ liệu từ nguồn về snapshot (launchd, theo lịch).
- Code: `collect / collection` · RESO: —
- Slug URL: `collections`
_Avoid_: cào, crawl

**Dòng chảy dữ liệu**: Đường đi của bài từ lúc nạp tới căn — Bài nhận → Đọc được → Tin rao mới → mức nhận diện (Gom cụm ·
Định vị · Gắn căn, mỗi mức là phần trăm trên Tin rao) — kèm nhánh rơi («Không đọc được», «Chưa định vị») và nhánh «Gộp vào
tin đã có» (gộp trùng, không phải mất) của mỗi chặng; trang
`/ops/data-flow` (proto 26/10) đo số và nút thắt từng chặng theo nguồn, nhóm thu. Từ DF6: «Bài nhận» tách «Ảnh đã ghép
vào tin» (tin nhắn chỉ có ảnh mà **Ghép suy ra** đã nối vào một tin — không cần đọc) và «Bài cần đọc» (mẫu số của «Đọc
được»); «Bài cần đọc» chảy vào hai đầu ra ngang hàng «Đọc thành tin rao» và «Đọc thành Yêu cầu» (bài **Yêu cầu** — Mạnh
chốt 09/11: Yêu cầu quan trọng song song với tin, «Đọc được» = tin rao + Yêu cầu), cùng «Ảnh chưa ghép» và «Không đọc
được» (hai nhánh rơi). Từ GT8: thêm đầu ra «Rổ hàng, quảng cáo» ngang «Đọc thành Yêu cầu» (bài **Rổ hàng, quảng cáo** —
không thành tin rao một căn, không tính vào «Đọc được»).
- Code: `data flow (getDataFlow, StageCounts: received · readable · offers; mức: clustered · located · unitLinked; nhánh bài: imageMerged · inquiry · imageUnmerged · basket · ad, bài cần đọc toReadOf)` · RESO: —
- Slug URL: `data-flow`
_Avoid_: pipeline (trùng «Pipeline đầu tư»), funnel, phễu Kev

**Cuộc gọi AI**: Một lượt agent runtime gọi model AI (judge, enrich…) — sổ ghi việc, model, token vào/ra, độ trễ, thành
công hay lỗi; chi phí (USD) = token × đơn giá của model, tính từng lời (model chạy local giá 0, model chưa có giá thì «chưa có giá»). Trang
`/ops/ai-calls` (PL29) tổng hợp theo ngày × việc × model, 30 ngày.
- Code: `ai_calls`, `ai_model_prices`, `AiCallGroup` (getAiCalls, readAiCalls) · RESO: —
- Slug URL: `ai-calls`
_Avoid_: log AI, LLM usage, chi phí model (chưa nói đơn vị)

**Trần chi model**: Số USD tối đa mọi việc dùng model được tiêu trong một ngày và một tháng, giờ Việt Nam (20 và 500, Mạnh chốt
23/12, HT87). Lời gọi nào làm tổng vượt trần thì không gửi. Trang **Cuộc gọi AI** hiện «Hôm nay … / 20 USD» và «Tháng này … / 500 USD»;
số đã chi gồm cả phần đang giữ chỗ cho lời chưa trả lời.
- Code: `ai_spend`, `tran-chung` (goiCoTran, docTranChung), `AiSpend` · RESO: —
- Slug URL: —
_Avoid_: hạn mức AI, ngân sách token, trần lượt (là trần riêng của một lượt chạy)

**Gắn nhãn**: Việc người đọc chữ gốc của một tin rao trong một lát và ghi giá trị đúng cho 24 ô theo nhóm (ý định tin, loại
tin, loại hình, dự án, toà, giá, diện tích, phòng, mô tả căn…). Từ 06/11 (Mạnh chốt) gắn theo cách «máy nháp, người feedback»:
máy điền nháp, người giữ hay sửa từng ô; đo bằng tỉ lệ giữ/sửa nháp (DO1). Gắn mù và gắn hai người đã dừng; tập mở cổng
tự áp PL21 chốt 21/11 là nhãn người duyệt nháp có ghi xuất xứ (ROADMAP §3 mục 61, sửa mục 32, 35). Trang `/ops/labels` (PL7), chỉ ở máy thu. (Bản PL7 đầu: chín trường lõi,
gắn mù, 20% tin hai người gắn — lát đời trước vẫn mở bằng `?lat=`.)
- Code: `eval_label_items`, `label.write`, `label-sample.mjs` · RESO: —
- Slug URL: `labels`
_Avoid_: annotate, label UI, gán nhãn

**Nhãn bạc**: Kết quả máy đọc một bài — ý định tin, loại tin và các ô đọc được kèm câu trích, theo model và phiên bản prompt;
là đề xuất, không phải giá trị chuẩn (luật 7). PL18 biến nó thành phát biểu; GC2/GC3 đọc phát biểu, không đọc thẳng bảng này.
- Code: `silver_labels` · RESO: —
_Avoid_: lớp nhãn bạc (dành cho nhãn nháp Opus của GNH2, chưa chốt), nhãn AI

**Nhãn nháp Opus**: Nhãn do model lớn gắn dưới `labeler_id` riêng trong `eval_labels` để người soát ngẫu nhiên (đề xuất GNH2,
Mạnh chưa chốt; hướng «máy lưu vào lớp chờ, ghi ai lưu» chốt 21/11 ở ROADMAP §3 mục 61, cách ghi quyết ở hàng NB2). Khác nhãn bạc (kết quả máy đọc) và nhãn đánh giá (người gắn).
- Code: `eval_labels` (labeler_id riêng, GNH2) · RESO: —
_Avoid_: nhãn bạc, silver

**Nấc tự chủ**: Mức máy được tự làm ở một loại việc gắn hay duyệt, từ nấc 0 (người làm hết) tới nấc 4 (máy tự áp, người chỉ
xem cảnh báo); gắn với từng ô (loại việc × trường × phân khúc), lên nấc bằng chữ ký của Mạnh, tụt nấc máy tự làm rồi báo
(ROADMAP §3 mục 61). Ký cổng, tiền, cloud, xoá dữ liệu, luật an toàn, gửi tin nhóm xã hội không quá nấc 1.
- Code: `eval_labels.autonomy_level` (nấc lúc lưu; nhãn trước NB2 để rỗng), ô đã ký nấc 2 ở `app/src/lib/autonomy-levels.ts` · RESO: —
_Avoid_: N0–N4 (đã dùng cho bậc năng lực), mức tự động, autonomy level

**Ca biên**: Ca phải lên người từng ca ở mọi nấc tự chủ: máy bỏ trống, hai lần đọc độc lập lệch nhau, giá trị chưa có tiền lệ,
hoặc ca hiếm mà đắt có tên (nối, tách nút danh bạ, gộp hai căn). Bắt bằng luật xác định, không bằng điểm tự tin model tự khai.
- Code: — · RESO: —
_Avoid_: edge case, ca khó (dành cho mục 56), ngoại lệ

**Bảng lô**: Bề mặt duyệt của nấc 2: một dòng một thẻ, cột cố định, bằng chứng và suy luận của máy nằm ngay trên dòng, dòng nào
cũng mở được thẻ gốc; người soát ca biên và mẫu rồi chấp thuận cả lô (ROADMAP §3 mục 61). Khác duyệt hàng loạt không đọc.
- Code: — (chưa có; hàng NB1, NB2) · RESO: —
_Avoid_: duyệt hàng loạt, bulk approve, duyệt hết

**Lớp chờ**: Chỗ nhãn hay quyết định của máy nằm cho tới khi người chấp thuận lô; chưa có giờ người duyệt thì chưa là nhãn,
không vào tập đóng băng.
- Code: `eval_label_batches`, `eval_label_pending`, `eval_label_pending_reasons`; chỉ ở máy thu · RESO: —
_Avoid_: staging nhãn, nhãn tạm

**Thẻ cài lỗi**: Thẻ mang nháp sai có chủ ý, sinh bằng luật xác định, trộn 8–10% vào lát gắn nhãn hay lô duyệt; người duyệt biết
có, không biết thẻ nào. Cho ra **hệ số bắt lỗi** = số thẻ cài người sửa / số thẻ cài; thẻ cài không vào tập nhãn.
- Code: — (chưa có; hàng NB2) · RESO: —
_Avoid_: honeypot, câu vàng, thẻ bẫy

**Mẫu soát cuốn chiếu**: 20 bài rút ngẫu nhiên mỗi ngày từ bài nhận, kể cả bài máy không nhận là tin rao; màn hiện nháp máy,
người giữ hay sửa. Ra tỉ lệ giữ nháp và tỉ lệ tin rao bị bỏ sót theo tuần — số có neo, chỉ để thấy trôi, không mở cổng tự áp
(DO1–DO3).
- Code: DO1 `do-hieu-qua-hang-ngay`, lát `s03-cuon-chieu`, `pipeline/mau-soat-cuon-chieu.mjs`, `eval_label_items.draft` · RESO: —
_Avoid_: rolling sample, mẫu mù

**Đo hằng ngày**: khối của «Chất lượng dữ liệu» hiện bốn nhóm số tính sẵn mỗi ngày — giữ nháp, bỏ sót, tín hiệu không cần
nhãn, dòng chuyển bậc — cùng so cặp trước/sau; chọn lát Tổng · Thị trường · Phường/xã · Dự án · Toà (tham số `lat-do`).
- Code: `pipeline/do-hang-ngay.mjs`, `dq_check_results` `do1-*`, `app/src/lib/do-hang-ngay.ts` · RESO: —
_Avoid_: dashboard đo, KPI hằng ngày

**Làm giàu**: giá trị máy thêm vào tin mà tin không tự ghi, theo từng đường (Số qua người đăng, Quy ước nhóm, Diện tích suy
ra, Danh mục CĐT). Khối «Làm giàu» của «Chất lượng dữ liệu» đếm mỗi ngày giá trị thêm, đổi, máy rút, người sửa, người rút;
đường không có lối người rút (số qua người đăng) hiện «không có đường người rút» thay số 0. Lần chạy đầu của một đường chỉ lập mốc.
- Code: `pipeline/do-lam-giau.mjs`, `dq_check_results` `do3-thay-doi`, `enrichment_value_state`, `enrichment_value_change`, `app/src/lib/ops/quality-lam-giau.ts` · RESO: —
_Avoid_: enrich (trên UI), bổ sung dữ liệu

**Mẫu soát tin–căn**: mỗi ngày tối đa 8 tin S03 đang gắn ở mức căn (≤ 2), trục (≤ 3) hay toà, rút theo băm cố định của ngày; màn
«Gắn nhãn» hiện ba ô Toà, Trục, Tầng điền sẵn chỗ máy đã gắn, người sửa chỗ sai rồi lưu. Ra «gắn đúng theo mức» mỗi tuần kèm cận
Wilson; tuần chưa có thẻ đã soát hiện «chưa soát», không bao giờ 0 %.
- Code: DO2 `do-mot-can-nha`, lát `do2-tin-can`, `pipeline/do-mot-can-nha.mjs`, `dq_check_results` `do2-gan-dung` · RESO: —
_Avoid_: mẫu mù, audit căn

**Tách nhầm**: một căn thật thành nhiều căn trong danh bạ. Đo trên cặp nghi tách — hai tin cùng toà, cùng loại tin, cùng phòng ngủ,
lệch diện tích ≤ 1 m² và giá ≤ 3 %, khác khoá căn — chia theo cùng người đăng · khác người · chưa rõ; tỉ lệ là phần thẻ cặp người
duyệt «Cùng căn». **Gộp nhầm**: nhiều căn thật thành một — phần thẻ cặp cùng khoá căn người duyệt «Khác căn», đặt cạnh thước gom
tuần của GT4. Thẻ cặp mang mã `gom:do2-<tuần>:` và nhãn phía «Nghi tách — có thể cùng căn» hay «Nghi gộp — có thể khác căn».
- Code: `dq_check_results` `do2-tach-nham`, `do2-gop-nham`, `review_queue` `gom:do2-…` · RESO: —
_Avoid_: duplicate, trùng căn (dùng «tách nhầm» hay «gộp nhầm»)

**Độ trễ ngừng rao**: số ngày từ lần thấy cuối tới lúc tin rời chào trong tuần (p50, p90 mỗi nguồn), cạnh «tồn đọng» — tin còn
chào mà không thấy lại quá 21 ngày. Khi máy thu chưa có luật ngừng rao (085) khối hiện «Luật ngừng rao chưa chạy».
- Code: `dq_check_results` `do2-tre-ngung-rao` (`luat_v6`) · RESO: —
_Avoid_: tin chết, độ trễ hết hạn

**Lệch tự soát**: nhãn của một số mà máy tự cộng lại không khớp — mỗi lượt đo cộng các ô theo khu vực rồi so với số chung. Số vẫn
hiện; nhãn đứng cạnh số ấy (ở tab khu vực: đầu cột) kèm tên phép soát, nghĩa là chưa tin được số này.
- Code: `dq_check_results` `status = 'fail'` + `ten_soat`; `app/src/lib/ops/quality-mot-can-nha.ts` `lechCua`; khối «Làm giàu», «Một Căn Nhà» · RESO: —
_Avoid_: lỗi dữ liệu, sai số

**Một Căn Nhà (khối)**: khối của «Chất lượng dữ liệu» dưới «Làm giàu» hiện gắn đúng theo mức, tách nhầm, gộp nhầm, độ trễ ngừng
rao; lát dùng chung `lat-do`, lát Toà thêm bảng phụ theo trục; ô không vị trí là «Chưa gắn».
- Code: `app/src/lib/ops/quality-mot-can-nha.ts`, `app/src/components/ops/quality/mot-can-nha.tsx` · RESO: —
_Avoid_: dashboard danh bạ

**Quy ước nhóm**: cách viết riêng của một nhóm S03 (tên toà viết tắt, đơn vị giá, cách ghi tầng), khai trên thẻ quy ước và người
duyệt. Mỗi ô là một thẻ × một trường; ô chỉ được bật khi đo trên bài có nhãn người đạt ngưỡng.
- Code: `group_writing_convention_status`, `pipeline/scripts/do-quy-uoc-nhom.mjs`, `dq_check_results` `gcq1-quy-uoc` · RESO: —
_Avoid_: luật nhóm, rule nhóm

**Kiểm ngược**: mỗi tuần ISO, giấu giá trị đã có của một tin hay bài, cho đường làm giàu suy lại rồi so (bỏ-một-ra). Ra tỉ lệ
đúng trên đúng + sai kèm cận dưới Wilson 95% và n, so tuần trước; «chênh có ý nghĩa» khi hai khoảng không chồng nhau. Tập đo
ghi rõ (tin có số riêng, bài có chữ loại hình), nên không phải độ đúng trên mọi tin.
- Code: `dq_check_results` `do3-kiem-nguoc`, `kiemNguocSo`, `kiemNguocNhom` (`pipeline/lib/do-lam-giau.mjs`) · RESO: —
_Avoid_: backtest, độ chính xác (khi chưa nói tập đo)

**Cận dưới Wilson**: đầu dưới của khoảng tin cậy Wilson 95% cho một tỉ lệ đúng trên n mẫu; mẫu ít thì cận dưới thấp hơn tỉ lệ thô
nhiều, nên so ngưỡng và so tuần bằng cận dưới chứ không bằng tỉ lệ thô. Khối «Làm giàu» và cổng tự áp F3 dùng nó.
- Code: `wilson` (`pipeline/lib/do-hang-ngay.mjs`), `wilson.thap` trong detail `do3-kiem-nguoc` · RESO: —
_Avoid_: cận Wilson, Wilson thấp

**Thước gom tuần**: mỗi tuần ISO, Haiku gom mù một mẫu bản chữ S03 (4 người mỗi tầng nặng, vừa, nhẹ; tối đa 30 bản chữ mỗi
người; chỉ bản chữ đã thành tin), không thấy cách luật gom; so với khoá gom ra tỉ lệ gộp nhầm (tin luật nhiều bản chữ bị model
chia) và tách nhầm (tin luật bị model nối với tin khác cùng người) kèm cận Wilson. Không ghi gì vào tin. Khối «Gom tin S03 —
thước tuần» của «Chất lượng dữ liệu».
- Code: `agent/src/enrich/gom-mu-s03/`, `dq_check_results` `gt4-gom-mu`, `ai_calls.viec = 'gom-mu-s03'`, `app/src/lib/ops/quality-gom-mu.ts` · RESO: —
_Avoid_: audit gom (khi nói thước chạy lại mỗi tuần), độ chính xác của luật

**Thẻ Gom tin**: thẻ duyệt hai cột «Bản A», «Bản B» cho một cặp bản chữ cùng người mà luật và Haiku gom khác nhau («Luật gộp,
máy tách» hay «Máy gộp, luật tách»); người duyệt chọn «Cùng căn», «Khác căn» hay «Không biết». Quyết chỉ ghi vào thẻ.
- Code: `review_queue` loại `data_quality` mã `gom:<tuần>:<bài A>|<bài B>`, `GomCard` (`app/src/components/ops/review-card-gom.tsx`) · RESO: —
_Avoid_: thẻ gộp (dễ lẫn với Gộp Người)

**Chưa chạy**: đường làm giàu chưa ghi giá trị nào lên tin; khối hiện «Chưa chạy», không hiện số 0 (đường đã lập mốc mà mất hết
giá trị thì không phải chưa chạy: các giá trị mất đếm là máy rút).
- Code: `status = 'skip'`, `ly_do = 'chua-chay'` của `do3-thay-doi` · RESO: —
_Avoid_: không hoạt động

**So cặp trước/sau**: so một cách đọc mới (model hay prompt khác) với cách đọc cũ trên CÙNG các thẻ mẫu soát đã gắn nhãn
4 tuần gần nhất; mỗi ô ra chênh cặp kèm khoảng 95%.
- Code: `pipeline/so-sanh-cach-doc.mjs`, `do1-so-sanh` · RESO: —
_Avoid_: A/B, so hai tuần

**Đổi khoá (chuyển bậc)**: cặp «mất + mới» trong dòng chuyển bậc do tin rời căn này sang căn khác vì khoá căn đổi (khoá căn
S06 còn chứa giá) — tách khỏi biến động bậc thật.
- Code: lý do `doi-khoa` của `data_level_change` · RESO: —
_Avoid_: tụt bậc (khi chỉ là đổi khoá)

**Không nêu chỗ · Chưa có trong danh bạ**: hai ô chưa gắn của lát địa lý — bài không nêu chỗ ở mức đó (việc của bộ đọc), và
bài nêu tên toà/dự án mà danh bạ chưa có vật thể (việc của danh bạ).
- Code: `khong-tin-hieu`, `chua-co-danh-ba` · RESO: —
_Avoid_: chưa gắn (gộp chung hai ô)

**Tập test mù đóng băng**: Tập nhãn người gắn không thấy giá trị máy, đóng băng, chỉ dùng để chấm cận dưới Wilson cho cổng tự
áp và bậc B3; không trộn nhãn lệch mẫu. Cỡ ~200 tin mỗi phân khúc cho nhóm A. Có dùng hay không: quyết khi mở PL21.
- Code: PL21 · RESO: —
_Avoid_: lát vàng (lát gắn theo nháp có neo), golden set

**Bài khác nội dung**: Bài nhận sau khi gộp các bài cùng nội dung (đăng lại ở nhiều nhóm); đơn vị đếm của chặng giữa bài nhận
và tin rao. 30/10–05/11: 44% số bài nhận.
- Code: gộp theo nội dung (GT2) · RESO: —
_Avoid_: bài unique, bài sạch

**Đơn vị bài đăng**: Một lần đăng của S03 gồm chữ và ảnh đi cùng (ghép theo mã album hay cửa sổ thời gian), giữa sự kiện thô
và tin rao (GT2).
- Code: `eval_label_items.ghep` (lát), lớp bài đăng GT2 · RESO: —
_Avoid_: post group, cụm bài

**Lần đăng**: Một đơn vị bài đăng do lớp lần đăng tính lại mỗi lần từ bài S03: một bài chữ (hoặc không) cùng các ảnh nối với nó. Ảnh cùng
mã album luôn chung một lần đăng; ảnh không có mã album nối theo cửa sổ 2 phút. Album chỉ là một phần của lần đăng, nên trên thẻ gắn nhãn
nhãn album là «M ảnh cùng album», không thay «Ghép suy ra».
- Code: `lanDang` (`pipeline/lib/lan-dang.mjs`), `lan_dang`, `cach` (`rieng` · `suy-ra` · `album`) · RESO: —
_Avoid_: album (khi nói cả lần đăng)

**Dòng chuyển bậc**: Số căn lên bậc và tụt bậc B0–B5 mỗi ngày kèm lý do; đo «giữ không tụt» của north star (FRAMING §5).
- Code: `data_level_snapshot` (so hai ngày), DO1 · RESO: —
_Avoid_: level churn

**Nhãn đánh giá**: Giá trị một người gắn cho một trường của một tin khi gắn nhãn — sự thật tham chiếu để chấm độ đúng
của máy (PL9), không phải giá trị hiển thị; «tin không nêu» là một nhãn hợp lệ. Gắn với người gắn nên là tầng A, chỉ ở
máy thu.
- Code: `eval_labels`, `eval_label_agreement` · RESO: —
_Avoid_: nhãn tiếng Việt (`label_vi` — chữ hiển thị của sổ từ vựng, khái niệm khác), ground truth

**Độ tươi**: Thời gian từ lần thu gần nhất của một nguồn; vượt SLO thì `check-freshness.mjs` exit 1.
- Ghi chú: Ngưỡng đọc từ sổ nguồn: nhịp `cadence_hours`, SLO `slo_hours`; `slo_hours` để trống nghĩa là SLO bằng nhịp (một ngưỡng). S02 có hai ngưỡng (HT48): nhịp 24 giờ đo thị trường mới nhất, cộng 12 giờ ân hạn — quá 36 giờ là «lỡ nhịp»; SLO 8 ngày (192 giờ) đo thị trường cũ nhất của vòng quay — quá là «vòng quay cũ».
- Code: `freshness (SLO)` · RESO: ≈ ModificationTimestamp
_Avoid_: freshness

**Nhịp sống**: Kênh S03 còn gửi bản thu không — tuổi bản thu S03 mới nhất so với ngưỡng 30 phút ban ngày (07:00–21:59 giờ VN), 3 giờ ban đêm; kênh đứt từ ban ngày thì đêm vẫn giữ ngưỡng 30 phút. Đứt thì `check-freshness.mjs` exit 1.
- Ghi chú: Khác «Độ tươi»: độ tươi hỏi «dữ liệu có cũ không» (SLO 72 giờ), nhịp sống hỏi «kênh còn chạy không». 13/11 kênh đứt 34 giờ mà độ tươi vẫn «tươi». Đọc thư mục bản thu như lệnh tìm của zalo-watchdog; không đọc được thì báo «không đo được», không bao giờ báo «sống». Định nghĩa: `scripts/lib/nhip-song.mjs`.
- Code: `liveness` · RESO: —
_Avoid_: heartbeat (tên khối `ops_heartbeat`, khái niệm khác), độ tươi S03

**Tầng A**: Bốn thứ không rời máy thu (luật 6, ADR-0007 sửa đổi 26/10): tên nguồn thật (kể cả tên miền và giá trị mang nó), hồ sơ người dùng app, định danh tài khoản thu, phiên/khoá/QR/profile trình duyệt. Định danh người bán trên tin rao và tên nhóm thu là tầng C; nội dung bài, ảnh tin và thẻ duyệt lên máy chủ cho vai ops trở lên, đã thay tên nguồn bằng mã.
- Code: `SPL tier A` · RESO: —

**Tầng B**: Mã nguồn S0x — dùng ở API và mọi trang Ops.
- Code: `SPL tier B` · RESO: —

**Tầng C**: Nhãn công khai ("Tự thu", "Hiệu chuẩn") — thứ duy nhất về nguồn hiện trên cổng Invest.
- Code: `SPL tier C` · RESO: —

**Nhãn nguồn**: Cách Ops gọi một nguồn ngoài `/ops/sources` — mã `S0x` kèm vai trò, dạng «S02 · Hiệu chuẩn»; vắng vai trò thì mã trần «S02». Vai trò là `label_vi` đọc từ `source_registry` ở local, từ `facts.sourceRuns` ở cloud. Tên nguồn thật chỉ hiện ở `/ops/sources`.
- Code: `sourceLabel(code, roles)` (`app/src/lib/source-labels.ts`) · RESO: — · Slug URL: —
_Avoid_: tên nguồn thật ở mọi trang Ops ngoài `/ops/sources`, kể cả nhãn job và dòng log cuối

**Tự thu**: Số tính từ dữ liệu nền tảng tự thu (không phải AirDNA) — nhãn tầng C trên cổng Invest.
- Code: `self-collected` · RESO: —

**Nền tảng thuê ngắn hạn**: Cách cổng Invest gọi nơi listing thuê ngắn hạn được tự thu (S01), thay cho tên thật; viết tắt «nền tảng» khi câu đã rõ.
- Code: — · RESO: — · Slug URL: —
_Avoid_: tên nguồn thật ở mọi trang Invest, kể cả metadata, aria và dữ liệu nhúng trong HTML

**Trang gốc**: Trang của một listing thuê ngắn hạn trên nền tảng thu về. Nút «Mở trang gốc», «Xem lịch trên trang gốc» trên `/listing/[id]` giữ đường link trên miền S01; đây là ngoại lệ duy nhất của tên nguồn trong HTML cổng Invest (Mạnh chốt 04/11), chữ trên nút không mang tên nguồn.
- Code: `originalUrl` · RESO: OriginatingSystemURL (local) · Slug URL: —
_Avoid_: tên nguồn thật trên nút

**Nguồn tham chiếu trả phí**: Cách cổng Invest nói về nguồn hiệu chuẩn (S02) khi cần nói có dùng nó: không tên, không số.
- Code: — · RESO: — · Slug URL: —
_Avoid_: tên nguồn thật, mọi số của nguồn này

**Hiệu chuẩn**: Số AirDNA dùng để đối chiếu số tự thu — chỉ ở `/ops/quality`, không bao giờ lên cổng Invest (ToS, luật 5).
- Code: `calibration (S02)` · RESO: —
_Avoid_: calibration

**Hàng duyệt**: Hàng chờ người phán quyết đề xuất của máy/agent — LLM không ghi dữ liệu trực tiếp (luật 7). Bốn loại thẻ có
giao diện: Ghép căn (`entity_match`), Bổ sung tin (`agent_output` `enrich:`), Người (`data_quality` `nguoi:`, HD17), Căn lệch
(`data_quality` `s09-can-lech:`, DA43); loại khác hiện mã nguyên văn. Mỗi thẻ thuộc một Hạng mục duyệt. Nhãn trạng thái sau khi quyết là nhãn đáp án đã bấm (Cùng căn, Khác căn,
Đã áp, Đã gộp…). Chọn thẻ theo Hộp hạng mục, quyết liền ở Chế độ duyệt (OD2). Chỉ ở máy thu; duyệt trên cloud là hàng TV13.
- Code: `review_queue` · RESO: —
- Slug URL: `review`
- Tham số URL: `card` · `category`
- Ghi chú: Tiêu đề trang `/ops/review` là «Hàng duyệt» từ ON12 (24/10). `/ops/review?card=<id>` mở thẳng sheet của thẻ `<id>`
  (OD1), kể cả thẻ đã quyết. `/ops/review?category=<mã Hạng mục duyệt>` chọn sẵn một mục của Hộp hạng mục (OD2).
_Avoid_: Review Queue, hàng chờ

**Lô duyệt**: Các đề xuất điền cùng một ô (số phòng ngủ, số WC) mà hai lần đọc độc lập cùng ra một giá trị, gom lại để người soát một mẫu rồi chấp
thuận một lần ở tab «Theo lô» của hạng mục Bổ sung tin. Gọi tắt «lô». Khác lô nhãn máy của Lớp chờ. Chỉ ở máy thu.
- Code: `enrichment_batches`, `enrichment_batch_rows`, `enrichment_shadow_reads` · RESO: —
- Tham số URL: `view=batches` · `batch`
- Slug API: `batches` · `pages` · `close` · `recheck` · `approve` · `withdraw` · `rows` · `post`
_Avoid_: đợt duyệt, batch

**Soát lô**: Xem từng dòng của mẫu (tới 75 dòng, trộn Thẻ cài lỗi), đánh «Sai» dòng sai, rồi chốt; máy chủ tự đếm dòng sai và số thẻ cài bắt được.
- Code: `round`, `verdict` (`pass` · `again` · `returned`) · RESO: —
_Avoid_: kiểm lô, review batch

**Rút lô**: Gỡ mọi giá trị một lô đã ghi và trả tin, căn, đề xuất, thẻ về như trước khi chấp thuận; dòng đã có người sửa sau thì giữ nguyên.
- Code: `withdraw_enrichment_batch` · RESO: —
_Avoid_: hoàn tác lô, revert

**Ngoài lô**: Các đề xuất đang chờ không vào được lô nào, kê theo lý do; duyệt ở tab «Từng thẻ».
- Code: `enrichment_batch_eligibility.reason` · RESO: —
_Avoid_: không đủ điều kiện

**Căn lệch**: Thẻ duyệt của một toà có căn cao tầng S09 không khớp căn nguồn khác đã có, kèm số căn theo từng loại lệch (khác tầng,
không có số căn, khớp nhiều, tầng ngoài khuôn, chỉ S09 có). Bấm nút nào cũng không đổi dữ liệu: chỉ ghi trạng thái thẻ và nhật ký.
- Code: `review_queue` `data_quality` mã `s09-can-lech:<mã toà>` · `unit_mismatch` · RESO: không có — extension local
_Avoid_: căn lỗi, căn trùng

**Lý do quyết định**: Câu ghi kèm khi quyết một thẻ ở Hàng duyệt, tối đa 1.000 ký tự; ghi vào thẻ và nhật ký Ops trong cùng một giao dịch với quyết định (PL3). Người để trống thì nhãn đáp án đã bấm là lý do (OD2, Q4), nên lý do không bao giờ rỗng; riêng «Bỏ» ở thẻ Bổ sung tin còn bắt gõ tay tới khi thẻ phân được ghi đè (OD4). Nhãn ô: «Lý do».
- Code: `review_queue.decision_note` · `ops_audit.detail.ly_do` · RESO: không có — extension local
_Avoid_: ghi chú, comment, note

**Suy luận của AI** (trên thẻ ghép căn): Gợi ý cùng căn/khác căn và lời giải thích của bộ chấm LLM. Hiện tách khỏi căn cứ, không đổi thứ tự hay kiểu nút; không kèm điểm hay độ tự tin (Q9).
- Code: `review_queue.ai_suggestion`, `ai_reasoning` · RESO: —
_Avoid_: AI tự tin, điểm B, gợi ý mặc định

**Hạng mục duyệt**: Câu hỏi người duyệt thật sự trả lời ở một thẻ, khác loại thẻ: Ghép căn, Gộp Người, Căn lệch, Luật và AI khác nhau,
Bổ sung tin, Đối chiếu ý định, Đối chiếu giá, Đối chiếu diện tích, Loại khác. Suy từ chính thẻ lúc quyết (báo cáo soát Ops
07/11 §e1). «Bổ sung tin» còn gộp điền ô trống, ghi đè, trùng giá trị đang lưu tới khi thẻ hiện giá trị đang lưu (OD4).
- Code: `reviewCategory` (`app/src/lib/ops/review-hang-muc.ts`) · `ops_audit.detail.category` (`unit_match`, `party_merge`, `unit_mismatch`,
  `rule_vs_ai`, `fill`, `intent_check`, `price_check`, `area_check`, `other`) · RESO: —
_Avoid_: loại thẻ (là `item_type`), nhóm thẻ

**Nhịp duyệt**: Số giây người duyệt dành cho một thẻ, theo Hạng mục duyệt: giây ở thẻ (từ lúc thẻ mở tới lúc bấm đáp án) và
giây giữa hai lượt quyết của cùng người. Báo trung vị 7 ngày trên `/ops/review`; lượt quá 30 phút không vào trung vị. Là số
trước của OD2.
- Code: `ops_audit.detail.seconds`, `since_prev_seconds`, `opened_at`, `decided_at` (route decide, body `elapsed_ms`) ·
  `loadReviewPace` · RESO: —
_Avoid_: tốc độ duyệt, năng suất (chưa nói đơn vị)

**Hộp hạng mục**: Cột trái của danh sách thẻ ở `/ops/review`: mục «Tất cả» rồi mỗi Hạng mục duyệt đang có thẻ chờ, kèm số thẻ
chờ, tuổi thẻ chờ cũ nhất và trung vị giây ở thẻ 7 ngày. Bấm một mục để lọc và duyệt liền mục đó (OD2, khuôn
`@reui/solution-agents-9`).
- Code: `hopHangMuc`, `ReviewHopHangMuc` · Tham số URL `category` · RESO: —
_Avoid_: rail, bộ lọc loại thẻ (ô «Loại thẻ» đã bỏ ở OD2)

**Chế độ duyệt**: Cách quyết liền các thẻ chờ của một Hạng mục duyệt trong một sheet: cũ nhất trước, quyết xong thẻ kế hiện
ngay (sheet không đóng giữa hai thẻ), đầu sheet ghi «k/N · hạng mục», đi lại và quyết bằng phím (`J`/`K`, `1`–`4`, `R`, `?`).
Nút «Duyệt liền» mở chế độ này (OD2).
- Code: `hangDuyet`, `usePhimDuyet`, `ReviewDetailSheet` (`dieuHuong`) · RESO: —
_Avoid_: duyệt hàng loạt (GD10 đã loại — mỗi thẻ vẫn một quyết định), focus mode

**Hoàn tác**: Huỷ một quyết định trong 5 giây sau khi bấm: lệnh giữ ở trình duyệt rồi mới gửi, toast «Đã ghi #id · <nhãn>»
có nút «Hoàn tác». Quá 5 giây thì đảo là lệnh đảo (ADR-0015, việc sau). Rời trang khi còn lệnh chờ thì lệnh gửi ngay (OD2, Q7).
- Code: `HangGuiProvider`, `HOAN_TAC_MS` · RESO: —
_Avoid_: undo (trên UI), huỷ quyết định (sau 5 giây)

**Quyết định gần đây**: 20 lượt quyết mới nhất trong 7 ngày của chính người đang duyệt, ở `/ops/review`: mã thẻ, tiêu đề, nhãn
đáp án, lý do, giờ; bấm mã thẻ để xem lại thẻ (OD2).
- Code: `loadRecentDecisions`, `ReviewGanDay` (`ops_audit` `review.decide`) · RESO: —
_Avoid_: lịch sử duyệt, nhật ký (là `/ops/audit`)

**Đang chờ ghép**: Nhãn của một căn ở Căn giá tốt khi căn là Tin A hay Tin B của một thẻ Ghép căn còn chờ ở Hàng duyệt —
người gọi điện biết căn có thể là một căn trùng. Kèm liên kết «Mở thẻ ghép #<id>». Chỉ ở máy thu.
- Code: `loadPendingUnitMatches`, `DealChoGhep` · RESO: —
_Avoid_: căn trùng (chưa quyết)

## Vận hành (cổng Ops)

Nhãn cổng Ops cho máy móc thu thập và an toàn kênh — thêm ở ON12 `ops-nhan-theo-context` (24/10). Chữ tiếng Anh cũ trên
cổng Ops nằm ở dòng `_Avoid_` để thước chữ hiển thị giữ nó không quay lại.

**Máy thu**: Máy local chạy collector, pipeline và DB local — nơi duy nhất giữ dữ liệu tầng A.
- Code: `local` · RESO: —

**Máy chủ**: Bản cổng chạy trên cloud (Vercel + Supabase) — nhận số tổng hợp và dữ liệu đã lọc tầng A, ghi lệnh cho máy thu kéo về; không bao giờ gọi vào máy thu (ADR-0015).
- Code: `cloud` · RESO: —
_Avoid_: bản cloud, lên cloud

**Hook S03**: Bộ nhận tin trong OpenClaw đẩy mỗi tin nhóm S03 vào cổng nhận tin :9210; phễu trên trang Thu thập đếm tin nó thấy, tin đẩy được và tin vào bảng thô (KEV2).
- Code: `hook (oneinvest-zalo-pipe)` · RESO: —
_Avoid_: cổng Kev

**Nguồn kho**: Nguồn họ «kho» trong sổ nguồn (`source_registry.family = stock`) — danh mục dự án, toà, căn mà mỗi lần thu chụp lại cả kho, khác nguồn tin rao; trang Thu thập có khối «Nguồn kho» mỗi nguồn một thẻ (NK2, ROADMAP §3 mục 58).
- Code: `stock`, `nguonKho`, `kho-luot-thu` · RESO: —
_Avoid_: nguồn tồn, inventory source

**Co rút**: Cảnh báo đỏ trên thẻ nguồn kho khi lần thu gần nhất có ít dòng nạp hơn lần thu liền trước quá 5%.
- Code: `co-rut` · RESO: —
_Avoid_: shrink, tụt kho

**Số thu theo ngày**: Khối trên trang Thu thập (S02 ở trang Chất lượng) vẽ mỗi nguồn đang thu hai hình: cột số thu mỗi ngày kèm trần, và đường số đo của chuẩn «đủ» kèm mức; dưới cột là dấu của bốn chuẩn từng ngày (BT34).
- Code: `so-thu-theo-ngay`, `scorecard:chuan-dau-ra`, `scorecard:so-thu-cu` · RESO: —
_Avoid_: scorecard, biểu đồ thu, luồng 60 ngày

**Bốn chuẩn đầu ra**: Bốn câu hỏi xét một nguồn mỗi ngày: «đúng khuôn», «tươi», «đủ», «nhịp, trần»; mỗi chuẩn một kết luận «đạt», «lệch», «không đo được» hoặc «chưa khai chuẩn» (BT21, C2).
- Code: `shape`, `freshness`, `completeness`, `pacing` · `dat`, `lech`, `khong-do-duoc`, `chua-khai` · RESO: —
_Avoid_: điểm chất lượng nguồn, SLA

**Tác vụ**: Một việc launchd chạy theo lịch hoặc chạy liên tục trên máy thu (thu S02 hằng ngày, thu S01 hằng tuần, cổng nhận tin…).
- Code: `job (JobStatus)` · RESO: —
_Avoid_: Job

**Lượt chạy**: Một lần tác vụ chạy từ bước đầu tới bước cuối, ghi trong sổ lượt chạy ở máy thu; kết quả là «Xong», «Hỏng» (nêu bước hỏng đầu tiên), «Dừng giữa chừng» hoặc «Đang chạy». Lịch chưa ghi sổ thì «Chưa đo».
- Code: `job_runs`, `LuotChay` · RESO: —
_Avoid_: phiên chạy, lần thu (lần thu là của Nguồn kho)

**Khoá an toàn**: Bảy lớp chặn agent gửi tin nhắn vào nhóm Zalo (luật 8) cộng hạ tầng thu; mỗi lớp «Ổn», «Hỏng» hoặc «Chưa kiểm được».
- Code: `lockdown (LockdownLayer)` · RESO: —
_Avoid_: Lockdown

**Bộ canh**: Tác vụ kiểm khoá an toàn mỗi 5 phút và ghi `ok` khi không thấy sự cố (`zalo-watchdog.sh`).
- Code: `watchdog` · RESO: —
_Avoid_: Watchdog

**Lượt máy tự trả lời**: Số lượt agent tự trả lời trong kênh trong ngày — khoá an toàn đòi bằng 0.
- Code: `agentTurnsToday` · RESO: —
_Avoid_: Agent-turn, agent turn

**Tín hiệu sống**: Nhịp kênh S03 tự báo còn kết nối (mỗi 15 phút); quá hạn thì kênh coi như đứt.
- Code: `heartbeat (heartbeatAgeMin)` · RESO: —
_Avoid_: Heartbeat

**Danh sách cho phép**: Các nhóm S03 được phép thu; lệch với nhóm tài khoản đang tham gia thì báo «lệch».
- Code: `allowlist` · RESO: —
_Avoid_: Allowlist, membership

**Chế độ thu**: Nhịp thu của một điểm thu (một dòng nhóm thu trên `/ops/sources`): «Chờ» (chưa thu sâu), «Bùng» (dồn tải có hạn để lấp kho) hoặc «Duy trì» (giữ tươi); dòng chưa có chế độ hiện «Chưa đặt». Chỉ quản trị viên đổi; bật Bùng phải có hạn bùng; máy tự hạ Bùng về Duy trì kèm `ops_audit` (hồ sơ `che-do-thu-tren-ops`).
- Code: `mode (source_groups.params.mode: cho | bung | duy_tri)` · RESO: —
_Avoid_: mode, burst, chế độ cào

**Hạn bùng**: Ngày cuối (giờ Việt Nam) của một đợt Bùng, tối đa 14 đêm kể từ hôm bật; qua ngày này máy hạ điểm về Duy trì.
- Code: `burst_until` · RESO: —
_Avoid_: deadline, hạn burst

**Bài**: Một bài đăng thô trong nhóm cộng đồng trước khi đọc thành tin rao; «bài thử» là bài từ nhóm thử.
- Code: `post (stg_zalo_posts)` · RESO: —
- Nhãn đếm: «bài nhận» = bài thật transform đọc (`loadStgPosts` + `testMarker`, không bài S05, không bài thử) theo ngày
  đăng — cột «S03 — bài nhận» của «Luồng 7 ngày qua», chặng «Bài nhận» của Dòng chảy. Cột «S03 — tin rao mới» cạnh nó
  đếm tin theo ngày `first_seen`, có sau lượt đọc đêm (~00:00 giờ VN) nên ngày hôm nay chưa đủ (đổi nhãn 27/10, trước là
  «bài thô» / «tin rao (đã đọc)»). Từ 28/11 (ON25) biểu đồ «Luồng 7 ngày» cũng dùng hai nhãn này, thêm cột «S03 — tin có bài
  hôm đó»; ba cột đứng cạnh nhau, không chồng.
_Avoid_: post raw, post mock, bài post, bài thô (làm nhãn cột đếm)

**Mã album**: Các khoá kênh S03 gắn vào tin ảnh, cho biết ảnh nào được gửi cùng một album; nằm trong `album_meta` của bảng stg S03. «Ảnh rơi» là album về thiếu ảnh so với tổng album tự khai.
- Code: `album_meta`, `albumMeta` · RESO: —
_Avoid_: mã nhóm (dễ nhầm với nhóm cộng đồng)

**Tin có bài hôm đó**: Số tin rao S03 khác nhau còn đang rao có ít nhất một bài đăng trong ngày (giờ VN) — gồm tin mới và tin cũ
đăng lại; một tin nhiều bài cùng ngày tính một lần. Luôn ≥ «tin rao mới» của cùng ngày.
- Code: `s03ActiveOffers` (khối `luong7`, `FlowDay`, `CloudFlowDay`), câu `S03_ACTIVE_OFFERS_SQL` (pipeline/lib/ops-flow.mjs) · RESO: —
- Slug URL: — (cột của «Luồng 7 ngày» trên trang Thu thập)
_Avoid_: tin hoạt động, tin vào kho (khi nói tin mới), tin đang chạy

**Gộp trùng**: Bước gom các bài đăng lại cùng một tin thành một tin rao (transform S03/S05 bước 4, `repostKey`). Nội dung
đủ phường và diện tích thì gộp theo nội dung (kind · phường · giá · diện tích · PN), kể cả bài của người khác; thiếu một
trong hai thì thêm người đăng (`sender_id`, rồi SĐT, rồi chữ bài đã chuẩn hoá) — khoá thiếu trường mà không phân biệt
người thì gộp nhầm nhiều tin (26/10: 95 bài «cho thuê 12 triệu» thành một tin; sửa 27/10 ở S03). Gộp trùng không đổi
`offer_id` (khoá dính PL14); trên Dòng chảy là nhánh «Gộp vào tin đã có».
- Code: `repostKey` (`pipeline/transform-zalo.mjs`), `n_reposts` · RESO: — (local extension)
_Avoid_: dedup (trên UI), lọc trùng, khử trùng

**Listing tự thu**: Số listing đang theo dõi trong cả khu vực (gồm phường con) — một định nghĩa dùng chung cho thẻ hiệu chuẩn, bảng Độ phủ trung thực và bảng thị trường S02 toàn quốc trên `/ops/quality` (ON10, Mạnh chốt 25/10).
- Code: `ourListings (loadOurListings)` · RESO: —
_Avoid_: tự thu (trơn, không nói đếm gì), listing tháng cuối, max listing_count

**Mẫu mỏng**: Thẻ hiệu chuẩn có ADR/công suất tự thu tính từ dưới 5 listing (cỡ mẫu của market_metrics) — số vẫn hiện, kèm nhãn «mẫu mỏng».
- Code: `isThin (sampleListings, MAU_MONG_DUOI)` · RESO: —
_Avoid_: ít dữ liệu, thin sample

**Thị trường hiệu chuẩn**: Thị trường có ít nhất một số để đối chiếu với S02 (điểm S02, ADR, công suất hoặc listing) — mỗi thị trường một thẻ; thị trường không có số nào gộp vào một dòng «Chưa có số: …». Khu vực gộp nhiều market S02 dùng market đại diện (nhiều listing nhất), thẻ ghi «đại diện cho k thị trường S02»; riêng dòng Listing cộng listing S02 của cả k thị trường, cùng mẫu số với bảng Độ phủ trung thực (Mạnh duyệt 25/10).
- Code: `splitCalibrated (calibrated, empty)` · RESO: —
_Avoid_: khu vực hiệu chuẩn, market hiệu chuẩn

Nhãn tự vận hành từ xa — thêm ở TV0 `adr-duong-lenh-keo` (26/10, ADR-0015). Code là tên bảng đích của đợt
`tu-van-hanh-2510`; bảng sinh ở hàng của nó (PL12, TV4, TV12, TV14).

**Đơn vị thu**: Một thứ mà một nguồn thu theo nó và người vận hành bật/tắt được: nhóm S03 hay S05, vùng S06, market S02. Mỗi đơn vị có một mã ngắn do máy sinh, ổn định, không tái dùng, dạng `S03-N012` (N nhóm · V vùng · M market), hiện ở cả máy chủ lẫn máy thu. Tiêu đề sửa được, mã thì không. Sổ đơn vị thu là một bảng chung cho mọi nguồn (PL12).
- Code: `collection_unit (collection_units: unit_code, unit_type nhom|vung|market, group_key = khoá theo nguồn, market_codes, project_node_ids)` · RESO: —
- Slug URL: `units`
- Ghi chú: «Nhóm thu» vẫn là nhãn của một đơn vị loại nhóm (S03, S05) trên `/ops/sources`; «Đơn vị thu» là nhãn chung khi câu nói về mọi loại. Khu «Sổ đơn vị thu» trên `/ops/sources` hiện mọi đơn vị; «Khai thị trường, dự án» gắn thị trường và dự án nhóm chuyên về (PL12; chữ trên Ops đổi ở hàng `nhan-du-an-thay-khu-do-thi-ops`).
_Avoid_: collection unit, source group

**Thẻ địa chỉ nhóm**: Địa chỉ mặc định của một nhóm S03 — dự án (một hay danh sách tối đa ba), phường và tỉnh, phân khu mặc định, bán hay thuê. Máy dựng nháp từ bài của chính nhóm, mỗi ô ghi lấy từ đâu và bao nhiêu bài làm căn cứ; người vận hành nhận, sửa hay bác, mỗi lần ghi người, giờ, bản trước. Mỗi nhóm thật một thẻ, kể cả nhóm có bài mà chưa có trong sổ; mã thẻ dạng `TN-001`. Thẻ đã duyệt là mặc định cho địa chỉ tin của nhóm, chữ bài nêu rõ khác thì chữ bài thắng (ROADMAP §3 mục 51; đóng dấu lên tin ở TG2). Chỉ ở máy thu (TG1).
- Code: `group_address_card (group_address_cards: card_code, status nhap|da_duyet|bac, project_node_ids, area_id, province_area_id, subzone_node_id, purpose ban|thue|ca_hai, evidence; group_address_card_history)` · RESO: —
- Slug URL: `group-cards`
_Avoid_: card nhóm, group card

**VNRE Data API**: Tên sản phẩm của API dữ liệu (`data-api`) mà khách API thấy: trang `vnre.io/docs`, tiêu đề `/openapi.json`, README và kho công khai `phanlemanh/vnre-data-api`, khoá họ `vnre_`. Bên trong kho vẫn gọi `data-api`; role DB `onehub_data_api` chưa đổi; mã nhà dùng không gian tên `urn:vnre:upi:` từ PB37 (khuôn `urn:vnre:upi:1:VN:<tỉnh>:<khoá toà>`). Mạnh chốt 13/12 «không còn danh tính onehub» ở chỗ khách đọc (hàng PB36).
- Code: `vnre-data-api` (tên gói, kho công khai, project Vercel) · RESO: —
_Avoid_: OneHub Data API, onehub-data-api

**Khách API**: Một tổ chức gọi API dữ liệu (`data-api`) bằng khoá của mình — nội bộ hay đối tác. Mỗi khách có một thoả thuận đang hiệu lực (lớp dữ liệu L0–L3, hạn mức lượt gọi và hạn mức tin có liên hệ mỗi ngày) và một hay vài khoá khách. Owner tạo khách, cấp, xoay khoá, sửa thoả thuận; admin xem, thu hồi, tắt khách (ROADMAP §3 mục 65). Tài khoản khách API không thuộc tầng A, sống trên cloud.
- Code: `ApiClient (api_clients: org_name, kind internal|partner, status active|disabled; api_agreements: layers, daily_call_quota, daily_contact_quota, valid_from, valid_to)` · RESO: —
- Slug URL: `api-clients`
_Avoid_: API client

**Khoá khách**: Chuỗi bí mật `vnre_live_…` (khoá thật; khoá thử là `vnre_test_…`) một khách API gửi kèm mỗi lời gọi (`Authorization: Bearer` hay `X-API-Key`). Máy sinh 256 bit, chỉ hiện một lần lúc cấp; DB chỉ giữ băm SHA-256 và 16 ký tự đầu. Chuỗi không mang họ `vnre_live_` hay `vnre_test_` không phải khoá (401). Thu hồi, quá hạn hay khách bị tắt thì hết tác dụng trong 30 giây. Xoay = cấp khoá mới, khoá cũ hết hạn sau 24 giờ.
- Code: `ApiKey (api_keys: key_prefix, key_hash, expires_at, revoked_at, revoked_by)` · RESO: —
_Avoid_: API key

**Khoá thử**: Khoá khách họ `vnre_test_…` chỉ gọi được bản data-api chạy trên dữ liệu mẫu (`data-api/seed.sql`), không gọi được bản dữ liệu thật; khoá dữ liệu thật không gọi được bản mẫu. Đối tác mới nhận khoá thử trước, tích hợp xong trên dữ liệu mẫu rồi mới nhận khoá dữ liệu thật (ROADMAP §3 mục 76 câu 3). Nơi chạy bản mẫu: project Vercel riêng với DB Postgres riêng (Mạnh chốt 13/12 09:55Z, hàng PB38); tạo hạ tầng chờ lời riêng của Mạnh từng bước.
- Code: `sandbox` (môi trường của khoá; tên cột chốt ở hàng PB31) · RESO: —
_Avoid_: khoá test, khoá dùng thử

**Tài liệu nhà phát triển**: Mặt thứ ba ngoài Cổng Invest và Cổng Ops: trang tài liệu tĩnh, công khai, không đăng nhập, cho lập trình viên của khách API, ở `vnre.io/docs`, chung project Vercel với data-api; trang Tra cứu API sinh từ `/openapi.json` (luật 9, ROADMAP §3 mục 76). Không phải trang của `app/`.
- Code: `developer docs` (tệp tĩnh trong `data-api/`) · RESO: —
- Slug URL: `docs`
_Avoid_: developer portal, cổng dev, trang API

**Tổng quan** (trang tài liệu): Trang đầu của Tài liệu nhà phát triển: API làm gì, địa chỉ gốc, bốn lớp dữ liệu L0–L3 và đường thuộc mỗi lớp (rút từ bảng lớp của data-api), lối sang ba trang còn lại (PB29).
- Code: `trangTongQuan` (`data-api/src/docs/pages.ts`) · RESO: —
- Slug URL: `docs` (trang gốc của Tài liệu nhà phát triển)
_Avoid_: trang chủ API, landing

**Bắt đầu nhanh**: Trang tài liệu dẫn lập trình viên gọi lời gọi đầu tiên trong ba bước: kiểm máy chủ, gọi `GET /v1/markets` bằng khoá, đọc kết quả mẫu (PB29).
- Code: `trangBatDauNhanh` (`data-api/src/docs/pages.ts`) · RESO: —
- Slug URL: `quickstart` (dưới docs)
_Avoid_: hướng dẫn nhanh, getting started

**Xác thực** (trang tài liệu): Trang tài liệu nói cách gửi khoá khách (đầu `Authorization: Bearer` hay `X-API-Key`), giữ khoá an toàn, và bảng mã lỗi của tầng khoá, lớp, hạn mức (PB29).
- Code: `trangXacThuc` (`data-api/src/docs/pages.ts`) · RESO: —
- Slug URL: `authentication` (dưới docs)
_Avoid_: đăng nhập API, auth

**Tra cứu API**: Trang tài liệu liệt mọi đường của data-api, sinh từ `/openapi.json` của chính bản đang chạy bằng bộ dựng Scalar ghim phiên bản; không có nút thử gọi (PB29, nút thử gọi để đợt 3).
- Code: `trangTraCuu` (`data-api/src/docs/khung.ts`) · RESO: —
- Slug URL: `reference` (dưới docs)
_Avoid_: API reference, sandbox

**Lớp dữ liệu và hạn mức** (trang tài liệu): Trang tài liệu giải bốn lớp dữ liệu L0–L3 và đường thuộc mỗi lớp (rút từ bảng lớp của data-api), trần lượt gọi và trần tin có liên hệ mỗi ngày theo tổ chức, năm đầu trả lời mang số trần, giờ đếm lại theo giờ Việt Nam; không ghi con số trần (PB30).
- Code: `trangLopVaHanMuc` (`data-api/src/docs/tham-chieu.ts`) · RESO: —
- Slug URL: `layers-and-quotas` (dưới docs)
_Avoid_: gói cước, rate limit

**Mã lỗi** (trang tài liệu): Trang tài liệu liệt mọi mã lỗi data-api trả, kèm mã HTTP, ý nghĩa và việc nên làm; tập mã đối chiếu với chỗ phát trong mã nguồn bằng test (PB30).
- Code: `trangMaLoi`, `MA_LOI_DAY_DU` (`data-api/src/docs/tham-chieu.ts`) · RESO: —
- Slug URL: `errors` (dưới docs)
_Avoid_: bảng lỗi, error codes

**Nhật ký thay đổi** (trang tài liệu): Trang tài liệu ghi các phiên bản của data-api, mới nhất trước; mục đầu là phiên bản đang chạy, mỗi mục trỏ commit đặt phiên bản ấy (PB30).
- Code: `trangNhatKy`, `NHAT_KY` (`data-api/src/docs/tham-chieu.ts`) · RESO: —
- Slug URL: `changelog` (dưới docs)
_Avoid_: release notes, lịch sử phiên bản

**Điều khoản** (trang tài liệu): Trang tài liệu nêu điều khoản và chính sách dữ liệu cho khách API — phạm vi dùng, liên hệ người bán lớp L3, hạn mức, khoá, nguồn dữ liệu — đúng năm đoạn Mạnh duyệt ở Cổng Phạm vi PB30; không hứa thời gian hoạt động hay bồi thường.
- Code: `trangDieuKhoan` (`data-api/src/docs/tham-chieu.ts`) · RESO: —
- Slug URL: `terms` (dưới docs)
_Avoid_: hợp đồng, SLA, chính sách bảo mật

**Trạng thái** (trang tài liệu): Trang tài liệu hỏi `/health` của chính bản API đang mở và hiện trạng thái, phiên bản, giờ đọc; lỗi thì có nút Thử lại. Không kiểm từng nguồn dữ liệu, không lưu lịch sử (PB30).
- Code: `trangTrangThai` (`data-api/src/docs/tham-chieu.ts`) · RESO: —
- Slug URL: `status` (dưới docs)
_Avoid_: status page, uptime

**Thông tin khoá của tôi**: Đường `/v1/me` của data-api: khách gọi bằng chính khoá của mình và nhận lớp dữ liệu được mở, hạn mức lượt gọi và hạn mức tin có liên hệ mỗi ngày, lượt đã dùng hôm nay, hạn của khoá. Không trả khoá, băm khoá hay dữ liệu của khách khác. Thay cho bảng điều khiển khách ở giai đoạn 1 (mục 76 câu 2).
- Code: `GET /v1/me` · RESO: —
_Avoid_: dashboard khách, trang tài khoản

**Lệnh**: Một ý muốn ghi có khuôn mà người vận hành gửi trên máy chủ (tạm dừng nguồn, bật một đơn vị thu, đổi lịch…). Máy thu kéo lệnh đã duyệt về, kiểm bất biến, áp, rồi báo kết quả. Lệnh đi theo vòng nháp → đã gửi → đã duyệt → chờ áp → đang áp → đã áp; nhánh phụ là bị từ chối, hoặc lỗi rồi tự hoàn tác. Hoàn tác là một lệnh đảo mới. Không có lệnh tự do (ADR-0015).
- Code: `change_request (change_requests)` · RESO: —
- Slug URL: `change-requests`
_Avoid_: change request, yêu cầu thay đổi

**Tạm dừng nguồn** / **Bật lại nguồn**: Hai lệnh dừng và cho chạy lại mọi lượt thu của một mã nguồn. Người vận hành bấm ở cột «Thao tác» của bảng Sức khoẻ nguồn trên `/ops/collections`, ghi lý do. Người gửi tự duyệt sau khi xem trước → sau, trừ lệnh nhắm S03 (cần người thứ hai). Bật lại cần quản trị viên. Trong dòng trước → sau của lệnh, `active` hiện «Đang chạy» (nói về việc thu); danh mục nguồn vẫn ghi «Đang dùng» (TV4b).
- Code: `source.pause` · `source.resume` (loại `change_requests.type`); lý do ở `payload.reason` (tạm dừng) và `note` · RESO: —
_Avoid_: tắt nguồn, khoá nguồn, kill

**Lệnh gần đây**: Vùng dưới bảng Sức khoẻ nguồn liệt kê 20 lệnh mới nhất kèm tiến trình: chờ duyệt → chờ máy thu nhận → máy thu đã nhận → đã áp (hoặc không áp được, bị từ chối, đã hoàn lại) (TV4b).
- Code: `LenhGanDay` (`components/ops/collections/lenh-gan-day.tsx`), nhãn từ `trangThaiLenh` (`lib/lenh-hien.ts`) · RESO: —
_Avoid_: lịch sử lệnh, nhật ký lệnh

**Thao tác**: Tiêu đề cột hành động của một bảng Ops — chứa nút cho từng hàng (vd Tạm dừng, Bật lại); chỉ hiện với vai được làm.
- Code: cột `thao-tac` · RESO: —
_Avoid_: Actions

**Token máy**: Chìa riêng của một máy hay một trợ lý, đặt theo tên (vd `may-thu-1`, `tro-ly-gan-nhan`), thu hồi riêng được, máy chủ chỉ giữ bản băm. Mỗi token mang quyền hẹp: `ops:pull` để máy thu kéo lệnh đã duyệt và gửi kết quả lên máy chủ, `labels:submit` để trợ lý gắn nhãn nộp lô vào lớp chờ (chỉ ở máy thu, NB6). Khác mật khẩu chung của máy nạp số: mật khẩu chung bị từ chối ở mọi cửa của đường lệnh (ADR-0015, TV4).
- Code: `machine_token (machine_tokens: name, token_hash, scopes, revoked_at, last_used_at)` · RESO: —
- Ghi chú: «Máy thu kéo lần cuối» trên màn lệnh là lần dùng cuối của token máy còn hiệu lực có `ops:pull`.
_Avoid_: API key, bearer chung, token chung

**Quy định ngữ cảnh**: Đoạn chữ người vận hành viết, gắn với một nguồn, một đơn vị thu hay một thị trường, để agent và bộ lọc đọc khi tách bài thành tin rao. Có phiên bản theo vòng nháp → chạy thử → đang dùng → đã gỡ. Bản mới chạy thử trên các bài gần đây và báo số thay đổi trước khi bật; bật bằng lệnh. AI vẫn chỉ lọc, tách, đề xuất (luật 7).
- Code: `context_rule (context_rules)` · RESO: —
- Slug URL: `context-rules`
- Ghi chú: Khác mô tả nhóm (ON19): mô tả là dữ kiện về nhóm; quy định là cách đọc tin của nhóm.
_Avoid_: quy tắc AI, context rule

**Mục tiêu phủ**: Mức phủ mà đội vận hành đặt cho một thị trường theo một chỉ số độ phủ (đơn vị đang thu, tin 7 ngày, % tin gắn được phường, căn). Trang độ phủ thị trường so số đo với mục tiêu và cảnh báo thị trường dưới mục tiêu. Đặt bằng lệnh.
- Code: `coverage_target (coverage_targets)` · RESO: —
- Slug URL: `market-coverage`
- Ghi chú: Số đo tính sẵn ở pipeline (`market_coverage`, luật 10). Khác «Độ tươi»: độ tươi đo thời gian từ lần thu cuối, độ phủ đo thị trường có đủ tin.
_Avoid_: coverage target, mục tiêu độ phủ, chỉ tiêu phủ

**Không so được**: Nhãn So của hàng «Người đăng» trên thẻ ghép căn khi danh bạ chưa nói hai tin cùng người mà cũng không kết luận được là khác người, thường vì hai tin khác nguồn. Không phải Lệch; hai tin chung SĐT mà danh bạ chưa nối cũng mang nhãn này, kèm dòng phụ nêu số chung.
- Code: `khong_so`
_Avoid_: chưa so

**Ghép suy ra** (code `ghep`): tin chữ và các bài ảnh cùng người, cùng nhóm, cách dưới 2 phút do luật PL28 nối lại vì nguồn S03 không có mã album. Là suy đoán, có thể sai. _Avoid_: album.

**Căn cứ nhãn**: Người gắn hiểu giá trị của một ô từ đâu: Chữ bài, Ảnh trong bài, Ngữ cảnh nhóm, Kiến thức nghề hay Danh mục CĐT. Ô «Không suy ra được» không có căn cứ. Có ô Ngữ cảnh nhóm hay Kiến thức nghề thì bài bắt buộc ghi Lý do.
- Code: `eval_labels.basis` (`chu_bai`, `anh`, `ngu_canh_nhom`, `kien_thuc_nghe`, `danh_muc_cdt`)
_Avoid_: nguồn nhãn

**Danh mục CĐT** (nút ngắn «CĐT»): Căn cứ nhãn lấy giá trị từ danh mục căn của chủ đầu tư (S08), nguồn tin cậy cao nhất hiện nay nhưng chưa chắc đúng hết. Chỉ nhận khi mã căn của thẻ có trong danh mục và giá trị khớp một dòng cùng mã. (Câu cũ «chỉ ở máy thu, không lên cloud» hết hiệu lực từ 08/11, ROADMAP §3 mục 38; luật hiển thị theo hàng DN4.) Máy đọc tin không thấy S08 nên ô căn cứ này không vào phép chấm máy đọc tin.
- Code: `eval_labels.basis = 'danh_muc_cdt'`, kiểm ở `app/src/lib/labels-s08.ts`
_Avoid_: quỹ căn

**Mô tả căn**: Khối thứ sáu của biểu mẫu theo nhóm: Nội thất, Hướng, View, Ngày vào ở.
- Code: `KHOI` id `mo-ta` (`nhom-fields.ts`)

**Ngày vào ở**: Ngày người thuê hay người mua dọn vào được, theo bài: «ngay», một tháng hay một ngày. RESO `AvailabilityDate`.
- Code: `eval_labels.field = 'availability_date'` (giá trị `ngay`, `YYYY-MM`, `YYYY-MM-DD`)
_Avoid_: ngày bàn giao (là một trường hợp của ngày vào ở)

**Mã thẻ**: Số định danh một thẻ trên màn gắn nhãn. Hiện thành chip đơn sắc trên thẻ, bấm để chép, để Mạnh và phiên trợ lý gọi đúng một thẻ («thẻ 10247»).
- Code: `eval_label_items.item_id`, chip `MaThe` (`app/src/components/ops/labels/ma-the.tsx`) · RESO: —
- Slug URL: —
- Ghi chú: Không gọi `review_queue.item_id` (dạng `nguoi:<S0x>:<băm>` của thẻ Người HD17 ở màn duyệt) là mã thẻ — đó là khoá dòng nguồn của thẻ duyệt, nghĩa khác. Chú thích ở `app/src/lib/ops/review-queue.ts` còn dùng chữ cũ, sửa khi có việc chạm tệp đó.
_Avoid_: mã mẫu, ID thẻ, item id

**Thẻ nhóm**: Đoạn mô tả một nhóm S03 trong sổ đơn vị thu: nhóm chuyên dự án nào, thành viên hiểu ngầm gì. Chỉ hiện ở lượt hai, để nhãn không bị thẻ dẫn dắt; người gắn trả lời thẻ đúng, sai hay chưa xét được.
- Code: `collection_units.note`, trả lời ở `eval_label_cases.group_card_verdict`

**Trường hợp**: Loại tình huống người gắn ghi sau khi so nhãn của mình với máy đọc, như bí danh viết tắt hay mặc định theo nhóm. Không làm đổi nhãn đã lưu; là đầu vào để viết quy ước nhóm.
- Code: `eval_label_cases.case_kind`
_Avoid_: tình huống gắn

## Cổng & tính năng

**Cổng Invest**: Cổng công khai, chỉ đọc, cho nhà đầu tư (`docs/architecture/portals.md`).
- Code: `invest portal` · RESO: —
_Avoid_: Invest Portal, cổng nhà đầu tư

**Cổng Ops**: Cổng vận hành dữ liệu, bắt buộc đăng nhập, từ vai người xem trở lên; mọi route nội bộ nằm dưới `/ops` (luật 9).
- Code: `ops portal` · RESO: —
- Slug URL: `ops`
_Avoid_: Ops Portal, trang admin

**Vai Ops**: Bậc quyền của người dùng ở Cổng Ops, xếp người xem < vận hành < quản trị < chủ sở hữu; quyền từng hành động nằm ở một bảng trong `app/src/lib/ops-access.ts` (TV1). `Người dùng` (`user`) không vào Ops.
- Code: `role` (`viewer` · `ops` · `admin` · `owner`) · RESO: —
- Nhãn UI: `viewer` «Người xem» · `ops` «Vận hành» · `admin` «Quản trị» · `owner` «Chủ sở hữu»
_Avoid_: quyền ops (khi ý là một vai cụ thể), superuser

**Finder**: Tên tính năng (code, docs) của màn xếp hạng khu vực + bản đồ; UI ghi "Thị trường {quốc gia}", không in chữ Finder.
- Code: `finder` · RESO: —
_Avoid_: Market Finder

**Insight**: Tên tính năng (code, docs) của trang chiều sâu một thị trường hoặc phường; UI ghi tên khu vực, không in chữ Insight.
- Code: `insight` · RESO: —
- Neo URL: `#overview` · `#performance` · `#mix` · `#submarkets` · `#listings` · `#supply` · `#yield`
- Ghi chú: Neo mục lục đang tiếng Việt (#tong-quan, #hieu-suat, #co-cau, #phuong, #listing, #nguon-cung, #loi-suat — insight-page.tsx) → đổi sang neo tiếng Anh khi dọn nhóm trang.
_Avoid_: Market Insight

**Bản đồ**: Chế độ bản đồ của Finder (`?view=map`); route cũ chỉ còn redirect.
- Code: `map` · RESO: —
- Slug URL: `map`

**Ước tính lợi suất**: Tính năng nhập phường, số PN, diện tích, giá mua → báo cáo lợi suất kèm độ tin cậy (badge MÔ PHỎNG). Nav ghi "Lợi suất".
- Code: `yield estimator` · RESO: —
- Slug URL: `yield`
_Avoid_: Rentalizer

**Mô phỏng đầu tư**: Máy tính dòng tiền cho thuê ngắn hạn × dài hạn kèm vay, mặc định từ số tự thu (giai đoạn 3). Đã gộp vào Ước tính lợi suất thành mục «Dòng tiền vốn vay» (`#financing`).
- Code: `financing` (`lib/financing.ts`, `FinancingGrid`; trước là `investment simulator`) · RESO: —
- Slug cũ: `dau-tu` → `yield` (gộp vào /yield — redirect /yield?area=<market>#financing)
- Ghi chú: Mạnh đã chốt gộp vào /yield (phiên invest-target-map, PR #6) — không còn là câu hỏi.

**So sánh**: Đặt 2–4 khu vực cạnh nhau theo nhóm Hiệu suất / Nguồn cung / Lợi suất (`?areas=a,b`).
- Code: `compare` · RESO: —
- Slug URL: `compare`
- Slug cũ: `so-sanh` → `compare`

**Ảnh đại diện**: Ảnh hiện thay mặt một khu vực trên So sánh và Đã lưu — là ảnh chính của MỘT listing tự thu trong khu vực (listing đặt nhiều đêm nhất 90 ngày tới), không phải ảnh chụp khu vực; chữ thay thế ghi «Ảnh một listing ở …». Ảnh hỏng thì đổi ảnh khác, hết ảnh thì hiện ô số RevPAR.
- Code: `area thumbnail` (`getAreaThumbnails`, `AreaThumbnail`) · RESO: —
- Slug URL: —
_Avoid_: ảnh khu vực (gây hiểu là ảnh chụp phường/thành phố), ảnh AirDNA

**Ảnh tin**: Ảnh của một tin rao, lưu một dòng mỗi ảnh ở bảng `media` của máy thu (NH1, migration 053): ảnh đã tải vào kho thô, hoặc chỉ còn đường dẫn gốc. Hàng duyệt và hồ sơ tin đọc ảnh tin từ bảng này: vai Vận hành trở lên thấy ảnh đã tải và ảnh máy chủ lấy hộ theo khoá, đường dẫn gốc chỉ Quản trị thấy. Ảnh thu nhỏ được lên máy chủ cho vai Vận hành trở lên (ADR-0007 sửa 26/10, ADR-0015). Kiểm chất lượng «Ảnh tin đã tải» đếm mỗi nguồn bao nhiêu ảnh, bao nhiêu đã tải, bao nhiêu tin có ảnh.
- Code: `media` (`transform-media.mjs`, `loadOfferMedia`), kiểm `media:local-file` · RESO: `Media` (DD 2.1)
- Slug URL: —
_Avoid_: media canonical (tên kỹ thuật, không dùng trên UI), ảnh khu vực

**Đã lưu**: Khu vực (sau này listing, báo cáo) người dùng đã lưu — cần đăng nhập.
- Code: `saved` · RESO: —
- Slug URL: `saved`

**Phương pháp**: Trang công khai giải nghĩa chỉ số, công thức và nhãn nguồn tầng C; là đích của các ⓘ trên ô KPI.
- Code: `methodology` · RESO: —
- Slug URL: `methodology`
- Slug cũ: `phuong-phap` → `methodology`

**Đăng nhập**: Trang đăng nhập (`/login?next=`).
- Code: `login` · RESO: —
- Slug URL: `login`

**Đăng ký**: Trang tạo tài khoản (`/register`).
- Code: `register` · RESO: —
- Slug URL: `register`

**Tổng quan vận hành**: Trang gốc Ops: hệ thống có khoẻ không (độ tươi từng nguồn, lần chạy gần nhất). Nav ghi "Tổng quan".
- Code: `ops overview` · RESO: —

**Nguồn dữ liệu**: Registry nguồn + quản trị tài khoản thu; trang duy nhất giải mã tầng A (chỉ admin).
- Code: `sources` · RESO: —
- Slug URL: `sources`

**Chất lượng dữ liệu**: Số tin được không: 4 trụ DQ (độ tươi, khối lượng, schema, phân bố) + đối chiếu hiệu chuẩn.
- Code: `quality` · RESO: —
- Slug URL: `quality`

**Thư viện thiết kế**: Trang trưng bày component ReUI đã cài.
- Code: `design` · RESO: —
- Slug URL: `design`
_Avoid_: ReUI Gallery
