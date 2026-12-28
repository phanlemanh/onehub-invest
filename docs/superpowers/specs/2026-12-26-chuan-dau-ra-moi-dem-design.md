# C2 ghi chỉ số thu thập mỗi đêm — thiết kế

Hàng C2 của `docs/plan/lo-trinh.json`, mốc MSD1, đứng trên BT21. Hợp đồng: `_acceptance/chuan-dau-ra-moi-dem/contract.md`.
BT34 biểu đồ số thu theo ngày sẽ đọc dòng do hàng này ghi.

## Hiện trạng (26/12, main `1f98ef2bb` và máy thu)

- Lệnh BT21 `scripts/chuan-dau-ra/chuan-dau-ra.mjs` in bốn ô của mỗi nguồn đang thu lúc gõ. Không lưu gì, nên không đếm được ngày liền.
- Số đo và mức chỉ nằm trong câu chữ tiếng Việt, đã làm tròn. Một biểu đồ không đọc được chúng.
- Lệnh thoát 1 khi có bất kỳ ô nào lệch. Lúc 04:13 ngày 26/12 có S02 và S09 lệch, nên bọc thẳng lệnh vào tác vụ nền là tác vụ báo hỏng
  mỗi lượt.
- Bảy bước đo chạy trong `scripts/cloud-sync.sh` mỗi 15 phút; bước cuối là `pipeline/do-lam-giau.mjs`. NK2 đã gắn vào cuối bước ấy cùng
  một cách. Tệp `scripts/cloud-sync-do.sh` chưa có lịch.
- Báo cáo buổi sáng (`scripts/bao-cao-ngay.mjs`) đếm mọi dòng kiểm `fail` trong 26 giờ vào chỉ số Q1, trừ kiểm có tên trong danh sách loại.

## Cách làm

```
cloud-sync (15 phút) ─▶ do-lam-giau.mjs ─▶ bước NK2 ─▶ bước C2 ──gọi──▶ moi-dem.mjs ──gọi──▶ lệnh BT21 --json
                                                                            └── một giao dịch ──▶ dq_check_results ──▶ chuoi-dat.mjs
```

1. **Lệnh BT21 thêm số có cấu trúc.** Mỗi ô có thêm `measures`. Câu chữ, kết luận, mã thoát giữ nguyên từng byte.
2. **`scripts/chuan-dau-ra/moi-dem.mjs`** (mới). Gọi lệnh BT21 như một tiến trình con với giờ mốc là bây giờ, trần 120 giây. Thoát 0 hay 1 là
   có số để ghi. Mọi thứ khác (thoát 2, bị giết, quá giờ, JSON hỏng, thiếu ô, mọi nguồn đều không có bản thu nào) là lỗi: không ghi dòng nào. Ghi trong một giao dịch có khoá
   tư vấn: xoá dòng của tên kiểm này có cùng `day`, rồi chèn một dòng mỗi nguồn đang thu. `day` là ngày giờ VN của giờ mốc và là khoá duy nhất của
   «ngày» ở cả xoá, hỏi và đếm, không dùng giờ ghi. Chờ khoá có hạn 10 giây.
   Cờ: `--now`, `--goc`, `--goc-so`, `--muc-chuan` (chuyển thẳng cho lệnh BT21), `--thu`, `--ghi-lai`.
3. **Gắn vào `do-lam-giau.mjs`** sau bước NK2, chỉ khi có `--write`: chạy `moi-dem.mjs` như tiến trình con, trần tổng 180 giây, không đổi mã
   thoát của bước.
   `pipeline/` không nhập mã của `scripts/` (luật khối ADR-0020).
4. **`scripts/chuan-dau-ra/chuoi-dat.mjs`** (mới): chỉ đọc, in số ngày liền từng nguồn.
5. **Báo cáo buổi sáng**: nguồn đang thu mà không có dòng nào trong 26 giờ thành một dòng đỏ; dòng của nguồn đã tạm dừng không đếm.

### Một lần mỗi ngày

Từ giờ mốc (Hỏi-1, khuyên 11:00 giờ VN), lượt đầu thấy còn nguồn đang thu chưa có dòng đo từ giờ mốc trở đi thì đo và thay cả ngày. Đủ dòng
rồi thì bỏ qua, không mở lệnh BT21. Dòng gõ tay trước giờ mốc không chiếm mất ngày. Hỏng thì thử lại sau ít nhất một giờ, tối đa ba lần một ngày. Lần hỏng đầu của ngày in một dòng `JOB WARN [chuan-dau-ra]`, các lần sau in dòng
thường. Số lần thử nằm trong `pipeline/logs/chuan-dau-ra-moi-dem.json`, khoá theo tên DB và ngày, ghi trước khi gọi lệnh nên
lần bị giết vẫn được đếm. Tệp vắng hay hỏng thì viết lại từ đầu; không ghi được tệp thì không đo và in một dòng thường, báo cáo buổi sáng sẽ báo thiếu.

