---
schema_version: 1
feature: Lượt tuần S01 giữ hàng đợi chi tiết của bản danh sách mà chính lượt vừa ghi trong suốt vòng thu chi tiết (ghim tên bản qua biến môi trường của bộ thu) và vòng thu dừng ngay khi một đợt ra 0 item thay vì chạy đủ 20 đợt ghi bản rỗng
slug: s01-luat-tuan-ghim-danh-sach
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-21T12:41:49Z
approved_by:
approved_at:
---

# Acceptance Contract: s01-luat-tuan-ghim-danh-sach

## Context

Lượt tuần S01 (Chủ nhật 19:30 giờ VN, cộng ngủ ngẫu nhiên tới 30 phút) chạy bản danh sách 15 trang (khoảng 250 căn) rồi
tối đa 20 đợt thu chi tiết, mỗi đợt 25 căn trong một tiến trình riêng. Bộ thu chọn bản danh sách MỚI NHẤT theo tên, nên từ
đợt đầu bắt đầu sau 20:00:05 hàng đợi chỉ còn bản thử hằng ngày của plist smoke (1 trang, 18 căn) ghi vào cùng thư mục.
Lượt 20/12: còn 7 căn thay vì 110, rồi 19 đợt rỗng vì script tuần lặp đủ 20 đợt (điều kiện dừng của nó không bao giờ đúng).
Chín lượt từ 25/10 đều như vậy: 152 đợt rỗng trên 180. Hai sửa đổi nhỏ, theo lời giao: ghim tên bản danh sách của lượt tuần
cho cả vòng thu; dừng vòng thu khi một đợt ra 0 item. Trong hồ sơ này «đợt» là một lần gọi bộ thu chi tiết (25 căn); tên
ca test và dòng log trích dẫn giữ nguyên chữ của mã.

Source input: kênh điều phối, lời giao `claudedp-2112-12` (21/12/2026 19:05 giờ VN), lấy tiêu chí từ khuyến nghị của
phiên s02 ở `claudedp-2112-6`. Mã do phiên s02 (làn ZCode) viết; nhánh `zcode/s02-s01-ghim-danh-sach`.

## Criteria

- AC-1: Given lối hàng đợi của bộ thu chi tiết S01 (không có tệp ID), When biến môi trường `S01_DISCOVERY_SNAPSHOT`
  đặt bằng tên một bản danh sách có trong thư mục snapshot của thị trường, Then bộ thu lấy đúng bản được ghim làm hàng đợi dù
  có bản khác xếp sau theo tên; không đặt biến thì lấy bản mới nhất theo tên, như mã đang chạy; đặt tên không có trong thư
  mục thì dừng bằng lỗi nêu tên bản ấy, trước khi mở trình duyệt.
- AC-2: Given hình 20/12 dựng lại (bản tuần 246 căn, checkpoint đã thu 136 căn của bản tuần; bản thử 18 căn ghi sau bản
  tuần, trong đó 7 căn chưa thu), When chạy đợt chi tiết đầu, Then có ghim bản tuần thì hàng đợi còn 110 căn (không phải 7),
  đợt đầu 25 căn, còn 85 căn cho lần sau; không ghim thì còn 7 căn, như lượt thật ngày ấy.
- AC-3: Given bản thu thật của ngày 20/12 (bản tuần 246 căn, bản thử 18 căn là tập con của bản tuần) và checkpoint thật
  dựng lại trong bộ nhớ về đúng trước đợt chi tiết đầu của lượt ấy (bỏ 7 căn của đợt chi tiết lượt ấy đã ghi), When chạy
  đợt chi tiết đầu bằng mã mới với trình duyệt giả, Then không ghim ra 7 căn (bằng số lượt thật đã ghi trong log tuần); ghim
  bản tuần ra 117 căn, tất cả thuộc bản tuần (806 căn đã thu lúc đó, 246 − 129), trong đó có đúng 7 căn ấy; ghim tên không
  có thì dừng bằng lỗi, không mở trình duyệt. Checkpoint và snapshot thật không đổi.
- AC-4: Given cả tệp ID (`S01_LISTING_ID_FILE`) và biến ghim đều đặt, When bộ thu chạy, Then vẫn theo tệp ID — thứ tự ưu
  tiên như trước; lượt theo tệp ID không đổi.
