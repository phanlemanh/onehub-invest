# Review findings: lich-thu-ngoai-kho-vao-kho-va-so — round 1

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Tệp bọc S06 thu số không in dòng JOB FAIL khi bước thu hỏng, lệch khuôn chung của dòng ghim**
  Người dùng thấy gì: Khi lượt S06 thu số hỏng, người vận hành tìm lỗi theo dấu báo hỏng chung trong nhật ký sẽ không thấy lượt đó, dù sổ lượt chạy và trang Thu thập vẫn ghi «Hỏng».
  Căn cứ: Không mất hay lộ dữ liệu và trang theo dõi vẫn báo hỏng đúng, chỉ việc dò nhật ký bất tiện hơn, bổ sung sau rẻ.
  file: `scripts/thu-so-s06-run.sh`
  severity: low
  Đề xuất: known-limits

- **Bộ thử tệp bọc S09/S10 khai «KHÔNG kế thừa env của máy» nhưng hàm chay() truyền nguyên process.env**
  Người dùng thấy gì: Người dùng không thấy gì khác; chỉ có kết quả tự kiểm có thể đổi theo cài đặt sẵn trên máy của người chạy kiểm.
  Căn cứ: Chỉ ảnh hưởng độ tin cậy của phép tự kiểm, không chạm dữ liệu người dùng, sửa sau rẻ.
  file: `scripts/lich-nguon-kho-run.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert một giá trị thay cho quan hệ): LNK-2 hứa «DB không có bản dở» nhưng chỉ đếm bảng airbnb_snapshots, bỏ qua số dòng stg**
  Người dùng thấy gì: Hiện người dùng không gặp gì; nếu sau này bước nạp để sót dữ liệu dở dang khi hỏng, phép tự kiểm có thể không phát hiện.
  Căn cứ: Chưa có lỗi thật xảy ra, chỉ là phép tự kiểm còn hở, siết thêm sau rất rẻ.
  file: `pipeline/scripts/lich-nguon-kho-vao-db.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (đáp án viết tay theo bên đọc, không đi qua bên đọc thật): luật «dự án đủ căn» tuyên cùng phép tính với view 130 nhưng không ca nào chạy view ấy**
  Người dùng thấy gì: Hiện người dùng không gặp gì; nếu sau này cách tính quỹ căn đổi ở một bên mà bên kia không đổi, bản S09 có thể bị từ chối hoặc nhận sai mà phép tự kiểm không báo.
  Căn cứ: Chưa thấy sai lệch nào, rủi ro chỉ đến khi có thay đổi về sau và bổ sung phép so lúc đó không tốn nhiều.
  file: `scripts/lich-nguon-kho-run.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp, chỉ có điểm-case): phép soát «địa chỉ, tên miền hay khoá» ở E10 chỉ cấy bốn mẫu trùng khuôn regex, nhiều dạng khoá lọt**
  Người dùng thấy gì: Hiện chưa thấy khoá hay địa chỉ nào bị lộ; nhưng phép soát tự động có thể bỏ sót một số dạng khoá nếu sau này ai đó vô tình ghi vào.
  Căn cứ: Chưa có gì bị lộ và kho còn lớp quét khoá khác của nền tảng lưu mã, mở rộng phép soát sau rẻ.
  file: `_acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/pham-vi.sh`
  severity: low
  Đề xuất: known-limits

## Phụ lục — chi tiết cho người sửa

Mục 1. `scripts/thu-so-s06-run.sh:247`, nguồn: conventions. Giao ước ở đầu `scripts/lib/job-step.sh` là bước hỏng thì in thêm dòng `JOB FAIL [<job>] bước <nhãn> mã <n>` sau dòng JOB STEP. `job_step_ghi` chỉ in JOB STEP, nên các chỗ gọi thẳng khác (`thu-duoi-s06.sh:125-127`, `zalo-import-daily.sh:415-418, 438, 502-509`) tự in JOB FAIL; khối mới của S06 thì không. `grep 'JOB FAIL'` (docs/ops/runtime-map.md) và RE_JOB_FAIL ở `scripts/lib/canh-bao/doc-nguon.mjs` không thấy lượt hỏng của lịch này. Sổ lượt chạy không bị ảnh hưởng. truoc-sau.mjs và LNK-4 chỉ xét dòng JOB STEP.

Mục 2. `scripts/lich-nguon-kho-run.test.mjs:76`, nguồn: conventions. `chay()` gọi spawnSync với `env: { ...process.env, ...env }`, nên `S09_NAP_CO` hay `DATABASE_URL` có sẵn trên máy lọt vào phép đo. truoc-sau.mjs và lich-nguon-kho-vao-db.test.mjs dựng env tường minh từ PATH và HOME.

Mục 3. `pipeline/scripts/lich-nguon-kho-vao-db.test.mjs:179`, nguồn: measurement. LNK-2 chỉ so trường `ban` của `demDb`, bỏ `dong`. `dungDb` dựng bảng bằng `LIKE ... INCLUDING ALL` nên không có khoá ngoại, stg_s10_stock (migration 089) cũng không có. Hai bộ nạp hiện ghi trong một giao dịch. Chưa ca nào kiểm «bản thu còn nguyên trên đĩa» khi nạp hỏng.

Mục 4. `scripts/lich-nguon-kho-run.test.mjs:226`, nguồn: measurement. Ca «luật bản rỗng» so `lyDoRong` với chuỗi gõ tay; không ca nào dựng view 130, và migration 130 không nằm trong `paths` của E2 hay E5. Đọc mã hiện tại chưa thấy hai bên lệch.

Mục 5. `_acceptance/lich-thu-ngoai-kho-vao-kho-va-so/probes/pham-vi.sh:47`, nguồn: measurement. `dia_chi` chỉ nhận năm đuôi tên miền và bốn chữ in hoa TOKEN, SECRET, PASSWORD, COOKIE; vòng cấy chỉ có bốn mẫu. Finder báo các mẫu `X_API_KEY=...`, `S09_KEY=abc`, `PGPASS=abc`, `x_token=abc`, `Authorization: Bearer abc`, `goc.vi-du.asia` đều lọt.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
