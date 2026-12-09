# Bậc B1 chỉ nhận khu cấp phường (DA14b) — thiết kế

Hàng DA14b `bac-b1-chi-khu-cap-phuong`, hồ sơ `_acceptance/bac-b1-chi-khu-cap-phuong/`. Tách từ Hỏi-1 của DA14 `chi-so-muc-gan`
(Mạnh duyệt tách 01/12); Cổng Đáng là ô của DF7 `phuong-that-trong-truong-loi` (Mạnh duyệt 09/11). Dựng trên nhánh DA14 (cùng tệp
`do-hang-ngay.mjs`). Hạng T3: migration mới số 146 (giám sát cấp, sổ SO-MIGRATION).

## 1. Vấn đề

DA14 đã làm ô «Có phường», «đủ trường lõi» của Dòng chảy dữ liệu và phiếu tin chỉ nhận khu cấp phường. Thang bậc dữ liệu thì chưa:
`offer_core_complete` (056) coi mọi `area_id` khác rỗng là có phường, nên tin chỉ gắn tới tỉnh/thành vẫn lên B1 «Tin» và B2. Cờ
`area_id` trong `CORE_SQL` của DO1 (`do-hang-ngay.mjs`) cùng luật cũ. Hai bên Ops đang nói hai chữ khác nhau cho cùng một tin.

## 2. Số đo trên dữ liệu thật (DB máy thu, 01/12, chỉ đọc)

| Đếm | S03 | S05 | S06 | Ai đọc phía sau |
|---|---|---|---|---|
| Tin đủ năm trường lõi theo luật cũ | 3.768 | 5 | 153.004 | 610 (ảnh chụp bậc), `/ops` thang bậc, DO1 |
| …trong đó khu không phải cấp phường (rơi về B0) | 56 | 0 | 0 | như trên |
| Tin chỉ tới tỉnh/thành | 106 | 0 | 0 | — |

Theo đơn vị của `data_level_units()` (087/105): B1 137.955, trong đó 51 không có khu cấp phường; B2 18.822, trong đó 5. Tổng 56 đơn vị
về B0 khi áp.

## 3. Cách làm

- **Migration 146** `146_bac_b1_chi_khu_cap_phuong.sql`: `CREATE OR REPLACE FUNCTION offer_core_complete(...)` cùng chữ ký năm tham
  số, thân mới: bốn vế cũ giữ nguyên, vế phường thành `EXISTS (SELECT 1 FROM areas WHERE id = p_area_id AND region_type =
  'submarket')`; đổi `IMMUTABLE` thành `STABLE` vì hàm nay đọc bảng. Bên gọi duy nhất đang khai `IMMUTABLE` là
  `offer_data_level` (soát `pg_proc` trên DB máy thu 01/12: `offer_data_level` i, `unit_data_level` s, `data_level_units` s) — 146 hạ
  nó xuống `STABLE` bằng `ALTER FUNCTION … STABLE` (không đổi thân), để planner không gập hằng một hàm nay đọc bảng. Chỉ mục biểu
  thức, cột sinh, view vật hoá hay view dùng các hàm này: soát bằng `pg_depend` trong E5, kỳ vọng 0. Không sửa
  056, 087, 105, 129: mọi hàm bậc (`offer_data_level`, `property_data_level`, `data_level_units`, hàm của 129) gọi
  `offer_core_complete` lúc chạy nên tự theo luật mới. Idempotent: chạy lại không đổi gì.
- **CORE_SQL của DO1** (`do-hang-ngay.mjs`): cờ `area_id` = khu cấp phường, cùng luật với 146.
- **610** không đổi chữ (đọc `data_level_units()`); ghi chú đầu tệp thêm một dòng về luật phường thật.
- **Tệp lùi** `ap-may-thu/146-lui.sql`: trả thân 056 (`IMMUTABLE`, vế `p_area_id <> ''`) và `offer_data_level` về `IMMUTABLE`.
  Chạy thử trên DB máy thu so `pg_get_functiondef` trước khi áp với sau khi lùi — phải giống hệt (E6).
- **600 không bị 146 đụng**: đoạn COMPLETE của 600 (từ DA14) tra `areas` trực tiếp, không gọi `offer_core_complete`.
- **Vế «nhãn trên /ops/data-flow ghi rõ lý do chỉ tới tỉnh»** của ô DF7 (ngưỡng còn «đề xuất»): ngoài phạm vi, vì DA14 đã hiện «Chỉ
  tới tỉnh» thành một ô riêng ở khung «Mức gắn» của `/ops/quality`; thêm nhãn trên Dòng chảy là việc giao diện, không thuộc migration.
- **Hồ sơ áp năm thứ** (`ap-may-thu/`): sao lưu lược đồ, lệnh áp, số chạy thử (áp 146 + 610 trong giao dịch lùi trên DB máy thu),
  cách lùi, lệnh kiểm sau.

## 4. Ngày áp và DO1 (Hỏi-1)

Áp 146 làm 56 đơn vị B1/B2 về B0 trong một đêm. DO1 sẽ ghi 56 dòng «tụt bậc» với lý do thiếu trường lõi phường. Hai lối:

- **(A, khuyên) Giữ thang `thang-0811`**: 56 dòng chuyển là thật theo luật mới (mỗi dòng nêu thiếu phường); hồ sơ áp ghi trước số
  này để người đọc DO1 ngày áp biết vì sao. Không đổi test nào đang ghim mã thang.
- **(B) Đổi thang** (mã mới, vd `thang-0112`): DO1 lập mốc lại ngày áp, không ghi dòng chuyển nào (nếp «đổi thang là lần hạ một lần,
  không phải tụt bậc» của 08/11). Giá: đổi mã thang ở `do-hang-ngay.mjs`, `610_data_level.sql`, nhãn thang trên `/ops/quality`, và
  mọi test ghim `thang-0811` (thang-bac.itest, do-hang-ngay-doi-thang.itest); một ngày không có dòng chuyển cho mọi đơn vị.

## 5. Ngoài phạm vi

- Dữ liệu tin không đổi: không sửa `area_id` của tin nào (gán phường cho tin chỉ tới tỉnh là việc DA9 và bộ đọc).
- Không đưa thang bậc lên cloud (056/087 chỉ máy thu).
- Không giao diện mới: `levelOf` (`data-level.ts`) đã nhận phường thật qua phiếu tin từ DA14.
