# Review findings: ghi-thuoc-tinh-s16-con-thieu (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Luật shophouse đặt trong hàm lõi dùng chung nên lệnh bù DA77 coi ô này là S16 trống và có thể ghi `commercial` từ S10**
  Người dùng thấy gì: Về sau, khi có thêm dữ liệu từ nguồn khác, một số căn shophouse thấp tầng đang cố ý để trống loại nhà có thể tự hiện là «Mặt bằng», trái với quyết định để trống.
  Căn cứ: Hôm nay chưa căn nào bị ảnh hưởng và không mất dữ liệu, nhưng người dùng có thể thấy loại nhà sai mà không tự gỡ được, nên đáng làm thành một việc riêng trước lần thu dữ liệu kế.
  file: `pipeline/lib/thuoc-tinh-can-s16.mjs`
  severity: medium
  Đề xuất: new-contract

- **`mappings.yaml` và quy ước thuộc tính căn chưa ghi ngoại lệ shophouse thấp tầng**
  Người dùng thấy gì: Sổ mô tả cách quy đổi loại nhà chưa nói shophouse thấp tầng được để trống, nên người làm việc sau đọc sổ có thể hiểu sai.
  Căn cứ: Đây là thiếu sót tài liệu, không đổi gì trên màn hay trong dữ liệu, bổ sung sau rất rẻ.
  file: `pipeline/mappings.yaml`
  severity: low
  Đề xuất: known-limits

- **Bỏ shophouse thấp tầng ngay trong phatBieuTuDong làm lệnh DA77 coi ô loại hình S16 là trống và có thể bù bằng số S10**
  Người dùng thấy gì: Khi có lần thu mới, căn shophouse thấp tầng có thể được điền «Mặt bằng» từ nguồn khác thay vì giữ «Chưa chốt loại hình», và số loại nhà bù của vài căn khác cũng có thể đổi.
  Căn cứ: Lỗi đang tiềm ẩn, chưa đổi số nào hôm nay, nhưng khi lộ ra thì người xem thấy loại nhà sai và không tự sửa được, nên đáng theo dõi bằng một việc riêng.
  file: `pipeline/lib/thuoc-tinh-can-s16.mjs`
  severity: medium
  Đề xuất: new-contract

