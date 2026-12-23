# PB41 đường tìm dự án cho Inventory — thiết kế (data-api-du-an-cho-inventory)

Ngày 21/12/2026. Nguồn: issue 822 của kho này. Hàng PB41, mốc MSA-sau. Hạng T3 (migration, DDL cloud, `pipeline/sync-cloud.mjs`).

## Bài toán

Inventory cần ô chọn dự án từ danh bạ VNRE. Nó nạp danh sách về kho của mình: lần đầu đọc trọn, mỗi ngày sau chỉ lấy phần đổi. Muốn
vậy, một mã dự án đã giao ra phải tra được mãi, và mỗi thay đổi phải có giờ.

`/v1/projects` đã có trên `main` từ DN4 nhưng chưa làm được hai việc ấy:

1. **Mã biến mất.** Danh sách là phép tính tại chỗ: dự án có hồ sơ công khai, hoặc có toà. Hồ sơ công khai lại đòi đang có tin rao hay
   quỹ căn. 458/706 dự án (21/12) không có toà, không có quỹ căn, chỉ đứng trong danh sách nhờ đang có tin. Hết tin là mã trả 404, dù dự
   án vẫn còn đó. Inventory sẽ hiểu nhầm là dự án bị xoá.
2. **Không có giờ đổi.** `asset_nodes` không có cột giờ sửa, không có dấu gộp hay ngừng. Đồng bộ lên cloud chép trọn bảng mỗi lượt, nên
   giờ của dòng trên cloud không nói gì.

## Cách làm: sổ dự án công khai

Máy thu giữ một **sổ dự án** — mỗi dự án từng công bố một dòng, không bao giờ xoá dòng.

```
asset_nodes + hồ sơ công khai + toà, căn ──► lam-tuoi-so-du-an.mjs ──► danh_ba_so_du_an (máy thu, có băm)
                                             (so băm, đóng giờ)          └─ view registry_projects (cột được phép)
                                                                              └─ sync-cloud ──► BẢNG registry_projects (cloud) ──► /v1/projects
```

- **Migration mới** (số do giám sát cấp, xin ở đầu bước làm): bảng trạng thái `danh_ba_so_du_an` (chỉ máy thu) và view
  `registry_projects` chỉ gồm cột được phép ra ngoài: `project_node_id, name, slug, alternate_names, iso_region, city, building_count,
  subzone_count, unit_count, investor, legal_status, project_scale, development_status, sales_status, catalog_tier, status, merged_into,
  modified_at`. **Mọi trường có tính vào giờ đổi nằm trong chính dòng sổ.**
- **Bước làm tươi** `pipeline/lam-tuoi-so-du-an.mjs --neu-cu <giây>`: đọc tập dự án đang đạt điều kiện, gọi một hàm thuần
  `tinhSoDuAn(sổ cũ, tập mới, lúc)`, ghi các dòng đổi trong một giao dịch. Chạy trong tác vụ `cloud-sync` có sẵn, sau bước sync, ngoài
  `job_run`, ngưỡng mặc định 6 giờ. Hỏng thì in một dòng `JOB WARN`, không đổi mã thoát của lượt sync. Không thêm plist. Phần đọc nặng
  nhất là view hồ sơ công khai, đo 9,6 giây trên máy thu 21/12.
- **Lên cloud**: bảng mới `registry_projects`, vào danh sách đẩy, danh sách cột được phép và bộ soát tên nguồn, mã nguồn của DN4. Cloud
  chưa có bảng, hay sổ ở máy thu còn rỗng, thì lượt sync bỏ qua đúng bảng ấy với một dòng.
- **API** trả mọi trường từ dòng sổ; chỉ sáu trường giá, quỹ căn còn nối `project_public_profiles`. Lý do: bảng hồ sơ và toà lên cloud ở
  nhịp riêng, trộn với giờ của sổ thì bên gọi có thể nhận giá trị mới kèm giờ cũ và giữ bản sai mãi. Các dòng, `meta.asOf` và sáu trường
  kia đọc trong một câu lệnh và nằm chung một mục đệm 10 phút. `buildingCount` vì vậy có thể chậm hơn `/v1/properties?project=` tối đa một
  lượt làm tươi. Thiếu bảng → 503 `DIRECTORY_UNAVAILABLE` như bốn bảng trước. Vì vậy bản mã này chỉ triển khai SAU khi bảng đã có trên cloud.

