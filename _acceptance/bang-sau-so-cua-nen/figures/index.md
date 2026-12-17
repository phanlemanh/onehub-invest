# Hình tại điểm quyết định — BT1 bảng sáu số của nền

| Điểm | Đếm | Hình |
|---|---|---|
| Hỏi-1 chốt bảng luật | hai nhánh rẽ (bảng cho phép · chỉ bốn dòng cấm của ADR) | `bang-luat.html` |
| Hỏi-2 định nghĩa số 2 và số 6 | hai nhánh rẽ (định nghĩa máy · thu hẹp về lịch hằng ngày) | `so-2-va-6.html` |

## Đề bài

### bang-luat — đồ thị khối, cạnh nhập mã lúc chạy

- Loại hình: đồ thị có hướng (khối là nút, cạnh là nhập mã lúc chạy), xếp theo ba tầng ADR-0020: thu (`collector`) · đường ống
  (`pipeline`) · sản phẩm (`app` cổng, `data-api` API); khung cắt ngang: `agent` (cửa agent), `scripts` (lệnh, điều phối), `db`, `lib`.
- Cạnh vi phạm, số chỗ trên main 16/12: đường ống → lệnh 10 · cổng → đường ống 3 · agent → cổng 2 · đường ống → cổng 2 · đường ống → API 2.
- Tô hai màu cho cạnh vi phạm: ba cạnh ADR cấm tường minh (cổng → đường ống, đường ống → cổng, đường ống → API = 7 chỗ) và hai cạnh
  chỉ bảng cho phép cấm (đường ống → lệnh, agent → cổng = 12 chỗ). Cạnh được phép vẽ nhạt: lệnh → đường ống, agent → đường ống.
- Chú thích dưới hình: «Bảng cho phép: số 4 = 19 · Chỉ bốn dòng cấm của ADR: số 4 = 7».
- AC liên quan: AC-3, AC-4.

### so-2-va-6 — hai số lệch ADR

- Loại hình: hai bảng so cạnh nhau (hay hai cột), mỗi số một khối.
- Số 2 (tệp gọi model ngoài cửa agent): ADR 4 · định nghĩa máy 2 (tệp đọc nhãn ghép của đường ống; công cụ đo trích xuất chạy tay)
  · thu hẹp (bỏ công cụ chạy tay) 1.
- Số 6 (lệnh theo lịch nối thu với chế biến): ADR 4 · định nghĩa máy 5 (hằng ngày S02, S05, S06 · tuần S08 · đuôi S06 mỗi ~42′)
  · thu hẹp về lịch hằng ngày 3.
- Chỉ dùng mã nguồn S0x, không tên nguồn thật.
- AC liên quan: AC-5, AC-6.
