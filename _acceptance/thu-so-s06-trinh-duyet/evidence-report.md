---
schema_version: 2
feature_slug: thu-so-s06-trinh-duyet
verdict: PASS
failed_evals: []
reason:
verified_by: feature-loop:cham-lenh
enforcement_mode: strict
bypass_used: false
verified_commit: 1c477038926f6e30b235f911a100e61bf860381e
human_signoff: Mạnh 2026-12-02
---

# Evidence Report: thu-so-s06-trinh-duyet

Vòng verify 1. Cây `895ca45a2` (worktree `hs-thu-so-s06`), mã trên đỉnh `3f8551790`. Phiên chấm không viết mã này.
Không lệnh nào chạm DB: không đặt `DATABASE_URL`, không chạy `pipeline/thu-so-s06.mjs` thật, không mở trình duyệt.

Cả 6 eval đều đạt `expected`. Bộ test `pipeline/scripts/thu-so-s06.test.mjs` cho 11/11 pass, 0 fail. Probe đường cũ
in 7 dòng ĐẠT. Probe soát tên cho 0 trúng trên phần nhánh thêm. Cả hai phản chứng của AC-5 đều làm test đỏ đúng ca.
«Ngoài hợp đồng» có một mục nhỏ về tài liệu.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |

## Evidence

E1, E2, E5 và E6 có cùng `cmd`, nên lệnh chạy một lần và bốn eval dùng chung output đó. Mỗi eval vẫn có dòng run-log
riêng. Output thô nằm ở `.acceptance-runs/thu-so-s06-trinh-duyet/r1-20261202T001907Z/`.

- eval: E1
  run_id: r1-20261202T001907Z
  exit_code: 0
  verifier: pipeline/scripts/thu-so-s06.test.mjs
  verified_at: 2026-12-02T00:19:09Z
  output: |
    ✔ 0112-7 chonBinary: mặc định đúng đường cũ; cft/beta theo env; thiếu đường hoặc giá trị sai thì ném
    ✔ 0112-7 MỞ LẠI chonBinary: biến đặt nhưng rỗng hoặc toàn khoảng trắng = vắng → Chrome thường; khoảng trắng hai bên vẫn nhận ứng viên
    ℹ tests 11
    ℹ pass 11
    ℹ fail 0
  note: Phiên chấm đã đọc `chonBinary`. Đầu vào vắng, rỗng hoặc toàn khoảng trắng qua `.trim() || "chrome"` để về hằng cũ. Giá trị lạ ném lỗi. Chọn cft hoặc beta mà thiếu đường hay đường rỗng cũng ném lỗi.

- eval: E2
  run_id: r1-20261202T001907Z
  exit_code: 0
  verifier: pipeline/scripts/thu-so-s06.test.mjs
  verified_at: 2026-12-02T00:19:09Z
  output: |
    ✔ 0112-7 truyViec: 0 → không HAVING; N → HAVING đúng chỗ, tham số qua $1
    ✔ 0112-7 tuoiTinToiDa: thiếu/rỗng/âm/không phải số → 0; số dương → floor
    ℹ pass 11
    ℹ fail 0
  note: HAVING nằm giữa `GROUP BY 1` và `ORDER BY so_tin DESC`. Số ngày đi qua `values: [ngay]` và không nối vào chuỗi. Câu SQL không chạy trên Postgres (xem Ngoài-1).

- eval: E3
  run_id: r1-20261202T001907Z
  exit_code: 0
  verifier: probes/duong-cu-giu-nguyen.mjs
  verified_at: 2026-12-02T00:19:09Z
  output: |
    ĐẠT  tìm được truy vấn cũ trên origin/main
    ĐẠT  truyViec(0).text giống từng ký tự truy vấn cũ
    ĐẠT  không lọc thì không tham số
    ĐẠT  chonBinary({}) = binary cũ
    ĐẠT  không đặt S06_TIN_TRONG_NGAY → 0 (không lọc)
    ĐẠT  main() lấy binary qua chonBinary
    ĐẠT  docViec chạy truyViec với tham số
    DUONG CU GIU NGUYEN

