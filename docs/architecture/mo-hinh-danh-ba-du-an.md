# Mô hình dòng chảy danh bạ dự án — bản ghi nguồn vào, một dự án sống qua thời gian, đo hằng ngày

Ngày: 2026-11-11 · Người soạn: Claude (phiên Liên làn, theo lời Mạnh 11/11) · **Bản 2** (sau một lượt đọc độc lập: 20 phát hiện, 5
chặn, đã sửa hết) · Trạng thái: **Mạnh duyệt Hỏi-1..5 «Theo khuyến nghị» 11/11** (ROADMAP §3 mục 44) · **Sửa 17/11**: thang
tin cậy theo thuộc tính ở dự án có S16 (§1.3), cây dự án con và phân khu (§1.3a) — Mạnh «Theo khuyến nghị cả ba câu» (mục 54) ·
**Sửa 19/11**: duyệt theo loại căn cứ thay vì theo nguồn (§1.2, Hỏi-1), luật tự nhận phân khu (§1.3a) — Mạnh «Theo khuyến nghị» (mục 56) ·
**Sửa 02/12**: bảng luật cấu trúc L1–L12, gồm thấp tầng và dự án cha (§3.2) — Mạnh «Theo khuyến nghị» (mục 71) ·
**Sửa 23/12**: dự án con theo bên đứng tên mở bán, khu lớn, cụm không trả ra ngoài (§3.2 thứ bậc, L2, L11) — Mạnh «Theo khuyến
nghị» (mục 81)

> Lời giao (Mạnh, 11/11): «Để hoạt động hiệu quả tôi nghĩ cần mô hình hoá, như cách chúng ta đã mô hình cho một ngôi nhà và
> gộp, làm giàu… Hãy framing lại phân tích → hoàn chỉnh → đề xuất.»

## Tài liệu này là gì và không là gì

- Đây là **bản song song** của `docs/architecture/mo-hinh-pipeline-mot-can-nha.md`.
  - Bản đó: **tin → căn**.
  - Bản này: **bản ghi nguồn → dự án**, cùng khuôn: chặng, phân xử, qua thời gian, bậc, đo, bất biến.
- Phần lớn mô hình **đã được chốt**, nhưng nằm rải ở nhiều chỗ:
  - ADR-0016;
  - kế hoạch 08/11 (`docs/plan/ke-hoach-danh-ba-du-an-0811.md`, ROADMAP mục 39);
  - ROADMAP mục 40 (gói 09/11);
  - mục 38 (thông tin dự án công khai);
  - DAZ4 ngày 10/11;
  - lời các hàng DA3, DA15–DA20.

  Bản này **ghép** chúng thành một dòng chảy. Thêm vào chỉ ở §7, và mọi điều mới đều là câu hỏi.
- Mạnh đã duyệt (11/11), bản này nằm ở `docs/architecture/mo-hinh-danh-ba-du-an.md`. Việc và thứ tự vẫn ở
  `docs/plan/lo-trinh.json`.
- Bản này chỉ dùng mã nguồn S0x.

## 0. Một trang

**Mô hình trong sáu câu** (đều đã chốt, kèm căn cứ):

1. **Dự án và phân khu** là nút họ Vùng (`asset_nodes`). Khoá không suy từ nội dung. Vòng đời `active · merged · split · retired`,
   không xoá (ADR-0016 §1, §3).
2. **Bản ghi nguồn → dự án đi qua bảng nối** (DA3):
   - máy đề xuất cặp kèm căn cứ;
   - đội ops duyệt trên thẻ;
   - cặp cùng căn cứ duyệt loạt bằng **thẻ luật**, Mạnh xem mẫu;
   - mỗi cặp đã duyệt thành một bí danh.

   (ROADMAP mục 39, hàng DA3.)
3. **Thuộc tính dự án là phát biểu** `resource_name = Subdivision / Complex` trên nút, có nguồn. Bộ phân xử dựng cột cấp dự án
   (DA15, DA16). Hai nguồn nói trái nhau thì **lên thẻ**, không đè (ADR-0016 §7.4, DA16). Ngoại lệ duy nhất (17/11): cấu trúc
   toà, căn, phân khu ở dự án có S16 theo thang §1.3.
4. **Nút từ bằng chứng tin do người tạo** (DA18, mục 40 Q2). Toà ứng viên chưa cấp UPI tới khi người duyệt.
5. **Gắn tin theo sáu bậc** của kế hoạch §4:
   - mã nguồn;
   - chữ + bí danh;
   - quy ước nhóm, chỉ khi đạt ≥ 95% GC0 (mục 40 Q7);
   - model đề xuất;
   - toạ độ chỉ để xếp thẻ;
   - người.

   Phường kế thừa từ dự án là phường thật, nhãn «suy ra từ dự án» (DA9, mục 40 Q9).