Đồng hồ giả cho phép thử: biến `C2_NOW` (ISO), chỉ nhận khi tên DB là DB thử. Lệnh BT21 giả đặt bằng cây chép thật có cả
`pipeline/do-lam-giau.mjs`, không bằng biến môi trường, để tác vụ thật không bị trỏ sang lệnh khác.

Vì sao 11:00: nhật ký máy thu ghi lượt sớm của S06 nạp xong 06:31 (26/12), S09 thu xong 09:17 (23/12), S10 thu xong 09:56 và 09:58 (14, 21/12). Đo sau đó thì mọi nguồn có lượt của ngày đều đã vào.
Còn 13 giờ trước nửa đêm để thử lại; đo lúc 23:30 chỉ còn hai nhịp, máy bận là mất ngày và đứt chuỗi.

Gõ tay: `moi-dem.mjs --thu` in các dòng sẽ ghi mà không ghi; `--ghi-lai` đo và thay dòng của hôm nay.

### Khuôn dòng (đã gửi FX cho BT34)

| Cột | Giá trị |
|---|---|
| `check_name` | `scorecard:chuan-dau-ra` |
| `entity` | mã `S0x` |
| `status` | `pass` khi cả bốn ô đạt, còn lại `fail` |
| `detail` | JSON dưới |

```
{ "version": 1, "day": "2026-12-27", "measured_at": "<ISO>", "cells": { "shape": Ô, "freshness": Ô, "completeness": Ô, "pacing": Ô },
  "volume": { "day": "2026-12-26", "channels": [ { "channel": "scan" | "tail" | "seller", "runs", "items", "snapshots", "unreadable" } ] } }
Ô = { "verdict", "measures": [Đo], "reasons": [chữ], "note": chữ }
Đo = { "measure", "key", "value", "limit", "bound": "min" | "max", "unit": "count" | "percent" | "hours" | "minutes", "verdict",
       "as_of", "numerator", "denominator" }
```

| Ô | `measure` | `key` | `value` / `limit` |
|---|---|---|---|
| `shape` | `bad_snapshots` | — | số bản lệch khuôn / 0; `numerator` trên `denominator` = bản lệch trên bản đã kiểm |
| `freshness` | `newest_age_hours` | mã thành phố | tuổi lượt mới nhất / nhịp trong sổ nguồn (nguồn hai ngưỡng như S02: nhịp cộng 12 giờ ân hạn) |
| `freshness` | `oldest_age_hours` | mã thành phố | chỉ nguồn hai ngưỡng: tuổi phần cũ nhất / hạn vòng quay |
| `completeness` | tên thước BT21 | — | số đo / mức; thước phần trăm có `numerator`, `denominator` là số đếm thật |
| `pacing` | `<kênh>.<tên trần>` | — | ngày cao nhất trong bảy ngày / trần |
| `pacing` | `watchdog.silent_minutes` | — | số phút bộ canh S03 im / 30 |

- `value: null` là không có số; có số mà không phán được (số đã quá cũ, bộ canh im) thì giữ số, `verdict` nói «không đo được». Không bao giờ ghi 0
  thay cho «không biết».
- Phần chưa có mức vẫn có một `measure`: `<kênh>.limit` hay `completeness.limit`, `limit: null`, «chưa khai». Mức có trong tệp mà chưa ghi ai duyệt
  thì `limit` giữ số, `verdict` vẫn «chưa khai».
- Kết luận của ô bằng kết luận gộp của các phần theo luật `gopKetLuan` sẵn có.
- `volume` là số thu của ngày trọn gần nhất, không có kết luận: các thước đều gộp nhiều ngày nên một ngày tụt số bị che. S06 có ba kênh, mọi nguồn khác
  chỉ `scan`. Ngày không có bản nào là 0. `items` là tổng của các bản đọc được, `unreadable` là số bản không đọc được tệp mô tả;
  `items` chỉ null khi có bản mà không bản nào đọc được. Một bản ngắt giữa chừng không xoá số của cả ngày.
- `as_of` là giờ của lượt thu mà thước nói tới; thước theo cửa sổ thì null. `numerator`, `denominator` là null khi không phải tỉ lệ.
- FX xác nhận khuôn này 26/12 cho BT34. Tách số theo lịch thu ở S01 và S09 không làm; BT34 ghi thành giới hạn.
- Tên khoá và mã kết luận lấy đúng JSON của BT21. Không thêm cột, không migration, không khái niệm RESO mới.