- eval: E4
  run_id: r1-20261202T001907Z
  exit_code: 0
  verifier: probes/soat-ten.sh
  verified_at: 2026-12-02T00:19:09Z
  output: |
    đối chứng: pipeline/thu-so-s06.mjs đã trúng lưới ngay trên origin/main (nợ cũ)
    2 tệp soát phần thêm · 0 trúng
    SOAT TEN OK
  note: Probe soát 2 tệp ngoài `_acceptance/` là `pipeline/thu-so-s06.mjs` và `pipeline/scripts/thu-so-s06.test.mjs`, cùng lời commit `merge-base..HEAD`. Dòng đối chứng cho thấy lưới có răng: cả tệp trên main trúng (Ngoài-2).

- eval: E5
  run_id: r1-20261202T001907Z
  exit_code: 0
  verifier: pipeline/scripts/thu-so-s06.test.mjs
  verified_at: 2026-12-02T00:19:09Z
  output: |
    ✔ 0112-7 MỞ LẠI soTrinhDuyetCdp: cùng đường (kể cả qua liên kết mềm) → khớp; lệch → không khớp, nêu cả hai đường và bảo đóng instance cũ; không đọc được → không khớp
    ✔ 0112-7 MỞ LẠI soTrinhDuyetCdp-đỏ: bản luôn khớp → Chrome thường đang nghe mà chọn cft vẫn khớp
    ✔ 0112-7 MỞ LẠI tĩnh: sau khi nối/spawn phải so trình đang nghe cổng; lệch thì thoát 6 và KHÔNG đóng hay tắt trình duyệt đang sống
    ℹ pass 11
    ℹ fail 0
  note: |
    Phản chứng của phiên chấm sửa tạm trên cây làm việc, rồi khôi phục bằng `git checkout -- pipeline/thu-so-s06.mjs`:
    (1) Chèn `return { khop: true, ... }` vào đầu thân `soTrinhDuyetCdp`. Test cho exit 1, «ℹ pass 10 / ℹ fail 1»; ca đỏ là «✖ 0112-7 MỞ LẠI soTrinhDuyetCdp: …». Log: `phan-chung-1-luon-khop.log`.
    (2) Xoá dòng `process.exit(6);`, trong tệp chỉ có 1 dòng như vậy. Test cho exit 1, «ℹ pass 10 / ℹ fail 1»; ca đỏ là «✖ 0112-7 MỞ LẠI tĩnh: …». Log: `phan-chung-2-bo-exit6.log`.
    Sau khi khôi phục, test chạy lại cho exit 0 và 11/11 (`sau-khoi-phuc.log`).
    Phiên chấm đọc khối so trình trong `main()` (dòng 456–475) và xét ba ca:
    - lsof trả nhiều PID: lệnh lấy PID đầu. Với `-sTCP:LISTEN`, chỉ tiến trình đang nghe cổng được tính. Chrome mặc định chỉ bind 127.0.0.1, và `-t` gộp các PID trùng, nên thực tế chỉ có một PID. Ca hai tiến trình khác nhau cùng nghe, một trên IPv4 và một trên IPv6, chỉ có trên lý thuyết. Khi đó PID đầu có thể là tiến trình lạ, nhưng kết quả là dừng lượt chứ không chạy sai trình.
    - Tiến trình nghe là helper: cổng DevTools do tiến trình trình duyệt chính mở, helper không nghe cổng này. Giả sử helper có nghe, `comm` của nó là «… Helper» khác `CHROME_BIN`, nên lượt dừng với mã thoát 6. Kết quả an toàn (fail-closed), không chạy nhầm.
    - chromeProc do lượt này tự mở mà lệch: nhánh lệch gọi `tatChrome()`. Hàm này chỉ kill khi dòng lệnh của PID chứa `profileDir`. Nếu tiến trình spawn đã chuyển việc cho instance có sẵn rồi thoát, `ps` thất bại, hàm không giết gì và chỉ xoá tệp PID. Instance không phải của bộ thu được giữ nguyên.
    Instance đang nghe cổng mà profile khác `profileDir` thì dừng ở chốt cũ phía trên với mã thoát 1, trước khi tới khối so trình. Vậy mã thoát 6 chỉ gặp khi instance dùng đúng profile của bộ thu nhưng mở bằng trình khác. Ca này là ca AC-5 nhắm tới, vì profile mặc định dùng chung (AC-6).

