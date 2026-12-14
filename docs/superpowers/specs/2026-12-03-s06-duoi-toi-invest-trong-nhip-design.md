# PL38 — tin S06 thu đuôi thành tin ngay, không chờ hai lượt mỗi ngày

Ngày: 2026-12-03 · Hạng: T2 · Mốc: MSV2 (07/12) · Phiếu: `_acceptance/s06-duoi-toi-invest-trong-nhip/opportunity.md`

## 1. Vấn đề

Bộ thu đuôi S06 lấy tin về khoảng 15 phút sau khi đăng. Bước biến tin thô thành tin (`transform-chotot.mjs`) chỉ chạy 05:30 và 14:00, mỗi
lượt 295–546 giây, đọc lại 161.660 tin thô. Tin vì vậy nằm chờ: 859 tin, lâu nhất 875 phút (02/12 22:29Z).

## 2. Cách làm

Thêm chế độ `node pipeline/transform-chotot.mjs --phan-moi`, gọi tắt là **lượt nhỏ**. Mỗi lần chạy:

1. **Chọn tin cần ghi.** Tin thô đủ giá và m², loại bán hay thuê, chưa có bản ghi tin. Cũ trước, tối đa 2.000 tin một lượt. Không nhớ
   trạng thái ở tệp nào: lượt trước hỏng thì lượt sau tự lấy lại. Tin cũ đổi giá không lấy: bộ thu đuôi bỏ tin đã có
   (`collect-s06-duoi.mjs:5`), nên giá mới chỉ về ở lượt thu đủ, và lượt ấy chạy luôn lượt đầy đủ cùng bước xếp hạng giá.
2. **Ghi bằng đúng thân của lượt đầy đủ.** `runTransformChotot(client, { listIds })`. Không truyền `listIds` thì y như hôm nay.
3. **Thu hẹp bốn bước quét toàn bảng** vào tập tin của lượt (bảng dưới).
4. **Một giao dịch.** Hỏng giữa chừng thì không dòng nào được ghi.
5. **Nhường lượt đầy đủ.** Lượt nhỏ xin khoá tư vấn của Postgres, không được thì in một dòng và thoát 0. Lượt đầy đủ chờ khoá ấy rồi chạy.
   Khoá nằm ở `main()`, không ở thân hàm, nên test bọc giao dịch không đổi. Trần chờ khoá dòng 10 giây, trần một câu 60 giây: quá thì thoát 1.

| Bước của thân | Lượt đầy đủ | Lượt nhỏ |
|---|---|---|
| Đọc tin thô | mọi tin | tin trong tập |
| Rút đường mang số (`rutDuongCoSo`) | mọi tin S06 | tin trong tập |
| Rút phát biểu mang tên nguồn, trần 50 | mọi tin S06 | tin trong tập; trần giữ 50 |
| Gán số người bán (`ganSdtS06`) | mọi tài khoản | tin trong tập, cộng mọi tin của tài khoản có mặt trong tập (02/12: 624 tài khoản, 27.222 tin); tin không mã tài khoản vẫn được gán số của chính nó |

Gán số phải lấy cả tài khoản: một tin mới có số làm thay đổi tin khác cùng tài khoản; nếu chỉ lấy tin mới thì số ghép sai tới lượt đầy đủ.

`rutDuongCoSo` nằm ở `pipeline/lib/sdt-trong-chuoi.mjs` và câu gán số ở `pipeline/gan-sdt-s06.mjs`. Cả hai nhận thêm một tham số tuỳ chọn;
không truyền thì câu lệnh y nguyên.

## 3. Ai gọi

Một dòng ở cuối `scripts/thu-duoi-s06.sh`, chạy mỗi 5 phút. Tệp của làn thu (ZCode): giao qua LL sau khi PL38 gộp. PL38 không sửa tệp ấy.
Dòng gọi chạy cả khi vòng không có tin mới, để vét tin tồn. Vòng thoát sớm vì nạp ngày đang chạy thì không gọi; lượt đầy đủ lo phần ấy.
PL38 gộp mà chưa có dòng gọi thì không đổi gì trên máy thu.

## 4. Không làm

Căn (`resolve-properties`), ảnh, hạng giá, giá ảo của tin mới: vẫn chờ lượt đầy đủ. Đó là Hỏi-2, Mạnh chọn. Bảng ảnh không lên cloud (`sync-cloud.mjs:750`), trang tin Invest
hôm nay không đọc ảnh S06, nên thiếu ảnh chưa thấy ở Invest mà thấy ở Ops máy thu. Invest không đòi các thứ ấy để hiện tin
(`offers-public.ts`, điều kiện `VISIBLE`), nên tin mới hiện trước, hạng giá có sau.

Bộ thu đuôi nay chỉ lấy tin **cho thuê** ở TP.HCM (859/859 tin kẹt là thuê; ghi chú lượt thu `thu-duoi 1000/u`). Tin bán không được
hưởng gì từ PL38 cho tới khi làn thu mở thêm mục. Việc mở là của làn thu, cần lời riêng.

## 5. Bảng phủ ca (DB máy thu, chỉ đọc, 02/12 23:02Z)

| Chiều | Giá trị | Số | Xử |
|---|---|---:|---|
| Tin thô chưa thành tin | TP.HCM thuê: 1050 · 1010 · 1020 · 1030 · 1040 | 286 · 262 · 189 · 118 · 4 | AC-1 |
| | tin bán | 0 | ca cấy, AC-1 |
| Thiếu giá hay m² | | 7.301 | bỏ, như lượt đầy đủ, AC-1 |
| Đã có tin, giá khác tin thô | | 0 | không lấy; ca cấy giữ nguyên, AC-1 |
| Tin không mã tài khoản (toàn bảng) | | 0 | ca cấy, AC-2 |
| Tin của lượt thu đuôi (từ đầu) | 150 lượt | 883 | AC-10 |
| Người bán có số trên chính tin | trong 859 | 0 | ca cấy, AC-2 |
| Ẩn số | trong 859 | 26 | AC-2 |
| Cùng tài khoản với tin đã có số | trong 859 | 524 | AC-2 |
| Phát biểu S06 không có tin | | 0 | ngoài phạm vi, vì không có ca |
| Mã vùng lạ, không ra phường | | chưa đếm | ca cấy, AC-2 (chung hàm với lượt đầy đủ) |

Ai đọc phía sau: `sale_offers` → Invest, data-api (qua `sync-cloud`), Ops, `resolve-properties`.
Chưa đo: thời lượng thật của lượt nhỏ. Chỉ biết câu chọn tin 0,15 giây, câu tìm tin cùng tài khoản 2,5 giây trên máy thu. AC-8 đo.
