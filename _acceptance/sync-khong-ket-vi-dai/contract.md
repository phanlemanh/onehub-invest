---
schema_version: 1
feature: "Đồng bộ cloud không dừng cả lượt khi bảng dải diện tích offer_area_band co vì luật chặn của dải suy ra đã ghi sổ, luật chặn không lật qua lại quanh ngưỡng, và luật «dưới 80 % thì chặn cả loại» được xét lại với số tin rời danh sách của từng phương án"
slug: sync-khong-ket-vi-dai
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, db, pipeline]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-11
design_doc: docs/superpowers/specs/2026-12-11-sync-khong-ket-vi-dai-design.md
---

# Acceptance Contract: sync-khong-ket-vi-dai

## Context

Hàng HT64, đợt `sync-dai-1112`. Cổng Đáng: Mạnh nói «mở» ngày 11/12.

Sự cố 11/12:
- Bước dải diện tích suy ra (GC2) chặn cả loại thuê, vì phần còn lại trúng 173/217 = 79,7 %.
- Bảng `offer_area_band` co từ 2.948 xuống 460 dòng.
- Rào chống tụt của sync dừng 8 lượt liên tiếp, từ 04:33Z tới 07:04Z.

Ba vế: (i) rào tụt nhận ra lần co hợp lệ; (ii) luật chặn không lật qua lại quanh ngưỡng; (iii) xét lại luật chặn cả loại (Hỏi-1). Hạng
T3 vì chạm `pipeline/sync-cloud.mjs`. Thiết kế: `design_doc`.

## Criteria

- AC-1 (cross-layer): Given bước dải chạy `--write` (lượt nạp S03 hay lệnh tay), When giao dịch ghi đã commit, Then có đúng một dòng
  `ops_audit` mới với `action = 'dtsr:dai'` và `detail.remaining` bằng số dòng view `offer_area_band` đếm sau commit. Dòng ấy cũng
  mang `detail.chan` (mỗi ô `kind:muc` kèm lý do `duoi-nguong` | `vung-dem` | `ca-loai`, cùng số trúng/thử), `detail.bang` (bảng thử
  ngược của lượt) và `detail.luat` (tên luật chặn đang dùng). Lượt chỉ đếm, không ghi, thì không thêm dòng.
- AC-2 (cross-layer): Given cloud có N dòng `offer_area_band` và máy thu có L < 0,5 × N, When sync chạy kiểu trọn, Then:
  - (a) dòng `dtsr:dai` MỚI NHẤT không quá 24 giờ (`SHRINK_AUDIT_HOURS`) và L ≥ 0,9 × `remaining` của chính dòng ấy → tráo bảng, log chạy
    nêu dòng sổ đã dùng; dòng cũ hơn không bao giờ được dùng thay dòng mới nhất;
  - (b) không có dòng sổ, dòng mới nhất quá 24 giờ, hay L < 0,9 × `remaining` của dòng mới nhất (kể cả khi một dòng cũ hơn khớp) → dừng với thông điệp «local tụt offer_area_band…» như hôm nay;
  - (c) một dòng `dtsr:dai` không miễn trừ bảng nào khác ngoài `offer_area_band`.
- AC-3: Given sync chạy kiểu tăng dần và số khoá xoá của `offer_area_band` vượt 50 % dòng sổ, When có dòng `dtsr:dai` thoả điều kiện
  của AC-2a, Then lượt tráo đi tiếp. Không có dòng sổ thì dừng với thông điệp «xoá offer_area_band: … không tráo» như hôm nay.
- AC-4 (cross-layer): Given một ô `kind:muc` (hay cả loại) đã bị chặn ở dòng `dtsr:dai` mới nhất, When thử ngược của lượt cho tỉ lệ ≥ 80 % mà
  < 80 % + h (h chốt ở Hỏi-2), Then ô vẫn bị chặn với lý do `vung-dem`, và chỉ mở lại khi tỉ lệ ≥ 80 % + h. Một ô đang phát bị chặn khi
  tỉ lệ < 80 %. Chưa có dòng sổ nào thì phán theo ngưỡng trần. Ma trận viết trước, chuỗi tỉ lệ 79,2 · 80,6 · 79,8 · 80,9 · 81,5 · 82,1 % qua sáu
  lượt của một ô đủ mẫu: h = 1 → đổi một lần, ở lượt năm; h = 2 → một lần, ở lượt sáu; h = 3 → không đổi; không đệm → ba lần.
- AC-5: Given luật chặn sau vòng này (lối Hỏi-1 chọn cùng vùng đệm), When ghi dải trên bản chép DB máy thu rồi chạy `--kiem-phat`,
  Then mọi ô có ≥ 30 tin thử đang phát đều ≥ 80 % (E6 của GC2 vẫn xanh): vùng đệm chỉ chặt hơn ngưỡng đã ký. Ô dưới 30 tin thử không
  phán được và vẫn phát như luật hiện có (hôm nay: bán · trục khi dưới mẫu, thuê · trục 0/2 với 1 tin) — dòng log chạy AC-7 liệt kê chúng.