6. **Lên Invest** khi có ít nhất một nguồn danh mục hoặc đã người duyệt cặp nối, có xã/phường, và có tin đang rao hoặc quỹ căn
   (mục 39).

**Đối xứng với Một Căn Nhà** (để đọc mô hình, không phải luật mới):

| Một Căn Nhà | Danh bạ dự án |
|---|---|
| Tin `<S0x>:<id>` | Bản ghi nguồn `<S0x>/<mã dự án nguồn>` (bí danh `ma_nguon`) |
| Căn (họ Vật thể) | Dự án (họ Vùng) |
| Gắn tin vào căn (phát biểu liên kết) | Nối mã nguồn vào dự án (bảng nối DA3 → bí danh) |
| Nhà phố: vật thể tạm, gộp theo bằng chứng | Nút ứng viên (DA18 từ tin; **Hỏi-1** từ danh mục) |
| Bậc B0–B5 | **Hỏi-3**: mức hồ sơ dự án |

**Ba số nền 11/11** (DB máy thu, chỉ đọc):
- Danh bạ:
  - 20 nút `project`, đều có xã, 0 có cha;
  - 3 nút `node_type = building`, thực ra là phân khu (DA8 chưa làm);
  - 69 toà `xac_minh`.
- `field_assertions` chưa có phát biểu nào cho dự án (Property 830.642, Building 69).
- Danh mục S08:
  - 177 dự án trong snapshot danh mục 07/11;
  - 152 dự án có quỹ căn trong `stg_s08_inventory`;
  - `s08_project_links` 150 dòng, 8 đã nối.
- Nguồn danh mục khác:
  - S11 có 478 dự án;
  - S07 khoảng 5.843 dự án, chưa thu;
  - S09 thu thử;
  - S12–S15 nháp.

**Đòn bẩy:**
- Hôm nay chỉ S08 có bảng nối, và đó là bảng nối riêng.
- Nhiều thứ chưa dựng: bảng nối đa nguồn (DA3), chỗ ghi thuộc tính dự án (DA15), bộ chuyển thuộc tính danh mục (DA16). Cả ba mới
  là ô cơ hội.
- Thu S07 khi chưa có DA3 thì dữ liệu nằm ở `stg` mà không nối được. Chính vì vậy DAZ3 đã được xếp đứng trên DA3.

## 1. Dòng chảy đích — tám chặng

| # | Chặng | Việc | Đầu ra | Ai quyết | Hàng |
|---|---|---|---|---|---|
| D1 | Nhận | Thu nguyên văn, raw bất biến | snapshot → `stg_*` | luật thu | DAZ3 (S07), DAZ1/DAZ2 (S09), S10, S11–S15 (**chưa có hàng**, DA24 là mục chờ) |
| D2 | Chuẩn hoá bản ghi | Mỗi `stg` danh mục → khuôn chung (§1.1): tên chuẩn hoá, tỉnh, xã (PX1 + bảng ĐVHC cũ↔mới), điểm nguồn, CĐT, mã số DN, cha của nguồn | bản ghi chuẩn (view hoặc bảng phụ, không phải phát biểu) | luật xác định | trong DA3 (đầu vào bộ đề xuất) |
| D3 | Đề xuất cặp | Chặn theo tỉnh; chấm căn cứ (§1.2) | cặp + căn cứ | máy; Haiku chỉ đề xuất ca khó | DA3 |
| D4 | Nối, tạo, gộp, tách | Thẻ luật hoặc thẻ từng cặp → nối, thành bí danh; không khớp → nút ứng viên (DA18 từ tin; Hỏi-1 từ danh mục); gộp, tách, đổi cha | bảng nối, bí danh, sự kiện | người, thẻ luật | DA3, DA7, DA11, DA18, DA19 |
| D5 | Thuộc tính | Bản ghi đã nối → phát biểu trên nút (nguồn S0x, `source_field`); phân xử dựng cột cấp dự án | cột cấp dự án | luật + thẻ | DA15, DA16 |
| D6 | Làm giàu theo thời gian | Snapshot mới → phát biểu mới có `observed_at`; lịch sử trạng thái, tiến độ; quỹ căn thành tin sơ cấp | lịch sử dự án | phân xử + nhịp quét | DA16, DA17 |
| D7 | Đo | Độ đủ hồ sơ theo bảy nhóm; mức gắn tin; phễu | trang Ops | — | DA14, DA20 |
| D8 | Phục vụ | Bí danh → bộ đọc tin (PL13); kế thừa phường (DA9); trang dự án Invest (DA13) | từ điển, phát biểu kế thừa, trang | — | PL13, DA9, DA13 |

