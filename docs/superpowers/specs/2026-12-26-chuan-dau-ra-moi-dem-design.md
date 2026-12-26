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
   có số để ghi. Mọi thứ khác (thoát 2, bị giết, quá giờ, JSON hỏng, thiếu ô) là lỗi: không ghi dòng nào. Ghi trong một giao dịch có khoá
   tư vấn: xoá dòng của ngày giờ VN thuộc đúng tên kiểm này, rồi chèn một dòng mỗi nguồn đang thu.
3. **Gắn vào `do-lam-giau.mjs`** sau bước NK2, chỉ khi có `--write`: chạy `moi-dem.mjs` như tiến trình con, không đổi mã thoát của bước.
   `pipeline/` không nhập mã của `scripts/` (luật khối ADR-0020).
4. **`scripts/chuan-dau-ra/chuoi-dat.mjs`** (mới): chỉ đọc, in số ngày liền từng nguồn.

### Một lần mỗi ngày

Từ giờ mốc (Hỏi-1, khuyên 10:00 giờ VN), lượt đầu thấy ngày hôm nay chưa có dòng thì đo. Đã có dòng thì bỏ qua, không mở lệnh BT21. Hỏng
thì thử lại sau ít nhất một giờ, tối đa ba lần một ngày. Lần hỏng đầu của ngày in một dòng `JOB WARN [chuan-dau-ra]`, các lần sau in dòng
thường. Số lần thử nằm trong `pipeline/logs/chuan-dau-ra-moi-dem.json`; tệp vắng hay hỏng coi như chưa thử.

Vì sao 10:00: lượt sớm của S06 nạp xong khoảng 06:31, S09 và S10 xong khoảng 09:20. Đo sau đó thì mọi nguồn có lượt của ngày đều đã vào.
Còn 14 giờ trước nửa đêm để thử lại; đo lúc 23:30 chỉ còn hai nhịp, máy bận là mất ngày và đứt chuỗi.

Gõ tay: `moi-dem.mjs --thu` in các dòng sẽ ghi mà không ghi; `--ghi-lai` đo và thay dòng của hôm nay.

### Khuôn dòng (đã gửi FX cho BT34)

| Cột | Giá trị |
|---|---|
| `check_name` | `scorecard:chuan-dau-ra` |
| `entity` | mã `S0x` |
| `status` | `pass` khi cả bốn ô đạt, còn lại `fail` |
| `detail` | JSON dưới |

```
{ "version": 1, "day": "2026-12-27", "measured_at": "<ISO>", "cells": { "shape": Ô, "freshness": Ô, "completeness": Ô, "pacing": Ô } }
Ô = { "verdict", "measures": [Đo], "reasons": [chữ], "note": chữ }
Đo = { "measure", "key", "value", "limit", "bound": "min" | "max", "unit": "count" | "percent" | "hours", "verdict",
       "raw"?: { "value", "base" }, "last_day"?: { "day", "value" } }
```

| Ô | `measure` | `key` | `value` / `limit` |
|---|---|---|---|
| `shape` | `bad_snapshots` | — | số bản lệch khuôn / 0; `raw` = bản kiểm được trên tổng |
| `freshness` | `age_hours` | mã thành phố | tuổi / hạn trong sổ nguồn |
| `completeness` | tên thước BT21 | — | số đo / mức; thước phần trăm có `raw` = số đếm và mẫu số |
| `pacing` | `<kênh>.<tên trần>` | — | ngày cao nhất trong bảy ngày / trần; trần theo ngày có `last_day` = ngày trọn gần nhất |

- `value: null` là không đo được, `limit: null` là chưa có mức. Không bao giờ ghi 0 thay cho «không biết».
- Kết luận của ô bằng kết luận gộp của các phần theo luật `gopKetLuan` sẵn có.
- `last_day` có vì số cao nhất bảy ngày đứng yên sau một ngày vọt; biểu đồ cần số của từng ngày.
- Tên khoá và mã kết luận lấy đúng JSON của BT21. Không thêm cột, không migration, không khái niệm RESO mới.

`status` hai giá trị vì mốc MSD1 đòi «lệch thì có người biết»: một nguồn không đo được cũng phải lên báo cáo buổi sáng, mà báo cáo chỉ đếm `fail`.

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
| Báo cáo buổi sáng, chỉ số Q1 | nguồn lệch thành dòng đỏ. Theo số sáng 26/12 là hai: S02 và S09 |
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
