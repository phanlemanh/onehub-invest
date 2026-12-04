# Áp NG0 lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

**Áp chỉ sau chữ ký Cổng Bằng chứng, sau khi PR NG0 gộp, từ `main` (checkout `~/dev/onehub-invest`, Mac mini). Không migration;
cloud không đổi** (bốn bảng danh bạ và `ops_audit` công tắc không vào `FILL` của `pipeline/sync-cloud.mjs`). Lệch số chạy thử thì
DỪNG và báo, không tự sửa cho khớp. Chạy ngoài khung lượt đêm (lượt dựng đêm giữ khoá advisory 55055 cùng bộ dựng).

## 1. Lệnh áp

Đổi code đã ở `main` sau khi PR gộp (lượt dựng đêm chạy code từ checkout chính). Từ khi gộp tới lúc áp, công tắc S06 tắt nên lượt
đêm không gộp và không ghi thẻ S06 nào (AC-2).

Kiểm trước — công tắc gộp chưa có dòng nào bật S06 (dòng không `nguon` cũng áp cho S06); có thì DỪNG:

```bash
docker exec -i -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db \
  psql -U oneinvest -h localhost -d oneinvest -At -c \
  "SELECT id, detail FROM ops_audit WHERE action = 'danh-ba:gop-sdt' ORDER BY id"
```

Rồi làm đúng thứ tự dưới, liền một mạch, ngoài khung lượt đêm (tin S06 mới chỉ vào kho ở lượt nạp đêm). Công tắc chỉ bật ở bước
(e), trong CÙNG giao dịch với lượt gộp (cờ `--dung`): trước bước (e) công tắc luôn tắt, nên dừng ở đâu thì lượt dựng đêm kế cũng
không gộp người S06 nào.

```bash
cd ~/dev/onehub-invest/pipeline
# (a) sao lưu — mục 3
# (b) dựng đuổi kịp khi công tắc còn tắt: thêm người, vai của tin từ lượt đêm trước, KHÔNG gộp; COMMIT
node dung-nguoi.mjs
# (c) đếm «trước», chỉ đọc, giữ tệp để so ở mục 5; ghi mốc sự kiện
docker exec -i -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db \
  psql -U oneinvest -h localhost -d oneinvest -At -F ' ' \
  < ~/dev/onehub-invest/_acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/dem-doc-lap.sql \
  > ~/dev/onehub-invest/research-local/ng0/truoc-dem.txt
docker exec -i -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db \
  psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT max(id) FROM registry_events" \
  > ~/dev/onehub-invest/research-local/ng0/truoc-moc-su-kien.txt
# (d) chạy thử: bật S06 + dựng trong một giao dịch rồi ROLLBACK — công tắc vẫn tắt, không ghi gì
node dung-nguoi.mjs --cong-tac-gop bat --nguon S06 --ly-do "NG0: bật gộp người mang số S06 — Cổng Bằng chứng <ngày>" --dung --thu
# (e) áp: bật S06 + dựng gộp trong một giao dịch, COMMIT một lần
node dung-nguoi.mjs --cong-tac-gop bat --nguon S06 --ly-do "NG0: bật gộp người mang số S06 — Cổng Bằng chứng <ngày>" --dung
```

Ở (d), dòng JSON thứ hai (của lượt dựng) phải có `theo_nguon.S06.gop` bằng `cap_mot_mot_du S06` của tệp (c) và cùng cỡ số chạy thử
mục 2; `theo_nguon.S03`, `theo_nguon.S05` không có `gop` (chỉ `gop_cho`). Lệch thì DỪNG, không chạy (e).

| Dừng ở đâu | Công tắc S06 | Người S06 đã gộp | Làm gì |
|---|---|---|---|
| trước (b), ở (b), (c) hay (d), kể cả (d) lỗi giữa chừng | tắt | 0 | không cần lệnh nào; (b) chỉ là lượt dựng đêm chạy sớm |
| (e) lỗi hay bị ngắt trước COMMIT | tắt (cả giao dịch hoàn lại) | 0 | không cần lệnh nào; đọc lỗi rồi báo |
| sau (e), mục 5 đỏ | bật | số `theo_nguon.S06.gop` của (e) | lùi hàng loạt mục 4 (ghi công tắc tắt và tách trong một giao dịch) |

Chỉ tắt công tắc mà không tách người đã gộp (ví dụ muốn dừng lượt đêm gộp thêm nhưng giữ kết quả đã áp):
`node dung-nguoi.mjs --cong-tac-gop tat --nguon S06 --ly-do "NG0: tắt gộp S06 — <lý do>"`.

## 2. Số chạy thử

