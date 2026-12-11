# Review findings: ci-chay-test-data-api (HT61, vòng 1)

Một tác tử ngữ cảnh mới soát diff `merge-base(origin/main)..2db7d7db`, bỏ qua `_acceptance/` (trừ probes), PRODUCT-MAP và
LO-TRINH. Kết luận: không có mục nào đủ để REJECT. Nhánh chỉ đổi tệp AC-7 cho phép; job data-api chạy test trên đúng một DB
`oneinvest_suite_dapi` dựng từ migration trước bước test; glob mở đúng 11 tệp; danh sách bỏ qua đúng bảy tên ca đầy đủ, khớp
nguyên văn; lỗi cấy của AC-4 làm đỏ đúng ca PB3-AC-1b ở bước test.

## Trong hợp đồng

- **Thước E2 không kiểm bước «dựng DB trống từ migration» và thứ tự trước bước test**
  file: `scripts/check-ci-test.mjs:57`
  severity: medium
  AC: AC-2
  source: measurement
  detail: `LENH["data-api"]` chỉ có typecheck và test. Bỏ hẳn bước dựng DB thì luật service-pg không chạy mà E2 vẫn xanh.
    Hành vi hỏng vẫn lộ khi job chạy thật (test đỏ vì không có lược đồ), nên đây là chỗ hở của thước. Nên thêm luật bước và
    thứ tự kèm đột biến «bỏ bước dựng DB».

- **E3 in số ca qua mà không kiểm**
  file: `scripts/ci-test-local.mjs:159`
  severity: low
  AC: AC-3
  source: measurement
  detail: Chế độ sạch chỉ đòi exit 0 và tập bỏ qua khớp. Bộ test mất ca vẫn ok ở E3; E1 (11 tệp) và E6 (ca thật 58) bù.

- **pg_isready trong chayJob ghim DB oneinvest**
  file: `scripts/ci-test-local.mjs:98`
  severity: low
  AC: AC-3, AC-4
  source: bugs
  detail: Service của job data-api tạo DB `oneinvest_suite_dapi`; pg_isready chỉ đo máy chủ nên có thể báo sẵn sàng trước
    khi DB được tạo, còn lại `sleep 3` che. Workflow thật dùng đúng tên DB. Nên đọc POSTGRES_DB từ cfg.svc.env.

- **Probe E6: ba chỗ nhỏ**
  file: `_acceptance/ci-chay-test-data-api/probes/do-runner.mjs:29`
  severity: low
  AC: AC-6
  source: measurement
  detail: Số «bỏ qua 7» lấy từ dòng helper nên phép so luôn đúng (chỉ kiểm «không dòng ✔/✖ cho bảy ca» có tác dụng); chọn
    lượt completed đầu tiên có thể đọc lượt cũ khi lượt mới nhất đang chạy; thiếu startedAt thì in «KHÔNG VƯỢT» thay vì báo
    không đo được.

- **Chuỗi kết nối thô của service CI trong tệp commit**
  file: `.github/workflows/ci-test.yml:124`
  severity: low
  AC: AC-7
  source: conventions
  detail: `ci-test.yml:124` và `scripts/check-ci-test.mjs:117` chép chuỗi kết nối có tài khoản và mật khẩu (localhost:5433) của
    service PostGIS dùng một lần (tài khoản giả, cùng loại đã có trên main). Không phải rò khoá; ghi lại vì hook git-secrets
    trên M5 chặn commit chạm dòng dạng này (HT50/HT57 đang dọn loại này).

## Ngoài hợp đồng — người quyết ở Gate 2

- **Job data-api cài phụ thuộc app chỉ để mượn gói pg**
  file: `.github/workflows/ci-test.yml:136`
  severity: low
  source: bugs
  plain: Job data-api cài thêm thư viện của app chỉ để dùng một gói, tốn thêm khoảng một phút mỗi lượt CI.
  detail: Đúng như design ghi; không vượt trần. Đáng nhớ khi làm HT62.

## Kho công khai

Đã soát `_acceptance/ci-chay-test-data-api/` phần vòng này ghi: không có chữ bài S03, tên hay SĐT người bán, không chuỗi
kết nối thô.
