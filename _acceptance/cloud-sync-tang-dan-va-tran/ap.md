# Tờ áp — HT10 cloud-sync-tang-dan-va-tran

Chạy SAU khi PR gộp, từ checkout chính `~/dev/onehub-invest` ở `main`, trên Mac mini (máy thu). Lệch số thì dừng và báo GS, không tự
sửa cho khớp. Không bước nào chạy DDL hay cấp quyền trên cloud: lượt tăng dần dùng đúng quyền `sync_swap` đã có (migration 139).

Ba bậc, bậc sau chỉ chạy khi bậc trước xanh:

| Bậc | Việc | Cần lời |
|---|---|---|
| 1 | Migration 153 lên máy thu (hai bảng sổ băm, chỉ local) | chữ ký Cổng Bằng chứng |
| 2 | Lượt trọn đầu dựng sổ (đường trọn như hôm nay, che bằng JS) | chữ ký Cổng Bằng chứng |
| 3 | Bật đường tăng dần trên cloud thật | **Hỏi-3 — cần câu rõ của Mạnh trước khi chạy** |
| 4 | Đổi nhịp launchd 15′ → 2′ | **Hỏi-2 — cần câu rõ của Mạnh trước khi chạy** |

Gộp PR một mình không đổi hành vi trên cloud: vắng công tắc `CLOUD_SYNC_KIEU=tang-dan` thì mọi lượt chạy trọn như hôm nay (sổ quyết
định, dòng «công tắc tăng dần chờ lời Hỏi-3»). Khác duy nhất sau gộp: che người bán bằng JS (bỏ 401 s + 360 s mỗi lượt) và lượt trọn
ghi sổ băm vào máy thu khi đã có 153.

## Lệnh áp

1. Migration 153 lên máy thu (tạo hai bảng, không đổi dữ liệu có sẵn):

   ```bash
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/153_cloud_sync_ledger.sql
   ```

2. Lượt trọn đầu: chờ lượt launchd kế (15′) hay chạy tay `bash scripts/cloud-sync.sh`. Xanh khi nhật ký có dòng
   `sync xong … ; kieu tron`, `pipeline/logs/cloud-sync-swap.json` mang `ket_cuc: "xong"`, và sổ có dòng (lệnh kiểm sau, dòng 2).

3. **Bật tăng dần — cần câu rõ của Mạnh trước khi chạy (Hỏi-3).** Thêm một dòng vào `~/.oneinvest/cloud.env` (tệp riêng của máy thu,
   không vào kho):

   ```bash
   grep -q '^CLOUD_SYNC_KIEU=' ~/.oneinvest/cloud.env || echo 'CLOUD_SYNC_KIEU=tang-dan' >> ~/.oneinvest/cloud.env
   ```

   Lượt kế in `kiểu lượt: tang-dan`; lượt đầu sau 03:00 giờ VN mỗi ngày tự chạy trọn để đối soát.

4. **Đổi nhịp 2′ — cần câu rõ của Mạnh trước khi chạy (Hỏi-2), chỉ sau khi bậc 3 chạy xanh ít nhất 3 lượt.** Đổi `StartInterval` của
   plist rồi nạp lại dịch vụ (khởi động lại dịch vụ nền):

   ```bash
   plutil -replace StartInterval -integer 120 ~/Library/LaunchAgents/com.oneinvest.cloud-sync.plist
   launchctl bootout gui/$(id -u)/com.oneinvest.cloud-sync
   launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.oneinvest.cloud-sync.plist
   ```

   Bốn bước phụ (hạ Bùng, dòng chảy dữ liệu, `push-ops-facts`, khối đo) tự giữ nhịp 15′ bằng dấu `pipeline/logs/cloud-sync-phu.last`.

## Số chạy thử

Đo khô, chỉ đọc DB máy thu, không gọi cloud, không ghi sổ (lượt trọn dựng sổ trong bộ nhớ rồi lượt tăng dần trên sổ ấy):

```bash
node pipeline/sync-cloud.mjs --kho --do-toc
```

Ngưỡng: lượt trọn khô ≤ 120 s, lượt tăng dần khô ≤ 60 s. Số đo điền ở đây khi lượt chấm S4 chạy lệnh trên bản chép DB máy thu (M5)
hay dưới khoá s4 — chưa đo trên DB máy thu tính tới commit này.

| Đo | Lượt trọn khô | Lượt tăng dần khô | Dòng gửi | Khoá xoá |
|---|---:|---:|---:|---:|
| (chưa đo) | — | — | — | — |

Số S1 để so (01/12, thiết kế §«Nhịp đổi thật»): 16 dòng đổi trong 15′ trên ~1,15 triệu dòng; lượt hôm nay 1.069–1.694 s.

## Sao lưu trước

- Máy thu, trước bậc 1: `docker exec -i -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest
  --schema-only -t cloud_sync_ledger -t cloud_sync_ledger_meta > /tmp/ht10-truoc.sql` (rỗng là đúng — hai bảng chưa có).
- Trước bậc 3: chép `~/.oneinvest/cloud.env` sang `~/.oneinvest/cloud.env.bak-ht10` (chmod 600).
- Trước bậc 4: `cp ~/Library/LaunchAgents/com.oneinvest.cloud-sync.plist ~/Library/LaunchAgents/com.oneinvest.cloud-sync.plist.bak-ht10`.
- Cloud không cần sao lưu riêng: lượt tăng dần chỉ xoá, chèn dòng FILL như lượt trọn đang làm; lượt trọn đối soát mỗi ngày kéo cloud
  về bằng máy thu.

## Cách lùi

- Tắt tăng dần (lùi bậc 3): xoá dòng `CLOUD_SYNC_KIEU=tang-dan` trong `~/.oneinvest/cloud.env` (hay đổi thành `tron`). Lượt kế chạy trọn.
- Lùi nhịp (bậc 4): `plutil -replace StartInterval -integer 900 …` rồi `launchctl bootout` / `bootstrap` như trên (hay chép lại bản
  `.bak-ht10`).
- Lùi mã: revert PR. Bảng sổ local để nguyên không hại (không ai đọc); muốn bỏ hẳn:
  `DROP TABLE IF EXISTS cloud_sync_ledger, cloud_sync_ledger_meta;` trên máy thu.

## Lệnh kiểm sau

```bash
node scripts/do-nhip-cloud-sync.mjs --gio 24                # nhịp và thời lượng theo kiểu lượt; thoát 1 khi vượt 2′ hay vượt trần
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT count(*) FROM cloud_sync_ledger; SELECT k, v FROM cloud_sync_ledger_meta ORDER BY k"
node scripts/thuoc-dang-den-invest.mjs --so-ngay 1           # TT1 vẫn đọc được lượt; chặng cloud ≈ thời lượng lượt
node pipeline/sync-cloud.mjs --kiem-anon                     # anon/authenticated không đọc được bảng nào
```

- Sau bậc 2: sổ có số dòng bằng tổng dòng của lượt trọn (dòng `sync xong … N dòng`), meta có `tu_dien`, không có `hong`.
- Sau bậc 3: ba lượt liền `kieu tang-dan`, mỗi lượt ≤ 100 s tới COMMIT, `cloud-sync-swap.json` `ket_cuc: "xong"`.
- Sau bậc 4: `do-nhip-cloud-sync.mjs --gio 24` thoát 0 (p50 khoảng cách ≤ 2′).

Báo số thật cạnh số chạy thử ở trên; lệnh kiểm thoát khác 0 thì dừng, báo GS.
