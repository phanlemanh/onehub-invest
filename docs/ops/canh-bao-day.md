# Bộ đẩy cảnh báo (VH1, VH1b) — runbook

Bộ đẩy `scripts/canh-bao-day.mjs` chạy mỗi 5′ trên máy thu (launchd `com.oneinvest.canh-bao-day`). Mỗi lượt nó đọc log của làn
thu, xét bảng điều kiện (S03 đứng, Postgres không nghe, facts cũ, model hỏng, AUTH FAIL, job hỏng), rồi gửi `repository_dispatch`
tới kho riêng tư `phanlemanh/onehub-coord`. Workflow ở kho đó mở, nhắc, đóng issue nhãn `canh-bao`, mỗi khoá một issue. Bộ đẩy
không gửi gì qua Zalo, OpenClaw hay kênh chat nào (luật 8).

| Mảnh | Tệp |
|---|---|
| Bộ cài lịch | `scripts/canh-bao-day/cai.mjs` (`ve`, `cai`, `go`, `kiem`, `xuat-workflow`) |
| Bọc token (launchd gọi tệp này) | `scripts/canh-bao-day/cai-boc.mjs` |
| Workflow kho riêng tư | `scripts/canh-bao-day/cai-workflow.yml` → `.github/workflows/canh-bao.yml` |
| Bộ xử lý của workflow | `scripts/canh-bao-day/cai-xu-ly.mjs` → `.github/canh-bao/xu-ly.mjs` |
| Log | `pipeline/logs/canh-bao-day.log` |
| Trạng thái | `state/canh-bao-day.json` |

## Token — việc của Mạnh

Agent không tạo, không đọc, không in và không cầm token. Mạnh làm cả ba bước dưới đây.

1. **Tạo** trên GitHub: Settings → Developer settings → Fine-grained tokens → Generate new token.
   - Repository access: **Only select repositories** → chỉ `phanlemanh/onehub-coord`.
   - Repository permissions: **Contents: Read and write** (gửi `repository_dispatch` đòi quyền này), **Issues: Read-only**,
     **Metadata: Read-only**. Mọi quyền khác để No access.
   - Đặt hạn dùng; ghi ngày hết hạn vào lịch để thay trước hạn.
2. **Cất** trên máy thu ở `~/.config/onehub/canh-bao-day.token`, một dòng, quyền `0600`, chủ là người dùng chạy launchd:

   ```bash
   mkdir -p ~/.config/onehub && chmod 700 ~/.config/onehub
   ```

   Dán token vào tệp bằng trình soạn của Mạnh, rồi:

   ```bash
   chmod 600 ~/.config/onehub/canh-bao-day.token
   ```

   Bọc từ chối chạy (thoát 5, log một dòng nêu lỗi, không giá trị) khi tệp vắng, quyền khác `0600` hoặc chủ khác.
3. **Thu hồi** khi gỡ hẳn, khi lộ hoặc khi thay: GitHub → Fine-grained tokens → chọn token → Revoke. Thu hồi xong thì bộ đẩy báo
   lỗi gửi (thoát 4) tới khi có token mới.

Plist chỉ mang ĐƯỜNG tệp token (`CANH_BAO_TOKEN_TEP`), không mang giá trị. Bọc đặt `GH_TOKEN` chỉ cho tiến trình con.

## Cài, kiểm, gỡ — việc của ZV qua tin GIAO của LL

Chỉ chạy sau khi PR gộp, từ checkout chính `~/dev/onehub-invest` ở `main`, và có lời riêng của Mạnh cho plist mới. Thứ tự và
lệnh kiểm đầy đủ: `_acceptance/trien-khai-canh-bao-day/ho-so-ap.md`.

```bash
node scripts/canh-bao-day/cai.mjs ve
```

In plist sẽ cài, không ghi gì.

```bash
node scripts/canh-bao-day/cai.mjs cai
```

Ghi `~/Library/LaunchAgents/com.oneinvest.canh-bao-day.plist` (0600), `plutil -lint`, `launchctl bootstrap`. Từ chối (thoát 2)
khi gốc không phải checkout chính ở `main` hoặc tệp token chưa có.

```bash
node scripts/canh-bao-day/cai.mjs kiem
```

Báo job đã nạp chưa và dòng log cuối kèm số phút.

```bash
node scripts/canh-bao-day/cai.mjs go
```

`launchctl bootout`, kiểm bằng `launchctl print` rằng job đã gỡ (còn nạp thì thoát 1, chưa xoá gì), rồi xoá plist và tệp
trạng thái; giữ log và giữ tệp token. `go --xoa-token` xoá thêm tệp token. Gỡ hẳn thì thu
hồi token trên GitHub (mục Token, bước 3).

## Workflow ở kho riêng tư

```bash
node scripts/canh-bao-day/cai.mjs xuat-workflow --dich <bản sao onehub-coord>
```

Chép hai tệp vào bản sao, không commit, không đẩy. Người vận hành commit và đẩy lên `phanlemanh/onehub-coord`. Workflow chỉ
kích bởi `repository_dispatch` loại `canh-bao`, quyền `issues: write` + `contents: read`, chỉ dùng `GITHUB_TOKEN` của lượt chạy.
Lùi: xoá hai tệp đó trong kho riêng tư.

## Đọc log

- `canh-bao-boc: lượt xong mã N` — mỗi lượt đúng một dòng, kể cả lượt không có việc; khoảng cách giữa hai dòng liền nhau là
  nhịp thật của launchd (300 giây). Dòng này thưa đi hoặc dừng hẳn nghĩa là job không còn chạy.
- `gửi: mo s03` — đã gửi gói mở; issue do workflow tạo.
- `WARN canh-bao: nguồn «…» vắng` — tệp nguồn không có, bỏ điều kiện dựa trên nó, không đóng issue đang mở.
- `canh-bao-boc: token vắng | quyền … khác 600 | chủ … | đọc tệp token lỗi …` — thoát 5; sửa tệp token theo mục Token.
- `canh-bao: LỖI GỬI` — thoát 4; xem token còn hạn, kho còn riêng tư.