- AC-5: Given vòng thu chi tiết của script tuần, When một đợt in ra 0 item hoặc không in dòng tổng kết (bộ thu bỏ qua
  đợt ấy), Then vòng thu dừng ngay sau đợt ấy: không chạy đợt kế, không ghi thêm bản rỗng; đợt đầu đã vậy thì chạy đúng một
  đợt; finalize vẫn chạy đúng một lần.
- AC-6: Given mọi đợt đều có item, When vòng thu chạy, Then chạy đủ 20 đợt và không hơn — số đợt, giờ ngủ giữa hai đợt và
  nhịp của lịch không đổi.
- AC-7: Given script tuần vừa chạy xong bước bản danh sách có in dòng tổng kết (hình dạng lấy từ chính mã nguồn bộ thu),
  When các đợt chi tiết chạy, Then script lấy đúng tên bản của dòng ấy và mọi đợt nhận biến ghim bằng đúng tên bản đó.
- AC-8: Given bước bản danh sách không in tên bản, When script chạy tiếp, Then bỏ qua vòng thu chi tiết, in một dòng báo,
  vẫn chạy finalize đúng một lần; Given bước bản danh sách lỗi, Then script dừng, không chạy đợt nào, không chạy finalize,
  như trước.
- AC-9: Given bản chép của mã bị phá tại một trong chín chỗ (bộ thu bỏ ghim · bộ thu rơi về bản mới nhất khi tên ghim không
  có · tệp ID mất ưu tiên · script bỏ lệnh dừng ở đợt 0 item · script không dừng ở đợt không có dòng tổng kết · script tăng
  số đợt lên 21 · script không xuất biến ghim · script vẫn chạy tiếp khi bước bản danh sách lỗi · script bỏ dòng báo khi
  không lấy được tên bản), When chạy tệp test, Then mỗi bản phá làm đỏ đúng ca của nó; bản không phá 14/14 xanh.
- AC-10: Given mã cũ (điểm chung với `origin/main`) và tệp test mới, When chạy tệp test, Then đúng 10 ca đỏ — mọi ca của
  AC-1, AC-2 (vế ghim), AC-1 (vế lỗi), AC-5, AC-7, AC-8 (vế không in tên) — và 4 ca xanh là các ca giữ hành vi cũ (không
  ghim còn 7; tệp ID; đủ 20 đợt; bước bản danh sách lỗi thì dừng).
- AC-11: Given nhánh so với điểm chung `origin/main`, When liệt kê tệp đổi, Then ngoài vật hồ sơ chỉ có tệp bộ thu chi tiết
  S01, script tuần, tệp test mới, dòng executor thêm vào `_acceptance/config.yaml`, một hàng nối hồ sơ thêm vào
  `docs/plan/lo-trinh.json` (hạng T2, 11 tiêu chí) và hai tệp máy sinh từ hồ sơ (`LO-TRINH.html`, `PRODUCT-MAP.md`). Không
  migration, không đổi DATA-CONTRACT, không plist/launchd, không script chạy theo lịch khác. `cd collector && npm run check
  && npm test` xanh, số ca từ 305 trở lên.

## Coverage

Ba trục của thay đổi, số trong ô đếm từ chín log tuần thật ở máy thu (25/10–20/12) và từ tệp test.

| Trục \ Giá trị | Số đo trên dữ liệu thật | Ca kiểm |
|---|---|---|
| Chọn bản danh sách: không ghim | 9/9 lượt: đợt bắt đầu sau 20:00:05 dùng bản thử (20/12: 19 đợt) | AC-1, AC-2, AC-3, AC-10 |
| Chọn bản: ghim đúng bản | 0 lượt (hành vi mới) | AC-1, AC-2, AC-3, AC-7 |
| Chọn bản: ghim tên không có | 0 lượt | AC-1, AC-3, AC-9 |
| Chọn bản: ghim cùng tệp ID | 0 lượt (lượt tệp ID là lối khác) | AC-4, AC-9 |
| Đợt chi tiết: có item | 28 đợt | AC-6 |
| Đợt chi tiết: 0 item | 152 đợt (lượt 20/12: 19) | AC-2, AC-5, AC-10 |
| Đợt chi tiết: không có dòng tổng kết | 0 đợt trong log tuần | AC-5, AC-9 |
| Bước bản danh sách: có in tên bản | 9/9 lượt | AC-7 |
| Bước bản danh sách: không in tên | 0 lượt | AC-8, AC-9 |
| Bước bản danh sách: lỗi | 0 lượt | AC-8, AC-9 |