- **Hình dạng 4 (assertion âm-tính-một-mình): E10 hứa «không nêu tên nguồn thật hay tên lần thu» nhưng chỉ dò khuôn tên lần thu, không có đối chứng dương**
  Người dùng thấy gì: Phép kiểm tự động không phát hiện được nếu tờ hướng dẫn áp, vốn nằm ở kho công khai, lỡ nêu tên nguồn dữ liệu thật.
  Căn cứ: Finding không chỉ ra tờ hiện tại đang lộ tên nào, đây là lỗ hổng của phép kiểm; nhưng lộ tên nguồn là chuyện nhạy cảm nên cần ghi nhận để người soát mắt khi sửa tờ này.
  file: `_acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/tai-lieu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert «chuỗi có mặt» trong khi lời hứa là quan hệ dự án ↔ số căn): E10 chỉ tìm tên dự án trong mục kiểm sau**
  Người dùng thấy gì: Nếu số căn theo từng dự án trong tờ hướng dẫn áp bị sai hay bị mất, phép kiểm tự động vẫn báo đạt, trong khi người áp dùng chính các số đó để quyết định dừng hay lùi.
  Căn cứ: Không chỉ ra số nào hiện đang sai và người áp vẫn đối chiếu được bằng mắt, nên ghi là hạn chế đã biết là đủ.
  file: `_acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/tai-lieu.mjs`
  severity: medium
  Đề xuất: known-limits

## Chi tiết từng lỗi (vị trí, mô tả, nguồn phát hiện)

### Mục 1: pipeline/lib/thuoc-tinh-can-s16.mjs:95 (medium, source: conventions)

`phatBieuTuDong` không chỉ phục vụ lệnh của DA81. `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs` (DA77) cũng gọi nó để biết ô nào S16 đã có số: `s16.set(... gt)`, rồi `for (const f of Object.keys(s.gt)) daCo.add(...)`. Từ diff này, shophouse LOW_RISE không còn trả `property_type`, nên hai chỗ chặn của DA77 (`s?.gt[field] !== undefined` và `da_co`) cùng mở cho các căn chưa có phát biểu loại hình (519 căn ở lần thu này).

Bảng `LOAI_S10` vẫn xếp «Shophouse» và «TMDV» là `commercial`. Vì vậy, khi nhóm so (S10, dự án, thấp tầng, property_type) đạt ngưỡng 30 căn và 90%, `--ghi` của DA77 sẽ ghi `commercial` cho đúng các ô DA81 cố ý để trống. Tôi chạy hai lib thật với dữ liệu giả gồm 40 căn ROW_HOUSE khớp «Liền kề» và 1 căn SHOP_HOUSE có nhãn S10 «Shophouse». Kết quả `doiChieu` trả ô của căn shophouse là `property_type`, `dat`, `commercial`. Trước diff, ô này bị chặn vì S16 đã có giá trị.

Hệ quả:
- Trái ROADMAP §3 mục 81 (shophouse thấp tầng là nhà phố, để trống tới sau DA12).
- Trái quy ước DA77 §4 (nguồn khác chỉ bù ô chưa bên nào có số), vì ở đây S16 có khai.
- Màn Ops sẽ hiện «Mặt bằng» thay cho «Chưa chốt loại hình».
- Mẫu so của nhóm cũng mất các căn shophouse, nên nhóm có thể tụt dưới 30 căn và rút số bù cũ.

`bang-phu-ca.md` §5 ghi DA77 «không đổi: đã coi các ô này là S16 có số». Câu này sai với nhóm shophouse. Lỗi còn tiềm ẩn: `may-thu.log` trên bản chép ngày 24/12 cho DA77 thêm 0, rút 0, nên dữ liệu hôm nay chưa kích hoạt. Không test nào trong diff cấy ca này. Hướng xử lý: để DA77 đọc cả `bo` có `ly_do` là `shophouse` như ô S16 đã khai, hoặc áp luật giữ ở lệnh DA81 thay vì trong hàm chung.

### Mục 2: pipeline/mappings.yaml:492 (low, source: conventions)

ADR-0011 và luật bất biến 3 coi `pipeline/mappings.yaml` là nơi khai ánh xạ từ trường nguồn sang cột đích. Mục `sources.S16.fields.property_type` vẫn ghi `SHOP_HOUSE, ROW_SHOP_HOUSE, *_SHOP, COMMERCIAL_SERVICE → commercial; UNDEF bỏ`, không phân biệt cao hay thấp tầng. Mã trong diff đã đổi hành vi: năm mã `SHOPHOUSE_S16` ở LOW_RISE không phát biểu gì, còn nhà riêng thì bị giữ khi ghi vào làm toà rời bản chiếu.

Cũng dòng ấy ghi `*_VILLA → house`, nên khớp cả `SHOP_VILLA`, trong khi mã giữ trống mã này ở thấp tầng và coi là mã lạ ở cao tầng. Các dòng bên cạnh trong cùng khối (`area_building`, `direction`, `balcony_direction`) đều ghi rõ khác biệt cao và thấp tầng, nên thiếu ở đây là lệch khuôn. Hợp đồng loại việc đổi bảng quy đổi khỏi phạm vi, nhưng luật bỏ ô mới thì đã chạy mà sổ ánh xạ không nói. Người làm DA12 hay nguồn khác đọc sổ sẽ hiểu sai.

### Mục 3: pipeline/lib/thuoc-tinh-can-s16.mjs:86 (medium, source: bugs)

`phatBieuTuDong` không chỉ phục vụ lệnh DA81. `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs` (DA77) cũng gọi hàm này trong `tinh()`, chỉ lấy `.phat` để biết S16 đã có số ở ô nào (`gt`, rồi `daCo`), và bỏ qua `.bo`. Sau thay đổi, căn LOW_RISE mang mã shophouse không còn `property_type` trong `gt`. Hai hệ quả:

1. Ô loại hình mà DA81 cố ý để trống trở thành «ô S16 trống». Nếu nhóm S10 × dự án × thấp tầng × `property_type` đạt ngưỡng (từ 90%, từ 30 mẫu), DA77 `--ghi` sẽ chèn giá trị S10 với luật `ttc-s10`. Nhãn «Shophouse» của S10 quy ra `commercial`, đúng giá trị DA81 hoãn theo ROADMAP §3 mục 81. Khi đó `loai_hinh` khác NULL nên lưới hiện loại hình S10 thay cho «Chưa chốt loại hình».
2. Các cặp shophouse rơi khỏi mẫu so nên n/k của nhóm đổi. Phán đạt hay không đạt có thể lật, kéo theo thêm hoặc rút số bù của căn khác.

Đã chạy hai bản lib qua `doiChieu` thật, không dùng DB, với 60 căn thấp tầng (40 ROW_HOUSE, 20 SHOP_HOUSE) và nhãn S10 tương ứng. Bản cũ: mẫu 60, bù 0 ô loại hình. Bản mới: mẫu 40, bù 20 ô, giá trị `commercial`.

Giới hạn: trên bản chép DB máy thu ngày 24/12, `may-thu.log` ghi đối chiếu DA77 thêm 0, rút 0, nên hôm nay chưa ô nào bị bù. Lỗi lộ ra khi có lần thu S10 mới hoặc khi một nhóm vượt ngưỡng. Không test nào trong diff cấy ca shophouse thấp tầng cho DA77. Câu ở `bang-phu-ca.md` §5 («DA77 đọc bảng nạp nên đã coi các ô này là S16 có số») không còn đúng với shophouse.

Hướng sửa: để DA77 coi ô có `bo.ly_do === "shophouse"` là S16 đã có số, hoặc chuyển luật để trống shophouse ra khỏi hàm dùng chung, sang `tinh()` của lệnh S16.

### Mục 4: _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/tai-lieu.mjs:13 (medium, source: measurement)

`expected` của E10 trong evals.yaml ghi ap.md «không nêu tên nguồn thật hay tên lần thu». Phép đo duy nhất cho vế này là dòng 13–14: `ap.match(/\b[a-z0-9-]+__[a-z0-9_-]+__[0-9T:.-]+/g) ?? []`, đỏ khi `lo.length` khác 0. (a) Vế «tên nguồn thật» không có assert nào: tên nguồn viết chữ thường không khớp khuôn `x__y__giờ`. Đã chạy `loiAp(ap + "\nNguonThatQ nguonthatq.vn\n")` trong bộ nhớ, trả về `[]` (xanh). (b) Vế «tên lần thu» là khẳng định vắng mặt đứng một mình: chiều đỏ của probe (dòng 20–21) chỉ xoá mục «Cách lùi», không cấy tên lần thu nào để chứng minh regex bắt được. Chạy tay thì regex hiện bắt được `vn__s16-x__2026-11-27T000000`, nhưng probe không tự chứng minh, nên regex hỏng về sau vẫn xanh. ap.md nằm ở kho công khai nên vế bị bỏ sót là vế tầng A.

### Mục 5: _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/tai-lieu.mjs:12 (medium, source: measurement)

E10 hứa «mục kiểm sau có số căn từng dự án, v_toa_l4 và số căn ở bản chiếu». Dòng 12 chỉ làm `muc("Lệnh kiểm sau").includes(chu)` với `v_toa_l4`, `registry_units` và bốn tên dự án; không assert nào đòi con số đi kèm từng tên. Đã chạy `loiAp` trên hai bản sửa trong bộ nhớ, cả hai trả `[]` (xanh): (1) thay dòng «Căn có số của S16: Ocean Park 3 từ 2.797 lên 4.599…» bằng danh sách bốn tên không số; (2) đổi thành «từ 1 lên 2» và «7 căn, 9 dòng». may-thu.mjs cũng không đối chiếu số trong ap.md: nó chỉ rút câu lùi từ tệp này (dòng 161), còn số căn theo dự án thì chỉ in ra (dòng 118). Vì vậy tờ áp có số sai hay mất số vẫn qua, dù mục 5 lấy chính các số ấy làm ngưỡng dừng và lùi trên DB máy thu.

⚠ Cụm ngoài vùng phủ: 3/5 lỗi rơi vào file không bộ đo nào phủ (pipeline/mappings.yaml, _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/tai-lieu.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
