# Áp 077 lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

Hồ sơ này xin lời riêng của Mạnh để áp **migration 077** (`db/migrations/077_stg_s03_album_meta.sql`) lên **DB máy thu**
(`oneinvest` :5433). 077 thêm một cột cho phép rỗng `stg_zalo_posts.album_meta jsonb` kèm chú thích cột. Không tạo bảng, không đổi
hay xoá dòng nào. **Cloud:** không gì lên cloud, vì bảng `stg_*` không đồng bộ. Hợp đồng `ma-album-s03` ghi 077 ngoài lượt chấm,
áp cần sao lưu và lời duyệt riêng (Out of scope, Notes).

**Điều kiện lúc áp.**

- PR #711 (GT0) đã gộp; checkout chính `~/dev/onehub-invest` đã kéo `main`. Người áp giữ khoá s4 của đợt.
- Ngoài lượt nạp S03 (mỗi 15 phút, 07:00–22:00 giờ VN). `ALTER TABLE` cần khoá độc quyền trên `stg_zalo_posts` trong vài chục
  mili giây; lệnh áp đặt `lock_timeout=5s` nên gặp lượt nạp đang ghi thì tự dừng, không chờ treo. Dừng vì khoá thì chạy lại sau
  lượt nạp.
- Không phụ thuộc thứ tự với lời giao triển khai gateway: bộ nạp mới chịu được DB chưa có cột (AC-5), và cột có sẵn trước khi
  extension mới chạy thì chỉ để rỗng.

## 1. Lệnh áp

Mọi lệnh chạy ở `~/dev/onehub-invest`. `Q` đọc, `P` ghi (máy thu không có `psql` trên host):

```bash
cd ~/dev/onehub-invest
Q(){ docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "$1"; }
P(){ docker exec -i -e PGPASSWORD=oneinvest -e PGOPTIONS='-c lock_timeout=5s' one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -q; }
```

### 1a. Kiểm điều kiện (ghi lại cả ba số)

```bash
git log -1 --format='%H %s'                                                                                  # main, có commit của #711
Q "SELECT count(*) FROM information_schema.columns WHERE table_name='stg_zalo_posts' AND column_name='album_meta'"   # phải 0
Q "SELECT count(*), max(captured_at) FROM stg_zalo_posts"                                                    # ghi lại: N_TRUOC, mốc giờ
```

### 1b. Sao lưu rồi áp 077 (hai lần, lần hai phải sạch)

Sao lưu và áp nối bằng `&&`: sao lưu lỗi hay ra tệp rỗng thì không áp.

```bash
mkdir -p ~/onehub-backups/db && \
F=~/onehub-backups/db/truoc-077-gt0-$(date -u +%Y%m%dT%H%M%SZ).dump && \
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -Fc -t public.stg_zalo_posts oneinvest > "$F" && \
test -s "$F" && ls -la "$F" && \
P < db/migrations/077_stg_s03_album_meta.sql && \
P < db/migrations/077_stg_s03_album_meta.sql && echo "077: áp xong, sao lưu ở $F"
```

Lần hai in `NOTICE: column "album_meta" of relation "stg_zalo_posts" already exists, skipping` — đúng mong đợi, không phải lỗi.

## 2. Số chạy thử

**Chạy thử trên bản chép DB máy thu, 06/12 01:24Z**, U2 dưới khoá s4 (`db/db-thu.sh oneinvest_suite_ap077 --chay`, bản chép từ
bản mẫu dựng từ `oneinvest` lúc 05/12 06:47Z, xoá khi xong; mã tại `2b6d597da`, cây mã bằng `2d15236f5` đã chấm):

| Bước | Kết quả |
|---|---|
| Trước áp | cột `album_meta` 0; `stg_zalo_posts` 339.344 dòng |
| Áp lần 1 | mã 0, 60 ms |
| Áp lần 2 | mã 0, 53 ms, một dòng NOTICE «already exists, skipping» |
| Sau áp | cột `jsonb`, cho phép rỗng; 339.344 dòng (không đổi); 0 dòng có `album_meta` |
| Lùi (`DROP COLUMN IF EXISTS`) | mã 0, 57 ms; cột 0; 339.344 dòng |
| Áp lại sau lùi | mã 0; cột 1 |
| Cả lượt | 12 giây, gồm chép bản mẫu |

