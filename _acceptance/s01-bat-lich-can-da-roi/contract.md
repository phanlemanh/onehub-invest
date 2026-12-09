---
schema_version: 1
feature: Bộ thu chi tiết S01 bắt lịch theo cả hai tên truy vấn của nguồn và phân loại đúng căn đã rời; lượt theo tệp ID của S02
slug: s01-bat-lich-can-da-roi
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-11-29T12:27:42Z
---

# Acceptance Contract: s01-bat-lich-can-da-roi (ZC28)

## Context

Nấc 1 của lượt thu S01 theo danh sách ID của S02 (claudedp-2911-5, 29/11) chạy 100 căn, 0 lỗi, 0 bị chặn, nhưng **0/100 căn có
lịch** (22/11: 32/32). Phiên s02 chẩn đoán trong claudedp-2911-8 (6 lượt nạp trang, không bị chặn). Có hai gốc riêng:

1. **Lịch.** Nguồn phát lời gọi lịch dưới MỘT trong hai tên truy vấn và chọn tên theo phiên trình duyệt, không theo căn. Cùng
   một căn gọi tên mới lúc 13:10 và tên cũ lúc 14:45. Từ 18/10, bộ thu chỉ chờ URL chứa tên cũ. Lượt nấc 1 dùng một trình duyệt
   cho cả 100 căn, nên cả 100 căn rơi vào tên mới và đều trượt lịch. Hai tên có cùng hình dạng phản hồi
   (`data.node.pdpAvailabilityCalendar.calendarMonths`, 12 tháng, 365 ngày) và phát sau 1,4–2,7 giây.
2. **Căn đã rời.** Với căn đã rời, nguồn trả trang 200 (một căn trả 410) kèm JSON nhúng lỗi «Permission denied for id …» và
   `redirectUrl` về `/404`. Bộ phân loại cũ chỉ nhìn «có JSON nhúng» nên tính 30 căn này là còn sống. Số còn sống thật của nấc 1
   là 70/100.

Hàng gom ba thay đổi của làn ZCode (phiên s02) trên nhánh tích hợp `feat/zc28-s01-bat-lich-can-da-roi`:
- lượt chạy theo tệp ID (`S01_LISTING_ID_FILE`) — nấc 1;
- bộ phân loại sống / đã rời;
- bộ thu nhận mọi tên `…AvailabilityCalendar…`, và bộ nạp đọc tháng lịch theo cấu trúc phản hồi.

GS gom thành một hàng (29/11) vì cả ba cùng sửa một tệp và cùng quyết định một con số trên màn.

## Criteria

- AC-1: Given phản hồi mạng mang tên truy vấn lịch cũ (`PdpAvailabilityCalendar…`) hoặc tên mới
  (`StaysPdpAtomicAvailabilityCalendar…`), When bộ thu lọc lời gọi, Then cả hai được nhận là lời gọi lịch; URL không phải lời gọi
  lịch (cùng tiền tố `/api/v<N>/` nhưng tên khác) không bị nhận.
- AC-2: Given payload lịch dưới khoá cũ (`data.node.pdpAvailabilityCalendar`) hoặc dưới khoá node khác, When bộ nạp đọc, Then
  mỗi căn ra đủ số đêm có trong `calendarMonths`; trên bản thô thật 22/11 (32 căn, tên cũ) bộ nạp mới ra đúng số đêm như khoá cứng
  cũ (không hồi quy). Bản thô nấc 1 KHÔNG có phản hồi lịch tên mới (mã cũ không bắt được tên mới), nên phía tên mới chỉ chứng được bằng
  ca test với hình dạng giả định và bằng lượt đo thật ở AC-7.
- AC-3: Given trang 200 có JSON nhúng chứa lỗi quyền hoặc `redirectUrl` về `/404`, hoặc mã 404/410, When phân loại, Then căn là
  «đã rời»; trang có dữ liệu thật là «sống»; 403/429/trang thử thách là «bị chặn» và dừng lượt như cũ.