- AC-6: Given bảng thử ngược, When phán ô bị chặn, Then luật đúng lối Hỏi-1 chọn:
  - **A**: giữ như hôm nay;
  - **B** (khuyến nghị): chỉ chặn ô có ≥ 30 tin thử mà < 80 %, không còn vế cả loại;
  - **C**: chặn ô như A; loại mà MỌI tin thử gộp lại (kể cả ô đã chặn) < 80 % thì chặn cả loại.

  Ma trận viết trước trên bảng 11/12 (thuê: trục 0/2, toà 149/192, phân khu 174/216; bán ba mức như đo):
  - A, C chặn ba ô thuê; B chặn đúng thuê · toà; bán không ô nào bị chặn ở cả ba;
  - đổi thuê · trục thành 2/2 thì A, B chặn đúng thuê · toà, còn C chặn cả loại thuê (325/410 = 79,3 %).
- AC-7: Given mỗi lượt ghi dải, When lượt xong, Then log chạy của lượt nạp có một dòng nêu tên luật, mỗi ô bị chặn kèm lý do và số
  trúng/thử, và số dòng `offer_area_band` còn lại — đủ để đọc vì sao bảng co mà không cần mở DB.
- AC-8 (cross-layer): Given DB máy thu, When chạy `node pipeline/scripts/dien-tich-suy-ra.mjs --dem-man`, Then lệnh in số tin thuê
  dài hạn S03 trên danh sách công khai, tách «có số» và «có dải». Lệnh đếm theo cùng vế `VISIBLE` của `app/src/lib/offers-public.ts`,
  chỉ đọc. Đo 11/12 lúc 14:42 giờ VN: 714 có số + 0 có dải. Sau áp và một lượt nạp, số «có dải» thật phải khớp số chạy thử trên bản chép
  cùng luật ± 10 % (A, C: 0; B: chạy thử 11/12 ra 1.700). Chiều đỏ trong cùng lệnh trên bản chép: dựng dải không chặn để có Y > 0, rồi
  bỏ vế dải khỏi câu đếm thì «có dải» về 0.
- AC-9: Given các rào đang có, When chạy suite sync và suite GC2, Then không ca cũ nào đổi kết quả:
  - rào tụt của mọi bảng khác giữ `SHRINK_MIN` 0,5;
  - ca «SD3 SHRINK_AUDIT thôi khai sellers» vẫn đúng;
  - GC2 ca AC-4 và AC-6 vẫn xanh.

## Coverage

Trục × giá trị, số đếm từ DB máy thu và log chạy máy thu 11/12, chỉ đọc. Cột «ai đọc phía sau» nói ai dùng đầu ra.

| Trục | Giá trị | Số | Ai đọc phía sau | AC |
|---|---|---|---|---|
| Bảng co lúc sync | hợp lệ có sổ · hợp lệ không sổ · máy thu dựng dở · co nhẹ (≥ 50 %) | 8 lượt dừng vì `offer_area_band` (04:33–07:04Z), 0 lượt dừng vì bảng khác, 2.528 lượt «sync xong» trong `cloud-sync.log` | sync-cloud → cloud → cổng | AC-2, AC-3 |
| Kiểu sync | trọn · tăng dần | 296 · 7 lượt (log chạy) | sync-cloud | AC-2, AC-3 |
| Dòng sổ | mới · quá 24 giờ · lệch số (L < 0,9 R) · của bảng khác | ca dựng trong test | rào tụt | AC-2 |
| Tỉ lệ thử ngược theo ô | < 80 · 80 – 80+h · ≥ 80+h · ô < 30 tin thử | thuê toà 77,6 % · thuê phân khu 80,6 % · thuê trục 0/2 · bán 85–90 % | bước dải | AC-4, AC-6 |
| Trạng thái lượt trước | chặn · không chặn · chưa có sổ | 153 lượt có dòng dải, 27 chặn cả loại thuê, 3 lần đổi | bước dải | AC-4 |
| Luật cả loại | A · B · C | màn thuê S03: 714 · 2.414 · 714 | cổng Invest (danh sách) | AC-6, AC-8 |
| Loại tin | bán · thuê | bán không bị chặn ô nào; thuê sát ngưỡng | cổng Invest | AC-6 |
| Chỗ chạy bước dải | lượt nạp S03 · lệnh tay · lượt lỗi (JOB WARN) | — | vận hành | AC-1, AC-7 |

## Ngân sách

- Thêm một câu đếm view `offer_area_band` và một dòng `ops_audit` mỗi lượt nạp: dưới 1 giây.
- Thử ngược và dựng dải giữ như GC2. Lượt đo ba phương án hết 54 giây cho bốn lần dựng dải.

