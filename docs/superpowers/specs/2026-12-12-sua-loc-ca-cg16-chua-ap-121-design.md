# Sửa lọc ca CG16 «chưa áp 121» — thiết kế

Việc «chưa có mã · sửa lọc ca CG16 chưa áp 121». Mạnh mở ở phiên giám sát 2026-12-12T07:47:42Z («Cho sửa»).

## Gốc lỗi

`pipeline/scripts/khoang-gia-suy-ra.test.mjs`, ca «CG16-AC-1 chưa áp 121: bỏ 425 với một dòng log, hạng như cũ», lọc nhật ký
bằng `/121/` rồi so với đúng một dòng `xep-hang-gia: chưa áp 121 — bỏ khoảng giá suy ra`. `xepHangGia` (pipeline/xep-hang-gia.mjs)
còn in dòng tổng kết `xep-hang-gia: <n> tin (run <runId>) …`, với `runId` mặc định `xhg-<UUID ngẫu nhiên>`. UUID nào chứa ba
ký tự «121» thì dòng tổng kết lọt phép lọc, ca đỏ ngẫu nhiên — đã đỏ CI của #759 và #760 ngày 12/12 (runId `xhg-9f12177d-…`).

## Cách sửa

Đổi đúng phép lọc thành `/chưa áp 121/`. Giữ nguyên chuỗi kỳ vọng và hai khẳng định còn lại của ca (`khoangSuyRa` null, md5
`offer_price_rank` không đổi). Không đổi mã sản phẩm, không đổi eval hay hợp đồng của hồ sơ đã ký `khoang-gia-m2-suy-ra`.

Lối khác đã loại: tiêm `runId` cố định vào lời gọi trong ca — làm ca tất định nhưng đổi thêm một dòng của test đã ký, ngoài phạm
vi GS giao («đúng chừng này, không hơn»); chiều đỏ chứng bằng probe thuần đọc chính biểu thức lọc trong tệp.

## Đo

- E1: ca DB trên DB lượt (M5): ca «CG16-AC-1 chưa áp 121» xanh với mã đã sửa.
- E2: probe thuần `probes/loc.mjs`: rút biểu thức lọc từ tệp, áp lên hai dòng đúng khuôn với runId chứa «121» → đúng một dòng;
  bỏ dòng «chưa áp 121» → khác kỳ vọng; đối chứng bản cũ `/121/` lọt dòng tổng kết. Chạy với dòng lọc cũ thì thoát 1.
- E3: probe `probes/pham-vi.sh`: tệp đổi so gốc nhánh nằm trong phạm vi, tệp test đổi đúng một dòng, lưới trước-merge không báo
  hồ sơ `khoang-gia-m2-suy-ra`.
