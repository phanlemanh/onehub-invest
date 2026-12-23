# Thông lệ các nước về phân cấp dự án — đối chiếu với N1–N5

> Phiên thảo luận phân loại (chưa có mã), 10/12. Đối chiếu năm nguyên tắc ở `nguyen-tac-phan-loai-du-an-1012.md` với cách tám
> nơi phân cấp «dự án → căn». Nguồn là luật, cơ quan đăng ký và sàn lớn, tra web 10/12. Ô ghi «chưa xác minh» là suy từ nguồn
> thứ cấp. Tài liệu này chỉ để tham khảo, chưa phải quyết định.
> **23/12** (ROADMAP §3 mục 81) Mạnh chốt khác bốn chỗ dưới đây: căn không cần quyền sở hữu riêng (§2, N1); Ocean Park là khu lớn,
> không dùng `MLSAreaMajor`, `MLSAreaMinor` (§3 điểm 2); so chủ đầu tư theo bên đứng tên mở bán (§3 điểm 5); Park Hill Premium là phân
> khu (§4).

## 1. Thang cấp từng nơi

| Nơi | Thang cấp (lớn → nhỏ) | Cấp nào có căn cứ pháp lý | Kỳ (phase) | Chủ đầu tư con |
|---|---|---|---|---|
| Mỹ (RESO) | MLSArea → Subdivision → Complex → Building → Unit | Subdivision là bản đồ phân lô đã đăng ký; hội chủ nhà có tầng master và sub | Mỗi kỳ thường có bản đồ phân lô riêng («… Phase II Subdivision») | Hội sub dưới hội master |
| Dubai | Master community → sub-community/district → project → building → unit | Luật 6/2019: Master Developer và Sub-Developer; Master Community Declaration | Đăng ký chia nhỏ dự án theo từng kỳ ở DLD | **Có tên trong luật**: sub-developer làm dự án trong master community |
| Úc (NSW) | Community scheme → precinct scheme → neighbourhood/strata scheme → lot | **Mọi tầng là bản đồ đăng ký**; precinct không đứng một mình | Kỳ là một scheme con khi được đăng ký | Mỗi scheme con có hội riêng |
| Singapore | Development (MCST, số strata plan) → block → unit | Strata title plan; mỗi MCST một số | Mỗi giai đoạn nộp hồ sơ strata title riêng | — |
| Hồng Kông | Estate → phase → block/tower → floor → flat | Land Registry tra theo block, floor, flat | **Phase là một trường địa chỉ** trong dữ liệu Lands Department | — |
| Trung Quốc | Thành phố → quận → 楼盘/小区 → 楼栋 → 单元 → 楼层 → 房屋 (Beike 7 cấp; chuẩn ngành 9 cấp thêm tỉnh, 商圈) | Bộ Xây dựng «赋码到套»: một căn một mã | Kỳ (期) thường nằm trong tên 小区 | — |
| Hàn Quốc | 단지 → 동 → 호 | Luật nhà tập thể: 전유부분 + 대지권 là đơn vị giao dịch | — | — |
| Nhật Bản | 団地 → 棟 → 専有部分 | Luật sở hữu phân khu điều 65: 団地 là hội pháp lý khi nhiều toà chung đất | — | — |
| Anh | UPRN cha → con (tối đa bốn cấp: toà → căn) | UPRN là mã định danh, không là pháp lý | — | Tên dự án chỉ là một phần địa chỉ |

## 2. Đối chiếu năm nguyên tắc

| Nguyên tắc | Thông lệ | Kết luận |
|---|---|---|
| N1 nguyên tử là căn có sở hữu riêng | Nơi nào cũng vậy: strata lot, unit, 전유부분 (kèm quyền đất), 専有部分, 房屋 một mã, UPRN con | **Khớp hoàn toàn.** Hàn Quốc nói rõ căn gồm phần riêng cộng quyền dùng đất, đúng ý UPI + SubId |
| N2 mỗi cấp một căn cứ | Các nơi đều tách cấp pháp lý (plat, scheme, strata plan, 団地) khỏi cấp thị trường (MLSArea, community, 商圈) và đặt vào trường khác nhau | **Khớp.** Không nơi nào trộn tên bán hàng với cấp pháp lý trong cùng một trường |
| N3 cấp theo căn cứ và cái chứa, không theo tên | Dubai: «Indigo Ville» trong JVC là dự án vì có sub-developer, không vì tên; Beike gom bí danh 楼盘 vào một nút | **Khớp.** Bí danh là thuộc tính của nút |
| N4 hình thức sở hữu tách nhánh | Úc tách neighbourhood scheme (nhà) và strata scheme (căn hộ) ngay trong luật; Mỹ có `CommonInterest` | **Khớp**, và Úc là mẫu rõ nhất. Úc cấm chia neighbourhood scheme bằng strata, giống L4 «nhà là toà» |
| N5 kỳ không là cấp, trừ khi có căn cứ riêng | Mỹ, Singapore, Dubai, Úc: kỳ thành cấp **khi được đăng ký riêng**. Không nơi nào nâng cấp vì lễ ra mắt | **Khớp**, và ủng hộ N5 hơn câu Q2 (08/11) «mở bán như dự án riêng → dự án» |

**Ngoại lệ cần ghi: Hồng Kông.** Phase là một trường địa chỉ chính thức. Theo N5 thì giải thích được nếu mỗi phase có căn cứ
pháp lý riêng (giấy phép sử dụng hay chứng thư quản lý theo phase), nhưng điều này **chưa xác minh**. Ở Việt Nam kỳ hiếm khi
có đăng ký riêng, nên phần lớn kỳ vẫn là thuộc tính.

