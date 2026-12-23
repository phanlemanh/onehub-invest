---
schema_version: 1
feature: Hợp đồng thu có bản máy kiểm — khuôn manifest và bản ghi thô của từng nguồn đang thu, mọi schemaVersion còn hợp lệ, cùng một lệnh kiểm một snapshot
slug: hop-dong-thu-ban-may-kiem
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-22
---

# Acceptance Contract: hop-dong-thu-ban-may-kiem

## Context

Bộ thu và đường ống gặp nhau ở snapshot. Hôm nay khuôn của snapshot chỉ là văn bản `collector/docs/DATA-CONTRACT.md`; phép so
`schemaVersion` nằm rải ở 62 tệp. ADR-0020 đòi bản máy kiểm trước khi khối thu thành kho riêng.

Vòng này thêm một bảng khuôn (`collector/contract/hop-dong.mjs`) và một lệnh chỉ đọc
(`node collector/contract/kiem.mjs <thư mục snapshot>`). Lệnh chưa gắn vào lượt thu hay lượt nạp nào, nên gộp xong không lượt chạy nào
đổi. Hàng nền: không con số nào trên màn đổi; số đổi là «nguồn đang thu có khuôn máy kiểm», từ 0 lên 8.

Phiên zk (làn ZCode) viết mã qua tám lần nộp, bản cuối `dcbfb8540`. Khi dựng hồ sơ, LL đo lại trên kho thật và sửa bốn lỗ: thiếu hẳn
kênh số người bán S06; `meta` null được cho đạt; manifest vỡ làm lệnh ném lỗi máy; bản có thành phố hay phiên bản ngoài bảng bị test kho
lặng lẽ bỏ qua. Bước phản biện chỉ thêm: 35 bản tải bù ảnh S03 hợp lệ bị báo hỏng; trường null hay sai kiểu được cho đạt; S08, S10, S16
chưa khai trường nội dung nào; danh sách không thu miễn lây sang nguồn đang thu. Tất cả đã sửa; bảng kiểu nay đếm từ trọn kho.

Source input: hàng BT3 của `docs/plan/lo-trinh.json`; lời giao `claudedp-1712-4`, `claudedp-2012-4` trên kênh điều phối.

## Criteria

- AC-1: Given một thư mục snapshot, When chạy lệnh kiểm, Then in đúng một kết luận: ĐẠT (thoát 0), HỎNG kèm tên từng trường lệch (thoát
  1), hoặc BỎ QUA kèm lý do (thoát 0, không in ĐẠT); bản thu không đổi byte nào; `DATA-CONTRACT.md` trỏ tới lệnh này.
- AC-2: Given kho thật của máy thu, When kiểm bản mới nhất và bản mới nhất có bản ghi của tám nguồn đang thu (S01, S02, S03, S06, S08,
  S09, S10, S16) cùng trọn kho riêng của kênh số người bán S06, Then mọi bản ĐẠT; ít nhất bảy nguồn đạt trên bản có bản ghi thật, nguồn
  nào chưa có bản như vậy thì in rõ.
- AC-3: Given mọi bản thu của các nguồn ấy trong kho, When kiểm trọn kho, Then mọi bản ĐẠT, kể cả 35 bản tải bù ảnh S03 ngày 25/11; ngoại
  lệ duy nhất là mười hai bản BỎ QUA nằm trong khoảng đã khai kèm lý do; mọi trường nội dung có ở mọi bản ghi thật đều được bảng khai.
- AC-4: Given bản thu giả lành của từng nguồn × phiên bản × loại bản ghi, When cấy một lỗi khuôn chung (thiếu hay sai kiểu trường của
  manifest, tệp, bản ghi; `schemaVersion` lạ; băm, số byte, số bản ghi, tên bản lệch; bản ghi null; tệp không phải mảng), Then lệnh từ
  chối và gọi đúng tên trường; bản lành, bản 0 bản ghi và bản có `error` vẫn ĐẠT.