Lấy từ E8 của hồ sơ: `bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/do-may-thu.sh` trên bản chép DB máy thu
(kết quả ghi vào `evidence-report.md` ở Cổng Bằng chứng). Bảng in: cặp một–một S06 đủ điều kiện và cặp môi giới đủ điều kiện đếm độc
lập trước giao dịch, số gộp S06, môi giới S06 mang SĐT trước → sau (bộ dựng và đếm độc lập), người 0 tin S06, số dùng chung
(số · cặp · người bị gộp = 0), `gop_cho` và số merged S03/S05 giữ nguyên, thời gian lượt dựng.

Số đo S1 (01/12, để đối chiếu cỡ): 13.697 cặp một–một (môi giới 5.274), 2 số dùng chung / 12 cặp, người 0 tin S06 khoảng 14.401 →
khoảng 704. Áp xong báo số thật (dòng JSON của lượt dựng thật + mục 5) cạnh số chạy thử; số chạy thử lấy trên bản chép cũ hơn nên
lệch theo số tin mới, lệch khác thế thì DỪNG.

## 3. Sao lưu trước

Năm bảng lượt áp ghi (bốn bảng danh bạ + `ops_audit` của dòng công tắc), kèm băm; bước (a) của mục 1, trước lượt dựng đuổi kịp (b):

```bash
mkdir -p ~/dev/onehub-invest/research-local/ng0 && cd ~/dev/onehub-invest/research-local/ng0 && \
docker exec -i -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -Fc \
  -t parties -t registry_aliases -t registry_events -t party_roles -t ops_audit oneinvest \
  > truoc-ng0-$(date -u +%Y%m%dT%H%M%SZ).dump && shasum -a 256 truoc-ng0-*.dump
```

Bản sao lưu ở `research-local/` (gitignored), chỉ ở máy thu.

## 4. Cách lùi

Lùi hàng loạt (AC-9, Hỏi-1 đã duyệt ở Cổng Phạm vi): một giao dịch ghi công tắc tắt cho S06 rồi tách mọi người còn `merged` mà sự
kiện gộp mang lý do `sdt-mot-mot S06`, dựng lại một lần, in số đã tách (phải bằng số gộp của lượt áp):

```bash
cd ~/dev/onehub-invest/pipeline
node dung-nguoi.mjs --lui-gop-nguon S06 --ly-do "NG0: lùi gộp S06 — <lý do>" --thu   # xem số, ROLLBACK
node dung-nguoi.mjs --lui-gop-nguon S06 --ly-do "NG0: lùi gộp S06 — <lý do>"
```

Người tách về `split` (trạng thái HD13 đã khai), không bao giờ bị gộp tự động lại; bí danh, vai và vết giữ nguyên. Lùi một người:
`node dung-nguoi.mjs --tach <party_key> --ly-do "…"`. Bốn bảng danh bạ chỉ thêm (trigger chặn sửa, xoá sự kiện), nên đường lùi là
lệnh trên, không khôi phục bản sao lưu mục 3 (bản ấy để đối chiếu băm và số).

## 5. Lệnh kiểm sau

Ngay sau (e) của mục 1. Đếm độc lập, chỉ đọc (SQL viết riêng, không gọi lib), so với tệp «trước» của (c):

```bash
cd ~/dev/onehub-invest
docker exec -i -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db \
  psql -U oneinvest -h localhost -d oneinvest -At -F ' ' \
  < _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/dem-doc-lap.sql > research-local/ng0/sau-dem.txt
paste -d ' ' research-local/ng0/truoc-dem.txt research-local/ng0/sau-dem.txt   # chi_so nguon trước · chi_so nguon sau
docker exec -i -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db \
  psql -U oneinvest -h localhost -d oneinvest -At -c \
  "SELECT reason, count(*) FROM registry_events WHERE kind = 'gop' AND reason LIKE 'sdt-mot-mot %'
     AND id > $(cat research-local/ng0/truoc-moc-su-kien.txt) GROUP BY 1 ORDER BY 1"
node pipeline/do-danh-ba-sdt.mjs | grep 'danh-ba-sdt:n1'   # không --write: chỉ đọc
```

Đạt khi, với `G` = `theo_nguon.S06.gop` của dòng JSON lượt dựng ở (e):
- câu sự kiện ra đúng một dòng `sdt-mot-mot S06 G` — không dòng `sdt-mot-mot S03`, `sdt-mot-mot S05` nào sau mốc;
- `cap_mot_mot_du S06` trước = `G`, sau = 0;
- `moi_gioi_mang_sdt S06` sau − trước = `cap_moi_gioi_du S06` trước;
- `gop_so_dung_chung S06` sau = 0;
- `nguoi_0_tin S06` trước − sau = `G`, khi `theo_nguon.S06.nguoi_moi` của (e) bằng 0 (bước (b) đã đuổi kịp). Khác 0 nghĩa là có tin
  mới chen giữa (b) và (e): ghi cả hai số vào báo cáo, phép so này không dùng, bốn phép trên vẫn phải đạt;
- dòng `danh-ba-sdt:n1 S06` ra `pass so=0`.

Khác thì DỪNG và báo; cần lùi thì mục 4.