## 3. Điều Việt Nam nên học

1. **Dubai là mẫu gần nhất cho đại đô thị Việt Nam.** Master developer làm hạ tầng và bán quỹ đất cho sub-developer, đúng
   quan hệ Vinhomes ↔ Masterise ở Ocean Park 1, Vinhomes Grand Park ↔ Masterise. Luật Dubai gọi tên hai vai này, nên dự án con
   khác chủ đầu tư là một cấp có trong luật, không phải ngoại lệ. Đề xuất: dùng «chủ đầu tư cấp 1» và «chủ đầu tư thứ cấp» làm
   từ vựng trong `CONTEXT.md` khi Mạnh chốt H-mục tương ứng.
2. **Úc cho thấy cây pháp lý nhiều tầng là bình thường.** Ba tầng scheme lồng nhau, mỗi tầng có hội riêng: căn cứ cho chuỗi ba
   cấp dự án (Ocean Park → OP1 → Masteri Waterfront) và cho `MLSAreaMajor`/`MLSAreaMinor`.
3. **Một căn một mã, có mã cha.** Trung Quốc (赋码到套) và Anh (UPRN cha, con, tối đa bốn cấp) đều giữ mã cho căn và mã cha cho
   toà. Khớp UPI + SubId và `asset_nodes.parent_id`. Anh đặt trần bốn cấp; cây Việt Nam sâu nhất hiện đo là sáu lớp (§3.5).
4. **Cấp «单元» (lối lên) Việt Nam không có.** Việt Nam dùng trục căn (`stacks`, extension). Giữ nguyên.
5. **So chủ đầu tư theo mã số doanh nghiệp.** Singapore tra MCST theo số strata plan hay UEN, không theo tên dự án; cùng ý với
   bài học Celadon City (§3.8). **Đã thay bởi mục 81** (23/12): so theo bên đứng tên mở bán, mã số chỉ là một thông tin.

## 4. Hệ quả cho các câu đang chờ

- **Park Hill Premium (Q2 hay N5):** thông lệ ủng hộ N5 — là cụm. **Mạnh chốt 10/12 «Theo N5, là cụm».**
- **Swan Lake Residences (Ecopark + Nomura):** theo mẫu Dubai, là dự án con chỉ khi pháp nhân liên doanh đứng tên chủ đầu tư.

## 5. Nguồn

- Mỹ: [Davis-Stirling, master associations](https://www.davis-stirling.com/HOME/M/Master-Associations);
  [Auburn Estates Phase II Subdivision](https://www.hoa.texas.gov/sites/default/files/certificates/163548/12645-20443/mc/HOA%20Auburn%20Estates%20P2%20Amendments.pdf)
- Dubai: [Luật 6/2019](https://dlp.dubai.gov.ae/Legislation%20Reference/2019/Law%20No.%20(6)%20of%202019%20Concerning%20Ownership%20of%20Jointly%20Owned%20Real%20Property%20in%20the%20Emirate%20of%20Dubai.html);
  [Nakheel, master planned community](https://www.nakheel.com/en/media-centre/blogs/detail/understanding-the-lifecycle-of-a-master-planned-community-in-dubai);
  [chia nhỏ dự án ở DLD](https://www.dubizzle.com/blog/property/project-sub-division-dubai/);
  [Bayut, Indigo Ville](https://bayut.com/area-guides/indigo-ville-6)
- Úc: [NSW, schemes overview](https://www.nsw.gov.au/housing-and-construction/community-living/community-and-neighbourhood-schemes/schemes-overview);
  [NSW LRS, types of community scheme plans](https://rg-guidelines.nswlrs.com.au/community_schemes/types_community_scheme_plans)
- Singapore: [BCA, MCSTs](https://www1.bca.gov.sg/public/private-property-ownership/mcsts);
  [URA, land and strata subdivision](https://www.ura.gov.sg/guidelines/development-control/planning-permission/plan-lodgment-application/land-strata/)
- Hồng Kông: [Lands Department ALS data specification](https://www.als.ogcio.gov.hk/docs/Data_Specification_for_ALS_GeoJSON_EN.pdf);
  [Centaline, The Belcher's Phase 1](https://hk.centanet.com/findproperty/en/detail/THE-BELCHER'S_LAH459?theme=buy)
- Trung Quốc: [楼盘字典 (woshipm)](https://www.woshipm.com/it/4283538.html);
  [chuẩn ngành 9 cấp (36kr)](https://www.36kr.com/p/1723865268225);
  [赋码到套 (sohu)](https://m.sohu.com/a/1073398320_622299/)
- Hàn Quốc: [easylaw, sở hữu phân khu](https://www.easylaw.go.kr/CSA/template/hwp/csm/1171/5-2-1-1/parsed/content.view.html)
- Nhật Bản: [Luật sở hữu phân khu điều 65](https://ja.wikibooks.org/wiki/%E5%BB%BA%E7%89%A9%E3%81%AE%E5%8C%BA%E5%88%86%E6%89%80%E6%9C%89%E7%AD%89%E3%81%AB%E9%96%A2%E3%81%99%E3%82%8B%E6%B3%95%E5%BE%8B%E7%AC%AC65%E6%9D%A1)
- Anh: [GeoPlace, parent-child](https://guidance.geoplace.co.uk/dec-addresses/managing-land-and-property-records/grouped-properties/hierarchical-and-parent-child-relationships);
  [OS AddressBase](https://docs.os.uk/more-than-maps/data-demonstrators/addressing-and-location-demonstrators/addressbase)
