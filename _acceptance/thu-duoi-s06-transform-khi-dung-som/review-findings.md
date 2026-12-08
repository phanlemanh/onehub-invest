# Review findings: thu-duoi-s06-transform-khi-dung-som (round 1)

## Trong hợp đồng

- Đầu dò E3 (pham-vi.mjs) so với gốc cố định efa86e070 nên đỏ sau khi lấy main: PV-NGOAI-VUNG có 202 tệp
  AC: AC-3
  file: `_acceptance/thu-duoi-s06-transform-khi-dung-som/probes/pham-vi.mjs:13`
  severity: high
  source: conventions
  detail: Đầu dò lấy danh sách tệp đổi bằng `git diff --name-only efa86e070 HEAD`, không qua merge-base. Nhánh đã hai lần merge origin/main (4829d60a4, fa2d4828c), theo đúng luật kho «lấy main bằng merge». Vì vậy danh sách này gồm mọi tệp main đổi sau efa86e070 (AGENTS.md, CONTEXT.md, app/src/..., agent/src/vocab.generated.ts…). Chạy đầu dò ở HEAD hiện tại in ra `PV-NGOAI-VUNG 202 tệp ...` rồi `PHAM-VI-ZC30 DO (1)`, thoát 1. Như vậy E3 đã đỏ sẵn, đi ngược `expected` ghi trong evals.yaml, và còn đỏ thêm sau mỗi lần lấy main. Cách sửa: dùng `git diff --name-only $(git merge-base origin/main HEAD) HEAD`, hoặc cú pháp ba chấm `<gốc>...HEAD`, và bỏ phần trừ tệp do merge kéo vào.

- Phép kiểm «trap TERM/INT không gọi transform» đọc nhầm trap EXIT nên lần nào cũng qua
  AC: AC-3
  file: `_acceptance/thu-duoi-s06-transform-khi-dung-som/probes/pham-vi.mjs:26`
  severity: medium
  source: conventions
  detail: `sh.find((d) => /^trap /.test(d))` lấy dòng trap đầu tiên của wrapper, tức `trap 'rm -rf "$KHOA"' EXIT` ở dòng 109. Dòng cần kiểm là `trap 'dung_thu; exit 1' TERM INT` ở dòng 118, nhưng nó không bao giờ được đọc. Kết quả là đầu dò luôn in «trap TERM/INT không gọi transform», kể cả khi ai đó cho trap TERM/INT gọi thoat_som hay transform. Tiêu chí AC-3 phần trap vì thế không có chiều đỏ. Cách sửa: lọc theo `/^trap .*\b(TERM|INT)\b/` hoặc xét mọi dòng trap, rồi thêm một bản phá để chứng minh phép kiểm đỏ được.

