# TV19 Ops trên cloud gọi nguồn bằng mã — thiết kế

Hồ sơ: `_acceptance/ops-cloud-nhan-nguon-bang-ma/` · mốc MSD6, hạn 14/01/2027 · hạng T2.

## 1. Vì sao

Luật 6: ngoài trang Nguồn của máy thu, mọi chỗ chỉ gọi nguồn bằng mã S0x kèm vai trò. ON7 (24/10) đã đổi chữ trên màn sang mã.
Soát 20/11 thấy phần không hiện trên màn vẫn mang tên thật: id cột, khoá biểu đồ và dữ liệu đi kèm trang. Ai mở công cụ xem mã của
trình duyệt trên cloud đều đọc được.

## 2. Hiện trạng đo được

Cách đo: dựng ba trang từ mã ở `1150e1a86` bằng dữ liệu giả, pool DB thay bằng hàm trả dòng giả, chế độ production. Không đăng nhập,
không đọc cloud, không chạm DB. Danh sách tên là sổ 42 mục của máy thu; phép đo chỉ in mã và số đếm.

Một trang tới trình duyệt qua ba lớp. Lớp HTML là thẻ, chữ và thuộc tính. Lớp dữ liệu kèm trang là phần Next nhúng trong `<script>` để
trình duyệt dựng tiếp; nó mang tên trường của từng hàng và tên thành phần. Lớp thứ ba là
các tệp JavaScript mà trang nạp.

| Trang, chế độ cloud, bản tin còn mới | HTML | Dữ liệu kèm trang | Tệp JS trang nạp | Loại chỗ lọt ở hai lớp đầu |
|---|---|---|---|---|
| Nguồn | 1 (S03) | 1 (S03) | 29 (S03 22, S05 3, S06 4) | một câu mô tả đầu trang, là chữ nhìn thấy duy nhất |
| Thu thập | 8 (S01 4, S03 4) | 23 (S01 7, S03 16) | 35 (S01 13, S03 22) | bốn id cột; ba trường của hàng; tên một bảng; khoá một việc cần chú ý |
| Chất lượng | 4 (S02) | 12 (S02) | 15 (S02) | một id cột ở hai bảng; sáu trường của hàng; tên một bảng |

- Số ở lớp dữ liệu tăng theo số hàng: bảng bảy ngày lặp mỗi trường bảy lần. Trên cloud thật, trang Chất lượng có nhiều hàng hơn bản giả.
- Bản tin cũ hơn 45 phút: số chỗ lọt như trên. Chưa có bản tin: Thu thập còn 0, hai trang kia không đổi.
- Máy thu: Chất lượng lọt như trên cloud; Thu thập cũng mang bốn id cột ấy. Trang Nguồn hiện tên thật từ sổ, đúng luật 6.
- Khoá chuỗi biểu đồ chỉ có ở Thu thập của máy thu: biểu đồ này không dựng trên cloud.
- Tệp JS đo trên một bản dựng production ngày 30/12 có sẵn ở máy thu; từ đó main không đổi các tệp ấy. Mỗi trang dồn mọi tên vào một tệp, và tệp ấy được nạp ngay khi mở
  trang. Ở trang Nguồn, đó là phần quản trị của máy thu: trên cloud không hiện mà vẫn tải.
- Trong 27 tệp chạy ở trình duyệt của hai vùng Thu thập và Chất lượng, 3 tệp mang tên: hai tệp bảng và một tệp biểu đồ.

Giới hạn của phép đo: dữ liệu giả chỉ đủ hàng cho các bảng mang tên; các khối khác của trang Chất lượng dựng ở trạng thái trống. Vì vậy
hợp đồng đòi mọi khối nhận
dữ liệu đều có hàng khi đo (AC-2), quét mã của mọi thành phần chạy ở trình duyệt (AC-4), và một lượt mở trình duyệt trên DB chép (AC-7).

## 3. Cách làm

Đã xét ba cách:

1. **Đổi khoá ở chỗ trang giao dữ liệu cho thành phần trình duyệt (chọn).** Thêm một tệp hàm thuần đổi tên trường sang mã, và đổi id cột,
   khoá biểu đồ, tên thành phần trong ba tệp bảng, biểu đồ. Tầng đọc DB và JSON của API nội bộ giữ nguyên.
2. Đổi tên trường ngay ở tầng đọc DB (`app/src/lib`). Gọn hơn về lâu dài, nhưng JSON của `/api/v1/ops/collections` đổi theo và các script
   đọc nó phải sửa.
