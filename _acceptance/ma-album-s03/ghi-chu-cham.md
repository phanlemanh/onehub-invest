# Ghi chú cho lượt chấm GT0

## Ca bị bỏ qua ở vòng 2 (M5, 2cf43a59f) — đính chính 03/12

- M5.chấm-2 đính chính (GS chuyển): 33 ca bỏ qua, trong đó 13 ca có lý do khác — 8 ca chạy riêng bằng lệnh khác, 5 ca thiếu DB thử.
- U2 đếm lại danh sách trong m5-gt0-v2-workflow.md: 32 ca, gồm 20 ca thiếu dữ liệu thật của máy thu, 7 ca «chạy riêng qua executor»,
  5 ca cần DATABASE_URL trỏ DB thử.
- Hai cách đếm lệch một ca (33 so với 32; 8 so với 7). Chưa rõ ca thứ 33 là ca nào, không đoán.
- Ca bị bỏ qua không phải ca đạt. Báo cáo và thẻ phải ghi số ca bỏ qua theo từng lý do.

## Script A và B trên Mac mini, 03/12

- Script A chạy một lần lúc 12:54:49Z tới 12:55:13Z, ở 38fd98f98, băm e2d052bd…: ĐỎ ở E1 (mã 1, 17 giây, bước build). E10 chưa chạy.
  Dừng ngay, nhả khoá, không chạy lại. Vùng được chụp ở ~/dev/openclaw không đổi trước và sau.
- Script B chưa chạy; lịch đêm 04/12 đã huỷ.
- Lời Mạnh «Cho cả A và B» (08:16Z) đã dùng hết cho lượt A này và không phủ bản script mới. Chạy lại A hay chạy B cần lời mới.
- Trước khi chạy A, U2 không kiểm có job thu S03 hay cloud-sync đang chạy không; tin GS dặn việc này tới sau khi A đã chạy.
- Lỗi: thư mục tạm ở /tmp là lối tắt tới /private/tmp, bộ build so đường gói với đường thật của tệp. Kho giả tái hiện đúng thông báo lỗi
  («Inventory companion leaves its plugin package») với bản cũ và xanh với bản mới. Bản mới CHƯA chạy trên OpenClaw thật.
- Nhật ký E1 của lượt đỏ chỉ giữ ba dòng cuối nên không chứng được vitest đã chạy bao nhiêu ca. Bản mới in số ca và đỏ khi không đọc được.
- Câu trước đây «npx không tải gói» không được chứng minh: nhật ký lượt đỏ có thông báo bản mới của npm. Bản mới không gọi npm hay npx; trên
  kho giả, npm, npx, pnpm, curl không bị gọi lần nào, và mọi lối npm trỏ vào cổng chết.

## AC-9, E9 và kết quả A sau lời Mạnh «GT0 theo khuyên» (GS chuyển 04/12)

- Báo cáo bằng chứng phải ghi ở Known limits: «chưa chứng gateway thử qua hết startup phases».
- Các lượt E9 trước bản này không dùng làm bằng chứng cho AC-9.
- Kết quả script A ở ba6ccc95a (E1, E10) giữ được: lệnh đo, .patch, hai tài liệu E10 đọc và chữ E1, E10 trong evals không đổi.

## Kết quả Mac mini cho lượt chấm sau (U2, 04/12 19:3xZ) — năm eval E1, E2, E3, E9, E10 đều xanh

M5 không có ~/.openclaw, ~/dev/openclaw nên năm eval này chỉ chạy được trên Mac mini, bằng script không tác tử, dưới khoá s4.
Phiên chấm M5 không chạy lại chúng; ghép bằng các dòng dưới (bản chép nguyên văn ket-qua.jsonl, thư mục .acceptance-runs không vào git).

| Eval | Lượt | sha lúc chạy | Mã | Giây | Ghi chú |
|---|---|---|---:|---:|---|
| E1 | script A, r2-mac-mini-20261203T194744Z | ba6ccc95a8f6bb37d98ae5d559c4eab8c2a3ad55 | 0 | 15 | trần 300 |
| E10 | script A, r2-mac-mini-20261203T194744Z | ba6ccc95a8f6bb37d98ae5d559c4eab8c2a3ad55 | 0 | 12 | trần 60 |
| E2 | script B v6, r2-mac-mini-20261204T192440Z | 6ae7c8b02e961d180195bdfbceaa83552933cab3 | 0 | 0 | trần 15 |
| E3 | script B v6, r2-mac-mini-20261204T192440Z | 6ae7c8b02e961d180195bdfbceaa83552933cab3 | 0 | 8 | trần 30 |
| E9 | script B v6, r2-mac-mini-20261204T192440Z | 6ae7c8b02e961d180195bdfbceaa83552933cab3 | 0 | 15 | trần 240; không bật gateway |