**Người đứng ở ba chỗ:**
- thẻ nối và thẻ luật (D4);
- thẻ mâu thuẫn thuộc tính (D5);
- gộp, tách, đổi cha (DA19).

Mạnh xem mẫu thẻ luật. Mẫu soát chỉ để **thấy trôi, không mở cổng** (FRAMING §5): một căn cứ chỉ được duyệt loạt khi người
duyệt thẻ luật của nó.

### 1.1 Khuôn chung của bản ghi nguồn (D2)

Mỗi nguồn có một bộ chuyển `stg_<nguồn>` → khuôn chung. Bộ đề xuất cặp và DA16 cùng đọc khuôn này. Nguồn mới chỉ cần thêm
một bộ chuyển.

| Trường khuôn | Dùng ở |
|---|---|
| mã nguồn `S0x`, mã dự án nguồn, mã cha của nguồn | khoá bản ghi; căn cứ cha–con |
| tên thương mại, tên pháp lý → tên chuẩn hoá (bỏ dấu, viết thường, bỏ tiền tố thương hiệu) | căn cứ tên |
| địa chỉ nguyên văn (giữ cả hai cấp mới lẫn quận cũ), tỉnh, xã | chặn theo tỉnh; căn cứ xã |
| điểm do nguồn công bố (**Hỏi-2**) | căn cứ khoảng cách |
| CĐT, mã số DN | căn cứ chủ thể |
| loại hình, cao/thấp tầng | tách ca trùng tên |

Lời khai từ tin (mã dự án S06, nhóm S03, tên trên tin) **không** đi qua khuôn này mà qua DA7 và DA18. Lý do là nó mang xã và
toạ độ của tin, mà xã của tin có thể đã kế thừa từ chính dự án (DA9), tức là tự nuôi (ADR-0016 §7.3).

### 1.2 Căn cứ đề xuất cặp (D3)

**Chặn:** cùng tỉnh. Bản ghi chưa có tỉnh thì lên thẻ, không đề xuất.

| Mã | Căn cứ | Đi thẻ luật hay thẻ từng cặp |
|---|---|---|
| K1 | Cùng mã số DN của CĐT + tên chuẩn hoá trùng | thẻ luật |
| K2 | Điểm nguồn cách ≤ 300 m + tên chuẩn hoá trùng | thẻ luật |
| K3 | Cùng xã + tên chuẩn hoá trùng | thẻ luật |
| K4 | Điểm ≤ 1 km + tên trùng một phần (≥ 50% từ) | thẻ từng cặp; Haiku đề xuất kèm căn cứ có thật |
| K5 | Nguồn khai cha–con (cây S07; phân khu S08) | thẻ luật cho quan hệ; loại nút theo luật Q2 mục 39 |

Mỗi thẻ luật Mạnh xem mẫu, đúng như đã chốt. Mẫu soát 20 cặp mỗi tuần cho mỗi căn cứ chỉ để thấy trôi.

**Sửa 19/11** (ROADMAP §3 mục 56): Mạnh duyệt mỗi loại căn cứ một lần, không duyệt lại cho từng nguồn. Nguồn mới đạt ngưỡng ở lượt chạy
bóng thì được áp theo căn cứ đã duyệt. Chưa có hiệu lực vận hành: cho tới khi Mạnh chốt ngưỡng, nguồn mới vẫn đi thẻ luật như cũ.

**Không bao giờ:**
- nối khi lệch tỉnh;
- nối chỉ theo điểm;
- tự gộp hai nút theo tên (kế hoạch §4).

### 1.3 Phân xử thuộc tính (D5)

- Trường danh mục là phát biểu `source_field`, lớp **sự thật** (045). Hai nguồn danh mục nói trái nhau ở cùng một trường thì
  **lên thẻ** (luật 1; DA16 đã chốt S08 ↔ S09 lệch thì lên thẻ). ~~Không có thứ tự nguồn tự thắng.~~ **Sửa 17/11** (ROADMAP §3
  mục 54, Q-B): có **một** ngoại lệ có tên, là thang tin cậy theo thuộc tính dưới đây; ngoài thang, vẫn không nguồn nào tự thắng.
