---
schema_version: 2
feature_slug: anh-tin-cong-khai
verdict: PASS
failed_evals: []
reason: "Mọi eval máy và tám suite xanh ở e766bea1 trên M5; E8 xanh trên Mac mini dưới s4 ở aee5d1b4, mang sang vì paths không đổi. Hai eval judgment E8b, E9 có đề xuất PASS của giám khảo, chờ người chốt (T3). Soát mã vòng 3: trong hợp đồng 1 P2 + 3 P3, ngoài hợp đồng 7 mục chờ người quyết — xem review-findings.md"
verified_by: phiên chấm M5 (M5.AC1), làn tay tuần tự cham-tuan-tu.mjs trên M5 theo lời GS 08/12 (cổng tải 1′ < 9, < 3 làn); E8 phiên U2 trên Mac mini dưới s4; giám khảo cham-doc ngữ cảnh mới cho E8b, E9; soát mã bằng tác tử ngữ cảnh mới ở aee5d1b4
enforcement_mode: strict
bypass_used: false
verified_commit: 07ae6255451333dbdf3211ab8f6fddc798003878
human_signoff: Mạnh 2026-12-08
---

# Evidence Report: anh-tin-cong-khai

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | script | PASS (Mac mini, aee5d1b4, mang sang) |
| E8b | AC-8 | judgment | PASS (Mạnh chốt Đạt 2026-12-08) |
| E9 | AC-9 | judgment | PASS (Mạnh chốt Đạt 2026-12-08) |
| E9b | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: m5-anh-tin-cong-khai-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_db
  verified_at: 2026-12-08T02:37:56Z
  output: |
    ℹ tests 19
    ℹ pass 19
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 10364.218125
  lenh: bash db/db-thu.sh oneinvest_suite_act --chay node --test --test-concurrency=1 pipeline/scripts/anh-cong-khai.itest.mjs

- eval: E2
  run_id: m5-anh-tin-cong-khai-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_db
  verified_at: 2026-12-08T02:37:56Z
  output: |
    ℹ tests 19
    ℹ pass 19
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 10364.218125

- eval: E3
  run_id: m5-anh-tin-cong-khai-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_thuan
  verified_at: 2026-12-08T02:37:17Z
  output: |
    pipeline/lib/anh-cong-khai.test.mjs: ℹ tests 12 · pass 12 · fail 0 · skipped 0
    agent/tests/cong-anh.test.ts: ℹ tests 5 · pass 5 · fail 0 · skipped 0

- eval: E4
  run_id: m5-anh-tin-cong-khai-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_thuan
  verified_at: 2026-12-08T02:37:17Z
  output: |
    pipeline/lib/anh-cong-khai.test.mjs: ℹ tests 12 · pass 12 · fail 0 · skipped 0
    agent/tests/cong-anh.test.ts: ℹ tests 5 · pass 5 · fail 0 · skipped 0

- eval: E5
  run_id: m5-anh-tin-cong-khai-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_db
  verified_at: 2026-12-08T02:37:56Z
  output: |
    ℹ tests 19
    ℹ pass 19
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 10364.218125
    ✔ ACT-AC-5 năm ảnh, đích lỗi lần ba, xét lại, lượt ba không đổi, khoá công khai không suy được
    ✔ ACT-AC-5 tin hai ảnh, ảnh đầu đẩy lỗi: lượt một dừng tin, không xét ảnh hai; lượt hai đẩy lại đúng ảnh đầu
    ✔ ACT-AC-5 tin hai ảnh, ảnh đầu lỗi model: lượt một không công khai ảnh hai; lượt hai xét lại ảnh đầu
    ✔ ACT-AC-5 lượt sau trên tin nhiều ảnh: kết luận cũ vẫn tính vào ba lượt, ảnh sau kết luận cũ được đẩy lại
    ✔ ACT-AC-5 hai tin chung ảnh, tin đầu đẩy lỗi: lượt hai trỏ tệp đã có, không đẩy tệp thứ hai
    ✔ ACT-AC-5 chiều đỏ: khoá công khai gán từ media.media_key, băm media_url, noi_dung_sha256 thì lệnh dựng ném, nêu tên cột
    ✔ ACT-AC-5 lệnh dựng đích supabase thiếu biến: thoát khác 0, stderr nêu tên biến, không in giá trị
    ✔ ACT-AC-5 đích supabase thiếu biến môi trường: nêu tên biến, không in giá trị
  ghi_chu: mục REJECT của vòng 2 (thiếu chiều đỏ media.media_key) đã có ca riêng. Soát mã vòng 3 còn một P2 trong hợp đồng: bộ soát khoá bỏ lọt khoá suy theo byte (subarray(0,16) của băm). Khoá thật là ngẫu nhiên nên hôm nay không lộ gì. Chi tiết ở review-findings.md.