## Out of scope

- Đổi ngưỡng 80 %, nhóm ≥ 5 tin, dải p10–p90 hay mốc ≥ 30 tin thử của mỗi ô (Hỏi-1 của GC2, 02/12).
- Nhãn, bộ lọc hay cách hiện dải trên cổng (GC3); bất kỳ thay đổi nào trên cloud ngoài việc sync tráo bảng như cũ.
- Nới rào tụt cho bảng khác, đổi `SHRINK_MIN`, đổi kiểu sync mặc định.

## Đường đo

- Ngưỡng sống «lần co có sổ qua rào, lần co không sổ vẫn dừng» → AC-2, AC-3.
- «Tập ô bị chặn không đổi khi tỉ lệ dao động quanh ngưỡng» → AC-4.
- «Số tin thuê dài hạn S03 trên danh sách công khai đo trước và sau» → AC-8: lệnh `--dem-man` trên máy thu, đọc trước khi áp và sau
  lượt nạp S03 đầu tiên sau áp.

## Hỏi ở Cổng Phạm vi

- Hỏi-1 — luật chặn cả loại (vế iii):
  - **A** giữ nguyên: 714 tin thuê trên danh sách, không dải thuê. Vế cả loại chỉ còn bật vì ô quá nhỏ để phán (hôm nay thuê · trục
    0/2), nên lật theo một hai tin.
  - **B** bỏ vế cả loại: 2.414 tin. Mọi ô ĐỦ 30 tin thử đang phát ≥ 80 % (thuê · phân khu 80,6 %); ô thuê · trục 0/2 (1 tin) vẫn phát
    vì quá nhỏ để phán; gộp mọi mức thì thuê chỉ 78,8 %.
  - **C** phán cả loại trên mọi tin thử: 714 tin. Cả loại thuê 78,8 %, xa ngưỡng hơn A nên ít lật hơn.

  Khuyến nghị **B**: mọi ô đủ mẫu để phán đang phát đều đạt 80 %, và thêm 1.700 tin. Việc này đưa tin có dải ra người dùng thật. Nếu
  đọc «theo loại ≥ 80 %» của ngày 02/12 theo nghĩa gộp mọi mức thì B trái luật ấy, nên câu này để Mạnh quyết.
- Hỏi-2 — độ rộng vùng đệm h (vế ii). Khuyến nghị **2 điểm**: chặn khi < 80 %, chỉ mở lại khi ≥ 82 %. Các lần chặn đã đo đều ở
  79–80 %, và sai số chuẩn của tỉ lệ ở 216 tin thử là khoảng 2,7 điểm. Lối khác:
  - 1 điểm, lật dễ hơn;
  - 3 điểm, ô sát ngưỡng bị chặn lâu hơn.

Đã chốt ở Cổng Phạm vi (Mạnh «duyệt», nhận khuyến nghị): Hỏi-1 = **B** (bỏ vế cả loại), Hỏi-2 = **2 điểm**.

## Known limits

- Tỉ lệ dải thuê sát ngưỡng (80,6 %), nên với B, lần rơi kế sẽ rút lại cả nghìn tin khỏi danh sách. Vế (i) giữ sync chạy, vế
  (ii) giữ trạng thái chặn cho tới khi đạt 80 % + h.
- Rào sổ của (i) chỉ đọc dòng sổ mới nhất và cho sai lệch 10 % giữa số sổ khai và số sync đọc. Máy thu dựng dở mà vẫn còn ≥ 90 % số dải vừa khai thì rào không
  nhận ra.

## Notes

- Không migration, không đổi gì trên cloud: `ops_audit` đã có (018/091), bảng `offer_area_band` trên cloud vẫn được tráo như cũ.
- Áp = gộp vào `main`: launchd chạy mã từ checkout chính. Sau đó đo bằng `--dem-man` sau lượt nạp S03 đầu tiên.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-12:
  - Ngoài-1: lệnh đếm tin thuê trên danh sách công khai giữ bản chép tay giá trần, ngày và nguồn ẩn của cổng; cổng đổi thì số đếm lệch tới khi sửa tay.
  - Ngoài-3: chiều đỏ «bỏ vế dải» của lệnh đếm luôn ra 0 theo cách dựng câu, nên không chứng thêm được vai của vế dải.
  - Ngoài-4: ca kiểm số dòng còn lại của bảng dải chạy trên dữ liệu trống, nên không tự bắt được lỗi ghi sai số đó.
  - Ngoài-5: ca kiểm lệnh đếm mang đủ điều kiện hiển thị chỉ so danh sách viết tay; cổng thêm điều kiện lọc mới thì ca không báo.
  - Ngoài-6: như Ngoài-3 — phép thử «bỏ vế dải thì có dải bằng 0» luôn đạt bất kể dữ liệu.