- **Thang tin cậy theo thuộc tính** (sửa 17/11). Chỉ áp ở dự án có S16 (nguồn của chủ đầu tư):

  | Thuộc tính | Nguồn thắng | Nguồn khác (S08, S09, tin S03) lệch thì |
  |---|---|---|
  | Toà có trong dự án; tên toà | S16 | giữ làm bí danh `ten`; đếm số lệch trên Ops theo cặp nguồn; không ra thẻ từng cái |
  | Mã căn; căn thuộc toà nào | S16 | như trên |
  | Toà thuộc phân khu nào | S16 | như trên |
  | Phân khu có trong dự án | S16 (danh sách khu chủ đầu tư công bố, Q-C) | như trên |
  | Giá, pháp lý, CĐT, tiến độ, mọi thuộc tính khác | không có nguồn thắng | lên thẻ, như luật 1 |

  Giữa S08, S09 và tin S03 **không** có thứ tự (Mạnh chưa xếp): ở dự án không có S16, hay khi S16 không nói gì về một toà,
  lệch vẫn lên thẻ như luật 1. Lý do: S16 có khoảng 110 nghìn căn; mỗi lệch một thẻ thì không ai
  duyệt nổi, mà về cấu trúc dự án của chính mình thì chủ đầu tư là nguồn gốc. Thang chỉ quyết **cấu trúc nào hiện trên cây**,
  không xoá phát biểu của nguồn thua (vẫn là bí danh, vẫn đếm được).
- Để thẻ không ngập:
  - so **sau chuẩn hoá** (chữ hoa/thường, làm tròn diện tích theo đơn vị, ngày theo tháng);
  - cùng một kiểu lệch thì gom thành thẻ luật theo (trường × cặp nguồn).
- Pháp lý, CĐT, giá không kế thừa xuống tin (ADR-0016 §7.1). CĐT kế thừa xuống toà (DA15).

### 1.3a Cây Dự án → Dự án con → Phân khu → Toà (sửa 17/11, ROADMAP §3 mục 54)

- **Dự án con từ hậu tố khu (Q-A).** Dự án S08 có hậu tố khu (vd «… (OCP1)», «… (OCP2)») mà không khớp nút nào → máy đúc nút
  dự án con, `parent_id` là dự án mà hậu tố trỏ tới. Đi qua **thẻ luật** (Hỏi-1; từ 19/11 duyệt theo loại căn cứ, mục 56), Mạnh xem mẫu; chưa qua thẻ luật thì
  nút chưa nối tin, chưa lên Invest. Cùng việc: hai dự án con đang thiếu cha và ba nút `building` cũ ở Grand Park (mục 39 Hỏi-2).
- **Phân khu từ danh sách khu S16 (Q-C).** Dự án có S16: máy đúc nút phân khu (`subzone`) từ danh sách khu chủ đầu tư công bố,
  qua thẻ luật. ~~Phân khu S09 trùng thì thành bí danh của nút S16.~~ **Sửa 19/11** (mục 56): phân khu trùng giữ nút đã có, tên S16 thành bí
  danh của nút đó. Máy chỉ tự nhận khi khớp trọn 1–1: mọi toà có S09 của khu về một nút, nút đó không nhận toà từ khu S16 khác, có ít nhất
  3 toà chung và ít nhất một nửa số toà của khu có S09. Ca khác chỉ cảnh báo trên thẻ luật.
- **Toà thuộc phân khu theo thang §1.3**, không theo một lần khớp tên lúc đúc. Cột `buildings.region_node_id` giữ nguyên (rào
  chỉ-thêm của 082 chỉ cho đổi `status`, `merged_into`); **nút vùng hiệu lực** tính ở view `v_toa_nut_vung` (097), mở rộng để S16
  xếp trên S09 và toà vào phân khu qua khu S16 của nó. Không nới rào, không đúc lại toà hay căn. Mục tiêu đo trên view: số toà treo
  thẳng dưới dự án mà dự án có phân khu → 0. (Đã cân nhắc nới rào 082 cho `region_node_id`, không chọn: là sửa luật an toàn của
  danh bạ vật thể, cần lời riêng của Mạnh, và view đã là nếp có sẵn.)
- Trang `/ops/registry` đọc phân khu hiệu lực (view `v_toa_nut_vung`), không đọc cột gốc.
- Hàng: xem ROADMAP §3 mục 54.
- **Sửa 02/12** (mục 71): luật đầy đủ của cây, gồm dự án cha vắt nhiều tỉnh, loại hình không là cấp, và thấp tầng mỗi nhà một
  toà, ở §3.2.

### 1.4 Không gian

- **Điểm**: lấy từ nguồn danh mục (**Hỏi-2**), không gọi dịch vụ định vị bên ngoài.
- **Đa giác và tâm từ OSM** thuộc **DA21**, đang là mục chờ theo luật 11. Điều kiện mở là đo được thẻ xếp sai vì thiếu vị trí,
  hoặc DA9 không kiểm được «nằm trọn một xã» (chỉ 500/3.321 xã có ranh giới).
- Số đo thử OSM ngày 11/11 (§5) là đầu vào cho lúc mở DA21, không mở DA21.
- Toạ độ tin trong vùng dự án chỉ dùng để xếp thẻ (kế hoạch §4 bậc 5).

