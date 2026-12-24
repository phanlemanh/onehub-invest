# BT21 lệnh kiểm chuẩn đầu ra từng nguồn — thiết kế

Hàng BT21, đợt `nen-ba-tang-1512`, mốc MSD1 vòng thu, hạng T2. Hồ sơ `_acceptance/chuan-dau-ra-cua-nguon/`.

## 1. Việc này là gì

Một lệnh in cho từng nguồn đang thu bốn ô: đúng khuôn, tươi, đủ, trong nhịp và trần. Mức chuẩn nằm trong một tệp của kho, không nằm trong
mã. Ô nào chưa có ngưỡng được duyệt thì hiện «chưa khai chuẩn», không bao giờ hiện đạt.

Hôm nay:

| Ô | Đã có | Còn thiếu |
|---|---|---|
| Đúng khuôn | bộ kiểm một bản thu và bảng khuôn (BT3, `collector/contract/`) | chưa ai gọi theo nguồn |
| Tươi | `scripts/lib/freshness.mjs`, hạn đọc từ sổ nguồn | không thiếu |
| Đủ | cảnh báo co rút của nguồn kho (NK2), chỉ cho nguồn kho | ngưỡng cho từng nguồn, và chỗ ghi |
| Nhịp và trần | trần cài rải trong mã và tệp lịch của từng bộ thu | ngưỡng đã duyệt, chỗ ghi, phép đo |

Không trùng hàng nào khác: `do-s10-tren-stg` (FR1) sửa cách đo tươi của S10, lệnh này gọi lại nên tự hưởng;
`script-kiem-dung-tren-mac-mini` (HT7) sửa kiểm khởi động DB; `thuoc-van-hanh-nguon-kho` (NK2) là thẻ trên Ops.

## 2. Cách làm

```
sổ nguồn (DB máy thu) ── trạng thái, hạn tươi ─────────────────┐
muc-chuan.json (kho git) ─ mức «đủ», nhịp và trần đã duyệt ────────────┤
bảng nạp (DB máy thu) ── câu đếm 470 ───────────────────────────────────┤→ xét bốn ô → chữ hoặc JSON, chỉ mã S0x
kho bản thu (đĩa) ────── tệp mô tả + bộ kiểm khuôn BT3 ─────────────────┤
nhật ký bộ canh S03 ─────────────────────────────────────────────────────┘
```

- **Tệp mới:** `scripts/chuan-dau-ra/chuan-dau-ra.mjs` (lệnh), `scripts/chuan-dau-ra/xet.mjs` (luật xét, hàm thuần),
  `scripts/chuan-dau-ra/ban-thu.mjs` (đọc đĩa), `scripts/chuan-dau-ra.test.mjs` (CI chỉ chạy `scripts/*.test.mjs`),
  `pipeline/sql/470_chuan_dau_ra.sql` (câu đếm, chỉ đọc),
  `scripts/chuan-dau-ra/muc-chuan.json` (mức chuẩn đã duyệt). Không có migration.
- **Mức chuẩn** nằm ở `scripts/chuan-dau-ra/muc-chuan.json`, mỗi nguồn một khối theo mã S0x. Khuôn:
  `{"S06":{"completeness":[{"measure","kind","min","approved"}], "pacing":[{"channel","max_days_per_week","max_runs_per_day","max_items_per_day","max_snapshots_per_day","max_emergency_stops_7d","approved"}]}}`.
  `kind` là một trong `published_total` (phần trăm so với tổng nguồn công bố, tổng đọc từ chính bản thu), `recent_best` (phần trăm so với
  lượt cao nhất trong bốn lượt trước; chưa có lượt trước, hay cả bốn bằng 0, thì «không đo được»), `floor` (số tối thiểu). `approved` ghi lời duyệt; thiếu nó thì ngưỡng coi như chưa khai.
- **Không ghi vào cột `universe`.** ROADMAP §3 mục 58 đã chốt: cột ấy chỉ nhận số nguồn tự công bố, chưa có thì để trống, không ước. Mức
  tối thiểu hay mức so lượt trước không phải số nguồn công bố.