- AC-5: Given cùng các bản giả ấy, When với lần lượt từng trường riêng mà bảng đòi ở `meta`, `payload`, bỏ nó, đặt null, đặt sai kiểu,
  hoặc bỏ hay làm sai trường của `seller`, Then lệnh từ chối và gọi đúng tên trường; trường mà kho thật từng có null thì null vẫn ĐẠT.
- AC-6: Given một thư mục nguồn có bản mới trong 30 ngày, When nó không có khuôn trong bảng, Then test kho đỏ: gọi mã nguồn khi sổ có mã,
  nói «chưa có trong sổ nguồn» khi sổ chưa có; nguồn đã khai ngừng thu mà có bản mới hơn ngày cuối cũng đỏ, và lệnh kiểm bản ấy báo HỎNG.
- AC-7: Given bốn tệp của hợp đồng thu, When so với tên thư mục nguồn thật trong kho, Then không tệp nào chứa tên thật; mọi nguồn ghi
  bằng mã `S0x`.
- AC-8: Given máy không có kho bản thu và không nối được DB, When chạy `npm test` của `collector`, Then test bản giả chạy đủ, không bỏ
  ca nào; test kho nằm ở lệnh riêng `npm run kiem-kho` và ở máy ấy thì bỏ qua có lý do, không đỏ, không báo xanh.
- AC-9: Given phần mã của vòng, When liệt kê tệp đổi, Then đúng sáu tệp: bốn tệp ở `collector/contract/`, `DATA-CONTRACT.md` và
  `collector/package.json` (chỉ hai lệnh test); không lượt thu, bước nạp, cổng hay API nào gọi lệnh này; lệnh không có thao tác ghi.
- AC-10: Lệnh kiểm và lệnh kiểm kho chỉ in mã nguồn S0x, không in tên thật của nguồn, kể cả trong dòng lỗi.

## Coverage

- Trục: nguồn × thành phố × phiên bản. Số bản đếm từ mọi manifest trong kho máy thu sáng 22/12, không từ fixture.
- S01, hai bộ thu: v1 (58) · v2 (24) · v3 (3) · v4 (247) → AC-2, AC-3
- S01 bộ thu chi tiết: v17: chưa có bản thật, chờ ZC34 gộp → AC-4, AC-5 trên bản giả
- S02: v1 (12) · v2 (3) · v3 (3) · v4 (49) → AC-2, AC-3
- S03: v1 (3.025) · v3 (2.825) · v4 (24.278) · v6 (30.589) → AC-2, AC-3
- S03 tải bù ảnh 25/11, bản ghi không có `kind`: v6 (35 bản, 17.223 bản ghi) → AC-3, khuôn riêng theo `coverage.loai`
- S06 tin rao, năm thành phố: v1 (731) → AC-2, AC-3
- S06 kênh số người bán, kho riêng: v5 (29; thêm 103 bản ở hai kho cũ) → AC-2 kiểm trọn 29 bản
- S08: v4 (8) → AC-2, AC-3
- S09 danh bạ: v15 (6) · v16 (10) → AC-2, AC-3
- S10: v4 (486) · v8 (1) → AC-2, AC-3
- S16 thuộc tính: v14 (1, không có bản ghi) → AC-2 in «CHƯA CÓ»; khuôn bản ghi đếm từ 107.047 bản ghi cùng loại ở thư mục đời trước
- Nguồn đã ngừng hoặc chưa có lượt mới (S05, S07, S11, S17, bản cũ của S03, S09, S16): có bản cũ → BỎ QUA có tên, AC-1, AC-6
- Tên thư mục chưa có trong sổ nguồn: chín tên, chỉ có bản cũ hơn 30 ngày → ngoài phạm vi: đếm và in; có bản mới thì đỏ, AC-6
- Chỗ tên nguồn có thể ra màn hình: loại bản ghi, tên tệp trong manifest, tên thư mục bản thu, đường dẫn trong lỗi đọc tệp → AC-10, đo
  trên bản hỏng cấy từ bản thật của cả tám nguồn và trên lượt kiểm kho đỏ.
