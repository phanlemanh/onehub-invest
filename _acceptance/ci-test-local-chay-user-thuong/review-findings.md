# Review findings: ci-test-local-chay-user-thuong (round 1)

## Trong hợp đồng

- **CTU-AC-3 qua nhầm lý do trên Colima: thư mục tạm /var/folders không được mount vào container, ca không đo chmod 0444**
  AC: AC-3
  file: `scripts/ci-test-local.test.mjs:40`
  severity: high
  source: bugs
  detail: Ca tạo repo bằng mkdtempSync(path.join(tmpdir(), "ctu-")). Trên máy này tmpdir() là /var/folders/bp/.../T. Colima (colima.yaml có `mounts: []`, tức chỉ mount mặc định ~ và /tmp/colima) không chia sẻ /var/folders, nên `-v <tmp>:/repo` gắn vào container một thư mục rỗng do dockerd tạo trong VM, chủ là root:root, quyền 755. Đã đo trực tiếp: tạo tmpdir có tệp marker rồi chạy `docker run --user 503:20 -v $d:/repo`. Kết quả `ls /repo` rỗng, chủ root, và `echo a > /repo/cfg` báo «Permission denied» rc=1. Vì vậy ở nhánh user thường, lệnh ghi đầu tiên `echo a > /repo/cfg` đã hỏng, chmod cũng hỏng, rồi `echo b >>` hỏng, nên script in BI_CHAN. Lý do là thư mục không ghi được, không phải tệp 0444 chặn ghi. Script kết thúc bằng `rm -f`, nên status vẫn là 0. Nhánh đối chứng root ghi được vào thư mục của VM nên in GHI_DUOC. Ca vì thế xanh mà không chứng minh được điều E3 khai («ghi vào tệp 0444 bị từ chối»). Nếu container user thường không bỏ chmod thì ca vẫn xanh. Cách sửa: đặt thư mục thử dưới ROOT hoặc $HOME (vd. .acceptance-runs/...), là nơi được mount như bản clone thật của chayJob. Đồng thời khẳng định lệnh ghi đầu tiên thành công (in một dấu như GHI_DAU_OK rồi assert dấu đó có mặt) trước khi kết luận BI_CHAN. Nên kiểm thêm tệp có xuất hiện trên host.
  rationale: AC-3 đòi chứng minh lệnh ghi vào tệp 0444 bị chặn nhờ user thường, mà ca xanh vì thư mục không ghi được nên không đo đúng điều AC khai.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Thêm hồ sơ _acceptance/ci-test-local-chay-user-thuong mà không sinh lại PRODUCT-MAP.md và LO-TRINH.html, nên job gate của CI sẽ đỏ**
  Người dùng thấy gì: Khi mở PR, bước kiểm của CI sẽ báo đỏ vì bản đồ sản phẩm và trang lộ trình chưa cập nhật theo hồ sơ mới, nên PR không gộp được cho tới khi sinh lại hai tệp đó.
  Căn cứ: Chỉ làm chậm việc gộp, không mất hay lộ dữ liệu, và sinh lại hai tệp rồi đẩy lên là gỡ được ngay với chi phí rất nhỏ.
  file: `_acceptance/ci-test-local-chay-user-thuong/evals.yaml`
  severity: high
  Đề xuất: new-contract

- **Cờ --user áp cho cả năm job ở chế độ sạch, nhưng evals chỉ chấm job app**
  Người dùng thấy gì: Bốn job kiểm còn lại (pipeline, agent, data-api, scripts) giờ cũng chạy bằng user thường mà chưa ai thử, nên có thể đỏ bất ngờ ở lượt chạy đủ năm job kế tiếp.
  Căn cứ: Nếu có đỏ thì chỉ thấy ngay ở lượt kiểm cục bộ, không ảnh hưởng người dùng cuối, và người vận hành chạy lại để biết chắc.
  file: `scripts/ci-test-local.mjs`
  severity: low
  Đề xuất: known-limits

- **nguoiChay() ném lỗi sau khi đã khởi động container PostGIS, container service bị bỏ lại**
  Người dùng thấy gì: Nếu chạy kiểm bằng tài khoản root, script báo lỗi nhưng để lại một container cơ sở dữ liệu chạy ngầm, chiếm tài nguyên máy cho tới khi ai đó xoá tay.
  Căn cứ: Chỉ xảy ra khi chạy sai cách bằng root, hậu quả là tốn tài nguyên máy, không mất dữ liệu, và xoá container bằng một lệnh là xong.
  file: `scripts/ci-test-local.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3: kiểm «chuỗi có mặt» cho HOME, trong khi lời hứa là quan hệ vị trí giữa các đối số**
  Người dùng thấy gì: Bài kiểm có thể vẫn xanh dù biến thư mục nhà đặt sai chỗ, nên một lỗi sắp xếp đối số về sau có thể lọt qua mà không báo.
  Căn cứ: Rủi ro thấp vì các lượt chạy thật của job app sẽ lộ ngay nếu thư mục nhà thiếu, và sửa bài kiểm sau này rẻ.
  file: `scripts/ci-test-local.test.mjs`
  severity: low
  Đề xuất: wont-fix

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
