# BT12 quyền thu qua hợp đồng đọc — thiết kế

Hàng BT12 của `docs/plan/lo-trinh.json`, mốc MSD1. Hợp đồng: `_acceptance/quyen-thu-qua-hop-dong-doc/contract.md`.
Căn cứ: ADR-0020 («Khối thu vẫn phải biết nguồn này có được thu không… điểm hợp đồng thứ hai»), `docs/plan/pham-vi-nen-ba-tang-1512.md`.

## Hiện trạng (đo 25/12 trên main `67c46ff78` và máy thu)

Khối thu hỏi quyền bằng cách mở DB của đường ống và đọc `source_registry`, `source_groups` qua `pipeline/lib/vong-doi.mjs`. DB
không tới được thì dừng. Nhật ký thu đuôi S06 còn 5 vòng bỏ vì lý do này, S05 còn 1.

| Lối vào | Lịch | Hỏi quyền hôm nay | Còn cần DB vì việc khác |
|---|---|---|---|
| S01 lượt tuần | Chủ nhật 19:30 | có, một lần ở đầu lượt | không |
| S01 lượt thử | hằng ngày 20:00 | có | không |
| S02 | hằng ngày 19:05 | có | có: chọn vùng từ bảng thị trường của S02 |
| S05 | 4 lần mỗi ngày | có (đang tạm dừng) | không, ngoài danh sách nhóm |
| S06 quét đủ | 05:30 và 14:00 | có, nguồn và vùng | không, ngoài danh sách vùng |
| S06 thu đuôi | mỗi 5 phút | có, nguồn và vùng | có: tra tin đã có trong `stg_chotot_ads` |
| S06 thu số | 08:00, 11:30, 21:00 | **không** | có: danh sách tin cần lấy số |
| S08 | Chủ nhật 06:30 | có | không |
| S09 | thứ Tư 09:10 | **không** | không |
| S10 | thứ Hai 09:10 | **không** | không |

Lệnh thu gọi tay (`cli.js collect --source …`) cũng không hỏi, nên S07 và S16 đang tạm dừng vẫn thu được nếu ai đó gõ lệnh.

## Cách làm

```
source_registry + source_groups ──(đường ống phát, mỗi phút)──▶ ~/.oneinvest/quyen-thu.json ──(khối thu đọc)──▶ thu hay dừng
```

**Bên phát** (`pipeline/lib/quyen-thu/`, em viết). Đọc hai bảng bằng một giao dịch chỉ đọc, áp luật `isRunnable` sẵn có, ghi một
tệp JSON. Tệp mang sẵn quyết định `chay` và `ly_do`, nên luật vòng đời chỉ có một bản và khối thu không phải chép lại. Ghi ra tệp
tạm cùng thư mục rồi đổi tên, quyền 0600. DB lỗi hay sổ trống thì không ghi đè.

Nhịp phát: `pipeline/ops-apply.mjs` đã chạy mỗi 60 giây. Bước phát đứng trước chỗ kiểm phanh `ops-apply.dung` và chạy lại sau khi áp
lệnh. Phanh giữ nguyên nghĩa: không kéo lệnh, không áp lệnh. Không thêm lịch launchd nào.

**Tệp quyền**, phiên bản 1:

| Trường | Nghĩa |
|---|---|
| `schemaVersion` | 1; người đọc từ chối phiên bản lạ |
| `phat_luc` | ISO UTC, lần gần nhất đường ống đối chiếu tệp với sổ nguồn |
| `nguon.<S0x>.chay`, `.ly_do` | quyết định cho nguồn |
| `nguon.<S0x>.don_vi[]` | `khoa`, `chay`, `ly_do`, `tham_so` (chỉ `cityCode`, `region`, `region_v2`) của S05, S06 |

Không có tên thật, `source_ids`, lý do dừng, ghi chú, người đăng ký. Khoá đơn vị của S05 là địa chỉ nhóm nên mang tên miền nguồn: tệp
nằm ngoài kho git, chỉ ở máy thu, và người đọc không in khoá ra nhật ký. Đơn vị S02, S03 không phát vì không ai đọc.

**Bên đọc** (khối thu; làn thu viết qua LL). Một người đọc duy nhất `collector/contract/quyen-thu.mjs`, cùng chỗ với hợp đồng thu BT3,
không cần `pg`, không cần build:

