# DO4 báo số lệch ở Một Căn Nhà (mot-can-nha-bao-so-lech) — thiết kế

Hàng DO4 của `docs/plan/lo-trinh.json`, đứng trên DO2 (`_acceptance/do-mot-can-nha`, đã ký 21/12). Nguồn: hai mục ngoài hợp đồng
Ngoài-3, Ngoài-7 của DO2, Mạnh chọn «mở hợp đồng mới».

## 1. Vấn đề

Mỗi lượt đo, `soatDong` của `pipeline/do-mot-can-nha.mjs` cộng các ô theo khu vực của từng số và so với số chung. Lệch thì dòng số
đổi sang `status = 'fail'` kèm tên phép soát (`ten_soat`). Bên đọc đã chở cả hai trường tới màn, nhưng khối «Một Căn Nhà» không vẽ
trường nào, và bảng kiểm chung của `/ops/quality` cố ý bỏ dòng `do2-*`. Số lệch vì vậy trông y như số đúng.

Ngày 21/12 máy thu có 8 dòng số `do2-*`: 3 `pass`, 5 `skip`, 0 `fail`. Chưa lượt thật nào lệch, nên vòng này đo bằng lệch do cấy.

Phép soát soát các ô THEO KHU VỰC, nên chỗ sai thường nằm ở bốn tab Thị trường, Phường/xã, Dự án, Toà, không phải ở số chung. Chỉ
báo ở tab Tổng thì người đang xem đúng bảng sai lại không thấy gì.

## 2. Ô nào trên màn đổi

Khối «Một Căn Nhà» của `/ops/quality`. Không có dòng nào lệch thì không ô nào đổi.

| Chỗ | Hôm nay | Khi dòng số ấy lệch |
|---|---|---|
| Tab Tổng, bảng «Tuần này so tuần trước», ô Tuần này của Gắn đúng và Độ trễ | số, hay «chưa soát» | thêm nhãn vàng «Lệch tự soát» và tên phép soát ở đúng phần (Căn, Trục, Toà, S03, S05, S06) |
| Cùng bảng, ô Số đo của Tách nhầm và Gộp nhầm | «N cặp nghi · …», «N căn nhiều tin · N cặp · …» | thêm cùng nhãn và tên ngay dưới số cặp, vì phép soát cộng số cặp chứ không cộng tỉ lệ đã duyệt ở ô Tuần này |
| Tab Tổng, bảng «Rời chào và tồn đọng theo nguồn», ô Nguồn | mã nguồn | thêm cùng nhãn và tên phép soát ở đúng nguồn |
| Bốn tab khu vực và bảng phụ theo trục, đầu cột | tên cột | thêm nhãn, tên phần lệch và tên phép soát ở cột lấy số từ dòng lệch |

Số vẫn hiện như cũ ở mọi chỗ. Hỏi-1: có đưa nhãn sang bốn tab khu vực không. Hỏi-2: chỉ nhãn tại chỗ, không thêm Alert đầu khối.

Cột Tuần trước không mang nhãn: mỗi lượt đo tính lại số tuần trước từ dữ liệu gốc (`ganDung`, `treNgungRao`), không chép từ dòng của tuần trước,
và không phép nào soát số ấy. Dòng lệch của tuần trước vì vậy không chảy sang cột này.

## 3. Cách làm

`app/src/lib/ops/quality-mot-can-nha.ts` thêm một hàm thuần `lechCua(dong)`: `status === "fail"` → `{ ten: string | null }`, còn
lại `null`. Tên phép soát theo bảng dưới; mã lạ hiện nguyên mã; vắng thì chỉ có nhãn.

| `ten_soat` | Chữ trên màn |
|---|---|
| `lat-lech` | Tổng các ô theo khu vực khác số chung |
| `chua-gan-mat` | Thiếu ô «Chưa gắn» |

`mot-can-nha-bang.tsx`: một thành phần nhỏ vẽ nhãn và tên, dùng ở `phanTiLe`, `OTre`, ô Số đo của Tách và Gộp, `BangTre`, đầu cột của `BangLat`. Cột của
`cotLat` mang thêm danh sách phần lệch, mỗi phần giữ tên phép soát của chính nó: các phần cùng tên phép thì
gộp («Căn, Toà: Tổng các ô …»), khác tên thì mỗi tên một dòng:

| Cột tab khu vực | Lấy lệch từ |
|---|---|
| Mẫu soát | ba dòng `do2-gan-dung`, ghi tên mức lệch |
| Cặp nghi tách | `do2-tach-nham` |
| Cặp cùng căn | `do2-gop-nham` |
| Rời chào, Tồn đọng | ba dòng `do2-tre-ngung-rao`, ghi mã nguồn lệch; dòng số không nói lệch ở số nào nên cả hai cột cùng mang nhãn |
| Gắn đúng | không mang nhãn: phép soát của DO2 không soát cột này |

Không đổi pipeline, không migration, không đổi bảng kiểm chung.

Thêm thuật ngữ «Lệch tự soát» vào `CONTEXT.md` cùng commit với mã (khối «Làm giàu» đã dùng nhãn này mà bảng từ vựng chưa có).

## Đặc tả UX
<!-- <<<UX-SPEC-TEMPLATE -->
### 1. Luồng

- Suôn sẻ: mở `/ops/quality` → khối «Một Căn Nhà» → thấy nhãn «Lệch tự soát» ở đúng chỉ số → biết số ấy chưa tin được
- Biên: dòng vừa lệch vừa chưa soát → hiện cả «chưa soát» lẫn nhãn lệch; mã phép soát lạ → hiện nguyên mã
- Lỗi & quay lại: như DO2 (Alert và nút Thử lại của trang)

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| `/ops/quality`, khối «Một Căn Nhà» | biết số nào của Một Căn Nhà tin được | thanh bên Ops / màn Gắn nhãn, Hàng duyệt |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-do4-khop | `/ops/quality` | không nhãn lệch nào; y như trước | không |
| ST-do4-lech-tong | `/ops/quality`, tab Tổng | nhãn vàng «Lệch tự soát» và tên phép soát ở đúng chỉ số | không dùng số ấy, báo người giữ pipeline |
| ST-do4-lech-khu-vuc | `/ops/quality`, tab khu vực | cùng nhãn ở đầu cột, kèm tên phần lệch | như trên |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Chỉ đọc, không nút mới. Ở 390 px bảng cuộn trong khung của nó như hiện nay, trang không cuộn ngang.

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| `reui/badge` `warning-light` | dùng | đúng nhãn «Lệch tự soát» của khối «Làm giàu» cùng trang |
| `BangSo`, `BangTre`, `BangLat` | mở rộng | bảng của DO2, thêm nhãn |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: bảng-quản-lý (table-backed management)
Căn cứ: trang và khối đã có; không thêm vùng nào, không tra mẫu ngoài.
### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | người vận hành |
| Việc chính | biết số nào của Một Căn Nhà chưa tin được |
| Tần suất | mỗi ngày |
| Số bản ghi | tám dòng số |
| Thiết bị | cả hai |
<!-- UX-SPEC-TEMPLATE>>> -->
