# Hồ sơ áp — s06-du-an-len-tin-can (DS2)

Áp sau khi PR gộp, từ `main` trên máy thu (`~/dev/onehub-invest`). Không migration, không DDL: cột `properties.project_node` đã có ở
máy thu (027) và trên cloud (cột nằm trong `CLOUD_ALLOW.properties`). Gộp `main` không ghi gì lên căn vì công tắc mặc định TẮT; bước
bật công tắc là **lời riêng của Mạnh** (Hỏi-2 ở Cổng Phạm vi), không nằm trong chữ ký Cổng Bằng chứng.

## 1. Lệnh áp

Theo đúng thứ tự; bước nào lệch thì dừng và báo, không tự sửa cho khớp.

1. Đọc chỉ-đọc cột trên cloud trước khi bật (E7 phần một — cột phải đọc được, số căn có dự án phải là 0):
   ```bash
   cd ~/dev/onehub-invest && node pipeline/scripts/do-du-an-can.mjs --hai-phia
   ```
   Kỳ vọng: `căn có project_node: máy thu 0 · cloud 0`.
2. Sao lưu (mục 3).
3. Bật công tắc — chỉ sau lời riêng của Mạnh, ghi nguyên văn lời ấy vào `--ly-do`:
   ```bash
   cd ~/dev/onehub-invest/pipeline && node resolve-properties.mjs --cong-tac-du-an bat --ly-do "DS2 áp — lời Mạnh <ngày giờ UTC>"
   ```
4. Để lượt đêm `chotot-daily` (bước cuối `resolve-properties`) điền, rồi lượt `cloud-sync` thường chở lên cloud. Không chạy tay
   `resolve-properties` trên máy thu ngoài khung GS cấp (khoá `s4`).
5. Kiểm sau (mục 5).

## 2. Số chạy thử

Từ E5 (`config:executors.script.ds2_kho`, `pipeline/scripts/do-du-an-can.mjs`). Lượt dưới chạy trên bản chép DB máy thu ngày 18/12 dưới khoá s4, ở đầu nhánh b1380e39, thoát 0 (dòng `tay-r4-E5-20261218T062128Z` của run-log, `evidence/E5-may-thu-20261218T062128Z.txt`):

| Số | Mốc đo 05/12 (thiết kế §1) | Lượt E5 |
|---|---|---|
| Căn có `project_node` sau lượt bật | khoảng 10.497 − 77 = 10.420 | 12.103 (khớp câu đếm độc lập 12.103) |
| Xung đột | 77 | 89 |
| Tin S06 căn hộ sống có dự án | 34,0% | 32,4% (18.887/58.256) |
| Lượt hai đổi ô | 0 | 0 (băm project_node + enrichment_log không đổi) |
| Sau hoàn tác | 0 căn | 0 căn (lùi 12.103 bước, 0 căn sửa tay) |
| Thời gian bước (lượt bật) | — | 9,3 giây |

## 3. Sao lưu trước

Trên máy thu, trước bước bật:

```bash
mkdir -p ~/onehub-backups/db && TEP=~/onehub-backups/db/properties-ds2-$(date -u +%Y%m%dT%H%M%SZ).dump \
  && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -Fc -t properties > "$TEP" \
  && [ -s "$TEP" ] && echo "sao lưu: $TEP"
```

Tệp rỗng hay lệnh lỗi thì dừng, không bật công tắc.

## 4. Cách lùi

```bash
cd ~/dev/onehub-invest/pipeline \
  && node resolve-properties.mjs --cong-tac-du-an tat --ly-do "DS2 lùi — <lý do>" \
  && node resolve-properties.mjs --hoan-tac-du-an
```

Kỳ vọng dòng `resolve-properties: lùi N bước dự án căn · dừng ở M căn sửa tay`, rồi `SELECT count(*) FROM properties WHERE
project_node IS NOT NULL` = M (căn sửa tay giữ nguyên). Một lượt `cloud-sync` thường đưa cloud về cùng số. Bản sao lưu ở mục 3 chỉ
dùng khi hoàn tác không đủ (khôi phục `properties` bằng `pg_restore --data-only -t properties` — việc xoá/ghi đè cần lời riêng của Mạnh).

## 5. Lệnh kiểm sau

Sau lượt đêm đầu tiên có công tắc bật và một lượt `cloud-sync` (E7, `config:executors.script.ds2_cloud`):

```bash
cd ~/dev/onehub-invest && node pipeline/scripts/do-du-an-can.mjs --hai-phia
```

Kỳ vọng: máy thu và cloud bằng nhau cùng mốc, và số máy thu nằm cạnh số chạy thử ở mục 2 (lệch quá vài chục căn thì báo kèm lý do: tin
mới hay nghỉ giữa bản chép và lượt áp). Dòng đêm của `resolve-properties` có `Stage A: điền dự án N căn · …`; lượt đêm kế in
`điền 0 · đổi 0 · rút 0` trừ khi tin hay bí danh đổi.
