# PB42 gán dự án cho toà treo sâu — thiết kế

Hồ sơ: `_acceptance/du-an-cho-toa-treo-sau/`. Hạng T2. Đứng trên PB41 đường tìm dự án cho Inventory (nhánh
`claude/pb41-tim-du-an-7b900a`, lúc viết CHƯA vào main): mã sửa ở đây là mã của PB41, nên S2 chỉ bắt đầu khi PB41 đã gộp.

## 1. Vấn đề

data-api có hai đường nói «toà này thuộc dự án nào»:

- `/v1/properties` (`data-api/src/routes/properties.ts`): `phanTuToa` gán `projectId`, `subdivisionName`, `complexName`;
  `toaCuaDuAn` lọc toà theo `?project=`.
- Sổ dự án của PB41 (`pipeline/lam-tuoi-so-du-an.mjs`, `docDauVao`): đếm `building_count`, `unit_count`, ra
  `buildingCount`, `unitCount` của `/v1/projects`. Phép đối chiếu độc lập: `pipeline/scripts/dem-so-du-an.mjs`.

Cả hai chỉ nhận toà có nút vùng hiệu lực (`registry_buildings.region_node_id`, tính từ view `v_toa_nut_vung`) là nút
`project`, hoặc nút `subzone` có cha trực tiếp là `project`. PB41 cố ý giữ luật này của DN4 để hai đường nói cùng một số
(`_acceptance/data-api-du-an-cho-inventory/ap.md`, «Vì sao 865 toà, không phải 913»).

## 2. Cây dữ liệu đúng hay sai — đối chiếu bảng luật L1–L12

Đo chỉ đọc trên DB máy thu 22/12 (một giao dịch `READ ONLY`, dưới 2 giây). Đường leo từ nút vùng hiệu lực của mỗi toà
trong `registry_buildings` tới nút `project` đầu tiên:

| Hình dạng đường leo | Toà | Căn đang dùng | Theo luật L1–L12 | Luật hiện có |
|---|---:|---:|---|---|
| `project` | 645 | 214.086 | đúng | nhận |
| `subzone > project` | 220 | 73.121 | đúng | nhận |
| `subzone > subzone > project` (cụm dưới phân khu) | 31 | 18.674 | **đúng**: cụm là nút bên trong kho; trả ra ngoài thì toà thuộc phân khu chứa cụm (mục 81) | **bỏ** |
| `building > project` (nút loại toà dưới dự án) | 17 | 4.509 | **sai**: L1 «Không nút `building` trong `asset_nodes`» | **bỏ** |
| Tổng | 913 | 310.390 | | 865 · 287.207 |

Không có toà nào mà đường leo không tới nút `project`. Không nút nào trên các đường leo mang `meta.nghi`. 0 dự án có cha.

- **31 toà ở cụm** thuộc dự án mã 1: ba cụm mã 40, 41, 42 dưới hai phân khu mã 31, 34. Cây đúng, nên luật phải leo tới dự án.
- **17 toà ở nút `building`** thuộc dự án mã 16: 10 toà ở nút 21, 7 toà ở nút 23 (nút thứ ba, mã 22, không giữ toà nào).
  Đây chính là «ba nút Grand Park» của hàng DA8 ba nút Grand Park (`docs/plan/lo-trinh.json`, khoá `bat_khi` mở đầu bằng
  «0 nút node_type = building»). Hàng ấy chưa giao. Sửa dữ liệu (đổi loại nút cần bằng chứng chủ đầu tư) là việc của DA8;
  PB42 không ghi dữ liệu.

## 3. Luật: dự án gần toà nhất

L11 (`docs/architecture/mo-hinh-danh-ba-du-an.md` §3.2): «`SubdivisionName` là dự án gần toà nhất (dự án con nếu có);
`ComplexName` là phân khu, không bao giờ là cụm». Câu sau là bản sửa 23/12 (ROADMAP §3 mục 81, PR 846; gói
`docs/research/bon-luat-chung-2312/README.md` §1), thay câu «phân khu hay cụm gần toà nhất». PB42 lấy đúng câu ấy làm luật:

1. Bắt đầu ở nút vùng hiệu lực của toà (`registry_buildings.region_node_id`, không đổi view hay cột).
2. Leo theo `parent_id`. Nút `project` đầu tiên gặp (kể cả chính nút xuất phát) là dự án của toà → `projectId`,
   `subdivisionName`.
3. Nút `subzone` ngay dưới nút dự án ấy (nút cuối cùng gặp trước dự án) là phân khu của toà → `complexName`. Các nút `subzone` sâu
   hơn là cụm, không trả ra. Đường leo không có `subzone` ngay dưới dự án, hay không tới dự án nào → `null`: không có dự án thì không
   phân biệt được phân khu với cụm (0 toà hôm nay).
4. Nút loại khác (`building` đời cũ) không là dự án, không là phân khu: leo qua.
5. Hết đường mà chưa gặp `project`, gặp lại nút đã qua (vòng), hay quá 10 bước → toà không có dự án (`projectId` `null`),
   không lỗi.
6. Trạng thái nghỉ của dự án tìm được: giữ nguyên hành vi PB41 ở từng đường (sổ chỉ tính dự án sống; `/v1/properties`
   không lọc). Hôm nay 0 ca.

Hệ quả ngược của luật (lọc `?project=X`): toà có dự án gần nhất là X — leo xuống từ X qua mọi nút không phải `project`,
dừng ở nút `project` con (toà của dự án con thuộc dự án con, không thuộc X). Đây là khuyến nghị của Hỏi-2: một toà một dự án, nên
tổng toà qua mọi dự án bằng tổng toà danh bạ. Lối khác (dự án cha gồm cả toà dự án con) làm tổng vượt số toà danh bạ; hôm nay 0 dự
án có cha nên hai lối cho cùng số, khác biệt chỉ hiện khi DA8 đưa dự án cha vào.

