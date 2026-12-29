# HT86 — thước TT1 theo kịp chữ giữ chỗ

Hàng HT86, giám sát đợt `msd-nam-vong` giao 23/12. Nối tiếp `2026-11-30-thuoc-dang-den-invest-theo-nguon-design.md`.

## 1. Chỗ hỏng, đã đo

Từ 02/12 (GC3, `c9907b881`) cổng Invest cho hiện tin S03 thiếu m² khi có dải diện tích suy ra. `VISIBLE` trong
`app/src/lib/offers-public.ts` mang mã giữ chỗ `__DIEN_TICH__`, `truyVan` thay khi chạy. Thước không theo:

1. **Câu đo cũ.** `pipeline/sql/460_thuoc-do-tre.sql` vẫn đòi `o.area_m2 > 0`. Đo trên DB máy thu 07:17 VN 23/12, S03, bảy ngày trọn
   16–22/12: thước đếm 669 tin đã hiện, theo điều kiện của cổng là 1.151. Thiếu 482 tin (42%), nằm nhầm ở cột «chưa hiện».
2. **Ca so tập không chạy được.** Ba ca E3 của `scripts/thuoc-dang-den-invest.db.test.mjs` đỏ `42703 column "__dien_tich__" does not
   exist` vì hàm rút `VISIBLE` không thay mã giữ chỗ. Chỉ thay chữ thì ca xanh lại mà câu đo vẫn sai: đồ thử chưa có tin nào mang dải.
3. **Không ai thấy.** Thiếu `DB_THU_CONTAINER` thì tệp ca thoát 0 trước khi khai ca nào. Nhật ký CI của main (lượt 51166739061, 23/12)
   ghi `✔ scripts/thuoc-dang-den-invest.db.test.mjs`, không tên ca, không vào số «skipped».

Luật tin nào hiện của cổng không sai và không đổi.

## 2. Mốc «đủ trường» của tin mang dải (Hỏi-1)

Tin thiếu m² chỉ hiện được khi dải đã có. Mốc hiện dùng là dữ kiện trường đầu tiên, sớm hơn dải rất nhiều với tin đăng trước đợt suy
dải bổ sung. Hai phép đo độc lập khớp nhau:

| Ngày đăng | Tin mang dải | Dải đến sau dữ kiện đầu, trung vị |
|---|---|---|
| 16/12 | 64 | 7.240′ (5 ngày) |
| 18/12 | 90 | 4.488′ (3,1 ngày) |
| 20/12 | 52 | 1.518′ (25 giờ) |
| 21/12 | 67 | 92′ |
| 22/12 | 107 | 2′ |

Nhật ký đồng bộ: `offer_area_band` trên cloud có 581 dòng cuối ngày 20/12, 3.981 dòng cuối ngày 21/12. Tức là các tin ấy lên cổng
ngày 21/12, không phải 35 phút sau khi đăng.

| S03, 16–22/12 | Tin đã hiện | Chờ sync | p50 theo ngày | p90 theo ngày |
|---|---|---|---|---|
| Thước hôm nay | 669 | 0 | 34–48′ | 47–148′ |
| Đếm đủ tin, giữ mốc cũ | 1.151 | 0 | 34–48′ | 49–149′ |
| Đếm đủ tin, mốc tính cả dải (khuyến nghị) | 1.134 | 17 | 42–57′ | 72–7.463′ |

Khuyến nghị: mốc = muộn hơn giữa dữ kiện đầu tiên và dữ kiện dải đầu tiên. Lối kia in p90 đẹp cho tin thật ra chờ năm ngày.
Tin có m² đọc thẳng từ bài không đổi. Dải bị rút rồi suy lại thì lấy lần đầu (kể cả dòng đã rút).

## 3. Thiết kế

- **`460_thuoc-do-tre.sql`**: điều kiện diện tích thành `(o.area_m2 > 0 OR EXISTS (… offer_area_band …))`, đúng câu của app. `ung_vien`
  thêm cờ «không m²»; khối `s03` lấy hai mốc trong một lần quét dữ kiện (bản thử quét hai lần mất 208 s, trần của lệnh là 120 s).
