# Bảng phủ ca: bật lại đồng bộ tăng dần

Số đếm từ sổ băm và nhật ký của máy thu, 22–23/12, chỉ đọc. Không số nào từ dữ liệu viết tay.

## 1. Số dòng đổi một lượt

| Ca | Số đo được | Kiểu lượt phải chạy | AC |
|---|---:|---|---|
| Không gì đổi (đêm, 02:30 → 02:42) | 0 | tăng dần, gửi 0 | AC-2, AC-7 |
| Đêm, vài chục dòng | 64–66 gửi, 43 xoá | tăng dần | AC-2 |
| Hai lượt đồng bộ liền nhau, cách 33 phút, buổi tối, hai lượt nạp S03 | 13.486 gửi, 43 xoá | tăng dần | AC-7 |
| Gộp nhiều giờ, có lượt S06 | 75.204 · 112.500 · 130.747 | tăng dần | AC-7 |
| Đúng 200.000 | 0 lần gặp | tăng dần | AC-1 |
| Ít hơn 200.000 nhưng mở lượt chậm | mở lượt lâu nhất 172 giây (1/70 lượt) | chép trọn | AC-1 |
| 200.001 trở lên | 0 lần gặp trong ngày đo | chép trọn | AC-1 |
| Thêm cột vào bảng tin rao | 242.741 tin và dòng con | chép trọn | AC-1, AC-2 |
| Lượt đẩy đầu của NG5 | khoảng 600.000 (đo 20/12, trước lời 3) | chép trọn | AC-1, AC-3 |

## 2. Vì sao dòng đổi, hay không thấy đổi

| Ca | Số | Phải xảy ra | AC |
|---|---:|---|---|
| Lượt nạp theo lịch | 61 lượt hạng giá ngày 22/12 | gửi dòng đổi | AC-2 |
| Ghi tay ngoài lịch | không đếm được từ lịch | băm bắt được ở lượt kế | AC-2 |
| Tính lại trọn, chỉ đổi giờ tính | hạng giá, 242.741 dòng | gửi 0 | AC-2 |
| Tính lại trọn, số đổi thật | tới 121.817 dòng | gửi dòng đổi | AC-2 |
| Dòng đổi ở một cột ngoài danh sách bỏ khỏi băm mà băm báo đứng yên | 0 (không được có) | ca đỏ | AC-2 |
| Tin nghỉ có dòng con | 43–44 khoá xoá mỗi cặp, đều ở bảng kết quả kiểm; 1 ở dải diện tích | dòng con rời trước | AC-2 |
| Thêm cột ở một phía | 16 cột đang lệch hoặc chưa duyệt, in cảnh báo mỗi lượt | chỉ cột có ở hai phía vào băm | AC-2 |
| Dòng sửa tay trên cloud, đủ số dòng | không đo được | lượt trọn kéo về | AC-2 |
| Dòng thêm hay xoá tay trên cloud | không đo được | số dòng khác sổ → chép trọn | AC-3 |
| Bảng bị bỏ qua ở lượt trọn rồi có lại | sổ dự án, 706 dòng; sáu bảng NG5 | chép trọn | AC-3 |
| Từ điển tên nguồn đổi | 0 lần trong ngày đo | chép trọn (HT10) | HT10 |

## 3. Lượt hỏng (49 lượt từ 07/12, đều là lượt trọn)

| Pha | Số | Lượt kế | AC |
|---|---:|---|---|
| gửi: 429, 5xx, đứt mạng | 26 | chép trọn (phán giám sát 23/12) | AC-4 |
| soát tên nguồn | 11 | chép trọn, và dừng ở cùng bộ soát tới khi có người sửa | AC-4 |
| bảng co bất thường (tổng dòng tụt) | 8 | như trên | AC-4 |
| xoá quá nửa số dòng một bảng mà tổng không tụt | 0 (chỉ có ở lượt tăng dần) | soát lại và dừng, không tự chép trọn | AC-4 |
| tiến trình bị giết sau khi cloud nhận, trước khi ghi sổ | 0 trong nhật ký | chép trọn khi số dòng lệch; không lệch thì tới 03:00 | AC-3 |
| soát sau khi ghi | 2 | chép trọn | AC-4 |
| quá trần | 2 | chép trọn | AC-4, AC-6 |
| ghi, không rõ đã xong | 0 | chép trọn (HT10) | AC-4 |

Lượt tăng dần: 7 lượt xong ngày 05/12, 0 lượt hỏng. Chưa có số về lượt tăng dần hỏng.

## 4. Ai đọc đầu ra phía sau

| Đầu ra | Bên đọc | Hàng này đổi gì | AC |
|---|---|---|---|
| dòng `sync xong` | `scripts/thuoc-dang-den-invest.mjs`, `scripts/do-nhip-cloud-sync.mjs` | giữ nguyên khuôn; thêm dòng khác ở trên nó | AC-9 |
| dòng `SYNC FAIL [pha]` | thước nhịp, thước 24 giờ, kho cảnh báo | giữ nguyên | AC-9 |
| thước «Đồng bộ cloud» (`scripts/check-freshness.mjs`) | kho cảnh báo, trang vận hành | đếm thêm lượt tăng dần hỏng trong 24 giờ | AC-9 |
| dòng kết bước `JOB STEP`, `JOB FAIL` | kho cảnh báo (đỏ hai lượt liền thì báo) | giữ nguyên | AC-9 |
| `cloud-sync-swap.json` | `pipeline/lib/swap-state.mjs` → `push-ops-facts` → trang vận hành | giữ nguyên | AC-9 |
| đuôi nhật ký | `push-ops-facts.mjs` (đọc dòng cuối, nhãn «mỗi 15 phút») | giữ nguyên | AC-9 |
| sổ băm | `sync-cloud.mjs`, lệnh `xem` và `ep-tron` | thêm lý do hỏng theo pha | AC-3, AC-4, AC-5 |
| tệp cấu hình máy thu | nhiều bên đọc khoá khác | chỉ hai dòng `CLOUD_SYNC_KIEU`, `CLOUD_SYNC_TRAN_GIAY` | AC-5 |