### 3.1 Hai chỗ viết, một luật

data-api ra kho công khai riêng và chạy trên Vercel, không nạp mã `pipeline/` lúc chạy. Vì thế luật nằm ở hai chỗ:

- data-api: một câu SQL đệ quy dùng chung cho `phanTuToa` và `toaCuaDuAn`, đặt trong một tệp `data-api/src/lib/`.
- pipeline: hàm thuần `duAnCuaNut(id, theoMa)` export từ `lam-tuoi-so-du-an.mjs`. `docDauVao` đọc từng toà thô
  (`building_key`, `region_node_id`, số căn, tỉnh); phần gộp theo dự án chuyển vào mã thuần, để test được không cần DB.

Hai chỗ được giữ khớp bằng một test đối chiếu: cùng một bộ nút và toà thử, mỗi toà phải ra cùng dự án ở `/v1/properties` và
ở sổ; tổng `building_count` của sổ bằng số toà có `projectId`. Bản sao «luật hai cấp» ở một bên phải làm test này đỏ.
Phép đối chiếu `dem-so-du-an.mjs` viết lại phép leo bằng SQL riêng của nó (không gọi `duAnCuaNut`), và thêm một dòng:
tổng toà của sổ bằng số toà của danh bạ.

Không chọn: thêm cột `project_node_id` vào view `registry_buildings`. Cách ấy cho một chỗ viết duy nhất, nhưng bảng chiếu
trên cloud phải thêm cột, tức DDL trên cloud, việc cần lời riêng của Mạnh (AGENTS.md mục «Vẫn cần lời riêng của Mạnh»).

## 4. Điều đổi với đối tác

- `/v1/properties`: 31 toà ở cụm có `projectId` = 1, `subdivisionName` = tên dự án 1, `complexName` đổi từ tên
  cụm sang tên phân khu chứa cụm (hai phân khu, nút 31 và 34). 17 toà ở nút `building` có `projectId` = 16 (theo khuyến nghị của Hỏi-1), `complexName` `null` như hiện nay.
  `?project=1` và `?project=16` trả thêm đúng những toà ấy.
- `/v1/projects`: hai dự án 1 và 16 tăng `buildingCount` (+31, +17), `unitCount` (+18.674, +4.509), và đổi giờ ở lượt làm
  tươi đầu sau khi gộp. Các dự án khác không đổi dòng nào.
- Sau DA8: nếu nút 21, 23 thành dự án con, cùng luật tự đưa 17 toà sang dự án con, không cần sửa mã (L11 «dự án con nếu có»).
- Nhật ký phiên bản data-api thêm mục 0.3.1. Mô tả trường `subdivisionName`, `complexName` đổi thành «dự án gần toà nhất»,
  «phân khu của dự án ấy, không phải cụm».

## 4a. Thứ tự đưa ra (Hỏi-3)

Sổ dự án tự lên cloud: tác vụ `cloud-sync` chạy từ main gọi `lam-tuoi-so-du-an.mjs --neu-cu 21600` rồi `sync-cloud`
(`scripts/cloud-sync.sh`). `/v1/properties` chỉ đổi khi data-api được triển khai, việc cần lời riêng của Mạnh. Gộp PB42 mà data-api
đang chạy bản cũ thì có một khoảng `/v1/projects` nói 913 toà còn `?project=` nói 865. Khuyến nghị: gộp PB42 trước lần triển khai
data-api kế tiếp; nếu data-api đã chạy thật cho đối tác lúc gộp thì triển khai lại ngay sau gộp, khoảng lệch tối đa một nhịp 6 giờ.
Lối khác: tắt bước làm tươi sổ bằng biến môi trường tới khi triển khai, rồi bật lại và chạy tay bước làm tươi ngay lúc triển khai
(không thì lệch theo chiều ngược tối đa một nhịp: `?project=` đã 913 mà sổ còn 865).

## 5. Không làm

- Sửa loại nút 21, 22, 23: hàng DA8 ba nút Grand Park.
- Dự án cha cộng dồn toà của dự án con (`?project=<cha>` trả cả toà dự án con): 0 dự án có cha hôm nay; xét lại khi DA8 đưa
  dự án cha Ocean Park vào.
- Nút nghỉ trên đường leo: giữ hành vi PB41, 0 ca.
- View `v_toa_nut_vung`, `registry_buildings`, trang `/ops/registry`, migration, DDL cloud, triển khai data-api.

## 6. Chạy ở đâu

Hai phép đo trên dữ liệu thật: `dem-so-du-an.mjs` (sổ, SQL leo cây viết riêng, và tập dòng đổi = {1, 16} so với sổ của luật
cũ) và một test route trên lược đồ chiếu dựng bằng chính mã chiếu của kho từ bản chép (bảng `asset_nodes`, `registry_buildings`
lên cloud nguyên bảng — `pipeline/sync-cloud.mjs`, danh sách bảng — nên nút cụm 40–42 và nút 21, 23 có mặt trên cloud).

Test thuần của pipeline chạy ở mọi máy. Test route data-api và phép đếm trên bản chép DB máy thu cần DB của riêng lượt
(`db/db-thu.sh`) nên chỉ chạy trên M5 theo lượt giám sát xếp; không chạy test chạm DB :5433 trên Mac mini. Bộ data-api trọn
mất khoảng 56 phút: hồ sơ chỉ gọi đích danh các tệp test liên quan.