- eval: E6
  run_id: r1-20261202T001907Z
  exit_code: 0
  verifier: pipeline/scripts/thu-so-s06.test.mjs
  verified_at: 2026-12-02T00:19:09Z
  output: |
    ✔ 0112-7 MỞ LẠI duongProfile: mặc định <state>/chrome-profile (mọi trình chung như trước); S06_PROFILE_DIR đè; rỗng → mặc định
    ℹ pass 11
    ℹ fail 0
  note: `main()` gọi `duongProfile(STATE_DIR, process.env)` (dòng 356), nên hàm này được dùng thật chứ không chỉ có mặt trong mã.

Network truth: không có eval `ui-check`. Mọi eval là test hoặc script cục bộ, không có đường mạng: n-a.

Kho sạch sau các lượt chạy: `git status --short` chỉ còn tệp trong `_acceptance/thu-so-s06-trinh-duyet/` và
`.acceptance-runs/`. Hai phản chứng đã được khôi phục.

## Known limits

- Ngoài-1: câu SQL có HAVING không chạy trên Postgres trong evals (không chạy test chạm DB :5433 trên Mac mini khi không giữ
  khoá); chỉ chứng chữ truy vấn và tham số. Cột `list_time` là `timestamptz` nên phép so hợp kiểu.
- Ngoài-2: `pipeline/thu-so-s06.mjs` đã trúng lưới soát tên ngay trên `origin/main` (nợ cũ, không do nhánh); AC-4 chỉ soát
  phần nhánh thêm.
- Ngoài-3: chỉ số `con_lai` trong dòng [nấc] của log không phải số việc của hàng đã lọc ngày (zt tự khai).
- Ngoài-4: khối so trình ở `main()` (lsof, `ps -o comm=`) chỉ chứng bằng test tĩnh và hàm thuần `soTrinhDuyetCdp`; chưa chạy
  với Chrome for Testing thật. `ps -o comm=` trên macOS trả đường đầy đủ của tệp chạy (LL đo 02/12 trên máy thu).

## Ngoài hợp đồng

- Chú thích đầu `pipeline/thu-so-s06.mjs` (dòng 16) chỉ ghi mã thoát 2 («5 lỗi chặn liên tiếp → thoát 2»). Mã thoát 6
  mới chưa có ở đó, cũng chưa có trong dòng `thu-so-s06.mjs` của `pipeline/CLAUDE.md`. Hiện chưa script nào trong
  `scripts/` hay `pipeline/` gọi bộ thu và đọc mã thoát, nên chưa gây hỏng gì. Nhưng plist hay tệp bọc sau này sẽ không
  biết mã 6 nghĩa là «trình đang nghe cổng lệch trình đã chọn». Đây là lỗi tài liệu nhỏ, không chặn.

## Analyst

- E1, E2, E5, E6 dùng chung một lệnh. Răng của AC-5 đã được chứng bằng hai phản chứng ở trên. Ca «soTrinhDuyetCdp-đỏ»
  tự dựng bản đột biến trong thư mục tạm, không để lại tệp trong kho.
- Baseline trên `origin/main` không đo trong vòng này: các ca 0112-7 không tồn tại ở đó.

## Variance

none — eval tất định, mỗi lệnh chạy một lần trên HEAD (và một lần nữa sau khôi phục phản chứng, cùng kết quả 11/11).

## Iterations

Round 1: 6/6 eval đạt trên `895ca45a2`. Hai phản chứng của AC-5 bị bắt. Ngoài hợp đồng có 1 mục tài liệu nhỏ. PASS.

### Re-pin lần 1 — 2026-12-02, do gộp main mới vào nhánh #650; E4 soát tệp máy sinh theo mảnh
run_id: repin-20261202T191608Z-12818
sha: 1c477038926f6e30b235f911a100e61bf860381e · suites: 8 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng
