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

Bật công tắc cho riêng S06 (một dòng `ops_audit`, COMMIT), xem số trong giao dịch ROLLBACK, rồi dựng thật:

```bash
cd ~/dev/onehub-invest/pipeline
node dung-nguoi.mjs --cong-tac-gop bat --nguon S06 --ly-do "NG0: bật gộp người mang số S06 — Cổng Bằng chứng <ngày>"
node dung-nguoi.mjs --thu    # xem số: dòng JSON có theo_nguon.S06.gop, S03/S05 vẫn gop_cho; ROLLBACK
node dung-nguoi.mjs          # lượt dựng thật: gộp người mang số S06 vào người đăng, COMMIT
```

## 2. Số chạy thử

Lấy từ E8 của hồ sơ: `bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/do-may-thu.sh` trên bản chép DB máy thu
(kết quả ghi vào `evidence-report.md` ở Cổng Bằng chứng). Bảng in: cặp một–một S06 đủ điều kiện và cặp môi giới đủ điều kiện đếm độc
lập trước giao dịch, số gộp S06, môi giới S06 mang SĐT trước → sau (bộ dựng và đếm độc lập), người 0 tin S06, số dùng chung
(số · cặp · người bị gộp = 0), `gop_cho` và số merged S03/S05 giữ nguyên, thời gian lượt dựng.

Số đo S1 (01/12, để đối chiếu cỡ): 13.697 cặp một–một (môi giới 5.274), 2 số dùng chung / 12 cặp, người 0 tin S06 khoảng 14.401 →
khoảng 704. Áp xong báo số thật (dòng JSON của lượt dựng thật + mục 5) cạnh số chạy thử; số chạy thử lấy trên bản chép cũ hơn nên
lệch theo số tin mới, lệch khác thế thì DỪNG.

## 3. Sao lưu trước

Năm bảng lượt áp ghi (bốn bảng danh bạ + `ops_audit` của dòng công tắc), kèm băm; ngay trước lệnh bật ở mục 1:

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

Đếm độc lập, chỉ đọc (SQL viết riêng, không gọi lib):

```bash
docker exec -i -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db \
  psql -U oneinvest -h localhost -d oneinvest -At -F ' ' \
  < ~/dev/onehub-invest/_acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/dem-doc-lap.sql
docker exec -i -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db \
  psql -U oneinvest -h localhost -d oneinvest -At -c \
  "SELECT reason, count(*) FROM registry_events WHERE kind = 'gop' AND reason LIKE 'sdt-mot-mot %' GROUP BY 1 ORDER BY 1"
cd ~/dev/onehub-invest && node pipeline/do-danh-ba-sdt.mjs | grep 'danh-ba-sdt:n1'   # không --write: chỉ đọc
```

Đạt khi: `moi_gioi_mang_sdt S06` = số chạy thử (mục 2, cộng phần tin mới); `cap_mot_mot_du S06` = 0 (mọi cặp đủ điều kiện đã gộp);
`gop_so_dung_chung S06` = 0; `nguoi_0_tin S06` giảm đúng bằng số `sdt-mot-mot S06` của câu thứ hai; không có dòng `sdt-mot-mot S03`
hay `sdt-mot-mot S05` mới; dòng `danh-ba-sdt:n1 S06` ra `pass so=0`. Khác thì DỪNG và báo.
