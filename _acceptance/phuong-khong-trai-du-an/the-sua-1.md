# DV5 — thẻ sửa phạm vi số 1 (30/11)

**Câu hỏi cho anh:** DV5 đổi cách làm sang hàm mới đứng trước hàm 102, nhãn `du-an-trai-tinh`, vì định nghĩa lại hàm 102
làm vỡ bộ test của DA9 đã ký — **đồng ý**, hay **giữ thiết kế cũ và ghim lại DA9**?

Máy khuyên **đồng ý** (GS phán lối này 30/11). Kết quả cho người dùng không đổi: vẫn 28 tin đổi khu vực như anh đã duyệt
(Hỏi-1..3 giữ nguyên). Chỉ đổi chỗ đặt luật và một chữ trên nhãn nội bộ, không chỗ nào trên app đọc chữ đó.

Ba chỗ chữ đổi trong tiêu chí:

1. **AC-1 / E1** — nhãn `field_provenance->'area_id'`: `nguon` từ `du-an` thành `du-an-trai-tinh` (method, tier, goc, v,
   ly_do giữ nguyên).
2. **AC-7 / E7** — bỏ vế «thân `resolve_offer_fields` không đổi / bằng thân trước khi áp lần đầu»: 143 chèn một lời gọi hàm
   mới ngay trước lời gọi 102, và cho `resolve_offer_fields` giữ nhãn `du-an-trai-tinh` (theo khuôn 099). Thay bằng: áp 143
   lần hai không đổi thân hai hàm; áp lại 099 rồi 102 sau 143 vẫn đúng; DA9 xanh không sửa một dòng.
3. **Thiết kế §2** — «định nghĩa lại trọn `resolve_offer_area_du_an`, không chèn mốc» thành «thêm hàm
   `resolve_offer_area_trai_tinh`, chèn lời gọi trước 102 theo khuôn 099 (thấy lời gọi thì bỏ qua)». Thêm ca: hàm mới chạy
   trước 102 thì 102 không ghi đè.

Trả lời:

```text
DV5 sửa 1: đồng ý
```

hoặc `DV5 sửa 1: giữ thiết kế cũ`.
