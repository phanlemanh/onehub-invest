# Review findings: ma-album-s03 (round 3)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Runbook chưa nói còn phải sửa tay openclaw.plugin.json và chạy registry --refresh không**
  Người dùng thấy gì: Người cài bản vá theo runbook có thể kẹt ở bước cài: khuôn 22/10 (runtime-map.md:48-56) đòi sửa tay openclaw.plugin.json rồi chạy `openclaw plugins registry --refresh`, còn runbook bước 5 (runbook-openclaw-hook.md:84-86) bảo chép đè tệp này từ checkout mà không nói hai việc kia còn cần không.
  Căn cứ: E11 vòng 3. Không lệch hợp đồng vì `openclaw config validate` ở bước 5 chặn và runbook bắt khôi phục, không khởi động lại; sửa là một dòng tài liệu.
  file: `docs/ops/runbook-openclaw-hook.md`
  severity: medium
  Đề xuất: sửa một dòng runbook trước lời giao triển khai (theo khuyến nghị Mạnh đã nghe 05/12)

- **Tài liệu chỉ ghi điều kiện log bộ canh ≤10′ cho tiền kiểm, không cho phán lùi**
  Người dùng thấy gì: Người canh có thể bất ngờ khi phai-lui.mjs ra dung-goi-Manh vì log bộ canh cũ hơn 10 phút, vì tài liệu không nói lệnh phán lùi cũng đòi điều này (d-…-48).
  Căn cứ: E11 vòng 3; AC-8 không đòi tài liệu ghi điều này, kết quả do lệnh tự quyết.
  file: `docs/ops/runtime-map.md`
  severity: low
  Đề xuất: known-limits

- **Mốc MAS3_TR_MOC của lượt một hay lượt hai dễ nhầm**
  Người dùng thấy gì: runbook:77 bảo chép giá trị lượt một, runbook:99 lấy MAS3_TR_MOC của lượt hai; người làm phải tự hiểu lượt hai in mốc mới.
  Căn cứ: E11 vòng 3; không mâu thuẫn, chỉ khó đọc.
  file: `docs/ops/runbook-openclaw-hook.md`
  severity: low
  Đề xuất: known-limits

- **Lùi rồi bật lại mà phán lùi vẫn ra lui-bat-lai: bước kế không ghi**
  Người dùng thấy gì: người canh phải đoán nên lùi lần hai hay gọi Mạnh.
  Căn cứ: E11 vòng 3; ngoài phạm vi AC-8.
  file: `docs/ops/runtime-map.md`
  severity: low
  Đề xuất: known-limits