## 2. Một dự án qua thời gian

- **Vòng đời nút**: `active · merged (merged_into) · split · retired` theo ADR-0016 §3. Nút ứng viên là `active` + mức ứng viên
  (DA18).
  - Phát hiện: `registry_events` và `registry_aliases` (055) chỉ nhận khoá `pty|prc|bld|stk|unt`.
  - `registry_aliases.source` chỉ nhận `S01–S09`.
  - Nút dự án và nguồn S10–S15 chưa ghi vào được → cần migration (§6).
- **Đúc nút**: `asset_nodes.slug` là UNIQUE và suy từ tên (026). Đúc hàng loạt sẽ trùng slug, nên cần luật slug có hậu tố tỉnh
  hoặc mã (§6).
- **Làm giàu**:
  - snapshot mới cho phát biểu mới;
  - nguồn bỏ một giá trị thì phát biểu cũ hết hiệu lực, lịch sử giữ;
  - quỹ căn S08/S10 là tin sơ cấp (DA17).
- **Từ tin đi lên** chỉ có bí danh (sau khi cặp được duyệt) và số đếm precompute (luật 10).
- **Từ dự án đi xuống tin**: phường (DA9), loại hình dự án; là `registry_inherit` kèm «suy ra».

## 3. Đo hằng ngày

Các thước đã có hàng, không thêm north star:
- **Độ đủ hồ sơ** (DA20): mỗi dự án × bảy nhóm, ghi `trống | một nguồn | nhiều nguồn khớp | mâu thuẫn`.
- **Mức gắn tin** (DA14): phân bố tin theo sáu mức (căn, trục, toà, phân khu, dự án, xã) theo nguồn × loại nhà.
- **Phễu danh bạ** (đề xuất thêm vào DA14 hoặc DA20):
  - bản ghi nguồn nhận;
  - chuẩn hoá được (có tỉnh, xã);
  - đã nối · chờ thẻ · ứng viên;
  - lý do rơi.
- **Tín hiệu không cần nhãn**:
  - số thẻ mâu thuẫn mở theo nhóm;
  - nút ứng viên quá 30 ngày;
  - một mã nguồn nối hai nút;
  - độ tươi từng nguồn.

North star vẫn là phân bố căn B0–B5 (FRAMING §5). Danh bạ phục vụ north star qua mức gắn tin.

### 3.1 Bất biến (test trong CI)

- 0 nút bị xoá.
- 0 nối lệch tỉnh; 0 gộp tự động theo tên.
- 0 thuộc tính dự án không có nguồn.
- Nạp lại cùng snapshot không nhân phát biểu, không đổi nút.
- 0 tên nguồn thật ở cloud.
- Gỡ một cặp nối thì rút dây chuyền thuộc tính và kế thừa đi theo.

### 3.2 Luật cấu trúc (Mạnh chốt 02/12, ROADMAP §3 mục 71)

Đây là **nơi ghi duy nhất** của luật cấu trúc danh bạ. `CONTEXT.md`, ADR-0013, ADR-0016 và ROADMAP trỏ về đây, không chép lại.
Căn cứ đầy đủ, số đo và phần tra RESO DD 2.1: `docs/research/audit-cap-du-an-phan-khu-0212.md` §5, §6.

Phạm vi: vật thể **trong dự án**. Thứ bậc: Dự án cha (khi có) → Dự án → Phân khu → Cụm (khi có) → Toà → Trục → Căn. Ở thấp
tầng: Dự án → Phân khu → Toà (mỗi nhà một toà), không có trục và căn.

**Sửa 23/12 (ROADMAP §3 mục 81), bậc cụm đã thay bởi mục 81:** thứ bậc khi trả ra ngoài (API, trang dự án, nhóm so giá) là Dự
án → Phân khu → Toà → Trục → Căn. Cụm (S1, S2, R1) chỉ là phần đầu tên toà, giữ làm nút bên trong để đọc bài chỉ nêu «S1». Nhóm
có tên riêng như Park Hill Premium là phân khu. Tên gom nhiều dự án («Ocean Park») là khu lớn, nằm ngoài cây, chỉ để tìm và lọc.
Mã chưa đổi theo; bốn luật và các hàng việc ở mục 81.

| # | Luật | Căn cứ | Kiểm đỏ khi | Mốc 02/12 |
|---|---|---|---|---|
| L1 | Cây Vùng chỉ có hai loại nút: `project` (dự án, dự án con) và `subzone` (phân khu, cụm). Không nút `building` trong `asset_nodes` | mục 39 Hỏi-2; ADR-0016 §3 | còn nút loại `building` | 3 nút; 340 tin vùng trỏ vào |
| L2 | Phần có quyết định đầu tư riêng, hoặc do chủ đầu tư khác đứng tên mở bán, là dự án con có cha; cùng chủ đầu tư là phân khu; chỉ là đợt mở bán hay loại hàng thì là tên gọi khác. So chủ đầu tư theo bên đứng tên mở bán, không theo mã số doanh nghiệp. *(Câu cũ «Phần khác chủ đầu tư hay mở bán riêng là dự án con có cha» đã thay bởi mục 81, 23/12.)* Nguồn đặt tên kiểu hậu tố khu, «A (B)», «Khu đô thị A» không thành gốc mới khi đã có gốc tên chứa nó: ra thẻ «dự án con hay bí danh». Dự án cha được vắt nhiều tỉnh; tỉnh, xã và UPI chỉ suy từ dự án con trở xuống. Tin và nhóm so giá theo dự án con; tin chỉ nêu tên dự án cha thật (Ocean Park 1 của Masteri Waterfront) thì gắn dự án cha, còn chỉ nêu tên khu lớn («Ocean Park») thì để trống dự án khi không có căn cứ khác *(câu cũ «tin chỉ nêu tên dự án cha thì gắn dự án cha» đã thay bởi mục 81 với tên khu lớn)* | mục 39 Hỏi-2, mục 40, mục 54 Q-A; mục 71 câu 4; mục 81 | gốc mới có tên chứa tên một gốc khác mà không có cha, không có thẻ | 0/660 dự án có cha; ít nhất 12 cặp tên lồng |
| L3 | Loại hình không phải một cấp của cây. Phần cao tầng, thấp tầng, shophouse của một dự án không thành dự án hay phân khu riêng chỉ vì loại hình; nguồn tách như vậy thì nối về dự án chung, tên nguồn là bí danh. Loại hình là thuộc tính của toà, căn | mục 71 câu 1; DD 2.1: loại hình là field | gốc hay phân khu mới mang hậu tố loại hình (`_CT`, «THẤP TẦNG», «CT2») | 4 gốc rõ, 3 gốc cần xét |
| L4 | Toà là **một công trình**. Cao tầng: một toà chung cư; căn thương mại chân đế là căn của toà. Thấp tầng: khu chủ đầu tư công bố là phân khu; mỗi nhà nguyên căn (liền kề, biệt thự, shophouse thấp tầng) là một toà, UPI không SubId, không trục; dãy, lô là thuộc tính của nhà. Bộ nạp tách cao tầng, thấp tầng theo trường của chính nguồn, và không đúc toà cho dòng thấp tầng tới khi DA12 áp | ADR-0016 §2, §4; mục 71 câu 2; DD 2.1: SubId chỉ cho phần con của một bất động sản | toà chứa căn mà dòng nguồn khai thấp tầng | 25 toà, 15.187 căn; 64 toà cỡ dãy của S09, 0 căn |
| L5 | Phân khu trùng tên trong cùng dự án: giữ nút cũ, tên mới là bí danh. Có tập toà chung thì máy tự nhận (khớp trọn 1–1, từ 3 toà); không có thì thẻ từng cặp, không tự gộp theo tên | mục 56 QĐ1; §3.1 | hai phân khu sống, cùng tên chuẩn hoá, cùng dự án, không có thẻ | 5 ca |
| L6 | Dự án đã có phân khu thì mọi toà nằm dưới một phân khu, đo trên view hiệu lực `v_toa_nut_vung` | §1.3a | toà qua view treo thẳng dưới dự án có phân khu | 17 toà, 14 có căn |
| L7 | Phát biểu của tin trỏ đúng loại nút: `project_node_id` tới `project`, `subzone_node_id` tới `subzone`; không trỏ nút nghỉ; phân khu của bài thuộc dự án của tin | ADR-0016 §5; mục 56 | phát biểu trỏ sai loại, trỏ nút nghỉ, hay phân khu khác dự án | 364 tin trỏ phân khu loại `building`; 0 trỏ nút nghỉ; 7 tin lệch dự án |
| L8 | Nút ứng viên (`mot_loi_khai`, chưa qua thẻ luật) không nhận tin, không lên Invest | mục 44 Hỏi-1, mục 63 | tin định vị vào nút chưa qua thẻ luật | 0 tin (170 nút) |
| L9 | Mọi số đếm cấu trúc đọc một định nghĩa: toà theo phân khu hiệu lực, bỏ nút nghỉ (`meta.nghi`), mức gắn cộng dồn, tách theo loại hình | §1.3a; mục 69 câu 3 | luật đọc, không có kiểm dữ liệu | — |
| L10 | Mỗi nguồn danh mục khai ánh xạ cấp theo từng loại hình: nguồn gọi «dự án», «khu», «toà», «dãy», «căn» là cấp nào của ta. Khai ở `sources.<S0x>` của `pipeline/mappings.yaml`; bộ nạp đọc bản khai, không dịch thẳng tên cấp của nguồn | mục 44 Hỏi-5, mục 56 QĐ2 | nguồn có dòng mà chưa khai cấp cho loại hình đó | chưa nguồn nào khai |
| L11 | Ra RESO, cây gập về hai tên của DD 2.1: `SubdivisionName` là dự án gần toà nhất (dự án con nếu có); `ComplexName`, `ComplexId` là phân khu gần toà nhất, không bao giờ là cụm. Khu lớn không có ô, không mượn trường khác. Dự án cha là extension, khai đủ sáu điều kiện ADR-0011 khi có chỗ xuất *(câu cũ «phân khu hay cụm gần toà nhất. Dự án cha và phân khu đứng trên cụm là extension» đã thay bởi mục 81, 23/12)* | mục 71 câu 3; mục 81; ADR-0013 §2 | luật xuất | — |
| L12 | Nhà, đất, phòng, mặt bằng **ngoài dự án** nằm ngoài bảng này: vẫn theo ADR-0016 (một vật thể tạm mỗi tin, gộp theo bằng chứng), chờ Đợt 2. Khi Đợt 2 mở, L4 áp nguyên: mỗi nhà một toà | mục 22 | — | 114.497 tin ngoài cây |