Ô chưa gặp trên dữ liệu thật đều có ca với hình dựng theo mã; ô «không in tên bản» phụ thuộc hình dạng dòng tổng kết của bộ
thu, nên ca AC-7 lấy dòng ấy từ chính mã nguồn bộ thu chứ không viết tay.

Ai đọc đầu ra này phía sau: `pipeline/finalize-hanoi.sh` đọc snapshot chi tiết sau vòng thu; checkpoint
`collector/state/<thị trường>__<bộ thu>.json` ghi thêm các căn đã thu. Không bước nào phía sau đổi.

Bỏ morphological-scan — ba trục liệt kê tay ở trên, phép đo đột biến (AC-9) phủ từng ô (entry `d-20261221T124854Z-6`).

## Out of scope

- Chạy bù 110 căn nợ của bản tuần 20/12: lời giao loại rõ, thu dần theo lịch.
- Dời giờ smoke 20:00 hoặc bớt thời gian ngủ ngẫu nhiên của lượt tuần: thuộc plist, làn vận hành.
- Tăng số đợt, nhịp; plist, launchd; DATA-CONTRACT; migration; DB.
- Lượt theo tệp ID của S01 (đang bị chặn tới khi hàng giữ giá cũ xong): chỉ giữ nguyên hành vi (AC-4).
- Giá rỗng từ 13/12: vòng `claudedp-2112-8`, hàng riêng.
- Xoá các bản rỗng đã ghi ở chín lượt trước: raw bất biến.

## Notes

- Thay đổi hành vi có thể thấy khi vận hành: (1) vòng thu dừng ở đợt đầu tiên ra 0 item hoặc không có dòng tổng kết — kể cả
  đợt mà mọi căn đều lỗi; script in số dòng lỗi lúc dừng; (2) bước bản danh sách không in tên bản thì không đợt nào chạy và
  log có dòng «không lấy được tên bản danh sách từ đầu ra discovery — bỏ qua vòng lô chi tiết».
- Số trên màn sau triển khai, đo ở lượt tuần 27/12 trong `pipeline/logs/weekly-hanoi-20261227.log`: (a) số đợt 0 item từ
  19 xuống 0; (b) dòng `discovery=N … còn=M` của đợt chi tiết đầu: `còn` bằng số căn chưa thu của bản tuần 27/12 và lớn hơn
  18 (20/12: `còn` = 7 vì đợt đầu lấy nhầm bản thử 18 căn; với bản tuần 20/12 lẽ ra 110); (c) log có dòng «ghim bản danh sách
  cho vòng lô». Lệnh đo (chỉ đọc): `grep -E 'ghim bản danh sách|discovery=|done: [0-9]+ items' pipeline/logs/weekly-hanoi-20261227.log`.
- AC-3 chỉ chạy được ở máy thu (đọc bản thô và checkpoint thật, không rời máy); trình duyệt là bản giả nên phép đo chứng
  hàng đợi, không chứng nạp trang. Chép checkpoint vào bộ nhớ, không ghi lại.
- Việc triển khai cần build lại `collector/dist` ở checkout chính và cần lời Mạnh riêng: xem `trien-khai.md`.
- [GIẢ ĐỊNH] Dòng tổng kết của bộ thu giữ hình dạng `done: N items, N file(s) → <tên bản>`; ca AC-7 đỏ ở lần thử kế nếu
  bộ thu đổi dòng ấy.
- HT99 (hồ sơ `chin-phep-do-cu-do-san`, Mạnh duyệt 28/12, `d-20261228T121914Z-10`; E3 thêm 29/12, `d-20261229T072953Z-15`) sửa ba phép đo; lời tiêu chí và chữ ký giữ nguyên:
  - E11 (AC-11) so đúng commit gộp `ef37bcc6a` thay vì so nhánh đang đứng với main: xác nhận lại phạm vi lúc hàng này gộp, không canh hàng về sau. Phần soát script tuần vẫn đọc mã hôm nay.
  - E10 (AC-10) lấy mã cũ ở cha đầu của `ef37bcc6a`, cả cây đứng ở commit ấy; phần mã mới vẫn chạy trên cây hôm nay.
  - E3 (AC-3) chỉ cho bộ thu thấy các bản danh sách có tới bản thử 20/12, qua thư mục liên kết tạm: bản ghi sau ngày ấy không làm đổi kết quả. Số mong đợi (7, 117) giữ nguyên.
