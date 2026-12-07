---
schema_version: 2
feature_slug: gop-nguoi-dang-va-nguoi-mang-so-s06
verdict: PASS
failed_evals: []
reason: "9/9 eval đạt (E1–E7, E9 trên M5; E8 trên Mac mini dưới khoá s4), 8/8 suite xanh; sửa vòng 1 (test-nua.json) đúng"
verified_by: M5.PB23 (phiên chấm trên máy M5, bộ chạy tuần tự hạng 2) + E8 do U2 chạy trên Mac mini, PB23 đọc log thô
enforcement_mode: strict
bypass_used: false
verified_commit: b03db3ea159f4cb8b8849fd46417b41fa974138e
human_signoff: Mạnh 2026-12-05
---

# Evidence — gop-nguoi-dang-va-nguoi-mang-so-s06, vòng 2 (S4-r2)

Chấm tại `b6644ad0158ca316ff1bfcc6f94207ef5892df70` trên M5, 2026-12-05 10:48Z–12:19Z, bộ chạy tuần tự hạng 2
(tải 1 phút < 9, tải 5 phút < 12, đĩa máy ảo ≥ 30 GB, một suite app_ui mỗi lúc, nhiều nhất hai `test:that` trên máy).

**PASS.** Vòng 1 REJECT vì suite `pipeline_a` đỏ CN-1. Vòng 2 nhánh thêm `scripts/gop-nguoi-s06.test.mjs` vào
`pipeline/test-nua.json` (`0261412de`); CN-1 nay xanh. Mã NG0 ngoài tệp này không đổi từ vòng 1 (`54e7c7639..b6644ad01`
chỉ đổi `test-nua.json`, `probes/do-may-thu.sh`, log E8, sổ quyết định và bản đồ), nên phần soát mã vòng 1 giữ nguyên.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS (Mac mini, s4) |
| E9 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: m5-ng0-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh
  verified_at: 2026-12-05T10:49:04Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-1
    DB riêng của lượt qua db-thu.sh --chay; tests 2 · pass 2 · fail 0, 13 giây

- eval: E2
  run_id: m5-ng0-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh
  verified_at: 2026-12-05T10:49:15Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-2
    DB riêng của lượt qua db-thu.sh --chay; tests 7 · pass 7 · fail 0, 11 giây

- eval: E3
  run_id: m5-ng0-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh
  verified_at: 2026-12-05T10:49:25Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-3
    DB riêng của lượt qua db-thu.sh --chay; tests 3 · pass 3 · fail 0, 10 giây

- eval: E4
  run_id: m5-ng0-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh
  verified_at: 2026-12-05T10:49:33Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-4
    DB riêng của lượt qua db-thu.sh --chay; tests 2 · pass 2 · fail 0, 8 giây

- eval: E5
  run_id: m5-ng0-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh
  verified_at: 2026-12-05T10:49:42Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-5
    DB riêng của lượt qua db-thu.sh --chay; tests 2 · pass 2 · fail 0, 9 giây

- eval: E6
  run_id: m5-ng0-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh
  verified_at: 2026-12-05T10:49:51Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-6
    DB riêng của lượt qua db-thu.sh --chay; tests 2 · pass 2 · fail 0, 9 giây

- eval: E7
  run_id: m5-ng0-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh
  verified_at: 2026-12-05T10:50:02Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-7
    DB riêng của lượt qua db-thu.sh --chay; tests 3 · pass 3 · fail 0, 11 giây