Giữ luật bằng cơ chế đã có:

- **Kiểm hằng đêm:** L1–L8 thành dòng `dq_check_results`, hiện trên Ops. Kiểm chỉ báo, không tự sửa (luật 7). Cột «Mốc 02/12»
  là số của ngày đầu.
- **Chặn ở bộ nạp:** bộ đúc toà của S16, S09, S10 bỏ qua dòng thấp tầng và đếm số bỏ. Bộ nối dự án ra thẻ thay vì đúc gốc mới
  khi gặp ca của L2, L3.
- **Bẫy từ vựng:** «thấp tầng» của ta không phải `PropertySubcategory` `LowRise` của DD (toà nhiều căn cao 1–3 tầng). DD tách
  thấp tầng bằng `CommonInterest` (`Condominium` so với `PlannedDevelopment`), `PropertySubType` và `CommonWalls`.
- **Chưa chốt, không được coi là luật:** field cho dãy, lô (`TaxBlock`, `TaxLot` hay extension) và việc tách 25 toà hiện có
  thuộc Cổng Phạm vi và Cổng Bằng chứng của DA12; tách `house` thành `Townhouse`, `SingleFamilyResidence` vẫn chờ Q7 (từ 23/12
  tiêu chí tách đã có, là cách xây; việc thêm trường là hàng riêng). Từ mục 81 còn ba câu chưa chốt chạm bảng này: shophouse xây kiểu
  biệt thự, nhà thấp tầng trao đổi với Inventory, hai nhóm lồng nhau đều có tên riêng.

## 4. Định vị tin nhờ danh bạ

| Bậc gắn tin (kế hoạch §4) | Danh bạ cấp gì |
|---|---|
| 1. Mã có cấu trúc | Cặp mã S06 ↔ dự án đã duyệt (DA7) thành bí danh `ma_nguon` |
| 2. Chữ bài nêu tên | Bí danh mọi nguồn đã nối (tên thương mại, pháp lý, cách viết trên tin), phạm vi tỉnh → PL13 |
| 3. Quy ước nhóm S03 | Chỉ khi nhóm đạt ≥ 95% GC0 (GCQ2) |
| 4. Model | Danh sách dự án trong tỉnh làm ngữ cảnh; chỉ đề xuất |
| 5. Toạ độ | Xếp thẻ (DA21 khi mở) |
| Kế thừa | Phường suy ra (DA9) |

Thêm nguồn danh mục thì **bậc 2 mạnh lên**: mỗi nguồn đã nối thêm bí danh. Đây là đường danh bạ đa nguồn giúp tin định vị
nhiều nhất.

## 5. Đo thử OSM 11/11 (Mạnh «Đo thử OSM»)

- Mẫu: 50 dự án S08 chọn theo băm, đo đủ 50/50.
- Mốc so: điểm ghim trong bản đồ nhúng của S08.
- Tìm điểm từ OSM:
  - theo tên dự án, trúng trong 1 km: 7/50;
  - theo «tên + tỉnh»: 8/50;
  - gộp hai cách: 8/50, cả 8 kết quả đều là vùng (way/relation);
  - theo địa chỉ thì chỉ ra tâm phường: 7/50 trong 1 km, 10/50 trong 3 km;
  - 33/50 dự án không cách nào ra kết quả trong 3 km.