- **Ô đúng khuôn:** chạy `node collector/contract/kiem.mjs <bản>` như một lệnh riêng, bốn tiến trình song song, cho bản mới nhất của mỗi loại bản thu
  và mọi bản trong 24 giờ. Không nhập mã, vì bảng luật ranh giới không cho `scripts` nhập từ `collector`. Đo 24/12: 1.153 bản
  trong 24 giờ của kho chính mất 21 giây. Lệnh ấy thoát 0 cả khi bỏ qua một bản, nên bên gọi đọc dòng «BỎ QUA» và không tính là đạt. Thư mục chưa có tệp mô tả là lượt đang
  ghi: đếm riêng, không phán. Lượt mới nhất của một loại, xét riêng từng thành phố và từng lịch thu, mà hỏng thì ô lệch: tệp mô tả ghi lỗi, ra 0 mục
  kèm lỗi hay không thấy gì ở nguồn, hoặc quá 12 giờ chưa đóng gói. Dấu lỗi sống bằng hạn tươi cộng một ngày. Lô cuối chỉ còn mục lỗi dai không
  phải lượt hỏng. Loại bản thu bảng khuôn đã khai «không thu» thì bỏ qua.
- **Ô tươi:** gọi `readFreshness`, một thành phố quá hạn là nguồn quá hạn.
- **Ô nhịp và trần:** đọc tệp mô tả trong bảy ngày lịch giờ VN. Hai bản cách nhau không quá 60 phút tính một lượt. S06 có ba kho riêng: quét
  đủ (`collector/snapshots`), đuôi (`state/thu-duoi-s06`), số người bán (`~/.oneinvest/thu-so-s06`); mỗi kho một dòng trần. Bỏ sót hai kho
  sau thì mất 209 trên 219 bản mỗi ngày của S06.
- **Kho đuôi S06 đếm bản, không gộp lượt:** nó ghi một bản mỗi 5 phút, gộp theo 60 phút thì không bao giờ vượt trần.
- **S03 không gọi nguồn, chỉ nghe:** trần là số lần dừng khẩn của bộ canh trong bảy ngày, ghi trong tệp mức chuẩn như mọi trần khác; và bộ canh phải còn chạy
  trong 30 phút qua. Dòng nhật ký không nhận dạng được thì ô là «không đo được».
- **Dòng cuối in hai số tách nhau:** «được phán n trên tổng» (hàng này đổi số ấy) và «đạt cả bốn chuẩn m trên tổng». Thước mốc MSD1 đọc số thứ hai.
- **Che tên nguồn:** mọi dòng ra màn hình, kể cả lỗi, đi qua `maskSourceNames` của `pipeline/lib/mask-source-names.mjs`.
- **Mã thoát:** 0 mọi ô đạt · 1 có ô không đạt · 2 không đọc được sổ hay kho bản thu.

## 3. Bảng phủ ca

Số đo 24/12: DB máy thu lúc 03:02 (chỉ đọc, dưới khoá), kho bản thu trên đĩa. Người đọc phía sau: hôm nay chưa ai; người vận hành và giám sát chạy tay,
thước mốc MSD1 đọc số «đạt cả bốn chuẩn» ở dòng cuối.

### 3.1 Nguồn đang thu

| Nguồn | Đúng khuôn (bản 8 ngày) | Tươi | Đủ | Nhịp và trần (cao nhất 30 ngày) |
|---|---|---|---|---|
| S01 | đạt 29/29 | 78 giờ / 192 | 1.104 căn thấy trong 35 ngày | 2 lượt, 433 mục một ngày |
| S02 | đạt 8/8 | 175 / 192 | 43 trên 43 thị trường trong 8 ngày | 2 lượt, 274 mục một ngày |
| S03 | đạt 8.845/8.845 | 3 / 72 | 344,9 tin mới một ngày (bán 151,4 và thuê 201,0 khi đếm lại 09:40) | 0 lần dừng khẩn từ 30/10 |
| S06 quét đủ | đạt 80/80 | vùng cũ nhất 12 / 36 | 5 vùng, 27.165 tin bán trong 36 giờ | 2 lượt, 115.897 mục một ngày |
| S06 đuôi | đạt 413/413 (2 ngày) | như trên | như trên | 221 bản một ngày (12 ngày) |
| S06 số người bán | đạt 2/2 (2 ngày) | như trên | ngoài phạm vi, vì tỉ lệ có số là chất lượng tin | 840 số một ngày (13/12) |
| S08 | đạt 1/1 | 91 / 192 | 21.625 căn, 98,8% lượt trước | 1 ngày trong bảy ngày |
| S09 | **lệch 1/2**: bản 23/12 thiếu hai trường ở cả 42 bản ghi | 170 / 192 | 1.294 trên 1.294 căn nguồn công bố | 2 ngày trong bảy ngày |
| S10 | đạt 1/1 | 65 / 192 | 37 dự án có hàng, lượt trước 34 | 2 ngày trong bảy ngày (10 và 14/12) |
| S16 | đạt 1/1, 0 mục | **624 / 192** | không khai: tạm dừng từ 15:06 cùng ngày | không khai, cùng lý do |

