# Review findings: bi-danh-toa-con-thieu (vòng 3)

Một tác tử ngữ cảnh mới soát diff `73d009f85...d5fc83b32`, bỏ qua `_acceptance/`, PRODUCT-MAP, LO-TRINH và `docs/plan`. Kết luận: không có phát hiện nào đủ để REJECT. Bảy phát hiện vòng 2 về hồ sơ áp và thước đo đã được sửa; các eval E7, E8, E10 nay đo trên câu SQL thật và trên lệnh lấy từ hồ sơ.

## Trong hợp đồng

- **Rào diễn tập chỉ soát lần gọi `node` đầu tiên của mỗi lệnh trong hồ sơ**
  file: `pipeline/scripts/bi-danh-toa/ho-so-ap.mjs:69`
  severity: medium
  AC: AC-8
  source: bugs
  detail: Rào ở `ho-so-ap.mjs:69-74` cùng `dien-tap.sh:53` buộc lệnh trong hồ sơ trỏ DB diễn tập, nhưng chỉ đọc `DATABASE_URL` của lần gọi `node` đầu tiên. Có ba đường lọt:
    - Một lần gọi `node` thứ hai trong cùng lệnh không kèm `DATABASE_URL`. Nó thừa kế env, hoặc tự rơi về DB máy thu (`sao-luu-lui.mjs:78`).
    - Một lệnh `docker exec … psql -d oneinvest`.
    - Một đường tuyệt đối tới checkout chính.

  Hồ sơ hiện tại không có lệnh nào kiểu này, nên diễn tập vòng 3 vẫn chạy đúng trên `oneinvest_suite_bdtap`. Hướng sửa: dựng URL diễn tập cố định ở `localhost:5433`, và chuyển rào sang danh sách cho phép trên toàn bộ dòng lệnh.

- **Chưa có ca test nào đo ba đường lọt ở trên**
  file: `pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs:184`
  severity: medium
  AC: AC-8
  source: measurement
  detail: Hai ca BDT-8 và BDT-8b chỉ cấy lệnh một `node`. Nếu rào bị nới tới mức bỏ qua lần gọi thứ hai, hay bỏ qua `psql`, test vẫn xanh.

- **Máy chủ DB diễn tập lấy từ chính hồ sơ, test khẳng định máy chủ lạ được nhận**
  file: `pipeline/scripts/bi-danh-toa/ho-so-ap.mjs:71`
  severity: low
  AC: AC-8
  source: conventions
  detail: Rào tự tham chiếu: host và cổng của DB diễn tập đọc từ hồ sơ mà nó soát. Ca BDT-8b (`bi-danh-toa.test.mjs:198-201`) còn khẳng định host `h:6543` được nhận. Hồ sơ sai host thì diễn tập chạy trên một DB ngoài ý muốn mà không đỏ.

- **Hai vế chặn ở `ho-so-ap.mjs:74` dư nhau trong test**
  file: `pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs:184`
  severity: low
  AC: AC-8
  source: measurement
  detail: Hai điều kiện chặn đều đỏ trên cùng một lệnh cấy, nên bỏ một vế thì test vẫn xanh. Ca hiện có không phân biệt được hai vế.

- **`lechSo` chưa được đo theo chiều «số đo có khoá mà hồ sơ không có»**
  file: `pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs:175`
  severity: low
  AC: AC-8
  source: measurement
  detail: Ca đỏ hiện tại chỉ sửa một số có sẵn. Nếu số đo sinh thêm một khoá mới mà hồ sơ không ghi, chưa có ca nào chứng `lechSo` báo lệch.

## Ngoài hợp đồng — người quyết ở Gate 2

- **Luật chặn đơn vị nuốt tên toà khi hai tên đứng cạnh nhau hoặc khi số tầng đứng trước**
  file: `pipeline/lib/ghep-tin-danh-muc.mjs:28`
  severity: medium
  source: bugs
  Người dùng thấy gì: Tin viết «M1 M2» hay «tầng 12 M2» có thể mất tên toà M2 vì luật hiểu nhầm là đơn vị m².
  detail: Mẫu `(?<![0-9])[0-9]{1,3} ?M[23]` khớp cả số tầng hay số thứ tự đứng ngay trước tên toà. Ở «tầng 12 M2», «12 M2» bị xoá như một diện tích. Ở «M1 M2», dù «1» dính chữ M đứng trước, cụm «1 M2» vẫn khớp vì lookbehind chỉ cấm chữ số. Tin đó rơi về gắn một toà, hoặc không gắn toà. Đề xuất ghi vào known-limits của hàng, hoặc mở hàng sau.

- **Ma trận BDT-3 thiếu ca «M1 M2» và «tầng 12 M3»**
  file: `pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs`
  severity: low
  source: measurement
  Người dùng thấy gì: Thước chưa có hai mẫu chữ dễ sai ở trên nên không đỏ khi luật nuốt tên toà.
  detail: MA_TRAN có chín phần tử, đều là đơn vị đứng riêng hoặc tên toà đứng riêng. Chưa có tổ hợp hai tên toà liền nhau, hay số tầng đứng trước tên toà.

## Kho công khai

Đã soát `_acceptance/bi-danh-toa-con-thieu/`: không có chữ bài S03, tên hay SĐT người bán. Mẫu E4 có đoạn chữ bài chỉ nằm trong `.acceptance-runs/` (gitignored).