- Ai đọc đầu ra này phía sau: hôm nay chưa ai, lệnh chỉ chạy bằng tay. Ba hàng đứng trên nó: BT4 test hợp đồng hai phía, BT13b khối thu tự đứng, BT21 chuẩn đầu ra của nguồn.

## Out of scope

- Gắn lệnh kiểm vào lượt thu hay lượt nạp. Đó là BT4 và BT21; tới lúc ấy một bản thu sai khuôn vẫn vào kho như hôm nay.
- Chạy test này trên CI. CI của kho chưa có phần nào cho `collector`; BT4 đòi hai bộ test xanh trên CI.
- Kiểm nội dung trường có đúng nghĩa không (giá, diện tích, số điện thoại của ai). Lệnh chỉ kiểm hình dạng.
- Kiểm trường chỉ có ở một phần bản ghi (tin có trường này, tin không): bảng chỉ đòi trường có ở mọi bản ghi thật.
- Quét trọn kho trong lệnh hằng ngày `npm run kiem-kho`: lệnh ấy kiểm mẫu bảy bản mỗi cặp; quét trọn nằm ở phép đo của hồ sơ, khoảng hai
  phút rưỡi.
- Hồ sơ người bán S03 (`s03-ho-so`, phiên bản 7): bộ thu có mã nhưng kho chưa có bản nào.

## Notes

- Đo AC-2, AC-3, AC-6, AC-7 cần kho bản thu nên chỉ chạy ở Mac mini; AC-2, AC-3, AC-6 đọc sổ nguồn bằng một câu SELECT. M5 không có kho.
- Khuôn siết theo dữ liệu đã gặp: nguồn bỏ một trường xưa nay luôn có thì lệnh báo HỎNG. Đó là chủ ý; chưa lượt chạy nào gọi lệnh nên chưa
  chặn gì.
- Mọi bằng chứng in ra đều che tên thư mục nguồn, vì kho git công khai.
- Sửa 22/12 chiều, Mạnh đồng ý («Sửa thành 12»): AC-3 ghi bảy bản, số đúng là mười hai (S02 bốn, S03 tám, đều ngày 18–19/10). Số cũ đo
  bằng bảng tên chép tay thiếu một tên thư mục đời đầu của S03. Cùng lý do, hai số ở Coverage đọc lại là: S03 v1 3.030 bản; bốn tên thư
  mục chưa có trong sổ nguồn, không phải chín.