- **Ca so tập (E3)**: hàm rút `VISIBLE` đọc cả vế thay của app, thay mọi mã giữ chỗ, còn sót `__…__` thì đỏ và nêu tên. Phần rút chuỗi là
  hàm thuần, có ca riêng không cần DB nên CI luôn chạy. Đồ thử thêm bốn tin: có dải; dải nhưng một bài mang nhãn ý định khác rao bán;
  thiếu m² không dải; S06 thiếu m².
- **Ca DB chạy thật**: tệp ca tự dựng DB riêng `oneinvest_suite_tt1_<pid>` từ migration (đo: 9 s kể cả dựng cụm) rồi xoá, ở ba nơi:
  - cụm dùng một lần của `db-thu.sh --chay-trong` (như hôm nay);
  - bước `scripts` của lượt chấm, DB `oneinvest_ci_scripts_<pid>`;
  - job `scripts` của CI GitHub (`GITHUB_ACTIONS=true`), trên Postgres của job.

  Dùng DB riêng chứ không dùng chung DB của bước: tệp này ghi thật, các tệp khác chạy song song sẽ lệch số.
- **CI GitHub mà không dựng được DB**: đỏ, không bỏ qua.
- **Máy khác không có nơi dựng DB**: từng ca vẫn được khai với `skip` kèm lý do, nên tên ca hiện ra và số «skipped» tăng. Không bao giờ nối
  `oneinvest`.
- **Ca canh**: quét `scripts/*.test.mjs`, tệp nào gọi thoát trước khi khai ca (đọc cây cú pháp, không quét chữ) thì phải có tên trong danh sách khai. Hôm nay danh sách có
  `check-freshness.test.mjs` và `nhip-song-db.test.mjs`: hai tệp ấy chạy thật ở lượt chấm, chỉ vắng trên GitHub.
- **Phép đo trên dữ liệu thật** (`thuoc-dang-den-invest-that.mjs`, E9 của hồ sơ cũ): số nền gõ tay hết hạn 07/12 nên E9 nay luôn đỏ. Thay
  bằng câu nền tính lại lúc chấm, viết độc lập: lấy từng tin theo `VISIBLE` của app rồi tính phân vị bằng JS, đọc cùng một ảnh chụp DB với thước. Số tin phải bằng tuyệt đối. AC-9 của hồ sơ cũ đã cho lối
  này («quá hạn thì chụp lại số nền lúc chấm bằng câu nền»). Biên 10% chỉ giữ cho p50 và p90.

## 4. Bảng phủ ca

Đếm trên DB máy thu 23/12, tin S03 đăng 16–22/12. Ai đọc phía sau: phiên giám sát và lượt đo hằng ngày; không màn nào của app đọc.

| Diện tích của tin | Dải | Số tin hiện được | AC |
|---|---|---|---|
| có m² | không xét | 669 | AC-1, AC-2 |
| thiếu m² | có, dải đến sau dữ kiện đầu | 482 | AC-1, AC-2 |
| có m² | tin còn mang dữ kiện dải (view đòi thiếu m² nên không có dòng dải) | gộp ở dòng đầu | AC-1, AC-2 |
| thiếu m² | có, một bài mang nhãn khác rao bán | 0 (view loại) | AC-1 |
| thiếu m² | không | 0 (đúng là chưa hiện) | AC-1 |
| S06 thiếu m² | view chỉ có S03 | 0 | AC-1 |

## 5. Ngoài phạm vi

- Đổi điều kiện hiện của cổng, thước 15′/60′ hay 30′/120′.
- Làm dải đến sớm hơn. Từ 22/12 dải đến sau 2 phút với phần lớn tin.
- Cho `check-freshness.test.mjs` và `nhip-song-db.test.mjs` chạy trên GitHub.
- Sửa cùng lỗi ở `pipeline/` (các tệp ấy chạy trên cụm dùng một lần nên không bị che).