3. Lọc tên trên HTML trước khi trả. Không đạt: sửa dữ liệu kèm trang sau khi dựng làm trình duyệt dựng lệch.

Việc cụ thể:

- `app/src/components/ops/ma-nguon-hang.ts` (mới): hàm thuần đổi hàng luồng bảy ngày, hàng độ phủ, hàng hiệu chuẩn, hàng thị trường S02.
  Hàm dựng đối tượng mới với đúng các trường cần, không rải cả hàng cũ, nên trường lạ không lọt theo.
- Id và trường mới: `s01Seen`, `s01Snapshots`, `s03Posts`, `s03Offers` (cạnh `s03ActiveOffers` đã có), `s02`, `s02Active`, `s02Period`,
  `s02Universe`, `s02Value`, `s02Unit`, `s02Id`. Tab biểu đồ và khoá việc cần chú ý dùng tiền tố `s03`.
- Tên thành phần: `S03GroupsTable`, `S03PipePanel`, `S02MarketsTable`.
- Phần quản trị ở trang Nguồn của máy thu (tài khoản thu, nhóm thu) tách thành phần nạp riêng bằng `next/dynamic`, qua một tệp mới
  `sources/phan-quan-tri.tsx`. Máy thu dựng như cũ; trên cloud trình duyệt không tải tệp ấy.
- Câu mô tả trang Nguồn trên cloud: «Quản trị nguồn: tài khoản thu, nhóm thu — chỉ quyền quản trị, không đồng bộ lên máy chủ.»
  Câu ở máy thu giữ nguyên.
- Phép đo ở mục 2 thành test thường trực `app/tests/ops-ma-nguon-dom.test.tsx`, chạy trong `npm test`, không cần DB.

## 4. Vùng sửa

`ma-nguon-hang.ts`, `collections-tables.tsx`, `quality-tables.tsx`, `collections/{sync-activity,pipe-panels,attention-list,cloud-attention,collections-view,collections-content}`,
`sources/{sources-content,phan-quan-tri}.tsx` (đều ở `app/src/components/ops/`), `app/src/app/ops/quality/page.tsx`, `app/tests/**`, và các script đọc id cột cũ
(`scripts/smoke-luong-7-ngay.mjs`, `scripts/hieu-chuan-do.mjs`, `scripts/smoke-collections-khong-so-s02.mjs`).

Không PR nào đang mở chạm các tệp giao diện trên (kiểm tối 01/01/2027). Hàng BT37 biểu đồ vòng phút khai cả `components/ops/**` trong sổ đợt, nhưng thiết kế của nó chỉ sửa
`components/ops/data-flow/` và `lib`; không trùng tệp nào với hàng này.

## 5. Không làm

- Bỏ hẳn phần quản trị của máy thu khỏi bản dựng cloud. Sau vòng này không trang nào trên cloud nạp tệp ấy, nhưng tệp vẫn nằm trên máy chủ và địa chỉ của nó có trong mã
  trang Nguồn, nên người cố tìm vẫn tải được mà không cần đăng nhập (Hỏi-1).
- Tên biến, bảng SQL, đường API, JSON của API nội bộ.
- Các trang Ops khác.

## Đặc tả UX

<!-- <<<UX-SPEC-TEMPLATE -->
### 1. Luồng

- Suôn sẻ: mở Nguồn, Thu thập hay Chất lượng trên cloud → đọc số theo mã nguồn như hôm nay. Không thêm bước nào.
- Biên: chưa có bản tin, bản tin cũ: các vùng hiện như hôm nay.
- Lỗi & quay lại: không đổi.

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Nguồn (cloud) | xem quyền dùng của từng mã nguồn | thanh bên Ops / Thu thập |
| Thu thập | xem dữ liệu chảy vào theo nguồn | thanh bên Ops / Nguồn |
| Chất lượng | đối chiếu số tự thu với S02 | thanh bên Ops / — |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-nguon-cloud | Nguồn (cloud) | câu mô tả mới, bảng quyền theo mã, thông báo chỉ quản trị ở máy thu | sang cổng Ops ở máy thu khi cần sửa |
| ST-thuthap-moi | Thu thập | như hôm nay | như hôm nay |
| ST-thuthap-cu | Thu thập | như hôm nay, số mờ | như hôm nay |
| ST-thuthap-chuaco | Thu thập | như hôm nay, «Chỉ đo ở máy thu» | như hôm nay |
| ST-chatluong | Chất lượng | như hôm nay | như hôm nay |
<!-- UX-STATE-TABLE>>> -->
<!-- UX-SPEC-TEMPLATE>>> -->