- Triển khai chỉ là gộp vào `main`: không DB, không dịch vụ, không lịch. Lùi: hoàn lại commit gộp.
- ZC34 (bộ thu S01 đọc giá đặt phòng) ghi phiên bản 17; bảng đã khai sẵn nên hàng nào gộp trước cũng được.
- Tối 22/12, Mạnh trả lời «Sửa»: sửa bốn lỗi của lượt chấm 2 và thêm AC-10 vào vòng này.
- Phải xử lý trước khi gắn lệnh vào lượt thu (Mạnh chọn ghi giới hạn 22/12); hôm nay chưa lượt chạy nào gọi lệnh nên chưa chặn gì:
  - S16: bộ thu ghi `source` của bản ghi khác tên thư mục, nên bản có dữ liệu đầu tiên sẽ bị báo HỎNG.
  - S01: bảng không cho `deferredState` null, trong khi bộ thu cố ý ghi null cho căn đã rời hoặc trang trống.
  - S09 quỹ căn: bảng đòi `meta.duong` và `meta.status` theo bản thật trong kho, còn bộ thu hiện có không ghi hai trường này.
  - S01 phiên bản 17: bảng đã khai mà `DATA-CONTRACT.md` chưa khai; người cấp số cho S17 có thể cấp trùng.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-22:
  - `DATA-CONTRACT.md` còn ghi `RawItem.meta` là tuỳ chọn ở khuôn cũ, trong khi đoạn mới và lệnh kiểm coi là bắt buộc.
  - Khuôn số máy người bán nhận 8 tới 10 chữ số, lỏng hơn văn bản hợp đồng (đúng 9).
  - S10: bảng thiếu phiên bản 11 mà văn bản hợp đồng đã khai; kho chưa có bản nào mang số ấy.
  - Sổ giới hạn còn ghi `manifest.error` chưa được kiểm, dù đã kiểm từ 22/12.
  - Phép đo AC-4 không tách được hai phép so thành phố, không cấy ca `manifest.source` lệch tên thư mục; ca (6d) xanh nhờ một lệch khác khi
    danh sách tệp có dòng null. Lệnh hiện vẫn từ chối đúng cả ba.
  - AC-10, mục trong hợp đồng: tên thật của S16 đời trước (8 bản) còn hiện trong dòng lỗi của lệnh kiểm kho khi tệp mô tả của bản ấy không đọc được;
    22/12 không tệp nào trong 72.312 tệp rơi vào ca này. Đề xuất sửa ở BT4.
  - Ngoài-1: S03: tin nhắn nhóm thiếu người gửi (bộ thu ghi null) làm cả bản thu hợp lệ bị báo HỎNG. Phải xử lý trước khi gắn lệnh vào lượt thu.
  - Ngoài-2: S09 quỹ căn: một dự án lấy không được dữ liệu thì cả lượt thu bị báo HỎNG. Phải xử lý trước khi gắn lệnh vào lượt thu.
  - Ngoài-3: S06 kênh số người bán: bản tải bù ghi mã tin dạng số nên bị báo HỎNG. Phải xử lý trước khi gắn lệnh vào lượt thu.
  - Ngoài-4: S09: bảng khuôn và `DATA-CONTRACT.md` nói khác nhau ở ba loại bản ghi `can-cao-tang`, `quy-can`, `can-thap-tang`. Phải thống nhất trước khi gắn lệnh vào lượt thu.
  - Ngoài-5: Ghi chú trong bảng khuôn S06 nói `region` không khai, trong khi bảng khai nó là bắt buộc; bảng đúng, ghi chú sai.
  - Ngoài-6: Tệp dữ liệu hỏng thì vẫn có một dòng «ĐẠT … 0 item» trước kết luận HỎNG; kết luận cuối và mã thoát đúng.
  - Ngoài-7: Không đọc được sổ nguồn thì bản mới của thư mục đời cũ bị bỏ qua với lý do sai «nguồn ngoài sổ nguồn».
  - Ngoài-8: S10 phiên bản 8 và S09 phiên bản 15: vài trường `meta` xưa nay luôn có mà bảng chưa đòi, nên thiếu vẫn ĐẠT.
  - Ngoài-9: Phép đo AC-3 bỏ trọn loại bản ghi danh sách của S01 phiên bản 4 khi so trường; kiểm trọn kho thì không sót.
  - Ngoài-10: Bản giả của S16, S01, S09 dựng từ chính bảng khuôn, nên không lộ chỗ bộ thu thật ghi khác bảng.
  - Ngoài-11: Phép đo AC-9 «đúng sáu tệp» so theo commit ghim, không thấy tệp đổi sau commit ấy.
  - Ngoài-12: Phép đo AC-9 «chưa nơi nào gọi lệnh» chỉ dò sáu thư mục và một kiểu gọi.
  - Ngoài-13: Phép đo AC-1 chỉ kiểm có dòng kết luận, không kiểm chỉ có đúng một dòng.
  - Ngoài-14: Phép đo AC-4 chưa thử sai kiểu ở ba trường manifest `snapshotId`, `source`, `coverage`.
  - Ngoài-15: Phép đo AC-4 không tách được từng phép so thành phố và tên nguồn của manifest.
  - Ngoài-16: Ca thử (6d) xanh nhờ một lệch khác, chưa chứng riêng danh sách tệp có dòng null.