- E1, E10 ở ba6ccc95a dùng được cho 6ae7c8b02: hai lệnh (chay-extension.sh, kiem-patch.sh) chỉ nạp dung-tu-patch.sh; từ ba6ccc95a tới
  6ae7c8b02 cả ba tệp này và tệp .patch không đổi (git diff --name-only ba6ccc95a 6ae7c8b02 chỉ có tệp hồ sơ, chup-vung-that*,
  dien-tap-lui.sh, dung-tu-patch.test.mjs); chữ E1, E10 trong evals.yaml không đổi.
- Lượt E9 ngày 03/12 (r2-mac-mini-20261203T202508Z, mã 1) là bản trước «GT0 theo khuyên», không dùng làm bằng chứng.
- Vùng thật, script B v6: chụp ~/.openclaw trước và sau, năm mục không đổi (pid gateway 1291, openclaw.json, extensions, hooks, runtime);
  phần còn lại chỉ đổi giờ sửa, cùng 17006 mục (CHỈ BÁO). ~/dev/openclaw: ext, node_modules, cache không đổi. E9 in «máy thật không đổi
  (PID 1291 · log gateway +0 dòng thường lệ · log runtime: 0 dòng của lượt thử)».
- Điều kiện lượt B v6: khoá Zalo 7/7 (LL đo 19:09:50Z); zalo-import xong 19:09Z; ps trước lượt không có việc thu hay đồng bộ
  (cloud-sync chạy tới 19:24Z, chờ khe); script tự kiểm «viec dang chay truoc luot: khong», sau lượt 0 dòng.
- Băm: ket-qua.jsonl lượt A 24c791be9d29cfa5…, lượt B v6 c8a16d028611ce15…;
  nhật ký đầu ra lượt B v6 ở thư mục ghi chú chung, u2-gt0-b-v6-chay-20261204T192440Z.txt, sha256 f8d4b9f7f37bb38baed3a04964591e6e4f120f401661f164fb3e5c425d63a46e.

Bản chép ket-qua.jsonl:
```
{"dev":"truoc","ext":"124 1796172989","node_modules":"127933 1796172798","cache_chi_bao":"27 1796233793","giay_max":3}
{"eval":"E1","bat_dau":"2026-12-03T19:47:47Z","giay":15,"tran_giay":300,"exit":0,"log":"/Users/manhphan/dev/onehub-invest/.claude/worktrees/ma-album-s03/.acceptance-runs/ma-album-s03/r2-mac-mini-20261203T194744Z/E1.log"}
{"eval":"E10","bat_dau":"2026-12-03T19:48:02Z","giay":12,"tran_giay":60,"exit":0,"log":"/Users/manhphan/dev/onehub-invest/.claude/worktrees/ma-album-s03/.acceptance-runs/ma-album-s03/r2-mac-mini-20261203T194744Z/E10.log"}
{"dev":"sau","ext":"124 1796172989","node_modules":"127933 1796172798","cache_chi_bao":"27 1796233793","giay_max":1}
{"dev":"truoc","ext":"124 1796172989","node_modules":"127933 1796172798","cache_chi_bao":"27 1796233793","giay_max":4}
{"eval":"E2","bat_dau":"2026-12-04T19:24:55Z","giay":0,"tran_giay":15,"exit":0,"log":"/Users/manhphan/dev/onehub-invest/.claude/worktrees/ma-album-s03/.acceptance-runs/ma-album-s03/r2-mac-mini-20261204T192440Z/E2.log"}
{"eval":"E3","bat_dau":"2026-12-04T19:24:55Z","giay":8,"tran_giay":30,"exit":0,"log":"/Users/manhphan/dev/onehub-invest/.claude/worktrees/ma-album-s03/.acceptance-runs/ma-album-s03/r2-mac-mini-20261204T192440Z/E3.log"}
{"eval":"E9","bat_dau":"2026-12-04T19:25:03Z","giay":15,"tran_giay":240,"exit":0,"log":"/Users/manhphan/dev/onehub-invest/.claude/worktrees/ma-album-s03/.acceptance-runs/ma-album-s03/r2-mac-mini-20261204T192440Z/E9.log"}
{"vung_that":"khong-doi"}
{"dev":"sau","ext":"124 1796172989","node_modules":"127933 1796172798","cache_chi_bao":"27 1796233793","giay_max":2}
```
