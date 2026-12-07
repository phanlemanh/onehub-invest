---
schema_version: 2
feature_slug: s06-thu-so-goc-co-dinh
verdict: PASS
failed_evals: []
verified_by: M5.CG7 (phiên chấm trên máy M5, làn tay theo phán của GS; E3, E5 chạy trên Mac mini bởi LL)
enforcement_mode: strict
bypass_used: false
verified_commit: c5d52e357605bb014e62d3b80d74f0acf5a041d2
human_signoff: Mạnh 2026-12-05
---

# Evidence — s06-thu-so-goc-co-dinh, vòng 2 (S4-r2)

Vòng 2 chấm tại `c5d52e357605bb014e62d3b80d74f0acf5a041d2`, 2026-12-05 12:34Z – 12:51Z. Diff so đầu nhánh chấm vòng 1
(`e3210d93`) chỉ một dòng `pipeline/test-nua.json` (thêm `scripts/gom-state-thu-so-s06.test.mjs` vào nửa b). Theo phán GS:
chạy lại pipeline_a + pipeline_b + E2; carry E1, E3, E4, E5, E6 và pipeline_that từ vòng 1 (d357c194, mã như nhau — không
tệp nào của chúng đổi). **Verdict PASS.**

## Vòng 1 (giữ để đối chiếu)

Chấm tại `d357c1942410c151e038c194b84949f476feb64f`, 2026-12-05 10:57Z – 12:32Z. Làn tay theo phán của GS 05/12 (cùng lỗ kit
như s03-liet-ke: E3 thoát 2 thiếu bàn đo ngoài máy thu bị bộ chấm coi là FAIL): không gọi acceptance-verify, không sinh
s4-args; mỗi lệnh chạy đúng chuỗi cmd của `config:executors.*` mà evals.yaml trỏ tới, dòng run-log do bộ chạy ghi lúc chạy.
E1, E2, E4, E6 và ba suite pipeline chạy trên M5; E3 (dữ liệu thật, chỉ đọc) và E5 (Chrome thật + :5433, dưới khoá s4) do LL
chạy trên Mac mini ở cùng sha, dòng run-log gốc chép nguyên văn.

Vòng 1: cả sáu eval đạt, suite `pipeline_a` đỏ CN-1 → REJECT; vòng 2 sửa và chấm lại (xem «Suite vòng 2»).

| Eval | AC | Executor | Máy | Verdict |
|---|---|---|---|---|
| E1 | AC-1 | test (s06gc_duong_ra) | M5 | PASS |
| E2 | AC-2 | test (s06gc_gom) | M5 | PASS |
| E3 | AC-3 | test (s06gc_raw) | chạy trên Mac mini bởi LL, vì state và bản thu thật chỉ có ở máy thu | PASS |
| E4 | AC-4 | test (s06gc_viec_db) | M5, cụm PostGIS dùng một lần | PASS |
| E5 | AC-5 | test (s06gc_e2e) | chạy trên Mac mini bởi LL dưới khoá s4 (Chrome thật, DB :5433) | PASS |
| E6 | AC-6 | test (s06gc_ap) | M5 | PASS |

## Evidence

- eval: E1
  run_id: s06-thu-so-goc-co-dinh-E1-20261205T105753-m5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s06gc_duong_ra
  verified_at: 2026-12-05T10:58:05Z
  output: |
    HEAD: exit 0 · pass 64 · fail 0
    ✔ có đủ 5 ca có tên
    cấy bỏ rút batch: thoát 1 (đúng kỳ vọng) · pass 63 · fail 1 · ✖ 1 ca
    cấy gốc theo checkout: thoát 1 (đúng kỳ vọng) · pass 58 · fail 6 · ✖ 6 ca (probe kiểm có ca tĩnh 0512-10)
    DUONG-RA OK

- eval: E2
  run_id: s06-thu-so-goc-co-dinh-E2-20261205T123408-m5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s06gc_gom
  verified_at: 2026-12-05T12:34:08Z
  output: |
    tệp test công cụ ghép: exit 0 · pass 10 · fail 0
    chạy thử: exit 0 · đích không có
    ghi: exit 0 · 4 mục · khoá 3 lấy co-so
    ghi lần hai: thoát 3 (đúng kỳ vọng) · đích không đổi
    sha256 hai nguồn trước = sau: có
    GOM OK

- eval: E3
  run_id: may-thu-E3-20261205T105033
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s06gc_raw
  verified_at: 2026-12-05T10:50:33Z
  output: |
    chạy trên Mac mini (máy thu) bởi LL ở d357c194, cùng chuỗi cmd; dòng run-log do lệnh bọc ghi lúc chạy, CG7 chép nguyên văn
    công cụ ghép chạy thử trên state thật: exit 0 — khoá chung 0 · chỉ cũ 15194 · chỉ mới 94 · sau ghép 15288 · có số 13884
    sha256 cũ và mới KHỚP trước/sau
    ZV state cũ 1 tệp · ZV bản thu 194 tệp · chính bản thu 8 tệp — cả ba mất 0 · đổi 0
    RAW OK

