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

Mốc tự đặt trước khi đo: phần đọc và gom trên 2 phút thì hướng này không đủ nhanh. Đo ra 91–102 giây (mục 6): đạt.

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

## 6. Số đo (03/12, 14:30–14:36Z)

Bản chép `oneinvest_suite_tt3`, trong `BEGIN … ROLLBACK`, script `probes/do-transform.mjs` ở commit 3b464d40b, dưới khoá s4 của lượt TT3
(khoá mang slug cũ `ngan-bai-da-gop`; GS bảo giữ nguyên). Tải máy 6,3–6,4. Dữ liệu: 321.833 bài, 10.451 tin. Hai lượt, giây:

| Phần | Lượt 1 | Lượt 2 |
|---|---|---|
| Tính trong bộ nhớ (đọc chữ bài, gom) | 97,6 | 88,5 |
| Đọc DB | 4,3 | 2,9 |
| Phân xử (`resolve_offer_fields`) | 26,5 | 26,7 |
| Ghi phát biểu | 20,0 | 19,2 |
| Ghi tin (10.451 câu) | 5,4 | 4,9 |
| Cho nghỉ và ghi khác | 0,3 | 0,2 |
| **Tổng** | **154,2** | **142,4** |

- Chỗ tốn nhất là tính trong bộ nhớ, hơn 60%. Phần ghi và phân xử chừng 51–52 giây.
- Câu ghi phát biểu nặng nhất (14,4–14,5 giây) thêm 0 dòng: tốn giờ mà không đổi gì. Số tin thật sự đổi trong lượt thì chưa đếm.
- SUY, chưa đo: chỉ ghi phần đổi bỏ được gần hết 51–52 giây, còn 91–102 giây một lô. Dưới mốc 2 phút ở mục 3, nên hướng này giữ.
- SUY, chưa đo: lịch 3 phút, lô 100 giây thì bài chờ nhiều nhất chừng 5 phút. Máy bận thì lâu hơn: trên máy thu cả bước transform là
  181 giây (trung vị) và 280 giây (p90).
- Nhớ lại kết quả đọc của bài cũ có thể cắt tiếp phần 88–98 giây. Chưa đo, để ngoài phạm vi trừ khi AC-8 đỏ.
- Không đo: COMMIT thật, gắn toà, gắn căn. Chỉ hai lượt, chưa đủ để nói p90.

## 7. Chưa tính tới

Đẩy cloud (HT10), bước nạp S03 và nạp đêm (ZV), đọc gộp (TT2).