**DB máy thu cùng lúc (chỉ đọc):** cột `album_meta` chưa có; `stg_zalo_posts` 345.216 dòng (bản mẫu cũ hơn 18 giờ nên ít hơn
5.872 dòng); bảng 259 MB, DB 9.233 MB. **Mốc so lúc áp:** áp xong số dòng bằng `N_TRUOC` của 1a, 0 dòng có `album_meta`; lệch
thì DỪNG và báo.

## 3. Sao lưu trước áp

Nằm trong chuỗi `&&` ở 1b: `pg_dump -Fc -t public.stg_zalo_posts` ra tệp mới `~/onehub-backups/db/truoc-077-gt0-<UTC>.dump`, phải
khác 0 byte, rồi mới áp. Chỉ sao bảng `stg_zalo_posts` (khoảng 259 MB trong DB) vì 077 chỉ chạm bảng này, theo lệ các lượt áp
một bảng trước (`truoc-the-s06-*`, `truoc-tl66-*`). Tệp nằm trên máy thu, không rời máy.

## 4. Cách lùi

**Cần lời Mạnh lúc lùi.** Chữ ký phủ việc ÁP; lùi chỉ khi Mạnh gõ lời lùi lúc đó.

```bash
echo "ALTER TABLE stg_zalo_posts DROP COLUMN IF EXISTS album_meta;" | P
Q "SELECT count(*) FROM information_schema.columns WHERE table_name='stg_zalo_posts' AND column_name='album_meta'"   # phải 0
Q "SELECT count(*) FROM stg_zalo_posts"                                                                      # không giảm
```

Dòng «Lùi» ở đầu tệp 077 ghi đúng lệnh này. Bộ nạp tự bỏ trường `albumMeta` khi thiếu cột (AC-5), nên lượt nạp sau lùi vẫn chạy.
Mất: giá trị `album_meta` đã ghi từ lúc áp; snapshot gốc vẫn giữ `meta.albumMeta`, nạp lại được.

**Lối cuối — khôi phục bảng từ bản sao lưu** (khi `DROP COLUMN` lỗi hay bảng hỏng):

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db pg_restore -U oneinvest -h localhost -d oneinvest --clean --if-exists \
  -t stg_zalo_posts < ~/onehub-backups/db/truoc-077-gt0-<thời điểm>.dump
```

**Giá:** mất mọi dòng `stg_zalo_posts` nạp sau lúc sao lưu; nạp lại được từ snapshot gốc bằng lượt nạp S03.

## 5. Lệnh kiểm sau

Ngay sau 1b:

```bash
Q "SELECT data_type||'|'||is_nullable FROM information_schema.columns WHERE table_name='stg_zalo_posts' AND column_name='album_meta'"   # phải jsonb|YES
Q "SELECT count(*) FROM stg_zalo_posts"                                    # phải = N_TRUOC (hoặc lớn hơn nếu lượt nạp đã chạy)
Q "SELECT count(*) FROM stg_zalo_posts WHERE album_meta IS NOT NULL"       # phải 0 (extension mới chưa chạy)
```

Sau lượt nạp S03 kế (trong 15 phút, giờ nạp), so với số chép ở 1a:

```bash
Q "SELECT count(*), max(captured_at) FROM stg_zalo_posts"   # số dòng ≥ N_TRUOC; max(captured_at) mới hơn lúc áp nếu lượt nạp có bài mới
```

Lượt nạp có bài mới mà `max(captured_at)` không đổi sau hai lượt: lượt nạp hỏng sau khi có cột — DỪNG, đọc log lượt nạp và báo.

Báo số thật cạnh số chạy thử ở mục 2. Cột chỉ bắt đầu có giá trị sau lời giao triển khai gateway riêng (extension mới chạy); kiểm
đó thuộc lời giao triển khai, theo `docs/ops/runbook-openclaw-hook.md`.