- AC-4: Given bản thô của lượt nấc 1 (snapshot `hanoi__airbnb-listing__2026-11-29T042434598`) và hai snapshot 22/11, When chạy bộ
  phân loại mới, Then nấc 1 ra 30 đã rời / 70 sống; 32 căn 22/11 không căn nào bị nhận nhầm là đã rời.
- AC-5: Given lượt theo tệp ID (`S01_LISTING_ID_FILE`), When chạy với quy mô mặc định, Then lượt thử đủ số ID trong tệp; quy mô
  không hợp lệ thì dừng kèm lỗi rõ. Không đặt biến thì lượt cũ (theo danh sách S02, `AIRBNB_LISTING_BATCH`) chạy như trước.
- AC-6: Given bản chép bị phá từng phần (bỏ tên mới khỏi bộ lọc · bộ nạp quay về khoá cứng · bỏ nhánh lỗi quyền/`/404` ở bộ
  phân loại), When chạy ca của AC-1, AC-2, AC-3, Then mỗi bản phá làm đúng ca của nó đỏ.
- AC-7 (đường đo, số trên màn): Given lượt đo thật sau khi gộp (≤ 100 căn còn sống từ hàng chờ, một trình duyệt, ngoài khung
  cấm), When đếm `stg_abnb_nights` theo snapshot của lượt, Then số căn có lịch / số căn sống ≥ 90% (từ 0/70 của nấc 1), và
  số đã rời được đếm riêng. Ngưỡng 90%: Mạnh chốt ở Cổng Phạm vi (2026-11-29T12:27:42Z, «Duyệt, 90%»).
- AC-8: Given nhánh so với `origin/main`, When liệt tệp đổi, Then ngoài vật hồ sơ chỉ có
  `collector/src/collectors/airbnb-listing.ts`, test của nó, `pipeline/import-airbnb.mjs`, `pipeline/lib/s01-lich.mjs`, test của
  nó, dòng danh sách test trong `pipeline/package.json` và dòng xếp tệp test lịch S01 vào nửa bộ test trong
  `pipeline/test-nua.json` (Mạnh cho thêm 07/12). Không có migration, không đổi DATA-CONTRACT, không plist/launchd.
- AC-9: Given mã mới, When chạy `cd collector && npm run check && npm test`, Then xanh; và `cd pipeline && npm test` trên DB lượt
  ra cùng tập ca trượt như `origin/main` cùng DB (đối chứng), không ca mới trượt. Phần pipeline cần khoá s4.

## Coverage

Bảng phủ ca: tên truy vấn lịch × trạng thái căn. Số trong ô đếm từ DB máy thu `public.stg_abnb_listings` và
`public.stg_abnb_nights`, đo 29/11 ~17:10 VN.

| Tên lời gọi lịch \ Căn | sống | đã rời (200 + lỗi quyền / `/404`) | đã rời (404/410) | bị chặn (403/429/thử thách) |
|---|---|---|---|---|
| tên cũ | 22/11: 32/32 có lịch (AC-1, AC-2 hồi quy); kiểm sửa 29/11: 2 căn | không phát lịch → «đã rời» (AC-3) | AC-3 (1 căn 410 đo 29/11) | dừng lượt (AC-3, ca cũ) |
| tên mới | nấc 1 29/11: 0/70 có lịch trên mã cũ (gốc lỗi) → AC-1, AC-2; kiểm sửa: 1 căn | nấc 1: 30/100 bị tính nhầm «sống» → AC-3, AC-4 | như trên | như trên |
| không phát lời gọi | ngoài phạm vi, vì chưa gặp ở 138 căn đã đo; nếu gặp, căn «sống, không lịch» được đếm ở AC-7 | — | — | — |

Ô «nguồn đổi tên truy vấn giữa phiên»: cùng một căn ra hai tên ở hai phiên khác nhau (đo 13:10 / 14:45, 29/11). AC-1 phủ cả hai
tên trong cùng một bộ lọc nên không phụ thuộc phiên.