- Khi đã có điểm: 41/50 dự án có vùng mang tên trong 500 m, nhưng chỉ 14/50 (khoảng 28%) có vùng mang tên khớp dự án.
- Kết luận: OSM không thay được điểm do nguồn công bố, khớp với Hỏi-2. Lấy vùng từ OSM chỉ phủ khoảng 28%, nên DA21 giữ ở mục
  chờ như đã chốt.

## 6. Đối chiếu với mã — giữ · sửa · thiếu

| Thứ | Hiện trạng | Việc |
|---|---|---|
| `asset_nodes` | slug UNIQUE suy từ tên (026); có `aliases`, `area_ids`, `meta` | sửa: luật slug khi đúc hàng loạt; trạng thái theo ADR-0016 §3 |
| `s08_project_links` | Bảng nối riêng S08 (074) | DA3 đã chốt: bảng nối mới `noi/chua_noi/tu_choi` + lý do + người duyệt, view thay 074 |
| `field_assertions` | Trigger 082 dành dạng khoá `<S0x>:` cho `Property`; chưa có `Subdivision`/`Complex` | DA15 mở resource, khoá nút |
| `registry_aliases`, `registry_events` | 055: chỉ khoá vật thể/người; `source` chỉ `S01–S09` | thiếu: migration mở cho nút dự án và S10–S15 (cùng DA3 hoặc DA15) |
| `source_registry` | S07, S10–S15 có; **S09 chưa có** | đăng ký S09 (lời Mạnh) |
| PX1, bảng ĐVHC | 084 | dùng ở D2 |
| Bộ chuyển khuôn chung | chưa có | thiếu (trong DA3) |

## 7. Điều mới — chỉ ở đây, đều là câu hỏi (Mạnh duyệt cả năm «Theo khuyến nghị», 11/11)

| # | Câu | Khuyến nghị | Đụng gì |
|---|---|---|---|
| Hỏi-1 | Bản ghi danh mục không khớp nút nào: máy **đúc nút ứng viên** hàng loạt. Nút chỉ được nối tin và lên Invest sau khi qua **thẻ luật theo nguồn** («mọi dự án S07 có xã, không khớp nút nào → nhận làm dự án», Mạnh xem mẫu) hoặc người duyệt. **Sửa 19/11** (mục 56): thẻ luật duyệt theo loại căn cứ một lần, không theo từng nguồn. | Có. 5.843 thẻ từng cái không duyệt nổi; thẻ luật giữ người trong vòng | Thêm vào DA18 (nay chỉ người tạo nút từ tin). **Siết** điều kiện Invest mục 39: «có nguồn danh mục» đổi thành «có nguồn danh mục đã qua thẻ luật» |
| Hỏi-2 | Điểm do nguồn danh mục công bố (S07 trong trang, S08 trong bản đồ nhúng) dùng làm điểm dự án, ghi nguồn S0x? | Có. Không gọi dịch vụ định vị; rủi ro điều khoản Mạnh chốt | DA16 đã có toạ độ toà S09; mở thêm điểm dự án |
| Hỏi-3 | Thêm **mức hồ sơ dự án** (thang tổng, cạnh độ đủ DA20): Có tên → Có nguồn → Có xã → Đối chiếu (≥ 2 nguồn khớp) → Có pháp lý (nguồn nhà nước) → Đang bán. Mã M0–M5, khác nhãn B0–B5. | Có, như thước phụ ở Ops; không thành north star | Thêm vào DA20; CONTEXT thêm thuật ngữ |
| Hỏi-4 | Thu S07 (DAZ3) **trước** DA3, ưu tiên Hà Nội + HCM thay cho «dự án có tin mà chưa nối» (cần DA3)? | Có. Thu chậm (≥ 10 s/trang, ~16 giờ); xong thì DA3 có dữ liệu ngay | Đổi `dung_tren` của DAZ3 |
| Hỏi-5 | Khuôn chung bản ghi nguồn (§1.1) làm **trong DA3**, không mở hàng riêng? | Có. Đó là đầu vào của bộ đề xuất cặp | Lời DA3 thêm một vế |

**Đã sửa so với bản 1:**
- bỏ việc mở cổng tự nối bằng mẫu soát;
- bỏ việc máy tự đúc nút từ tin;
- bỏ việc đặt phát biểu trên khoá bản ghi nguồn, vì đụng khoá `Property`;
- bỏ thứ tự nguồn tự thắng;
- bỏ north star mới;
- bỏ OSM khỏi phần làm ngay (thuộc DA21);
- bỏ căn cứ «mã nhà nước» (DA24b đã bỏ);
- bỏ căn cứ vòng tròn;
- đổi nhãn bậc để khỏi trùng B0–B5;
- sửa mã hàng: S07 là DAZ3; S10–S15 chưa có hàng.