- eval: E6
  run_id: m5-anh-tin-cong-khai-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_sync
  verified_at: 2026-12-08T00:31:22Z
  output: |
    ℹ tests 57
    ℹ pass 57
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 84.245

- eval: E7
  run_id: m5-anh-tin-cong-khai-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.act_db
  verified_at: 2026-12-08T02:37:56Z
  output: |
    ℹ tests 19
    ℹ pass 19
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 10364.218125

- eval: E8
  run_id: macmini-anh-tin-cong-khai-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.act_mau
  verified_at: 2026-12-05T10:55:56Z
  chay_o: Mac mini, dưới khoá s4, sha aee5d1b484f44c7d5e177141765610fb24126c95, cây sạch; DB lượt oneinvest_suite_act_mau đã xoá sau lượt
  carry: sang e766bea1 — git diff aee5d1b4..e766bea1 không chạm tệp nào trong paths của E8
  output: |
    mẫu 200 tin S03 · hạt 20261202 · đếm lệnh dựng {"tin":200,"cong_khai":42,"het_ba_luot":0,"tin_nghi":0,"khong_tep":0,"anh_khong_tep":0,"ngoai_goc":0,"day_loi":0,"goi_model":200,"dung_lai":0,"giay_to":0,"lo_nguon":0,"qua_nho":0,"loi_doc":0,"loi_model":158}
    tỉ lệ công khai 21.0% · theo nhóm {"cong_khai":42,"loi_model":158}
    model gắn: giay_to 0 · lo_nguon 0
    ACT-AC-8 trang soát 200 mục, số mỗi nhóm khớp số in
    ACT-AC-8 công khai: trang 42 · câu đếm media_public 42 · lệnh dựng 42 — khớp
    S03 | rent_lt | 117 | 117 | 117 | 26 | 22.2% | {"cong_khai":26,"loi_model":91}
    S03 | sale | 83 | 83 | 83 | 16 | 19.3% | {"cong_khai":16,"loi_model":67}
    media_public: 42 dòng, object_key đúng khuôn 42, chuỗi mang host nguồn 0
    cỡ trung bình ảnh thu nhỏ: 15.1 KB
    DB chung không đổi
  ghi_chu: 158/200 tin rơi vào loi_model (model trả sai khuôn, 0 lỗi gọi). Kết quả vẫn đúng hợp đồng (đóng khi lỗi, không ảnh sai nào lên công khai), nhưng tỉ lệ công khai chỉ 21%. Nguyên nhân khả dĩ nhất là bộ kiểm đòi quote khác rỗng ở ảnh sạch; mục này nằm ngoài hợp đồng (review-findings.md).

- eval: E8b
  run_id: cham-doc-anh-tin-cong-khai-E8b-r3
  verdict: PASS (đề xuất của giám khảo, chờ người chốt ở Cổng 2)
  judged_by: feature-loop:cham-doc, ngữ cảnh mới, chỉ đọc evidence/soat-mau.md ở aee5d1b4
  verified_at: 2026-12-06T10:17:55Z
  carry: sang e766bea1 — tệp đầu vào evidence/soat-mau.md không đổi từ aee5d1b4
  rationale: |
    Tệp soát mẫu nêu đủ ba số trên mẫu 200 tin: ảnh công khai có giấy tờ 0, lộ dấu nguồn 0 (trên 42 ảnh công khai), ảnh bị loại oan «nhiều — không đếm».
    Hai số đầu bằng 0. Tệp không chứa ảnh, tên người, SĐT hay tên nguồn thật.
    Giám khảo tính số thứ ba là «đã nêu» vì eval không đặt ngưỡng. Hiểu chặt (phải là một số) thì riêng mục này chưa đạt — người ký quyết ở human_override.
  human_override: Mạnh 2026-12-08 — Đạt

- eval: E9
  run_id: m5-anh-tin-cong-khai-E9-r3
  judged_by: feature-loop:cham-doc mở mới, chỉ đọc hai tệp đầu vào ở e766bea1 (chấm lại vì mappings.yaml đổi khi gộp main)
  verdict: PASS (đề xuất của giám khảo, chờ người chốt ở Cổng 2)
  verified_at: 2026-12-08T02:41:44Z
  rationale: |
    Trục media_check_result gắn cột media_anh_kiem.ket_qua (pipeline/mappings.yaml:850–851), đủ sáu mã kèm nhãn tiếng Việt: cong_khai «Công khai», giay_to «Giấy tờ», lo_nguon «Lộ dấu nguồn», loi_doc «Lỗi đọc tệp», loi_model «Lỗi model», qua_nho «Ảnh quá nhỏ» (:853–858).
    Rationale của trục ghi media_public là bảng lên cloud, khuôn PB4, không cột nào mang URL hay tên nguồn (pipeline/mappings.yaml:848) — lời khai nằm trong chữ rationale, không phải mục khai bảng riêng.
    Design doc :90–91 viết Hỏi-1..4 đều chờ lời riêng của Mạnh trước lượt thật lên cloud; :97, :101, :103, :109 tách từng câu.
  human_override: Mạnh 2026-12-08 — Đạt

- eval: E9b
  run_id: m5-anh-tin-cong-khai-E9b-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vocab_check
  verified_at: 2026-12-08T00:31:22Z
  output: |
    vocab --check: 5/5 đích khớp sổ

### Đột biến (đối chứng)

- cmd: node _acceptance/anh-tin-cong-khai/probes/dot-bien.mjs --nhom thuan
  run_id: m5-anh-tin-cong-khai-DOT-BIEN-thuan-r3
  exit_code: 0
  verified_at: 2026-12-08T02:37:28Z
  output: 42 đột biến, mọi đột biến đỏ đúng thông điệp

- cmd: bash db/db-thu.sh oneinvest_suite_act --chay node _acceptance/anh-tin-cong-khai/probes/dot-bien.mjs --nhom db
  run_id: m5-anh-tin-cong-khai-DOT-BIEN-db-r3
  exit_code: 0
  verified_at: 2026-12-08T02:40:06Z
  output: 61 đột biến, mọi đột biến đỏ đúng thông điệp

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: m5-anh-tin-cong-khai-SUITE-agent-r3
  exit_code: 0
  verified_at: 2026-12-08T01:16:01Z
  so_ca: 437 ca, qua 436, đỏ 0, huỷ 0, bỏ qua 1 · 5.2′
  chon: chạy agent — đổi agent/scripts/cong-anh-run.ts (+23 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-anh-tin-cong-khai-SUITE-app-r3
  exit_code: 0
  verified_at: 2026-12-08T01:10:46Z
  so_ca: không in số ca node:test · 0.2′
  chon: chạy app — đổi CONTEXT.md (+23 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: m5-anh-tin-cong-khai-SUITE-app_ui-r3
  exit_code: 0
  verified_at: 2026-12-08T01:09:10Z
  so_ca: 1504 ca, qua 1483, đỏ 0, huỷ 0, bỏ qua 21 · 10.8′
  chon: chạy app_ui — đổi CONTEXT.md (+23 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: m5-anh-tin-cong-khai-SUITE-pipeline_a-r3
  exit_code: 0
  verified_at: 2026-12-08T01:30:40Z
  so_ca: 524 ca, qua 503, đỏ 0, huỷ 0, bỏ qua 21 · 13.6′
  chon: chạy pipeline_a — đổi CONTEXT.md (+26 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: m5-anh-tin-cong-khai-SUITE-pipeline_b-r3
  exit_code: 0
  verified_at: 2026-12-08T01:33:07Z
  so_ca: 1059 ca, qua 1057, đỏ 0, huỷ 0, bỏ qua 2 · 2.5′
  chon: chạy pipeline_b — đổi CONTEXT.md (+26 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: m5-anh-tin-cong-khai-SUITE-pipeline_that-r3
  exit_code: 0
  verified_at: 2026-12-08T02:37:16Z
  so_ca: 37 ca, qua 37, đỏ 0, huỷ 0, bỏ qua 0 · 58.1′
  chon: chạy pipeline_that — đổi db/migrations/157_media_public.sql (+10 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: m5-anh-tin-cong-khai-SUITE-ui_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-08T01:10:47Z
  so_ca: 165 ca, qua 165, đỏ 0, huỷ 0, bỏ qua 0 · 0.0′
  chon: chạy ui_lint_rules — đổi CONTEXT.md (+3 tệp trong vùng)

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: m5-anh-tin-cong-khai-SUITE-portal_static-r3
  exit_code: 0
  verified_at: 2026-12-08T01:10:48Z
  so_ca: không in số ca node:test · 0.0′
  chon: chạy portal_static — đổi app/src/lib/vocab.generated.ts (+2 tệp trong vùng)

## Known limits

Chọn ở Cổng Bằng chứng 2026-12-08 (Ngoài-5, 6, 7 — chi tiết ở contract.md § Notes): lượt dựng một giao dịch; đích thư mục máy trên DB chung; loi_model xét lại không trần.

## Ngoài hợp đồng

Bảy mục, chi tiết và đề xuất ở review-findings.md (vòng 3, soát ở aee5d1b4; mã tính năng không đổi tới e766bea1):
4 «mở hợp đồng mới» — che tên nguồn của sync-cloud có thể sửa khoá ngẫu nhiên của media_public; ảnh đã công khai không xét lại khi ảnh rời tin; cổng ảnh gửi qua Gateway không kèm cờ không giữ dữ liệu; câu hỏi và bộ đọc khuôn lệch nhau (giải thích 158/200 loi_model của E8).
3 «ghi Known limits» — cả lượt dựng một giao dịch; đích thu-muc mặc định trên DB chung; loi_model xét lại không trần, không giữ lời trả sai khuôn.

## Analyst

none — eval nào cũng là ca mới của hồ sơ (tiền tố ACT-AC-n), baseline không đo.

## Variance

Không có. Mọi bước chạy một lần, xanh ngay, đúng cổng tải; không lỗi chép DB mẫu, không ca chập chờn CG16-AC-1.

## Iterations

Round 1 (sha 1b85c499326092feaeca30da1f6f1d4266028bf9, M5, 02/12 16:01–17:19Z): REJECT — pipeline_a, pipeline_b và act_db đỏ; nhật ký ở worktree chấm cham-ac1 trên M5, chưa ghi vào hồ sơ.
Round 2 (sha 9fb54a4969151667f6d8570ffbb04432646dbc23, M5, 04/12 16:07Z–2026-12-04T18:20:08Z): REJECT — E5 thiếu chiều đỏ trong expected; E8 chưa chạy (Mac mini, s4), E8b chặn (chưa có soat-mau.md); E9 đề xuất PASS; soát mã 2 P1 (AC-5: đẩy lỗi nhảy sang ảnh kế nên ảnh lỗi không bao giờ đẩy lại; ma trận khoá công khai không phân biệt ca sai) + 5 P2 trong hợp đồng — cần vòng sửa.
Round 3 (sha e766bea1a7fdf256c98b114e4b1681db6fb07ffa, M5, 08/12 00:31Z–02:40:06Z; E8 Mac mini 05/12 10:46:27Z–10:55:56Z ở aee5d1b4): PENDING-JUDGMENT — vá hai P1 và năm P2 của vòng 2 và nâng Ngoài-1..3 (migration 163, REVOKE + quyền sync_swap, CHILD_OF_LIVE); gộp main #663 để db-thu chép đúng DB máy thu (gỡ ON12-AC-5 đỏ ở app_ui). Mọi eval máy xanh, đột biến 42/42 + 61/61 đỏ đúng; E8b, E9 đề xuất PASS chờ người chốt.

### Re-pin lần 1 — 2026-12-08, do lấy main (d3c0c70c) + sửa tích hợp S4V-AC-5; ghim trên M5 vì bản mẫu chép trước 146; cài sharp cho pipeline — lời GS 08/12
run_id: repin-20261208T162417Z-27054
sha: 4421c4419b12d4df395b288b6e666be731f0403a · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E8b (E8b không khai paths), E9 (E9 không khai paths)
Ghi chú lượt ghim (GS 08/12): bản mẫu M5 chép trước 146; ca ghi-tam E8 đỏ trên DB máy thu là lỗi có sẵn trên main. Trong lượt này E8 xanh trên M5 sau 94.2s (nhật ký làn, dòng `[lane] anh-tin-cong-khai E8`). Hai lượt trước không ghim: `repin-20261208T132450Z-78242` (Mac mini, bị ngắt khi dời sang M5) và `repin-20261208T133743Z-91877` (M5, đỏ vì `pipeline/node_modules` thiếu `sharp`); thêm một lượt ở `3368c338` bị ngắt mềm sau 34.3 phút để ghim ở đầu nhánh sau khi lấy main.

### Re-pin lần 2 — 2026-12-08, do lấy main (4c8d0fc9: GT9, AH2, ZC28, #732, DA3) — lời GS 09/12
run_id: repin-20261208T213912Z-89981
sha: 2c7ae966564c8d1e2377932d9a6cf16a0b2732ee · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E8b (E8b không khai paths), E9 (E9 không khai paths)

### Re-pin lần 3 — 2026-12-16, do AC5 khuôn trả lời cổng ảnh đổi một ca của AC1 (ô ma trận quote rỗng) và AC4 (vế Haiku AC4-AC-2)
run_id: repin-20261216T130129Z-19992
sha: 42cf60d1fbc1fba10ec765cadadcc2fb6313131c · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E8b (E8b không khai paths), E9 (E9 không khai paths)

### Re-pin lần 4 — 2026-12-17, do AC5 khuôn trả lời cổng ảnh vòng 2 đổi cong-anh.ts (khối JSON hỏng cạnh object đọc được thì đóng)
run_id: repin-20261216T231601Z-39243
sha: df18ec9ecbac3bcd1286c5686ff6a78360902797 · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E8b (E8b không khai paths), E9 (E9 không khai paths)

### Re-pin lần 5 — 2026-12-17, do main 7d1ff09da (BT1) làm cũ
run_id: repin-20261217T174741Z-90959
sha: 541943c1981eba37f859c4811c5fe762f4757ec6 · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E8b (E8b không khai paths), E9 (E9 không khai paths)

### Re-pin lần 6 — 2026-12-17, do AC6 đổi cong-anh.ts trong paths ba hồ sơ cổng ảnh
run_id: repin-20261217T194803Z-49737
sha: 07ae6255451333dbdf3211ab8f6fddc798003878 · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E8b (E8b không khai paths), E9 (E9 không khai paths)