- eval: E4
  run_id: s06-thu-so-goc-co-dinh-E4-20261205T105815-m5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s06gc_viec_db
  verified_at: 2026-12-05T11:00:57Z
  output: |
    ℹ tests 8 · ℹ pass 8 · ℹ fail 0 (db-thu --chay-trong, cụm dùng một lần)

- eval: E5
  run_id: may-thu-E5-20261205T110947
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s06gc_e2e
  verified_at: 2026-12-05T11:10:34Z
  output: |
    chạy trên Mac mini bởi LL dưới khoá s4 ở d357c194; dòng run-log gốc chép nguyên văn
    3/3: trang có số thoát 0 (có [nấc], [đối chiếu] lệch 0) · 429 thoát 2 · SIGTERM thoát 130, số đã thu vẫn vào stg tạm

- eval: E6
  run_id: s06-thu-so-goc-co-dinh-E6-20261205T105806-m5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s06gc_ap
  verified_at: 2026-12-05T10:58:06Z
  output: |
    AP OK: đủ năm mục, đúng thứ tự bốn bước

## Suite

Chạy trên M5 qua `scripts/suite-neu-doi.mjs`, đúng lệnh của `feature_loop.suite_keys` cho pipeline.

- pipeline_a — lượt `s06-thu-so-goc-co-dinh-SUITE-pipeline_a-20261205T110103-m5`: ĐỎ. tests 504 · pass 482 · fail 1 · skipped 21.
  Ca đỏ: `CN-1 hợp hai nửa bằng đúng tập tệp npm test chạy, không sót, không trùng` (`pipeline/scripts/chia-nua.test.mjs:29`):
  «tệp npm test chạy mà chưa xếp vào nửa nào (thêm vào test-nua.json): scripts/gom-state-thu-so-s06.test.mjs». Tệp test ấy
  do nhánh thêm mới (diff 1d0c61b07..d357c194), `pipeline/test-nua.json` không đổi trên nhánh — đỏ của hàng, không phải của
  nền. Hệ quả: `test:a`/`test:b` (lượt chấm, CI chia nửa) không chạy 10 ca của công cụ ghép.
- pipeline_b — lượt `s06-thu-so-goc-co-dinh-SUITE-pipeline_b-20261205T111946-m5`: xanh, tests 996 · pass 994 · skipped 2.
- pipeline_that — lượt `s06-thu-so-goc-co-dinh-SUITE-pipeline_that-20261205T112309-m5`: xanh, tests 37 · pass 37 (DB lượt chép
  từ oneinvest_may_thu, xoá sau lượt; bỏ một ca chỉ máy thu theo vai máy phát triển).

Sửa (cho vòng sau): thêm `scripts/gom-state-thu-so-s06.test.mjs` vào một nửa của `pipeline/test-nua.json`.

## Suite vòng 2 (c5d52e357)

- pipeline_a — lượt `s06-thu-so-goc-co-dinh-SUITE-pipeline_a-20261205T123408-m5`: xanh, tests 504 · pass 483 · fail 0 · skipped 21
  (CN-1 qua).
- pipeline_b — lượt `s06-thu-so-goc-co-dinh-SUITE-pipeline_b-20261205T124758-m5`: xanh, tests 1006 · pass 1004 · skipped 2 (vòng 1:
  996 — thêm đúng 10 ca của công cụ ghép).
- pipeline_that: carry vòng 1 (37/37), không tệp nào của suite này đổi.
- E2 chạy lại ở vòng 2 (lượt `…-E2-20261205T123408-m5`, GOM OK); E1, E3, E4, E5, E6 carry vòng 1 — mã của chúng không đổi.

## Review

Một tác tử soát chỉ đọc, ngữ cảnh mới: không lỗi làm AC sai; bốn điểm thấp trong hợp đồng và ba mục ngoài hợp đồng mức vừa
(runbook ngược tờ áp, lệnh kiểm sau 1 không đọc đích, Chrome profile trống) — xem `review-findings.md`. GS phán 05/12: ba mục
ngoài hợp đồng chờ Mạnh ở Cổng 2, không sửa giữa vòng.

## Iterations

- r1 (2026-12-05, M5, làn tay theo phán của GS): sáu eval PASS (E3, E5 trên Mac mini); suite pipeline_a đỏ CN-1 do tệp test mới
  chưa xếp nửa; verdict REJECT.
- r2 (2026-12-05, M5, làn tay theo phán của GS): LL thêm một dòng test-nua.json; chạy lại pipeline_a, pipeline_b, E2 — xanh;
  carry phần còn lại; verdict PASS.
