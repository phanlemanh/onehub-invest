# E7 (AC-7) — chấm đọc ngữ cảnh sạch, vòng 3, sha 482fb85c031408eca7b4484751d9248aad1b2520

Tác tử `feature-loop:cham-doc`. Đầu vào: contract.md, evals.yaml, ho-so-ap.md, docs/ops/canh-bao-day.md, delta.diff (hai tệp
được chấm, từ 19c188b25 tới 482fb85c0), src/cai.mjs, src/cai-boc.mjs, src/cai.test.mjs. Giờ chấm: không ghi được (sau 16:20Z,
trước khi lượt máy vòng 3 bắt đầu).

Lượt đọc đầu trả UNCERTAIN chỉ vì ba tệp src người chấm nhận bị trích sai (rỗng, lỗi của bước trích); hai tệp được chấm không
đổi. Trích lại đúng ba tệp src, cùng tác tử đối chiếu bốn điểm còn bỏ ngỏ và phán lại.

## Từng vế AC-7

| # | Vế | Phán | Căn cứ |
|---|---|---|---|
| 1 | lệnh áp | ĐẠT | ho-so-ap.md:46-58 `cai.mjs xuat-workflow --dich …`, `cai.mjs cai` |
| 2 | số chạy thử | ĐẠT | ho-so-ap.md:28 `StartInterval=300 phut=34`, lượt khô `--thu` dòng 40 |
| 3 | trạng thái trước | ĐẠT | ho-so-ap.md:13-23 |
| 4 | cách lùi | ĐẠT | ho-so-ap.md:67-71 `cai.mjs go`, `go --xoa-token` |
| 5 | lệnh kiểm sau gồm bốn bước diễn tập | ĐẠT | ho-so-ap.md:78, 96, 115, 117 |
| 6 | tạm dừng job thật trong diễn tập | ĐẠT | ho-so-ap.md:97-100 `launchctl bootout …`, nạp lại 124-125 |
| 7 | runbook: người tạo token, kho duy nhất | ĐẠT | canh-bao-day.md:19, 22 |
| 8 | runbook: ba quyền | ĐẠT | canh-bao-day.md:23-24 |
| 9 | runbook: cất ở đâu | ĐẠT | canh-bao-day.md:26 |
| 10 | runbook: quyền tệp | ĐẠT | canh-bao-day.md:26, 35 |
| 11 | runbook: cách gỡ | ĐẠT | canh-bao-day.md:68-73 |
| 12 | runbook: thu hồi | ĐẠT | canh-bao-day.md:39 |
| 13 | không câu nào bảo agent đọc, in hay tạo token | ĐẠT | canh-bao-day.md:19; ho-so-ap.md:8 |

## Điểm soi riêng

- Số phút diễn tập (lỗi vòng 2): bản vòng 3 bỏ cấy dòng lùi giờ; vòng ngủ đúng `StartInterval` đọc từ plist đang nạp
  (ho-so-ap.md:89, 103-106). Bộ phát hiện đo «bây giờ − dòng DOWN đầu» (doc-nguon.mjs:122-138, dieu-kien.mjs:53, 70), nên số phút
  phụ thuộc nhịp thật: 300 s → khoảng 30–32′, 3600 s → 60′ vượt 35′. Bước 1 còn đo nhịp launchd trên log. Cùng khuôn AC-6
  (cai.test.mjs:857, 886). Số 34′ của giả lập có nguồn: cấy t0+1′ (cai.test.mjs:881), issue ở t0+35′.
- Lệnh khớp mã: `kiem` (cai.mjs:134-143 in «đã nạp»), `--home` (cai-boc.mjs:46, 62 chuyển nguyên đối số; canh-bao-day.mjs:148, cờ lạ
  ném lỗi ở 151), thoát 2 khi từ chối (cai.mjs:69-75, 96-98), `go` chịu job đã bootout (cai.mjs:118-119 bỏ qua lỗi bootout, xét bằng
  `launchctl print`). Không lệnh nào bịa.
- Token: đủ ý, không câu nào giao token cho agent; lệnh chỉ truyền đường tệp qua `CANH_BAO_TOKEN_TEP`.
- Giờ và số trong hồ sơ: có nguồn (AC-1, `bat_khi`, dieu-kien.mjs:6-7, 27-29) hoặc để dạng «Ghi …/báo số thật»; không giờ đo nào tự đặt.

Hai điểm nhỏ ngoài tiêu chí: hồ sơ nói «chạy trong 07–22h» mà không ghi giờ bắt đầu muộn nhất (diễn tập ~55′, vắt qua 22:00 thì
ngưỡng s03 lên 60′ — đỏ giả); lệnh con `kiem` chưa có ca test.

VERDICT: PASS
