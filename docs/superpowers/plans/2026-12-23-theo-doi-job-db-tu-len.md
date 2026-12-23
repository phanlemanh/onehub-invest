# HT82 theo dõi job DB tự lên — kế hoạch thi công

Thiết kế: `docs/superpowers/specs/2026-12-22-theo-doi-job-db-tu-len-design.md`. Năm việc chạm cùng nhóm tệp nên làm tuần tự (`independent: false` cho cả năm).

| # | Việc | Tệp | Lệnh kiểm | Phục vụ |
|---|---|---|---|---|
| 1 | Test phiên mới và không báo nhầm viết trước (đỏ), rồi nhận phiên launchd bằng số lượt của bộ đẩy | `scripts/canh-bao-bang-job.test.mjs`, `scripts/lib/canh-bao/xet-job.mjs` | `node --test --test-name-pattern '^HT82-AC-[23] ' scripts/canh-bao-bang-job.test.mjs` | E2, E3 |
| 2 | Hai dòng bảng; bảng viết tay và sáu con số của VH5 | `scripts/lib/canh-bao/job.mjs`, `scripts/canh-bao-job.test.mjs` | test VH5 trọn, `^HT82-AC-1 ` | E1, E5 |
| 3 | Test quét nhãn trong plist và bộ cài, danh sách miễn | `scripts/canh-bao-bang-job.test.mjs` | `^HT82-AC-4 ` | E4 |
| 4 | Runbook hai dòng, đoạn đóng issue, dòng nhãn lạ | `docs/ops/canh-bao-day.md` | ca runbook của VH5 | E6 |
| 5 | Hai phép đo của hồ sơ, mỗi phép có chiều đỏ | `_acceptance/theo-doi-job-db-tu-len/rang/` | chạy hai tệp | E5, E7 |

Trước bước chấm: bốn bộ quét toàn kho kèm `CI=true` (LUAT của đợt), soát tên nguồn trên diff.
