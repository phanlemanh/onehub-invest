# Kết quả lượt áp HT26 lên cloud (29/11)

## Mốc

| Sự kiện | Giờ (UTC) |
|---|---|
| Gộp PR #553 (đầu `b021a4b43`) → main `00c5b5c1c` | 28/11 23:52:09Z |
| Kéo main về checkout chính (không chotot-daily, zalo-import, sync-cloud nào chạy) | 28/11 23:52:20Z |
| Lượt áp đầu (bắt đầu 23:55:45Z): `SYNC FAIL [swap] mgmt 524` — lùi sạch, cloud giữ bản cũ | 29/11 00:13:52Z |
| Lượt áp thành (run `20261129003244-dde43d`): `sync xong … leak gate PASS` | 29/11 00:51:47Z |

Dòng log lượt áp thành:
`1069283 dòng, 22 bảng; catalog 23.2s · gate-pre 4.6s · read 722.4s · che 26.0s · scan 30.6s · stage 199.0s · swap 113.2s · gate 24.3s; tổng 1143.3s`.
Bước tráo 113,2 s — sát trần cổng mgmt, xem HT47.

## Số thật cạnh số chạy khô (README §5)

| Bước | Chạy khô (DB máy thu, 28/11 23:40–23:51Z) | Thật (lượt áp 00:51:47Z) | Kết quả |
|---|---|---|---|
| 1. Ô cloud còn tên nguồn (`do-ten-nguon-cloud`) | — | `tổng · 0 · 3743 · 0 · 3743`: ô cloud 0, thô cloud 0 ở cả 8 bảng.cột | đạt |
| 2. Lần tráo mới (`sao-luu.mjs` sau áp) | trước áp: tráo cuối 23:34:52Z | tráo cuối 00:49:30Z, sau giờ áp | đạt |
| 3. Số dòng đuổi kịp | ≥ 99% | 22/22 bảng bằng đúng số dòng máy thu của lượt | đạt |
| 4. Tổng ô che | 3.743 ô ở 8 bảng.cột | `WARN che tên nguồn 3743 ô` cùng 8 bảng.cột, khớp từng ô | đạt |

Tám bảng.cột:
- `ref_calib_listings.metrics` 1575, `ref_calib_listings.listing_url` 1575, `ref_calib_listings.title` 3;
- `areas.meta` 501;
- `dq_check_results.detail` 75;
- `listings.photo_urls` 10, `listings.name` 1;
- `area_sources.meta` 3.

## Ba tệp đo (ở `~/dev/onehub-invest/pipeline/logs/`, gitignored)

| Tệp | Nội dung | sha256 (16 ký tự đầu) |
|---|---|---|
| `ht26-sao-luu-truoc.txt` | dấu vân tay trước áp, 28/11 23:38:33Z, tráo cuối 23:34:52Z | `df734e616f5e1a3f` |
| `ht26-sau-ap.txt` | dấu vân tay sau áp, 29/11 00:52Z, tráo cuối 00:49:30Z | `e7d0f4dad46fdc59` |
| `ht26-do-sau-ap.txt` | đo ô cloud sau áp, 00:52:54–01:04:49Z, 221 câu | `f1d568148c05fdcf` |

Bản dấu vân tay trước đó (`ht26-sao-luu-truoc-1757Z.txt`, `7fdb980e91d4adb5`, 28/11 17:57Z) bị thay. Lý do: lượt mã cũ lúc 23:37Z đã
tráo cloud sau giờ chụp bản ấy.

## Ba đính chính so với README (GS phán 28/11 20:18Z)

1. **Giờ áp** là lượt «sync xong» đầu tiên sau khi kéo, không phải «lượt launchd kế sau pull» như README §1 bước 3. Ở lượt này, lượt kế
   sau kéo hỏng 524 và lùi sạch, lượt sau nữa mới thành.
2. **Bản sao lưu «trước áp»** chỉ đúng khi cloud chưa tráo thêm lượt mã cũ nào. Bản 17:57Z hết đúng sau lượt 23:37Z, nên chụp lại lúc
   23:38Z trong cửa sổ.
3. **Thời gian:** mã HT26 thêm khoảng 57 s ở pha che và scan (26,0 s + 30,6 s ở lượt áp). Các pha ấy không chạm bước tráo, nên trần 524
   không đổi.

## Lệch so với hồ sơ ký: bước 1 chạy bằng bản đo có giới hạn, trong khe

GS phán 28/11 23:58Z, Mạnh phủ quyết được.
- Bước 1 chạy bằng cùng các hàm đo của `scripts/do-ten-nguon-cloud.mjs` (`doCloud`, `doMayThu`, `inKetQua`). Bản script nguyên văn
  của main khác ở ba điểm:
  - mgmtExec `retries 0` (main: 4);
  - mỗi câu `SET LOCAL statement_timeout = '30s'` trong giao dịch READ ONLY (main: không đặt);
  - in tiến độ từng bảng (main: không in).
- Bước chạy trong khe giữa hai lượt, với hạn cứng «sync bắt đầu» kế + 13′, đọc từ log.
- Lượt kế không bắt đầu trong lúc chạy, nên hạn không kích hoạt.