- E3 pham-vi.mjs đỏ ngay ở HEAD: diff hai chấm từ efa86e070 kéo vào 202 tệp main đã merge vào nhánh
  AC: AC-3
  file: `_acceptance/thu-duoi-s06-transform-khi-dung-som/probes/pham-vi.mjs:14`
  severity: high
  source: bugs
  detail: Đầu dò chạy `git diff --name-only efa86e070 HEAD` (hai chấm). Nhánh đã merge main (b53155a3b, #704), nên diff gồm mọi tệp main đổi sau efa86e070 (AGENTS.md, CONTEXT.md, app/src/..., agent/src/vocab.generated.ts...). Chạy thật ở HEAD in `PV-NGOAI-VUNG 202 tệp: ...` rồi `PHAM-VI-ZC30 DO (1)`, thoát 1. Vì vậy E3 (AC-3) không thể ra 'PHAM-VI-ZC30 OK' như evals.yaml đòi. Đầu dò cũng sẽ đỏ lại mỗi lần nhánh lấy main. Cách sửa: dùng merge-base hoặc diff ba chấm (`efa86e070...HEAD` không đủ khi đã merge main). Nên so với `git merge-base origin/main HEAD`, hoặc chỉ liệt kê tệp do các commit không đến từ main đổi (`git log --first-parent --no-merges`).

- Phép soát «trap TERM/INT không gọi transform» đọc nhầm dòng trap EXIT nên luôn xanh
  AC: AC-3
  file: `_acceptance/thu-duoi-s06-transform-khi-dung-som/probes/pham-vi.mjs:25`
  severity: medium
  source: bugs
  detail: `sh.find((d) => /^trap /.test(d))` trả về dòng `trap` ĐẦU TIÊN của wrapper, tức là `trap 'rm -rf "$KHOA"' EXIT` (scripts/thu-duoi-s06.sh dòng 109). Dòng `trap 'dung_thu; exit 1' TERM INT` (dòng 118) không bao giờ được xét. Nếu ai thêm `thoat_som` hay transform vào trap TERM/INT thì đầu dò vẫn in 'trap TERM/INT không gọi transform', nên vế này của AC-3 không có chiều đỏ. Cách sửa: lọc mọi dòng `^trap ` có chứa TERM hoặc INT, hoặc dùng filter rồi xét từng dòng.

- Hình dạng 4 (khẳng định âm một mình): phép soát trap trong E3 đọc nhầm dòng trap EXIT, không bao giờ xét trap TERM/INT
  AC: AC-3
  file: `_acceptance/thu-duoi-s06-transform-khi-dung-som/probes/pham-vi.mjs:26`
  severity: high
  source: measurement
  detail: Dòng `const trap = sh.find((d) => /^trap /.test(d)) || "";` lấy dòng `trap` ĐẦU TIÊN của wrapper. Dòng đó là dòng 109 `trap 'rm -rf "$KHOA"' EXIT`, còn trap TERM/INT mà AC-3 hứa nằm ở dòng 118 `trap 'dung_thu; exit 1' TERM INT` và không bao giờ được xét. Phép kiểm chỉ khẳng định âm (`!/transform|thoat_som/.test(trap)`) và không có đối chứng dương: nó không kiểm dòng tìm được có chứa `TERM`/`INT`. Không tìm thấy dòng trap nào thì nó cũng rơi về chuỗi rỗng và vẫn xanh. Vì vậy, nếu sửa dòng 118 thành `trap 'thoat_som 1' TERM INT`, đầu dò vẫn in «trap TERM/INT không gọi transform» và E3 vẫn xanh.

- Hình dạng 6 (hardcode gốc đo): E3 so tệp đổi với SHA cố định efa86e070 bằng diff hai chấm tới HEAD, nên đếm cả thay đổi của main đã merge vào nhánh
  AC: AC-3
  file: `_acceptance/thu-duoi-s06-transform-khi-dung-som/probes/pham-vi.mjs:14`
  severity: medium
  source: measurement
  detail: Câu lệnh là `git diff --name-only GOC HEAD`, với GOC hardcode là `efa86e070…`. Lệnh không đo diff riêng của nhánh (merge-base hay chính các commit của hàng) mà đo mọi thứ khác giữa một commit cố định và HEAD. Nhánh đã merge main sau đó, nên đầu dò đỏ giả: chạy thật trong worktree zc30-hs ra `PV-NGOAI-VUNG 202 tệp` (app/, data-api/, db/migrations/…) và `PHAM-VI-ZC30 DO (1)`. Hai tệp trong vùng không hề đổi sai. Lời hứa «tệp đổi ngoài hồ sơ chỉ là wrapper và test» vì thế bị đo trên một lịch sử cố định, không phải trên thay đổi của cây đang kiểm.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 4 (khẳng định âm một mình): ca «import lỗi không tính» không có đối chứng dương rằng import đã thật sự chạy và lỗi**
  Người dùng thấy gì: Một ca kiểm tra của lượt thu đuôi có thể xanh dù chưa chắc đã thử đúng tình huống nạp lỗi. Hành vi thật của lượt thu không bị ảnh hưởng, chỉ là bài kiểm tra bắt lỗi kém chặt hơn.
  Căn cứ: Không ảnh hưởng dữ liệu hay người dùng, chỉ làm lưới kiểm tra lỏng hơn, và có thể siết lại sau mà không mất gì.
  file: `scripts/thu-duoi-s06.test.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