`status` hai giá trị vì mốc MSD1 đòi «lệch thì có người biết»: một nguồn không đo được cũng phải lên báo cáo buổi sáng, mà báo cáo chỉ đếm `fail`.
Có tiền lệ ngược: ngày 21/12 giám sát bỏ kiểm `kho-luot-thu` khỏi chỉ số ấy vì nó đỏ cả tuần. Nên đây là câu hỏi cho Mạnh (Hỏi-2).

### Đếm ngày liền

Mỗi nguồn đang thu một dòng: số ngày liền đạt cả bốn ô tính lùi từ hôm nay, hoặc từ hôm qua khi hôm nay chưa đo; kèm ngày đứt gần nhất và
lý do (thiếu dòng, hay tên ô không đạt). Dòng cuối: số nguồn đạt từ 7 ngày liền trên số nguồn đang thu. Mẫu số đọc từ sổ nguồn lúc chạy.
Nguồn đang tạm dừng không vào mẫu số. Nguồn bật lại đếm từ ngày có dòng.

### Trang Ops

Dòng mới lên bảng «Kiểm chất lượng» sẵn có ở `/ops/quality`. Cần ba chỗ chữ trong `app/src/lib/dq-labels.ts`: tên kiểm «Chuẩn đầu ra của
nguồn», nhãn nguồn nhận cả S10 trở lên (hôm nay chỉ nhận S0 kèm một chữ số), và một câu đọc được thay cho JSON. Không thêm màn, không
đổi thành phần.

## Ai đọc đầu ra này phía sau

| Người đọc | Thấy gì sau vòng này |
|---|---|
| `/ops/quality` | thêm một dòng mỗi nguồn đang thu, 7 dòng |
| Báo cáo buổi sáng, chỉ số Q1 | nguồn lệch thành dòng đỏ; S02 và S09 vào danh sách «đã biết» sẵn có, hạn bảy ngày kể từ ngày gộp (Hỏi-2). Nguồn không có dòng cũng đỏ |
| `sync-cloud` | bảng đã trong danh sách gửi; thêm 7 dòng mỗi ngày. Không sửa tệp nào của đường này |
| BT34 | đường theo ngày từ `measures` |
| `/ops/collections`, báo cáo đọc tin, dòng chảy dữ liệu | lọc theo tên kiểm riêng nên không đổi |

## Lối đã bỏ

- Thêm bước vào `scripts/cloud-sync.sh`: tệp ấy thuộc đường T3 và mã thoát 1 của BT21 làm cả tác vụ báo hỏng.
- Lịch launchd riêng: cần lời riêng của Mạnh, trong khi đã có chuỗi chạy mỗi 15 phút.
- Bảng riêng: thêm migration và một đường gửi cloud cho bảy dòng một ngày.
- Tách số từ câu chữ: chữ đã làm tròn và sẽ vỡ khi ai đó sửa câu.
- Tính lại bốn ô trong bước ghi: hai chỗ tính sẽ lệch nhau.

## Không gian đã quét

Preset ma trận kiểm. Số đếm từ sổ nguồn máy thu 26/12. Chân ngành: đo SLO theo cửa sổ ngày
[NGÀNH: Google SRE]. Luật «ngày thiếu số là đứt chuỗi» lấy từ đề bài của giám sát, không từ chuẩn ngành.

- A. Trạng thái nguồn: đang thu 7 · tạm dừng 4 · nháp 5 · đã xong 1 · ngừng hẳn 0 · đổi trạng thái giữa hai ngày.
- B. Kết quả ô: đạt · lệch · chưa khai chuẩn · không đo được, ở mỗi trong bốn ô.
- C. Kết cục lệnh BT21: 0 · 1 · 2 · bị giết · quá 120 giây · JSON hỏng · thiếu một ô · thiếu một nguồn.
- D. Lượt trong ngày: trước giờ mốc · lần đầu · đã có dòng · thử lại · hết ba lần · gõ tay ghi lại · hai lượt cùng lúc · qua nửa đêm giờ VN.

Core: A × D(lần đầu); B trọn trục ở dòng ghi, `status` và chuỗi ngày; C trọn trục ở «không ghi dòng nào»; D trọn trục. Later: dựng lại các ngày
trước đêm đầu, chỉ số còn lại của câu cũ (C2b). Never: báo riêng qua kênh khác, vì báo cáo buổi sáng đã đếm.