Ai đọc đầu ra này phía sau:
- `pipeline/import-airbnb.mjs` ghi `stg_abnb_nights`; `pipeline/transform-airbnb.mjs` đọc nó vào tầng canonical; metrics
  `pipeline/sql/300_*` tính lấp phòng. Căn đã rời đi tới transform kèm cờ.
- 30 dòng căn đã rời của snapshot nấc 1 KHÔNG xoá (GS phán 29/11), transform lọc theo cờ «đã rời». Phần lọc ở transform là việc
  của làn Claude, ghi ở Notes.

## Đường đo

Con số: **căn có lịch / căn sống của một lượt S01**. Hiện tại: 0/70 (nấc 1, 29/11). Đích: ≥ 90%. Lệnh đo (chỉ đọc, DB máy thu):

```sql
select l.snapshot_id, count(*) can,
  count(*) filter (where l.payload::text like '%Permission denied%') da_roi,
  count(*) filter (where exists (select 1 from public.stg_abnb_nights n
    where n.snapshot_id = l.snapshot_id and n.listing_id = l.listing_id)) co_lich
from public.stg_abnb_listings l where l.snapshot_id = '<snapshot của lượt đo>' group by 1;
```

Lượt đo thật chạy sau khi gộp, ngoài khoá s4 và khung DA56 (sau 17:00Z hoặc sáng hôm sau). LL xin lượt khi tới S4.

## Số đo S1 (29/11, nhánh `feat/zc28-s01-bat-lich-can-da-roi` @ 22405c8f0, máy thu, không DB)

| Eval | Kết quả |
|---|---|
| E1, E3, E5, E9a `zc28_collector` | check xanh; 205/205 đạt |
| E2 `zc28_nap_lich` | 4/4 đạt |
| E2b, E4 `zc28_ban_tho` | nấc 1: 30 đã rời / 70 sống; 22/11: 0/32 nhầm, đêm 11680 = 11680, 32/32 căn đủ 365 |
| E6 `zc28_dot_bien` | ba bản phá đều bị bắt, đỏ đúng ca |
| E8 `zc28_pham_vi` | 8 tệp trong ranh giới; package.json chỉ đổi dòng test |
| E9b `zc28_pipeline` | chưa chạy — cần khoá s4 và lượt đối chứng `origin/main` |
| E7 đường đo | sau gộp |

## Out of scope

- Xoá 30 dòng căn đã rời của snapshot nấc 1 (GS phán không xoá).
- Lọc căn đã rời ở transform: hàng riêng của làn Claude, mở sau khi ZC28 gộp.
- Nấc 2 trở lên của lượt S01 theo ID S02: GS đưa Mạnh riêng.
- Lượt S01 tuần 19:30 VN tối 29/11 chạy mã cũ (lịch ~0, nguyên nhân đã biết).
- Đổi plist, launchd, DATA-CONTRACT.

## Notes

- Mã do phiên s02 (làn ZCode) viết. LL dựng nhánh tích hợp và hồ sơ (GS giao 29/11). Vòng kênh: claudedp-2911-5, -8, -10.
- Hồ sơ chẩn đoán của s02 ở máy thu: `~/dev/onehub-s02/research-local/s01-bat-lich-2911/bat-lich-ket-qua.md`.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-08:
  - Ngoài-1: Lượt thử lại lấy giá (firstWindow) còn đọc cứng khoá lịch cũ, nên căn có lịch theo tên truy vấn mới có thể thiếu giá mà không cảnh báo; lịch vẫn được bắt.
  - Ngoài-3: Cùng chỗ với Ngoài-1 — tỉ lệ căn có giá của lượt thử có thể thấp hơn thực tế mà không có dấu hiệu báo; chạy lại lượt thu là bù được.
  - Ngoài-4: Lịch tên truy vấn mới chỉ được thử bằng dữ liệu viết tay, chưa đi trọn từ bộ thu sang bộ nạp; lượt đo thật E7 sau gộp mới chứng.
- [GIẢ ĐỊNH] Nguồn chỉ có hai tên truy vấn lịch. Bộ lọc nhận mọi `…AvailabilityCalendar…` nên một tên thứ ba cùng họ vẫn bắt được.