### Vòng đời

| Tình huống ở lượt làm tươi | `status` | `mergedInto` |
|---|---|---|
| Đang đạt điều kiện công bố | `active` | null |
| Từng công bố, nút vẫn là dự án, chỉ hết tin hay hết hồ sơ | `active` (giữ) | null |
| Nút thành phân khu của dự án khác, hoặc nghỉ kèm `meta.noi.ve_nut` | `merged` | dự án sống ở cuối chuỗi |
| Như trên nhưng đầu nhận không phải dự án đã công bố | `retired` | null |
| Nút nghỉ (`meta.nghi`) không có đầu nhận, hoặc không còn nút | `retired` | null |
| Đã `merged`/`retired` mà nút sống lại | `active` | null |

**Phanh.** Một lượt làm hơn 20 dự án rời `active`, hay đọc ra 0 nút dự án, thì không ghi gì, thoát khác 0 và in con số. Hôm nay con số
đúng là 0. Đợt gập lớn (DA8, DA12) chạy tay với cờ `--cho-phep-roi <số>` đúng bằng số đã duyệt.

**Lần làm tươi đầu.** Nếu chặng A lên trước, đối tác có thể đã giữ mã của dự án hết tin trước khi sổ ra đời. Vì vậy chụp danh sách mã API đang
trả ngay sau lần triển khai chặng A và ngay trước lần làm tươi đầu; bước làm tươi nhận hai bản chụp qua `--them-ma <tệp>` và đưa các mã ấy
vào sổ. Mã xuất hiện rồi biến mất giữa hai lần chụp vẫn sót; tài liệu chặng A dặn đối tác không xoá dự án vắng mặt.

Hôm nay cả ba dòng gộp và ngừng đều 0 dự án (802 nút đều sống). Chúng là chỗ đón DA8, DA12: gập dự án trùng và nối dự án tách theo loại hình.

### Giờ đổi

- `modificationTimestamp` là giờ của lượt làm tươi thấy dòng ấy đổi, tính tới mili giây. Mỗi lượt một giờ, luôn lớn hơn mọi giờ trước.
- Đổi nghĩa là khác ở bất kỳ trường nào API trả, kể cả `slug` và `mergedInto`, **trừ sáu trường giá và quỹ căn** (`builderPrice*`, `inventory*`). Chúng đổi hằng ngày và
  đã có ngày riêng (`builderPriceAsOf`, `inventoryAsOf`); tính cả chúng thì phần đổi có thể gồm mọi dự án có quỹ căn mỗi lần quỹ căn cập nhật (91 dự án hôm nay). Đây là Hỏi-4.
- `updatedSince=T` trả dòng có giờ **sau** T, mọi trạng thái, xếp theo giờ rồi mã. Không có `updatedSince` thì chỉ trả dự án `active`.
- `meta.asOf` là giờ lớn nhất trong sổ đang phục vụ. Bên gọi lưu `meta.asOf` và dùng làm `updatedSince` lần sau, **không dùng đồng hồ của
  mình**: giữa giờ đóng dấu trên máy thu và lúc dòng lên cloud có độ trễ, dùng đồng hồ riêng sẽ sót. `meta.asOf` đổi giữa hai trang thì
  gọi lại từ trang đầu.

### Tên khác

