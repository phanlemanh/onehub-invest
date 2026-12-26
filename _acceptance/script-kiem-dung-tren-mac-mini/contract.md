---
schema_version: 1
feature: Lệnh kiểm DB tự khởi động cho kết quả đúng trên Mac mini — đỏ khi launchd không giữ colima, thay vì đỏ vì tìm sai nhãn
slug: script-kiem-dung-tren-mac-mini
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, docs]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-21
design_doc: docs/superpowers/specs/2026-12-21-script-kiem-dung-tren-mac-mini-design.md
---

# Acceptance Contract: script-kiem-dung-tren-mac-mini

## Context

`scripts/check-db-autostart.sh live` kiểm chuỗi «máy khởi động lại, người đăng nhập, launchd chạy colima, DB tự lên». Trên Mac mini nó luôn đỏ vì
tìm nhãn colima cũ. Nhưng chỉ sửa nhãn thì nó xanh sai: lần máy khởi động lại 17/12, tác vụ colima thoát lỗi, DB chỉ lên khi máy ảo được bật ngoài launchd.

**Lệnh chỉ hứa điều nó đo được.** «launchd giữ colima» nghĩa là `launchctl list <nhãn>` in khoá `PID` và tiến trình ấy đã sống ít nhất 60 giây.
Xanh nghĩa là lúc chạy lệnh, launchd đang giữ colima và cấu hình còn đủ; **không** bảo đảm lần khởi động sau. Không lệnh chỉ đọc nào bảo đảm
được: sáng 17/12, trước khi máy sập, mọi dấu đều lành.

Vế «độ tươi» của hàng đã đạt từ 02/12 (commit `048644679`), nên cắt khỏi hợp đồng.

Vai nền: miễn «con số trên màn đổi». Source input: hàng HT7 của `docs/plan/lo-trinh.json`.

## Criteria

### AC-1 — Nhận đúng nhãn colima
Given container DB lành và launchd đang giữ colima, `RunAtLoad` true,
When chạy `live`,
Then lệnh thoát 0 và nêu đúng nhãn đang dùng, ở cả bốn ca: chỉ có `sh.brew.colima`; chỉ có `homebrew.mxcl.colima`; có tệp của cả hai mà một nhãn
đang nạp; cả hai cùng nạp mà một nhãn có PID.

### AC-2 — Chuỗi tự khởi động thiếu mắt xích thì đỏ
Given từng ca: không có tệp plist của nhãn nào · nhãn không nạp · `RunAtLoad` false · container policy `no` · container không chạy,
When chạy `live`,
Then lệnh thoát 1 và đúng một dòng FAIL nêu mắt xích thiếu; ca không có plist nêu cả hai nhãn đã tìm.

### AC-3 — launchd không giữ colima thì đỏ
Given plist đúng, nhãn đang nạp, DB đang chạy, nhưng tác vụ không có PID, hoặc có PID mới sống dưới 60 giây,
When chạy `live`,
Then lệnh thoát 1 và đúng một dòng FAIL. Không PID: nói launchd không giữ colima và lần cuối ra sao (thoát 1; tín hiệu 15; thoát 0 hoặc chưa chạy
lần nào). PID mới: nói số giây và bảo chờ một phút rồi chạy lại. Tác vụ có PID sống lâu mà lần trước từng lỗi thì xanh.

### AC-4 — Đúng với trạng thái thật của Mac mini
Given Mac mini lúc chấm,
When chạy `live` và đọc trạng thái tác vụ bằng một lệnh khác (`launchctl print`),
Then hai bên khớp, và lệnh không đổi thứ gì: thời điểm khởi động của container và số lần chạy của tác vụ giữ nguyên. Hôm nay tác vụ đang dừng nên
lượt chấm chỉ chứng được chiều đỏ trên máy thật; chiều xanh chứng bằng mẫu có `PID` chép từ một tác vụ khác đang chạy thật.

### AC-5 — Tự kiểm chạy được trên máy mới, phần còn lại không gãy
Given Mac mini,
When chạy `live-selftest`, `static`, `diff`, `mutation`,
Then cả bốn thoát 0; `live-selftest` bắt được bản hỏng của `RunAtLoad`, của policy, của tác vụ không có PID và của PID mới sinh.

### AC-6 — Tài liệu vận hành nói đúng
Given mục «DB local tự khởi động» của `docs/ops/runtime-map.md`,
When người vận hành thấy `live` đỏ,
Then mục ấy cho biết: hai nhãn; xanh và đỏ nghĩa là gì, không nghĩa là gì; chuyện 17/12 gồm cả đoạn chờ đăng nhập; và thứ tự đưa lệnh về xanh
(dừng máy ảo trước, rồi cho launchd khởi động tác vụ), kèm lời dặn việc ấy cần lời của Mạnh vì DB gián đoạn. (judgment)

## Coverage

Quét tay theo bảng phủ ca của thiết kế mục 3:

