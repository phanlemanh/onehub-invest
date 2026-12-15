# Áp cloud TS1 — ba cột hướng, nội thất, pháp lý theo tin đăng

Lời riêng của Mạnh cho phần cloud (Hỏi-2, Cổng Phạm vi 05/12, sổ d-20261205T133044Z-12), nguyên văn: «có, áp sau khi gộp theo tờ áp».
Lời này phủ đúng tờ này: DDL ba cột trên `public.sale_offers` của Supabase và lượt sync thường gửi ba cột. Không phủ việc khác trên
cloud. Trong vòng phát triển không lệnh nào ở đây được chạy (AC-9). Phần máy thu (migration 169, chạy lại transform S06) ở
`../ap-may-thu/ap.md` và áp TRƯỚC tờ này: cloud chỉ có giá trị khi máy thu đã có ba cột.

## Lệnh áp

Sau khi PR gộp, từ `main`, sau khi tờ áp máy thu đã áp và kiểm xong.

1. Chọn lúc giữa hai lượt sync: dòng cuối của `pipeline/logs/cloud-sync.log` là «sync xong» hoặc «SYNC FAIL», và
   `pgrep -fl 'sync-cloud|cloud-sync'` rỗng. ALTER TABLE giữ khoá ACCESS EXCLUSIVE trên bảng; chạy chồng pha tráo của sync là chờ
   khoá nhau.
2. Chạy tệp DDL qua Management API, một lời gọi, kèm `SET lock_timeout = '5s';` ở đầu thân câu (không lấy được khoá thì dừng, chạy
   lại ở khe kế):

   ```sql
   SET lock_timeout = '5s';
   -- nguyên thân _acceptance/thuoc-tinh-nguon-s06/ap-cloud/169_cloud_sale_offers.sql
   ALTER TABLE public.sale_offers ADD COLUMN IF NOT EXISTS direction_faces text;
   ALTER TABLE public.sale_offers ADD COLUMN IF NOT EXISTS furnished text;
   ALTER TABLE public.sale_offers ADD COLUMN IF NOT EXISTS documents_available text;
   ```

3. Không sync tay. Lượt sync thường kế tiếp tự gửi ba cột: `sync-cloud.mjs` gửi cột chung giữa máy thu và cloud, ba cột đã có
   trong `CLOUD_ALLOW.sale_offers`.

## Số chạy thử

Từ lượt M5 của E3 (bản chép DB máy thu, đã áp 169 và chạy lại transform S06), số tin S06 sống có từng cột. Cloud nhận đúng tập
tin sống của view `sale_offers`, nên số trên cloud sau lượt sync đầu phải bằng số máy thu đo ngay trước lượt ấy:

| Cột | Số chạy thử (M5) |
|---|---:|
| `direction_faces` | 26.719 |
| `furnished` | 78.334 |
| `documents_available` | 76.026 |

Đếm bằng đúng câu ở «Lệnh kiểm sau» (view `sale_offers`, `source = 'S06'`) trên DB lượt M5 06/12 sau khi áp 169 và chạy lại transform
S06 (cùng lượt với tờ áp máy thu). Cùng DB lượt ấy, `sync-cloud-che.test.mjs` qua 20/20 ca, 0 bỏ qua: ba cột mới không làm lộ tên
nguồn ở bước che.

## Sao lưu trước

Ba cột mới, không cột nào cũ bị đổi, không dòng nào bị xoá. Ghi lại ngay trước khi áp (chỉ đọc):

```sql
SELECT count(*) AS dong, count(*) FILTER (WHERE source = 'S06') AS s06 FROM public.sale_offers;
SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sale_offers' ORDER BY ordinal_position;
```

## Cách lùi

```sql
SET lock_timeout = '5s';
ALTER TABLE public.sale_offers DROP COLUMN IF EXISTS direction_faces,
  DROP COLUMN IF EXISTS furnished, DROP COLUMN IF EXISTS documents_available;
```

Cũng chạy giữa hai lượt sync. App dò cột (`hasOfferAttrs` trong `app/src/lib/offers-public.ts`): vắng cột thì Trang tin bỏ ba dòng,
như trước hàng. Lượt sync sau đó tự thôi gửi ba cột (không còn là cột chung).

## Lệnh kiểm sau

Sau lượt sync «sync xong» đầu tiên kể từ lúc áp, cùng một câu trên máy thu (view `sale_offers`, chỉ đọc) và trên cloud:

```sql
SELECT count(*) FILTER (WHERE direction_faces IS NOT NULL) AS huong,
       count(*) FILTER (WHERE furnished IS NOT NULL) AS noi_that,
       count(*) FILTER (WHERE documents_available IS NOT NULL) AS phap_ly
  FROM public.sale_offers WHERE source = 'S06';
```

Hai bên phải bằng nhau từng cột, và gần số chạy thử. Lệch thì dừng và báo GS, không tự sửa cho khớp. Rồi mở một Trang tin S06 trên
Invest cloud có đủ ba trường: khối Thông số hiện bốn dòng «… · theo tin đăng».
