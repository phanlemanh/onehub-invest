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

   **Đo lượt thật đầu tiên trước khi để chạy tiếp**: đọc dòng `sync xong … kieu tang-dan` (thời lượng từng pha) và số `soGui` của
   `offer_registry_link`. Tới COMMIT ≤ 70 s thì để chạy. Trên 70 s, hay `SYNC FAIL [tran]` hoặc `SYNC FAIL [swap]` dù một lần, thì lùi bậc 3 ngay
   (mục Cách lùi; quá giờ trên đường dự phòng mgmt in `[swap]`) và báo GS kèm thời lượng từng pha; lượt quá trần lùi trọn trên cloud, dữ liệu cũ giữ nguyên.
   Ngưỡng 70 s là lời Mạnh (gõ ở phiên M5.CG7, GS chuyển 03/12): «HT10: ngưỡng lùi 70 giây, đo lại lúc chồng cloud-sync».

   **Việc phải làm sau khi bật: đo lại lúc chồng cloud-sync.** Làm trong ngày bật, trước bậc 4; chưa đo thì không sang bậc 4.
   1. Xin s4. Chờ tới khi có lượt cloud-sync thật đang chạy (`pgrep -f 'node .*sync-cloud.mjs'` có kết quả và
      `cloud-sync.log` đã in dòng mở lượt mà chưa có `sync xong` hay `SYNC FAIL`).
   2. Trong lúc ấy chạy lệnh đo ở mục «Số chạy thử» (`probes/do-kho-may-thu.mjs`, chỉ đọc, không gọi cloud). Lượt cloud-sync
      xong trước lượt đo thì bỏ số đó, đo lại. Lấy ba số chồng thật, ghi trung vị và lớn nhất, kèm tải máy.
   3. Đọc lượt cloud-sync thật bị chồng: thời lượng từ mở lượt tới COMMIT.
   4. Phép quyết: số ở bước 3 trên 70 s thì lùi bậc 3 ngay và báo GS. Cộng bước 2 với các pha nói chuyện với cloud của lượt thật
      (stage, swap) mà trên 70 s thì cũng báo GS trước khi sang bậc 4. Không lấy được ba số chồng thật thì nói chưa đo được, không ước.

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

Ngưỡng: lượt trọn khô ≤ 120 s, lượt tăng dần khô ≤ 60 s. Đo trên M5 (M5.chấm-2, 02/12, sha `7264009dd`, bản chép `oneinvest_may_thu`);
Mac mini: đo một lần dưới s4, 02/12 22:20Z, sha `f7a939b7c` (mã như `7264009dd`), nhật ký `evidence/do-kho-mac-mini-0212.txt`.

| Đo | Lượt trọn khô | Lượt tăng dần khô | Dòng gửi | Khoá xoá |
|---|---:|---:|---:|---:|
| M5, bản chép máy thu | 82,4 s | 25,4 s | 27.013 (offer_registry_link 26.076, registry_buildings 937) | 0 |
| Mac mini, DB máy thu | 90,5 s | 28,0 s (27,0 · 28,0 · 28,4; ba lượt sạch, cloud-sync thật không chạy, tải khoảng 5) | 26.180 | 0 |

Số S1 để so (01/12, thiết kế §«Nhịp đổi thật»): 16 dòng đổi trong 15′ trên ~1,15 triệu dòng; lượt hôm nay 1.069–1.694 s.

### Ước thời lượng lượt tăng dần thật (KHÔNG phải số đo)

Trần 100 s tính từ đầu lượt tới COMMIT. Phần khô đo trên M5 không có ba pha nói chuyện với cloud; ghép với nhật ký thật
(`cloud-sync.log`, 40 lượt trọn gần nhất tới 02/12 20:23Z, khoảng 1,19 triệu dòng một lượt):

| Pha | Nguồn | Ước |
|---|---|---:|
| catalog + gate-pre | trung vị 7,5 s + khoảng 4,6 s | 12 s |
| read + so + che + scan | Mac mini, đo khô, trung vị ba lượt | 28 s |
| stage 27.013 dòng | trung vị 243,5 s chia theo số dòng | 6 s |
| swap 27.013 dòng | khoảng 105 s chia theo số dòng | 2 s |
| Cộng | | 48 s |

Hai điều chưa kiểm: thời gian gửi và tráo tỉ lệ với số dòng (dòng to nhỏ khác nhau; mỗi lời gọi có phần cố định); và thời lượng khi một
việc nặng khác cùng đọc DB (CHƯA ĐO lúc chồng: P2 đợi 40 s cho lượt cloud-sync đang chạy
xong rồi mới đo, tức chọn lúc rảnh). Không dựng cloud giả có độ trễ: độ trễ ấy sẽ lấy từ chính các số này nên không
chứng thêm gì. Chỉ lượt thật đầu tiên trả lời được.

Đo pha đọc trên Mac mini (giữ s4, phiên DB chỉ đọc, không gọi cloud; trọn một lượt, tăng dần ba lượt sạch): `node
_acceptance/cloud-sync-tang-dan-va-tran/probes/do-kho-may-thu.mjs` — đã chạy một lần, số ở bảng trên.
Đường lùi về lượt trọn (`CLOUD_SYNC_KIEU=tron`) đã thử trên cloud giả: ca `HT10-AC-5/doi-soat`, xanh ở vòng 5. Chưa thử trên cloud thật.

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

- Sau bậc 2: sổ có số dòng bằng tổng dòng của lượt trọn (dòng `sync xong … N dòng`) trừ dòng các bảng không khoá chính (nhật ký in tên ở
  dòng «tráo trọn riêng, không ghi sổ»), meta có `tu_dien`, không có `hong`.
- Sau bậc 3: ba lượt liền `kieu tang-dan`, mỗi lượt ≤ 100 s tới COMMIT, `cloud-sync-swap.json` `ket_cuc: "xong"`.
- Sau bậc 4: `do-nhip-cloud-sync.mjs --gio 24` thoát 0 (p50 khoảng cách ≤ 2′).

Báo số thật cạnh số chạy thử ở trên; lệnh kiểm thoát khác 0 thì dừng, báo GS.