`asset_nodes` có 830 bí danh cho 802 dự án. 787 cái chỉ là tên chính viết thường không dấu; `q` đã bỏ dấu nên không cần trả. Trong phần còn
lại: 10 cái trùng tên phường, quận («thu duc», «tan phu»…) là từ khoá dò tin chứ không phải tên dự án; 3 cái trùng tên hay bí danh của dự án
khác. Còn **30 tên của 17 dự án** («ocp1», «smart city», «phu my hung»…). Chỉ trả nhóm cuối, cộng tên cũ khi dự án đổi tên từ nay về sau. Luật
lọc nằm trong bước làm tươi: bỏ tên trùng tên chính, trùng tên khu, trùng dự án khác, mang tên nguồn hay mã nguồn. `q` vẫn dò trên
mọi bí danh như hôm nay, cộng tên cũ trong sổ.

### Tra một mã

`/v1/projects/{projectId}` theo đúng nếp của căn hiện có: mã đã gộp → 404 `MERGED` kèm `mergedInto`; mã đã ngừng → 404 với mã lỗi mới
`RETIRED`; mã chưa từng công bố → 404 `NOT_FOUND`. Danh sách phần đổi (`updatedSince`) trả cả ba trạng thái như phần tử thường.

### Tên trường

Luật 3 (RESO trước): DD 2.1 có `StateOrProvince`, `City`, `SubdivisionName`, `ModificationTimestamp` ở `Building`. Vì vậy giờ đổi trả tên
`modificationTimestamp`, không phải `updatedAt` như issue đề nghị; tham số lọc vẫn là `updatedSince`. `alternateNames`, `unitCount`,
`catalogTier`, `status`, `mergedInto` không có trong DD: khai extension ở `pipeline/mappings.yaml` mục `api_extensions.project`; `status` theo
khung vòng đời `ObjectStatus` của ADR-0016 §3.

## Đối chiếu issue 822

| Mục của issue | Trạng thái 21/12 | Vòng này |
|---|---|---|
| `GET /v1/projects`, lớp L0, chỉ đọc | trên main, **chưa triển khai** (vnre.io trả 404) | giữ |
| `q` bỏ dấu, hoa thường, tên khác | trên main, chưa triển khai | giữ, thêm tên cũ |
| `limit`, `offset` | trên main, chưa triển khai (trần 100) | giữ |
| `updatedSince` | còn thiếu | làm |
| `stateOrProvince` (lọc) | còn thiếu | làm |
| `projectId` không đổi | trên main, chưa triển khai; mã biến mất khi hết tin | làm: mã còn tra được mãi |
| `subdivisionName`, `city`, `buildingCount` | trên main, chưa triển khai | giữ |
| `alternateNames` | còn thiếu; DN4 cố ý không trả | làm, có lọc (Hỏi-1) |
| `stateOrProvince` (trường) | còn thiếu; máy thu suy được cho cả 706 dự án | làm |
| `unitCount` | còn thiếu; 305.881 căn của 162 dự án | làm |
| `catalogTier` | còn thiếu; cloud chưa có cột | làm |
| `status`, `mergedInto` | còn thiếu, dữ liệu chưa có dấu | làm |
| `updatedAt` | còn thiếu, dữ liệu chưa có giờ | làm, tên `modificationTimestamp` |
| Yêu cầu 2: điều khoản | còn thiếu | soạn câu chữ (Hỏi-2) |
| Yêu cầu 3: đường ghi đề xuất | chưa có | không làm; issue ghi «có thể làm sau» |
| Xong khi: có trong `/openapi.json` và tài liệu | `/v1/projects` có trên main, chưa triển khai | làm phần mới |
| Xong khi: chạy sandbox lẫn live | sandbox.vnre.io đang chạy bản cũ | mã và dữ liệu mẫu ở vòng này; triển khai theo lời riêng |
| Xong khi: cùng `updatedSince` ra cùng kết quả; gộp trả `merged` + `mergedInto` | còn thiếu | làm |
| Xong khi: nhật ký thay đổi | còn thiếu, kể cả cho đường DN4 | làm, phiên bản 0.3.0 |

## Câu chữ điều khoản đề nghị (Hỏi-2)

Thêm một đoạn sau «Phạm vi dùng.»; năm đoạn đã duyệt 13/12 giữ nguyên từng chữ.