- `node collector/contract/quyen-thu.mjs <S0x> [--don-vi <khoá>]` in một dòng JSON `{code, run, ly_do, tuoi_giay}`; thoát 0 được thu,
  3 không được thu, 2 không đọc được quyền. Mã thoát giống `vong-doi.mjs` để các tệp bọc đổi một dòng.
- `--don-vi-chay` in danh sách đơn vị được thu kèm tham số, cho S05 và S06.
- Mỗi tệp bọc gọi người đọc ở đầu lượt, đúng chỗ đang gọi `vong-doi.mjs`; không được thu thì in một dòng, thoát 0. Tệp bọc S09, S10 vào kho
  ở ZC37 rồi nhận cùng dòng ấy.
- `cli.js collect` hỏi lại trước mọi lượt thu, thoát 3 khi không được thu. Cổng này chặn lệnh gõ tay (Hỏi-3) và lô kế của lượt tuần S01.
  Tệp bọc không dựa vào nó, nên bản `dist` cũ không mở lối thu nào đang được chặn.
- Các tệp thu còn nằm ở `pipeline/` gọi người đọc như một tiến trình, không nhập mã chéo khối. BT13 dời tệp xong thì nhập thẳng.

**Tuổi.** Người đọc tính `tuoi_giay` từ `phat_luc`. Bình thường dưới 2 phút. Quá 10 phút thì mỗi lượt thu in thêm một dòng «quyền cũ
<tuổi>». Quá hạn (Hỏi-1, khuyên 24 giờ) thì thoát 2 và không thu.

**Một nhịp** là khoảng giữa hai lượt theo lịch của nguồn. Lượt đang chạy được chạy nốt; lượt kế không gọi nguồn. Lượt tuần S01 gồm nhiều
lô, mỗi lô là một lệnh thu nên hỏi lại trước từng lô.

## Lối đã bỏ

- Khối thu giữ kết nối DB, thêm bộ nhớ đệm khi lỗi: vẫn cần `pg` và chuỗi kết nối của đường ống, khối thu không đứng riêng được.
- API HTTP hỏi quyền: thêm một dịch vụ phải sống; khi nó chết vẫn phải có tệp dự phòng.
- Chép luật vòng đời sang khối thu: hai bản luật sẽ lệch nhau.
- Lịch launchd riêng cho bước phát: thêm một lịch phải duyệt và trông, trong khi có sẵn một tác vụ mỗi phút cùng việc.
- Phát ngay lúc hỏi, do tệp bọc gọi: buộc khối thu gọi mã đường ống, đúng thứ hàng này cắt.

## Không gian đã quét

Preset ma trận kiểm. Chân sản phẩm: sổ nguồn và lịch của máy thu. Chân ngành: SDK cờ tính năng giữ bản cấu hình gần nhất trên đĩa để
chạy khi máy chủ cờ vắng [NGÀNH: Unleash, tệp dự phòng của SDK].

- A. Trạng thái nguồn: active · paused · draft · completed · retired · lạ · không có trong sổ. Thước: ràng buộc CHECK và ma trận 49 ô
  của hồ sơ `vong-doi-nguon`.
- B. Tệp quyền: tươi · cũ trong hạn · quá hạn · vắng · hỏng JSON · phiên bản lạ · giờ ở tương lai.
- C. DB đường ống: sống · chết · sống nhưng sổ trống.
- D. Lối vào: mười dòng ở bảng trên và lệnh gõ tay.

Core: D × {active, paused} khi DB sống; D × {active, paused} khi DB chết và tệp cũ trong hạn; D × tệp vắng; B trọn trục ở người đọc;
C trọn trục ở bên phát. Later: S02, S06 thu đuôi và thu số chạy trọn khi DB chết (cần danh sách việc rời DB, BT13b). Never: quyền theo
từng tin, vì sổ không có đơn vị ấy.

## Triển khai và lùi

Gộp là bước phát chạy ngay ở nhịp phút kế tiếp vì launchd chạy mã từ checkout chính. Thứ tự:
(1) gộp phía đường ống; (2) thấy tệp quyền tươi trên máy thu; (3) ZC37 đã vào; (4) gộp phía khối thu, làn thu build lại `collector/dist`.
Lùi: hoàn lại commit phía khối thu rồi build lại; `vong-doi.mjs` còn nguyên nên các lối vào quay về đọc DB. Lùi phía đường ống sau cùng.
Kiểm sau: so quyết định trong tệp với `vong-doi.mjs` cho cả 17 nguồn; đọc nhật ký lượt kế của từng nguồn.