**Sửa sau Cổng Phạm vi (24/12, 09:45).** Hai số trong bảng đã trình ghi sai cách đếm:
- S03: 344,9 là mọi tin mới, cả bán lẫn thuê; bản trình ghi nhầm «tin bán». Lời 31/10 là «200 tin một ngày», không nói riêng tin bán. Lệnh đếm mọi tin.
- S01: 1.104 đếm trên đĩa. Bảng nạp có 1.003, vì bốn bản trên đĩa chưa nạp (ba bản 21–23/12 và một bản 20/11 ở vùng cả nước, 262 mục). Lệnh đếm
  bảng nạp, vì tin chưa nạp thì chưa ai dùng được. E10 so hai cách trên cùng tập bản đã nạp và in riêng số bản chưa nạp.

Lệch của S09 là bảng khuôn đòi hai trường mà bộ thu hiện hành thôi ghi. BT3 đã ghi đây là giới hạn; sửa ở BT4. Lệnh vẫn báo lệch cho tới lúc ấy.

S16: theo giám sát đợt, Mạnh chọn ngày 23/12 không thu định kỳ nữa và lịch trên máy đã gỡ đêm 24/12. Lúc đo bảng trên (03:02) sổ nguồn còn ghi S16
đang thu. Từ 15:06 ngày 24/12 sổ ghi tạm dừng (phiên điều phối liên làn đặt ở máy thu; vòng này không sửa ô ấy), nên lệnh in «tạm dừng», không ô nào.

### 3.2 Nguồn không đang thu

| Trạng thái trong sổ | Nguồn | Lệnh in |
|---|---|---|
| tạm dừng | S05, S07, S11, S16 (từ 15:06 24/12) | «tạm dừng», kèm lý do trong sổ |
| nháp | S12, S13, S14, S15, S17 | «nháp» |
| đã xong | S04 | «đã xong» |
| ngừng hẳn | chưa nguồn nào | «ngừng hẳn» (ca thử) |

### 3.3 Bảng chuẩn đề nghị duyệt

Hạn tươi giữ nguyên như sổ đang ghi. «Lời đã có» là lời Mạnh hay hồ sơ đã ký; «đề nghị» là số chưa ai duyệt.

| Nguồn | Mức «đủ» | Hôm nay | Căn cứ | Nhịp và trần | Cao nhất đã gặp | Căn cứ |
|---|---|---|---|---|---|---|
| S01 | từ 1.000 căn thấy trong 35 ngày | 1.104 | 1.000: lời 31/10; cửa sổ 35 ngày: đề nghị | tối đa 2 lượt, 600 mục một ngày | 2 · 433 | đề nghị, 600 là trần đang cài trong mã |
| S02 | từ 36 trên 43 thị trường trong 8 ngày | 43 | đề nghị (liên làn) | tối đa 2 lượt, 600 mục một ngày | 2 · 274 | đề nghị |
| S03 | từ 200 tin mới một ngày (bán và thuê), trung bình bảy ngày | 344,9 | lời 31/10 | 0 lần dừng khẩn trong bảy ngày | 0 | luật 8 |
| S06 | đủ 5 vùng và từ 25.000 tin bán trong 36 giờ | 5 · 27.165 | 5 vùng: lời 31/10; 25.000: đề nghị (liên làn) | quét đủ 2 lượt, 150.000 mục; đuôi 288 bản; số 840 một ngày | 2 · 115.897; 221; 840 | 2 lượt: lời 31/10; 840: ba lượt 280 đang cài; 150.000 và 288: đề nghị |
| S08 | từ 95% số căn của lượt cao nhất trong bốn lượt trước | 98,8% (21.625 / 21.880) | 5%: mức co rút của NK2, đã ký; bốn lượt: đề nghị | tối đa 1 ngày thu trong bảy ngày | 1 | luật 5 |
| S09 | 100% số căn nguồn công bố | 100% | đề nghị (làn thu) | tối đa 2 ngày thu trong bảy ngày | 2 | đề nghị: lịch tuần và lượt danh bạ tháng |
| S10 | từ 95% số dự án của lượt cao nhất trong bốn lượt trước | 108,8% (37 / 34) | như S08 | tối đa 1 ngày thu trong bảy ngày | 2 | lời 12/11: một lượt mỗi tuần |

