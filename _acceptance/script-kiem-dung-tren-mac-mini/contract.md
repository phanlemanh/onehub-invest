---
schema_version: 1
feature: Lệnh kiểm DB tự khởi động cho kết quả đúng trên Mac mini — xanh khi DB tự lên được, đỏ khi không
slug: script-kiem-dung-tren-mac-mini
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, docs]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-21-script-kiem-dung-tren-mac-mini-design.md
---

# Acceptance Contract: script-kiem-dung-tren-mac-mini

## Context

`scripts/check-db-autostart.sh live` trả lời câu «máy khởi động lại thì DB có tự lên không». Trên Mac mini nó luôn đỏ vì tìm nhãn colima của
máy cũ. Nhưng chỉ sửa nhãn thì nó xanh sai: lần máy khởi động lại 17/12, tác vụ colima thoát lỗi và DB không tự lên. Hàng này sửa cả hai.

Vế «độ tươi» của hàng đã đạt từ 02/12 (commit `048644679`), nên cắt khỏi hợp đồng.

«Có PID» nghĩa là `launchctl list <nhãn>` in khoá `PID`: tác vụ colima đang sống do launchd khởi động.

Vai nền: miễn «con số trên màn đổi». Source input: hàng HT7 của `docs/plan/lo-trinh.json`.

## Criteria

### AC-1 — Nhận đúng nhãn colima
Given container DB lành và một LaunchAgent colima `RunAtLoad` true, đang nạp, có PID,
When chạy `live`,
Then lệnh thoát 0 và nêu đúng nhãn đang dùng, ở cả ba ca: chỉ có `sh.brew.colima`; chỉ có `homebrew.mxcl.colima`; có tệp của cả hai mà một
nhãn đang nạp.

### AC-2 — Chuỗi tự khởi động thiếu mắt xích thì đỏ
Given từng ca: không có tệp plist của nhãn nào · nhãn không nạp · `RunAtLoad` false · container policy `no` · container không chạy,
When chạy `live`,
Then lệnh thoát 1 và đúng một dòng FAIL nêu mắt xích thiếu; ca không có plist nêu cả hai nhãn đã tìm.

### AC-3 — Lần tự khởi động gần nhất hỏng thì đỏ
Given plist đúng, nhãn đang nạp, DB đang chạy, nhưng tác vụ không có PID,
When chạy `live`,
Then lệnh thoát 1, dòng FAIL nói tác vụ colima không chạy và nêu lần cuối thoát thế nào: mã 1, mã 0, hay tín hiệu 15. Tác vụ có PID mà lần trước từng
lỗi thì xanh.

### AC-4 — Đúng với trạng thái thật của Mac mini
Given Mac mini lúc chấm,
When chạy `live` và đọc trạng thái tác vụ bằng một lệnh khác (`launchctl print`),
Then hai bên khớp: tác vụ đang chạy thì `live` xanh, không chạy thì đỏ với cùng mã thoát. Lệnh không đổi thứ gì: thời điểm khởi động của
container và số lần chạy của tác vụ giữ nguyên.

### AC-5 — Tự kiểm chạy được trên máy mới, phần còn lại không gãy
Given Mac mini,
When chạy `live-selftest`, `static`, `diff`, `mutation`,
Then cả bốn thoát 0; `live-selftest` bắt được bản hỏng của `RunAtLoad`, của policy và của tác vụ không có PID.

### AC-6 — Tài liệu vận hành nói đúng
Given mục «DB local tự khởi động» của `docs/ops/runtime-map.md`,
When người vận hành thấy `live` đỏ,
Then mục ấy cho biết hai nhãn, nghĩa của dòng đỏ «tác vụ colima không chạy», chuyện 17/12, và rằng khởi động lại colima cần lời của Mạnh vì DB gián
đoạn. (judgment)

## Coverage

Quét tay theo bảng phủ ca của thiết kế mục 3:

- Trục A — nhãn có tệp plist: mới · cũ · cả hai · không có [thước CE: hai nhãn Homebrew thấy trên máy cũ và máy mới, cộng rỗng] → AC-1, AC-2
- Trục B — tác vụ: có PID · không PID thoát 0 · thoát lỗi · chết vì tín hiệu · không nạp [thước CE: các khoá `PID`, `LastExitStatus` của `launchctl list`, cộng lệnh thoát khác 0] → AC-1, AC-2, AC-3
- Trục C — container: policy đúng · sai · không chạy [thước CE: hai trường `live` đang đọc] → AC-1, AC-2
- Trục D — chế độ của script: `live` · `live-selftest` · `static` · `diff` · `mutation` · `restart` · `cleanup` [thước CE: khối `case` của script] → AC-1 tới AC-5; `restart`, `cleanup` ngoài phạm vi vì không sửa và cần dựng Docker riêng

## Đường đo

- Thước: `live` xanh khi DB tự lên được, đỏ khi không · số từ: mã thoát của `bash scripts/check-db-autostart.sh live` trên Mac mini · bảo đảm bởi: AC-3, AC-4

## Out of scope

- Sửa chính lỗi colima không tự lên sau lần khởi động lại 17/12, đổi plist, hay khởi động lại colima: đụng dịch vụ nền của máy, cần lời riêng của Mạnh.
- `check-freshness`: vế này đã đạt, không sửa.
- Tự báo khi `live` đỏ: hôm nay không tác vụ nào gọi lệnh này.
- Máy M5: lệnh chạy được ở đó, nhưng hàng chỉ hứa cho máy thu.

## Notes

- Gộp xong `live` trên Mac mini vẫn đỏ, và đó là kết quả đúng: tác vụ colima đang không có PID, lần cuối thoát 1. Nó xanh khi colima được khởi
  động lại qua launchd.
- Hồ sơ đã ký `db-tu-khoi-dong` (E5) và `db-vao-volume` (E14) đòi `live` thoát 0. Trên Mac mini hai phép đo ấy đã đỏ từ khi chuyển máy, trước
  hàng này. Ghim lại hai hồ sơ ấy phải đợi colima chạy lại qua launchd.
- Đường nền hạ tầng chưa chạy, theo lời giám sát.
- Cần thêm một tệp vào vùng: `docs/ops/runtime-map.md`.
- Không có bước áp: không migration, không ghi dữ liệu, không đổi launchd. Sau gộp, kéo main ở checkout chính là lệnh mới có hiệu lực.
