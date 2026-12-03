# TT3 — bài S03 vừa vào bảng nạp thành tin trong vài phút

Bản nháp S1, 03/12. Hồ sơ `_acceptance/transform-phan-moi-lo-nho/`. Chỉ S03; S06 thuộc PL38.

## 1. Vì sao chậm

Một lượt nhanh chạy nối tiếp, mỗi 15 phút, 07–22h: nạp (trung vị 575 giây), rồi transform (181 giây). Bài nạp đầu lượt chờ nạp hết.
Lượt đo 02/12 (ước): vào bảng nạp → thành tin p50 19 phút, p90 32 phút.

## 2. Điều không được làm: chạy bộ đọc trên một lô bài nhỏ

Bốn chỗ trong `runTransformZalo` cần thấy mọi bài, không chỉ bài mới:

| Chỗ | Nếu chỉ thấy lô |
|---|---|
| `mucDichNhom`, `loaiHinhNhom` | suy sai loại tin của nhóm |
| gom bài theo `repostKey` | bài đăng lại thành tin thứ hai |
| `reconcile_stale_offers` (trong `writeOffers`) | gần hết 10.255 tin sống bị cho nghỉ |
| `rutLoaiHinhCu` | rút loại nhà của mọi bài ngoài lô |

## 3. Hướng chọn: đọc hết, chỉ ghi phần đổi

1. Đọc và gom mọi bài như lượt đầy đủ. Kết quả trong bộ nhớ bằng lượt đầy đủ.
2. So từng tin với dòng đang có. Chỉ ghi tin mới, tin đổi cột, và tin cho nghỉ. Danh sách mã tin đưa cho bước cho nghỉ là danh sách đủ.
3. Phát biểu: chỉ ghi dòng chưa có. Việc rút vẫn tính trên tập đủ bài.
4. Chỉ phân xử lại tin có thay đổi.
5. Không có bài mới từ lượt trước thì thoát ngay.

Bộ đọc không đổi nên không sinh kết quả khác lượt đầy đủ. Cái tiết kiệm là phần ghi.

**Chưa biết:** 181 giây chia thế nào giữa đọc, gom và ghi. Đo trước khi chốt (mục 6). Nếu phần đọc và gom đã trên 2 phút thì hướng này
không đủ nhanh; khi đó báo lại và dừng ở Cổng Phạm vi.

Lối không chọn: chỉ xử lý bài mới cùng cụm liên quan. Nhanh hơn, nhưng phải viết lại bốn chỗ ở mục 2, dễ ẩn nhầm tin.

## 4. Cách chạy

- Lệnh mới ở `pipeline/lib/transform-lo-nho.mjs`; khoá một người ghi dùng chung với `transform-zalo` (`pg_try_advisory_lock`). Bận thì bỏ
  lượt, thoát 0, in một dòng.
- `transform-zalo.mjs` chỉ thêm chỗ móc. Không đổi `matchPhuong` (PL38 gọi). Không sửa `write-offers`, `offer-key`, `assert`.
- Lượt 00:00 và lượt nhanh vẫn chạy đầy đủ, làm lưới an toàn.
- Lịch: lượt nạp đang giữ phần đầu của `zalo-import-daily.sh`, là phần của ZCode. Muốn transform chạy **trong lúc** nạp thì cần một dịch vụ
  riêng (`com.oneinvest.transform-lo-nho`). Cần lời riêng của Mạnh. Không có thì TT3 chỉ rút phần transform của lượt 15 phút.

## 5. Bảng phủ ca

Số đếm và cột «ai đọc phía sau»: phiếu cơ hội, mục «Bảng phủ ca». Bổ sung:

| Ca | Phải ra |
|---|---|
| bài mới trùng khoá gom của tin cũ | cùng mã tin, số bài tăng |
| bài mới làm hai tin nhập lại | bằng lượt đầy đủ |
| bài mới làm tin tách | bằng lượt đầy đủ |
| tin không có bài mới | không dòng nào bị ghi |
| bài tìm mua, rổ, quảng cáo | không thành tin |
| chạy lô hai lần | lần hai không đổi dòng nào |
| lô chạy khi lượt đầy đủ đang chạy | lô bỏ lượt |
| không có bài mới | thoát ngay, không mở giao dịch ghi |

## 6. Đo trước khi chốt

Một lượt `runTransformZalo` trong giao dịch READ ONLY, câu ghi được thay bằng câu trả rỗng; ghi giờ từng bước. Chạy sau khi U1 nhả s4
(GS cho phép, khoảng 23:53Z).

## 7. Chưa tính tới

Đẩy cloud (HT10), bước nạp S03 và nạp đêm (ZV), đọc gộp (TT2).
