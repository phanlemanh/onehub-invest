# px1-ac10-nhan-tin-trai-tinh — design

GS giao gấp 01/12 (đơn N1-137). Ca `PX1-AC-10 gán S06, S03 bằng code mới = giá trị nguồn ghi`
(`pipeline/scripts/nap-dvhc-cu.test.mjs`) đỏ «lệch 2» trên DB máy thu sau lượt áp DV5 (143 + 145, 30/11 22:21Z).

## Chẩn đoán (soát chỉ đọc 01/12)

| Tin | Trước áp (bản sao lưu 22:21Z) | Sau áp |
|---|---|---|
| offer_1e7a0de8c4e7ef31, offer_d074168c61a15891 | cột vn-hcmc-can-gio (chữ «can-gio»), nhãn chỉ `goi_y` | cột vn-hanoi-tay-mo, nhãn `{v: tay-mo, goc: can-gio, nguon: du-an-trai-tinh}` |

G mà ca so (giá trị nguồn ghi) là vn-hcmc-can-gio cả trước lẫn sau áp; bộ gán trước 084 ra null (nhóm 6283817963830169605
không khai thị trường). DV5 giữ đúng goc — không phải lỗi dữ liệu. Ca hở hai lớp tin: (1) G trỏ xã danh bạ (bản sau 084 ghi)
mà cột đã bị lớp sau dời khỏi xã — `troXa` chỉ đọc cột; (2) tin mang nhãn trái tỉnh của DV5 — G là giá trị lớp DV5 đã bác.

## Thay đổi (chỉ tệp test)

- `chuaAp084` đọc thêm `goXa` (tin có `field_provenance.area_id.goc` trỏ xã `dvhc`, cột không phải xã ấy) TRƯỚC khi xoá xã; nhận
  tuỳ chọn `truocXoa` cho ca chiều đỏ cấy dữ liệu khi xã còn sống.
- `docTinTraiTinh(c)` — tin S03 sống có `field_provenance.area_id.nguon = 'du-an-trai-tinh'`.
- `locTapSo(tin, {troXa, goXa, traiTinh})` — gỡ ba lớp, đếm từng lớp; tổng gỡ thêm (goXa + traiTinh) quá `TRAN_GO_PHAN` = 5% của
  tập S03 trước khi gỡ thì ném nêu số. Đo 01/12: 32 tin trái tỉnh / 2.784 tin S03 đem so ≈ 1,1%.
- Ca chính dùng `locTapSo`, in một dòng số gỡ từng lớp + trần. Sàn 1.500 / 1.300 và assert lệch giữ nguyên.
- Ca chiều đỏ mới: cấy một tin G = xã danh bạ (trước khi xoá xã) và một tin nhãn trái tỉnh G = phường tỉnh khác; bỏ lớp → lệch
  nêu đúng tin cấy; đủ lớp → tin cấy rời tập so, được đếm; trần → ném.

## Không làm

Không sửa `ganS03`/transform, không đổi dữ liệu DB máy thu, không vá chiều tiến của 143 (DV8).