<!-- DIEU-KHOAN-DU-AN -->
> **Danh bạ dự án.** Bạn được lưu danh sách dự án (`/v1/projects`) trong sản phẩm của mình để người dùng của bạn chọn dự án, và được hiện tên dự án cho khách ở những căn, tin mà bạn đang phục vụ. Không phát lại trọn danh sách hay một phần lớn của nó cho bên ngoài, dưới dạng tệp, API hay trang tra cứu. Khi thoả thuận chấm dứt, bạn giữ tên dự án đã gắn vào căn, tin của mình và xoá phần danh sách còn lại trong 30 ngày.
<!-- /DIEU-KHOAN-DU-AN -->

## Lên vnre.io: hai chặng

**Chặng A, làm được ngay, không chờ vòng này.** Đưa bản main hiện có lên. Danh bạ đã ở trên cloud từ 19/12 (913 toà, 310.392 căn).

| # | Lời cần của Mạnh | Ai làm | Lùi |
|---|---|---|---|
| A1 | Đặt khoá `DANH_BA_HMAC_KEY` cho project Vercel `vnre-data-api` | Mạnh bấm | xoá biến, dựng lại |
| A2 | `/sync-public`: đẩy `data-api/` sang kho công khai, Vercel dựng lại | Mạnh gọi | Vercel «Promote» bản đang chạy hôm nay |
| A3 | Bản mẫu: đặt khoá mẫu công khai, áp lại lược đồ và dữ liệu mẫu | Mạnh duyệt, phiên chạy | dựng lại DB mẫu từ bản cũ; dữ liệu mẫu, không có gì để mất |

Sau chặng A Inventory gọi được: tìm dự án bằng `q`, đọc trọn 706 dự án bằng 8 lời gọi, có mã, tên, phường, số toà. **Đủ để dựng ô chọn
dự án và nối dự án sàn tự tạo.** Chưa có: tỉnh, tên khác, số căn, bậc, trạng thái, phần đổi. Trong lúc chờ, Inventory nạp lại trọn danh sách
mỗi ngày, và **không được xoá dự án khi thấy vắng mặt** (458 mã có thể vắng chỉ vì hết tin). Ngay sau A2, chụp danh sách mã API đang trả.

**Chặng B, sau khi vòng này gộp.**

| # | Lời cần của Mạnh | Lùi |
|---|---|---|
| B1 | Áp migration và làm tươi sổ trên máy thu (nằm trong chữ ký Cổng Bằng chứng) | gỡ view và bảng mới |
| B2 | Tạo bảng `registry_projects` và quyền `sync_swap` trên cloud | gỡ bảng; sync tự bỏ qua |
| B3 | Lượt đồng bộ đầu chở bảng mới (khoảng 706 dòng) | xoá dòng bảng ấy |
| B4 | `/sync-public` lần hai; bản mẫu áp lại lược đồ, dữ liệu mẫu | «Promote» bản của chặng A |

B2, B3 phải xong trước B4. Đảo thứ tự thì `/v1/projects` trả 503 cho tới khi có bảng.

Chưa kiểm được từ phiên này: `DANH_BA_HMAC_KEY` đã đặt trên Vercel hay chưa. Đã kiểm 21/12: `/openapi.json` của vnre.io chưa có
`/v1/projects`; kho công khai nhận bản đẩy cuối ngày 15/12; sandbox.vnre.io trả `/health` 200 ở bản 0.2.0.

## Đã cân nhắc và bỏ

- **Chỉ thêm trường, không thêm sổ**: rẻ hơn nhiều, không cần DDL. Bỏ vì không đáp được `updatedSince` lẫn mã biến mất, hai thứ issue cần nhất.
- **Thêm cột giờ sửa vào `asset_nodes`**: bảng này nhiều đường ghi; tên, toà, căn, hồ sơ đổi ở bảng khác thì giờ không nhúc nhích.
- **So với bản hôm qua ngay trên cloud**: sync tráo trọn bảng, không giữ bản trước.
- **Con trỏ trang**: `limit`/`offset` cộng `meta.asOf` đủ cho 706 dòng, và giữ cùng kiểu với các đường khác.