- Trục A — nhãn có tệp plist: mới · cũ · cả hai (một nhãn nạp, hai nhãn nạp) · không có [thước CE: hai nhãn Homebrew thấy trên máy cũ và máy mới, cộng rỗng] → AC-1, AC-2
- Trục B — tác vụ: PID sống lâu · PID mới sinh · không PID mã 0 · thoát lỗi · chết vì tín hiệu · không nạp [thước CE: khoá `PID`, `LastExitStatus` của `launchctl list`, hai phía của ngưỡng 60 giây, cộng lệnh thoát khác 0] → AC-1, AC-2, AC-3
- Trục C — container: policy đúng · sai · không chạy [thước CE: hai trường `live` đang đọc] → AC-1, AC-2
- Trục D — chế độ của script: `live` · `live-selftest` · `static` · `diff` · `mutation` · `restart` · `cleanup` [thước CE: khối `case` của script] → AC-1 tới AC-5; `restart`, `cleanup` ngoài phạm vi vì không sửa và cần dựng Docker riêng

## Đường đo

- Thước: `live` đỏ khi launchd không giữ colima, xanh khi giữ · số từ: mã thoát của `bash scripts/check-db-autostart.sh live` trên Mac mini · bảo đảm bởi: AC-3, AC-4

## Out of scope

- Bảo đảm lần khởi động sau DB sẽ tự lên: không lệnh chỉ đọc nào làm được. Lệnh cũng không kiểm việc chờ người đăng nhập, và không thấy nhãn bị tắt bằng `launchctl disable`.
- Sửa lỗi colima không tự lên ngày 17/12, đổi plist, hay khởi động lại colima: thuộc hàng HT73, cần lời riêng của Mạnh.
- `check-freshness`: vế này đã đạt, không sửa.
- Tự báo khi `live` đỏ: hôm nay không tác vụ nào gọi lệnh này.
- Máy M5: lệnh chạy được ở đó, nhưng hàng chỉ hứa cho máy thu.

## Notes

- Gộp trước khi HT73 áp thì `live` trên Mac mini vẫn đỏ, và đó là kết quả đúng: launchd không giữ colima, lần cuối thoát 1.
- **Chiều xanh trên máy thật còn nợ:** chạy lại E4 ngay sau khi HT73 áp trên Mac mini, vì bước áp ấy để launchd khởi động colima.
- Hồ sơ đã ký bị chạm, vì `paths` của chúng có script này. Chỉ sửa lời đã ký khi Hỏi-1 được duyệt:
  - `db-tu-khoi-dong`: AC-5, E5, E7, E9 ghi đích danh nhãn `homebrew.mxcl.colima`. E5, E9 hiện đã đỏ trên Mac mini, trước hàng này. Hỏi-1 xin đổi thành
    «nhãn colima đang dùng» rồi ghim lại sau khi HT73 áp.
  - `db-vao-volume`: E14 đòi `live` thoát 0, chỉ xanh sau khi colima chạy lại qua launchd.
  - `db-chi-nghe-noi-bo-va-chinh-postgres`: ba phép đo gọi `static`, `diff`, `mutation`, không đổi. Tệp `ap-may-thu.md` của nó gọi `live` đỏ là «đỏ giả đã
    biết»; sau hàng này câu ấy hết đúng, và `docs/ops/runtime-map.md` sẽ nói rõ.
- Đường nền hạ tầng chưa chạy, theo lời giám sát.
- Không có bước áp: không migration, không ghi dữ liệu, không đổi launchd. Sau gộp, kéo main ở checkout chính là lệnh mới có hiệu lực.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-26:
  - Ngoài-1: bản script cũ dùng để so sánh ở E1 đổi về sau thì hồ sơ không tự nhắc chấm lại.
  - Ngoài-2: cùng tệp ấy, do một bước soát khác báo; hệ quả như Ngoài-1.
  - Ngoài-3: nếu sau này sửa làm con số lỗi của lần chạy trước bị báo sai (1 thành 16), các phép tự kiểm vẫn xanh.
- Ngoài-1 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Người vận hành không thấy gì khác khi chạy lệnh kiểm. Chỉ là nếu sau này bản dùng để so sánh bị đổi, hồ sơ nghiệm thu có thể không tự nhắc phải chấm lại. — `_acceptance/script-kiem-dung-tren-mac-mini/evals.yaml`
- Ngoài-2 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Lệnh kiểm vẫn cho kết quả như cũ. Rủi ro duy nhất là một thay đổi ở bản so sánh cũ không làm hồ sơ nghiệm thu bị đánh dấu cần chấm lại. — `_acceptance/script-kiem-dung-tren-mac-mini/evals.yaml`
- Ngoài-3 (máy định tuyến 2026-12-26, đề xuất S4 known-limits): Hiện lệnh báo đúng lần chạy trước lỗi ra sao. Nhưng nếu sau này ai sửa làm con số lỗi bị báo sai, các phép tự kiểm vẫn báo đạt và người vận hành có thể bị dẫn sai khi tìm nguyên nhân. — `scripts/check-db-autostart.test.mjs`
