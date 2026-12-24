# Hồ sơ áp — tran-chung-tien-model

> **Điều kiện gộp: chỉ gộp khi áp được migration 183 trong cùng ngày, trước 00:00 giờ Việt Nam.** Khung giờ: 09:00–11:00, dự phòng 19:00–21:00;
> trễ quá 21:00 thì dời sang hôm sau. Thứ tự: gộp, sao lưu, áp 183 từ commit vừa gộp, rồi mới kéo main về checkout chính. Kéo mã trước khi áp thì
> mọi lời gọi model trên máy thu bị từ chối; để tới 00:00 thì đêm ấy không đọc bài nào. Chi tiết: mục «Gộp và áp lên máy thu» của kế hoạch.

**Việc kèm theo, làm trước khi kéo main:** kho nhận cảnh báo `phanlemanh/onehub-canh-bao` có bộ xử lý riêng, chưa biết bốn khoá `tran-tien-…`.
Chép lại bằng `node scripts/canh-bao-day/cai.mjs xuat-workflow --dich <bản sao kho nhận>` rồi commit và đẩy ở kho ấy. Bỏ bước này thì trần vẫn
chặn đúng, nhưng cảnh báo 80% và chạm trần không thành issue. Bộ xử lý mới nhận mọi khoá cũ, nên đẩy trước không ảnh hưởng gì.

Làm đúng thứ tự: mục 3 (sao lưu), mục 1 (áp, rồi kéo main), mục 5 (kiểm). Mọi lệnh chạy trên máy thu.

## 1. Lệnh áp

Sau khi PR gộp, **chưa kéo main**. `<sha>` là commit gộp; tệp SQL đọc thẳng từ commit ấy.

```bash
git -C ~/dev/onehub-invest fetch origin main
```

```bash
git -C ~/dev/onehub-invest show <sha>:db/migrations/183_tran_chung_tien_model.sql | docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1
```

Lệnh thoát 0 thì chép bộ xử lý sang kho nhận (đoạn trên), rồi kéo mã:

```bash
git -C ~/dev/onehub-invest pull --ff-only origin main
```

Áp chạy lại lần nữa không đổi gì: bước nạp tiền tháng chỉ chạy khi bảng chưa có dòng nạp lại nào (E11).

## 2. Số chạy thử

Đo 24/12 trên bản chép DB máy thu ở M5 (`rang/chay.sh ap`):

| Số | Giá trị |
|---|---|
| Lời gọi của tháng 12 trong `ai_calls` | 97.712 |
| Dòng nạp lại vào `ai_spend` (gom theo ngày, việc, model) | 52 |
| Tiền tháng 12 nạp lại | 126,63 USD, trong đó đọc gộp 125,62 USD |
| Áp hai lần | tổng không đổi |
| `ai_calls` trước và sau | giống nhau từng dòng (băm) |

Số thật sẽ cao hơn theo số lời gọi từ lúc chép tới lúc áp, vài USD mỗi ngày. Áp ở tháng Một thì tiền nạp lại chỉ tính lời của tháng Một. Lệch vì lý do
khác thì dừng và báo giám sát.

## 3. Sao lưu trước

```bash
mkdir -p ~/onehub-backups/db && (umask 077; docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -t ai_calls -t ai_model_prices -Fc > ~/onehub-backups/db/ai_calls-gia-truoc-ht87-$(date -u +%Y%m%dT%H%M%SZ).dump)
```

Kiểm bản sao lưu đọc được và có đủ hai bảng:

```bash
f=$(ls -t ~/onehub-backups/db/ai_calls-gia-truoc-ht87-*.dump | head -1); docker exec -i one-invest-db pg_restore -l < "$f" | grep "TABLE DATA"
```

Mong đợi hai dòng: `ai_calls`, `ai_model_prices`.

## 4. Cách lùi

Trả mã trước, trả bảng sau. Mã HT87 mà thiếu bảng thì mọi lời gọi model bị từ chối.

1. Áp hỏng khi chưa kéo main: migration nằm trong một giao dịch nên DB không đổi. Giữ mã cũ, báo giám sát.
2. Đã kéo main mà phải lùi: gộp một PR hoàn lại, kéo main về checkout chính.
3. Sao lưu sổ tiền rồi chạy tệp lùi. Bước này xoá bảng `ai_spend`, nên cần lời riêng của Mạnh:

```bash
(umask 077; docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -t ai_spend -t ai_model_prices -Fc > ~/onehub-backups/db/ai_spend-truoc-lui-ht87-$(date -u +%Y%m%dT%H%M%SZ).dump)
```

```bash
git -C ~/dev/onehub-invest show <sha>:db/migrations/lui/lui-183.sql | docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1
```

Để yên bảng `ai_spend` sau khi trả mã cũng được: mã cũ không đọc nó. `ai_model_prices` thì khác: bản cũ của trang Cuộc gọi AI đọc giá là đồng.

## 5. Lệnh kiểm sau

Ngay sau khi áp, so với mục 2:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -c "SELECT count(*) AS dong, round(sum(coalesce(chi_usd, giu_usd)), 4) AS usd FROM ai_spend WHERE trang_thai = 'nap-lai'" -c "SELECT model, gia_vao, gia_ra, don_vi FROM ai_model_prices ORDER BY model"
```

Sau lượt đọc bài đầu tiên bằng mã mới, so hai sổ từ lúc áp (`<lúc áp>` dạng `2026-12-25 09:10+07`). Hai cột phải bằng nhau, trừ lời gửi lại nhiều lần,
mỗi lần gửi một dòng ở `ai_spend`:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -c "SELECT (SELECT count(*) FROM ai_calls WHERE at >= '<lúc áp>') AS so_goi, (SELECT count(*) FROM ai_spend WHERE trang_thai IN ('giu', 'chot') AND luc >= '<lúc áp>') AS so_tien"
```

Rồi mở `/ops/ai-calls` trên máy thu: đầu trang có «Hôm nay … / 20 USD» và «Tháng này … / 500 USD»; nhật ký lượt đọc không có dòng
`không xét được trần tiền model`.
