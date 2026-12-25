# Hồ sơ áp — tran-chung-tien-model

> **Điều kiện gộp: gộp sau GT17, và chỉ khi áp được migration 183 trong cùng ngày, trước 00:00 giờ Việt Nam.** Gộp trước GT17 thì bằng chứng
> của GT6 và GT17 thành cũ (nhánh này đổi bảy tệp `pipeline/lib` trong `paths` của chúng). PR 855 đã vào main.
> **Đổi thứ tự 25/12, sáng, giám sát xếp:** việc này gộp TRƯỚC BT21, ngay sau DA83 (tối 24/12 xếp ngược lại). Lý do: BT21 phải chạy trọn làn
> chấm trên Mac mini sau buổi áp GT17 đêm 25/12, nên chờ nó thì việc này trễ thêm một ngày. Hai việc không dùng mã của nhau.
> Khung giờ: **sáng 26/12**, sau buổi áp GT17 và lượt chấm đêm (giám sát lùi từ chiều 25/12, vì lượt ghim lại `model-may-sang-haiku` chưa có
> lời Mạnh về ảnh giả tới 12:15). Gộp và áp trong cùng ngày. Kéo mã trước khi áp thì mọi lời gọi model trên máy thu bị từ chối; để tới 00:00 thì đêm ấy không đọc bài
> nào. Chi tiết: mục «Gộp và áp lên máy thu» của kế hoạch.

| Bước | Việc | Ai |
|---|---|---|
| 1 | PR 855 (GT17, GT6) và DA83 vào main; BT21 gộp sau việc này | giám sát |
| 2 | Lấy main vào nhánh một lần bằng merge khi giám sát gọi, chạy lưới trước-gộp, đẩy, chờ CI xanh | dãy P5 |
| 3 | Gộp PR trên GitHub, **chưa kéo** main về checkout chính | giám sát |
| 4 | Sao lưu (mục 3) | người áp |
| 5 | Áp 183 từ commit vừa gộp, kiểm số dòng (mục 1) | người áp |
| 6 | Đẩy bộ xử lý cảnh báo mới sang kho nhận (mục 1). Mạnh cho đẩy 24/12, dòng sổ `d-20261224T151646Z-43` | người áp |
| 7 | Kéo main về checkout chính | giám sát |
| 8 | Kiểm sau (mục 5) | người áp |

Mọi lệnh dưới đây chạy trên máy thu.

## 1. Lệnh áp

Sau khi PR gộp, **chưa kéo main**. `<sha>` là commit gộp; tệp SQL đọc thẳng từ commit ấy.

```bash
git -C ~/dev/onehub-invest fetch origin main
```

```bash
(set -o pipefail; git -C ~/dev/onehub-invest show <sha>:db/migrations/183_tran_chung_tien_model.sql | docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1)
```

`pipefail` là bắt buộc: gõ sai `<sha>` thì `psql` nhận đầu vào rỗng và vẫn thoát 0.

**Kiểm trước khi kéo mã.** Lệnh dưới phải ra khoảng 52 dòng và số USD gần mục 2:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -c "SELECT count(*) AS dong, round(sum(chi_usd), 4) AS usd FROM ai_spend WHERE trang_thai = 'nap-lai'"
```

Báo lỗi thiếu bảng, ra 0 dòng hay lệch xa thì **dừng, không làm tiếp**, báo giám sát.

**Đẩy bộ xử lý cảnh báo, trước khi kéo main.** Kho nhận `phanlemanh/onehub-canh-bao` có danh sách khoá riêng, chưa biết bốn khoá `tran-tien-…`. Kéo
mã trước thì cảnh báo trần gửi trong quãng ấy bị kho nhận bỏ, trong khi máy thu đã ghi là gửi. Tệp lấy thẳng từ commit vừa gộp:

```bash
(set -o pipefail; git -C ~/dev/onehub-invest show <sha>:scripts/canh-bao-day/cai-xu-ly.mjs > <bản sao kho nhận>/.github/canh-bao/xu-ly.mjs)
```

```bash
git -C <bản sao kho nhận> diff --numstat
```

Lệnh sau phải ra đúng một dòng: `1  1  .github/canh-bao/xu-ly.mjs`. Khác thế thì dừng, hỏi Mạnh: lời cho đẩy chỉ phủ một dòng của tệp này. Đúng thì
commit và đẩy ở kho ấy. Bộ xử lý mới nhận mọi khoá cũ. Lùi: hoàn lại commit ấy ở kho nhận.

Xong thì kéo mã:

```bash
git -C ~/dev/onehub-invest pull --ff-only origin main
```

Áp chạy lại lần nữa không đổi gì (E11): bước nạp tiền tháng chỉ chạy khi `ai_spend` chưa có dòng nào. Vì thế phải áp trước khi mã mới chạy; nếu
có lời gọi vào bảng trước lần nạp đầu thì tiền từ đầu tháng không được nạp và trần tháng tính thiếu.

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

Lệnh này phải thoát 0 (gõ `echo $?` ngay sau); mã khác 0 thì bản sao lưu cụt, dù lệnh kiểm dưới vẫn in đủ hai dòng. Kiểm bản sao lưu đọc được
và có đủ hai bảng:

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
(set -o pipefail; git -C ~/dev/onehub-invest show <sha>:db/migrations/lui/lui-183.sql | docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1)
```

Để yên bảng `ai_spend` sau khi trả mã cũng được: mã cũ không đọc nó. `ai_model_prices` thì khác: bản cũ của trang Cuộc gọi AI đọc giá là đồng.

## 5. Lệnh kiểm sau

So với mục 2, kèm bảng giá:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -c "SELECT count(*) AS dong, round(sum(coalesce(chi_usd, giu_usd)), 4) AS usd FROM ai_spend WHERE trang_thai = 'nap-lai'" -c "SELECT model, gia_vao, gia_ra, don_vi FROM ai_model_prices ORDER BY model"
```

Sau lượt đọc bài đầu tiên bằng mã mới, so hai sổ từ lúc **kéo main xong** (`<lúc kéo>` dạng `2026-12-25 09:10+07`). Hai cột phải bằng nhau, trừ
ba ca làm cột sau lớn hơn: lời gửi lại nhiều lần (mỗi lần gửi một dòng ở `ai_spend`), agent nhiều bước (một dòng `ai_calls`, mỗi bước một dòng
`ai_spend`), và lời hết trần giữa các lần gửi lại (không có dòng `ai_calls`). Lời của mã cũ chạy giữa lúc áp và lúc kéo main chỉ có ở `ai_calls`,
không vào trần: đẩy bộ xử lý rồi kéo main ngay sau khi kiểm xong để quãng ấy còn vài phút:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -c "SELECT (SELECT count(*) FROM ai_calls WHERE at >= '<lúc kéo>') AS so_goi, (SELECT count(*) FROM ai_spend WHERE trang_thai IN ('giu', 'chot') AND luc >= '<lúc kéo>') AS so_tien"
```

Rồi mở `/ops/ai-calls` trên máy thu: đầu trang có «Hôm nay … / 20 USD» và «Tháng này … / 500 USD»; nhật ký lượt đọc không có dòng
`không xét được trần tiền model`.