So với bốn lượt trước thay vì một: nguồn rơi từ 37 xuống 20 dự án rồi đứng ở 20 thì tuần sau vẫn lệch, không tự xanh lại.

Nếu bảng này có từ tháng trước, S10 đã lệch nhịp ngày 14/12: thu 10/12 rồi thu lại 14/12.

Bộ đo 07:00 của liên làn giữ nguyên. Nó báo cả chất lượng và độ trễ. Hai bên trùng vài số «đủ»; số trong tệp mức chuẩn là số đã duyệt.

## 4. Cái đã cân nhắc và bỏ

- Nhập thẳng `kiemSnapshot` vào `scripts/`: nhanh hơn, nhưng thêm một cạnh trái bảng luật Mạnh chốt 16/12, thước ấy có đích là 0.
- Đo số lời gọi thật: chỉ S16 ghi số này trong ghi chú tự do, còn lại không có. Muốn đo phải sửa bộ thu.
- S01 đếm cộng dồn 1.211 căn từng theo dõi: số này không bao giờ giảm, nguồn chết nó vẫn xanh.
- S10 so số dòng: một ngày có nhiều bản thu nên số dòng nhảy 31% mà không mất dự án nào.
- Kiểm khuôn mọi bản trong bảy ngày: ước 170 giây theo tốc độ đo được, và một ngày hỏng bị tính thành bảy ngày lệch trong thước «7 ngày liền».
  Giá của cách 24 giờ: bản hỏng cũ hơn 24 giờ mà nguồn đã có bản mới đạt thì lệnh không nhắc, nên ngày nào không ai chạy lệnh là ngày không ai thấy.
- Ghi kết quả vào `dq_check_results`: lời giao yêu cầu lệnh chỉ đọc.

## 5. Vì sao không cần đổi lược đồ

Câu giao của hàng ghi «ngưỡng đọc từ sổ nguồn». Lối theo sát chữ ấy là thêm một cột vào `source_registry`: một migration, một tệp lùi, một lượt áp lên
DB máy thu. So hai lối:

| | Tệp trong kho (chọn) | Cột trong sổ nguồn |
|---|---|---|
| Đổi một mức | một PR sửa một dòng, thấy trong lịch sử ai duyệt | một câu UPDATE trên máy thu, không có lịch sử |
| Áp và lùi | gộp là xong; hoàn commit là lùi | sao lưu, áp dưới khoá, tệp lùi |
| Ai đọc được | chỗ nào có bản kho | chỉ chỗ có DB máy thu |
| Khi nào hơn | hôm nay: một lệnh đọc, mức đổi hiếm và luôn cần lời Mạnh | khi Ops có màn cho người vận hành sửa mức |

Hạn tươi và trạng thái nguồn vẫn đọc từ sổ nguồn. Có màn sửa mức trên Ops thì chuyển tệp thành cột ở hàng ấy; khuôn khối giữ nguyên nên bên đọc
chỉ đổi chỗ nạp.

## 6. Triển khai

Không áp gì lên DB, không chạm cloud. Gộp xong, chạy `node scripts/chuan-dau-ra/chuan-dau-ra.mjs` trên máy thu dưới khoá `s4`: dòng cuối
«được phán 7/7 · đạt cả bốn chuẩn 6/7» (S09 lệch khuôn). Sổ ghi bảy nguồn đang thu từ 15:06 24/12, sau khi S16 tạm dừng.
