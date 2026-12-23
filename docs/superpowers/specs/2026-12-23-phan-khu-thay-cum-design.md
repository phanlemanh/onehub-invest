# DA83 trả ra phân khu thay cụm — thiết kế

Hồ sơ: `_acceptance/phan-khu-thay-cum/`. Hạng T2: không migration, không DDL cloud, không ghi dữ liệu danh bạ. Đứng trên PB42 gán dự
án cho toà treo sâu (cùng sửa sổ dự án và `data-api/src/lib/du-an-gan-nhat.ts`) và trên PR 846 (luật ở ROADMAP §3 mục 81).

## 1. Vấn đề

Mục 81 chốt: trả ra ngoài chỉ có phân khu, một cấp. Cụm (S1, S2, R1) là phần đầu tên toà, chỉ dùng trong kho để đọc tin; loại hàng và
đợt mở bán là tên gọi khác, không phải cấp. Hôm nay bốn chỗ vẫn trả mọi nút `subzone` của cây danh bạ:

| Chỗ | Mã | Đang trả |
|---|---|---|
| Dòng «Phân khu» trang dự án | `app/src/lib/projects-public.ts` `subzonesOf` | mọi nút, cả cụm, nút nghỉ, loại hàng |
| `subzoneCount` của `/v1/projects` | `pipeline/lam-tuoi-so-du-an.mjs`, số lấy từ view 164 | số đếm của đúng danh sách trên |
| Dòng «Phân khu» trang tin | `app/src/lib/offers-public.ts` `postAndRegistryNames` | tên nút tin gắn thẳng, 1.696 tin gắn thẳng cụm |
| `complexName` của `/v1/properties` | `data-api/src/routes/properties.ts` | cụm: PB42 sửa; loại hàng: còn 32 toà, 2.238 căn |

## 2. Số đo nền

Bản chép DB máy thu ở M5, đo 23/12 09:31Z, chỉ đọc (`rang/do-nen.mjs` → `evidence/do-nen.json`; luật thử ở `rang/thu-luat.mjs`).

| Dự án | Nút `subzone` | Nghỉ | Đầu tên toà | Loại hàng, công trình | Trùng tên | Còn |
|---|---:|---:|---:|---:|---:|---:|
| Vinhomes Ocean Park 1 | 25 | 5 | 3 | 3 | 1 | 13 |
| Vinhomes Ocean Park 2 | 13 | 0 | 0 | 0 | 2 | 11 |
| Vinhomes Ocean Park 3 (chưa có trang) | 9 | 0 | 0 | 0 | 1 | 8 |
| Vinhomes Smart City | 11 | 0 | 1 | 2 | 0 | 8 |
| Vinhomes Grand Park | 24 | 2 | 9 | 2 | 1 | 10 |

Bản rà 23/12 ghi Grand Park còn 11 vì chưa gộp «Rainbow» với «The Rainbow»; cùng phép gộp đã áp cho «Sapphire 2» ở Ocean Park 1.
559 dự án có trang, chỉ bốn dự án có phân khu.

## 3. Luật: tên nào là phân khu trả ra

Xét các nút `subzone` trong cây của một dự án, theo thứ tự:

1. Nút nghỉ (`meta.nghi`) → bỏ.
2. Tên chỉ là phần đầu tên toà, dạng một hay hai chữ cái rồi một hay hai chữ số («S1», «S10», «R1») → bỏ. Xét theo tên, không theo
   `meta.s09_cum`: cả 12 cụm khớp dạng này, thêm R1 của Smart City (toà R1.01) mà không có dấu cụm. Nhờ vậy cụm có tên riêng, như Park
   Hill Premium, tự thành phân khu đúng mục 81.
3. Loại hàng hay công trình → bỏ: TMDV (kèm số), Parking zone, Nhà để xe, Technopark. Danh sách đóng, so sau khi bỏ dấu.
4. Tên trùng tên hay bí danh của một cụm cùng dự án → bỏ («Sapphire 2» là cụm S2).
5. Các tên cùng khoá (bỏ dấu, bỏ «The» đầu, bỏ dấu cách và gạch) → giữ một, bản dài hơn («The Rainbow», «The K-town»).

Tên của một nút đơn lẻ (toà, tin) dùng bước 1–3: nút là phân khu thì trả tên. Cụm thì leo lên cha tới khi gặp phân khu. Loại hàng thì
không có phân khu.

### 3.1 Ba bản chép, một bảng ca

app, data-api (ra kho công khai riêng) và pipeline không nạp mã của nhau lúc chạy. Mỗi bên một tệp nhỏ `phan-khu-tra-ra`, và một test chạy
cả ba trên cùng một bảng ca là 85 nút của số đo nền cộng ca dựng tay. Đổi một bản mà quên bản khác thì test đỏ.

Không chọn:

- **Sửa view 164 và thêm cột cờ vào `asset_nodes`.** Một chỗ viết, nhưng cần migration, DDL trên cloud và lời riêng của Mạnh (T3).
- **Xoá hay đổi loại nút trong danh bạ.** Cụm vẫn cần để đọc 1.696 tin chỉ nêu «S1»; nút trùng là việc của DA19.

## 4. Điều đổi

- **Trang dự án:** bốn trang đổi dòng «Phân khu» theo bảng ở mục 2. Dự án không còn tên nào thì hiện «Chưa có thông tin» như cũ.
- **Sổ dự án:** `subzone_count` tính trong bước làm tươi, từ danh sách nút đã đọc sẵn, thay số của view 164. Dự án còn hồ sơ công khai, hay có
  ít nhất một phân khu, thì lấy số đếm mới; còn lại giữ giá trị cuối. Năm dòng đổi (dự án 1, 2, 3, 4, 16) và nhận giờ mới, nên Inventory
  tự thấy qua `updatedSince`. View 164 giữ nguyên, cột của nó thôi được đọc.
- **`complexName`:** 32 toà dưới nút loại hàng và một toà R1.01 của Smart City trả `null`. `projectId` và `subdivisionName` không đổi.
- **Trang tin:** tin gắn thẳng cụm hiện tên phân khu chứa cụm (S1 ở Ocean Park 1 → The Sapphire). Nút không ra phân khu thì dòng ấy lùi về chữ
  theo tin đăng, đúng hành vi sẵn có khi Danh bạ thiếu tên. Dòng «Toà» không đổi.
- **Tài liệu API:** mô tả `subzoneCount` và nhật ký phiên bản.

## 5. Không làm

- `complexName` của 31 toà dưới cụm: PB42.
- Ba nút loại `building` của Grand Park (The Beverly, hai Lumiere): vẫn vắng ở dòng «Phân khu», chờ DA8 ba nút Grand Park.
- So giá trên Ops theo phân khu (1.655 tin): hàng 5 của bản rà. Lời nhắc model nói «The Sapphire 1»: hàng 8.
- Gộp nút trùng trong danh bạ: DA19. View 164, migration, triển khai data-api, ghi cloud ngoài nhịp `cloud-sync` thường.

## 6. Chạy ở đâu

Test luật và test sổ chạy không cần DB. Test trang, test route và phép đo trên bản chép cần DB riêng của lượt, chạy trên M5 qua khe phụ.
