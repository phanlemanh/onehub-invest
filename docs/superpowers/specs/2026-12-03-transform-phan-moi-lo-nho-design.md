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

## 3. Hướng chọn: lối A (GS phán 03/12)

Chạy NGUYÊN transform hiện có, theo lịch riêng, không chờ nạp xong. Không viết đường ghi tin mới. Lối B («chỉ ghi phần đổi») bị bỏ: phản biện
ra 1 P0 và 7 P1, để bớt khoảng 50 giây chưa đo.

## 4. Cách chạy

Tệp mới `pipeline/lib/transform-lo-nho.mjs`, gọi là **lô**. Dịch vụ nền `com.oneinvest.transform-lo-nho` gọi nó mỗi 60 giây; lô tự quyết có chạy:

1. Chưa đủ 3 phút từ lúc lượt trước KẾT THÚC → thoát 0.
2. Đã đủ số lượt hay số giờ tính của ngày (mục 5) → thoát 0, ghi sổ «chạm trần».
3. Khoá s4 đang có lượt chấm (đọc `chu.json`, còn hạn thuê) → thoát 0, ghi sổ «nhường s4». Vắng tệp → coi như trống; tệp hỏng → nhường và cảnh báo. Giá: những
   lúc s4 bị giữ dài, bài chờ lượt 15 phút như hôm nay.
4. Không có bài mới → thoát 0, không mở giao dịch ghi. Cách biết: tổng `n_tup_ins + n_tup_upd + n_tup_del` của `stg_zalo_posts` trong
   `pg_stat_user_tables`, đọc TRƯỚC lượt, chỉ lưu sau khi cả ba bước xong (bận hay hỏng thì không lưu). Giao dịch commit trễ làm số đổi sau, nên lượt kế thấy. Thống kê bị đặt lại
   làm số khác đi, nên chạy thừa một lượt, không bỏ sót. Ghi lại không đổi gì, hay bài S05, cũng làm chạy thừa; sổ đếm số lượt.
5. Chạy ba bước nối nhau như chuỗi hiện có (không chen gì giữa): `transform-zalo.mjs` (trong đó có gắn toà, gắn căn), `phuong-tu-du-an.mjs --ghi
   --noi-tiep`, `transform-media.mjs S03 S05`. `refresh-bait-gap` và `xep-hang-gia` để lượt 15 phút. `lock_timeout` 10 giây như lượt nhanh.

**Một lượt transform tại một thời điểm.** Khoá có sẵn của bộ nạp (`apify-daily.state.lock`) được giữ suốt lúc nạp, dùng nó thì lô lại phải chờ nạp. Nên
thêm khoá DB kiểu `pg_try_advisory_lock` (kiểu kho đã dùng) ngay đầu `main()` của `transform-zalo.mjs`, trước BEGIN, giữ tới sau gắn căn. Lô giữ chính khoá ấy suốt cả ba bước; transform con chạy với biến
môi trường báo khoá đã có, gặp khoá lạ thì thoát mã 76:

| Ai gặp khoá | Làm gì |
|---|---|
| lô | thoát 0, ghi sổ «bỏ lượt» |
| lượt nhanh (`S03_LUOT_NHANH=1`) | thoát 0, in «bỏ lượt: lô đang chạy», bỏ luôn bước phường và ảnh; không tính vào sổ 8 lượt đụng khoá |
| lượt 00:00 | chờ tối đa 10 phút, rồi thoát khác 0 (JOB FAIL). Không bao giờ bỏ |
| chạy tay | như lượt 00:00 |

Khoá là khoá phiên: tiến trình chết thì DB tự nhả. Đối với `matchPhuong`, `write-offers`, `offer-key`, `assert`: không sửa.

## 5. Trần tải (khai trước)

Tối đa 200 lượt và 6 giờ CPU của tiến trình node mỗi ngày giờ VN; chạm trần thì ngừng tới 00:00. Căn cứ, SUY: ban ngày 15 giờ, mỗi vòng khoảng 6 phút là
150 lượt; phần tính trong bộ nhớ đo 88–98 giây, 150 lượt là khoảng 4 giờ. Chưa đo CPU thật của DB.

## 6. Bài chờ bao lâu (SUY, chưa đo)

Bài tới ngẫu nhiên trong vòng «chạy R phút, nghỉ 3 phút». Chờ p90 = 0,9 × (R + 3) + R:

| R | p90 | nhiều nhất |
|---|---|---|
| 2,5 phút (bản chép 142–154 giây) | 7,5 phút | 8 phút |
| 3,0 phút (máy thu trung vị 181 giây) | 8,4 phút | 9 phút |
| 4,7 phút (máy thu p90 280 giây) | 11,6 phút | 12,4 phút |

Nhịp gọi 60 giây có thể thêm tới 1 phút. Lúc máy bận thì **vượt 10 phút**. Cả ngày có đạt không chỉ biết sau khi áp. Không tính lúc lô nhường s4.

## 7. Thước

`scripts/do-nap-thanh-tin.mjs` (chỉ đọc). Bảng nạp không ghi giờ vào, nên mỗi lần dịch vụ gọi lô, lô ghi một dòng mốc (giờ, mã giao dịch lớn nhất của DB)
vào sổ ở `pipeline/logs/`. Giờ vào của bài lấy theo mốc TRƯỚC nó, nên số báo dài hơn thật tối đa một nhịp gọi; không bao giờ ngắn hơn thật. Trước khi có
sổ: ước theo mã giao dịch như 02/12, in kèm chữ «ước».

## 8. Số đo (03/12, 14:30–14:36Z)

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
- Không đo: COMMIT thật, gắn toà, gắn căn. Chỉ hai lượt, chưa đủ để nói p90.

## 9. Chưa tính tới

Đẩy cloud (HT10), bước nạp S03 và nạp đêm (ZV), đọc gộp (TT2).