- eval: E8
  run_id: macmini-ng0-E8-20261205T104139Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/do-may-thu.sh
  verified_at: 2026-12-05T10:43:40Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/do-may-thu.sh — U2 chạy trên Mac mini dưới khoá s4, sha
    0b36c5fdc (khác b6644ad01 chỉ ở hai tệp log bằng chứng), DB thử chép từ DB máy thu, ANALYZE, trần 45 phút mỗi câu, ROLLBACK.
    Log thô: evidence/E8-may-thu-20261205T104139Z.txt — thoát 0 sau 121 s:
      cặp một–một S06 đủ điều kiện (đếm độc lập) 13784 = số gộp S06 lượt bật 13784
      môi giới S06 mang SĐT trước → sau 0 → 5463 = đếm độc lập 5463
      người 0 tin S06 13786 → 2; số dùng chung S06: 2 số · 12 cặp · 0 người bị gộp
      gop_cho S03 582 → 582, S05 14 → 14 (không đổi); dungNguoi lượt bật 3,8 s
    Chiều đỏ: evidence/E8-doi-chung-khong-s06-20261205T104139Z.txt (--khong-s06) thoát 1 sau 145 s, bốn dòng KHÔNG ĐẠT
    đúng thông điệp (số gộp 0 ≠ 13784; môi giới mang SĐT 0 ≠ 5463).

- eval: E9
  run_id: m5-ng0-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh
  verified_at: 2026-12-05T10:50:12Z
  output: |
    bash _acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/doc.sh AC-9
    DB riêng của lượt qua db-thu.sh --chay; tests 2 · pass 2 · fail 0, 10 giây

## Suites

Mỗi suite bọc bằng `node scripts/suite-neu-doi.mjs <khoá> -- '<lệnh>'`. Log thô giữ trên M5 (không commit vì log suite có
thể mang số dạng SĐT của fixture).

| Suite | Thoát | Đạt · đỏ · bỏ qua | Giây |
|---|---|---|---|
| agent | 0 | 431 · 0 · 1 | 303 |
| app | 0 | tsc + lint 0 lỗi (5 cảnh báo) | 26 |
| pipeline_a | 0 | 474 · 0 · 21 | 307 |
| pipeline_b | 0 | 983 · 0 · 2 | 245 |
| ui_lint_rules | 0 | bỏ qua (không đổi vùng) | 1 |
| portal_static | 0 | bỏ qua (không đổi vùng) | 0 |
| pipeline_that | 0 | 37 · 0 · 0 | 3806 |
| app_ui | 0 | 1417 · 0 · 14 | 665 |

Suite app_ui chạy với DB lượt `localhost:5433/oneinvest_suite_ng0_mt`, chép từ `localhost:5433/oneinvest_may_thu` (bản chép
máy thu trên M5 ngày 04/12, 31 loại kiểm chất lượng trong 7 ngày) bằng pg_dump, áp 152/155/159, VACUUM ANALYZE. Lý do (GS
05/12 09:00Z): từ 08:56Z bản mẫu chép từ `oneinvest` của M5 làm ca ON12-AC-5 đỏ ở mọi nhánh. Không ghi vào DB gốc; DB lượt
đã xoá sau lượt.

## Soát mã

Delta vòng 2 so với vòng 1: `pipeline/test-nua.json` (+1 dòng, đúng sửa mục cao vòng 1) và `probes/do-may-thu.sh` (ANALYZE
bản chép + `statement_timeout=45min` qua PGOPTIONS, theo phán GS 05/12; không đổi câu đếm). Không có mục mới đủ để REJECT.
Bốn mục thấp vòng 1 còn nguyên, thêm một mục thấp về log E8 — xem `review-findings.md`.

## Known limits

- E8 không chạy trên M5: do U2 chạy trên Mac mini (khoá s4) ở `0b36c5fdc`; PB23 chấm trên log thô đã commit.
- Suite app_ui chạy trên DB lượt chép từ bản chép máy thu (xem Suites), không trên bản mẫu mặc định của M5.

## Ngoài hợp đồng

- (không có)

### Re-pin lần 1 — 2026-12-05, do CI: test NG0 bỏ qua khi thiếu DATABASE_URL (suite và eval trên bản chép bỏ đi của localhost:5433/oneinvest_may_thu; E8 chép từ oneinvest_may_thu)
run_id: repin-20261205T153815Z-12110
sha: b03db3ea159f4cb8b8849fd46417b41fa974138e · suites: 8 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng
