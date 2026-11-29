## Trong hợp đồng

- **Kiểm khoá đọc trạng thái thật của cây; biến khoaTam không được assert**
  file: `pipeline/scripts/thu-duoi-nhuong-luot.test.mjs:52`
  severity: medium
  AC: AC-2
  source: conventions
  detail: Wrapper đã chép sang cây tạm nên ROOT của nó là cây tạm, và khoá mặc định không bao giờ nằm ở `WORKTREE/state/thu-duoi-s06.lock`. Dòng assert này vì vậy không đo được hành vi của wrapper đang test. Thứ nó đo thực ra là trạng thái máy thật: chạy trong checkout chính, nơi launchd chạy wrapper thật 5 phút một lần, thì lúc vòng thật đang giữ khoá `state/thu-duoi-s06.lock`, ca sẽ đỏ oan. Đó đúng là loại phụ thuộc máy mà hàng muốn bỏ. Ngoài ra `khoaTam` chỉ được in ra, không có assert nào, và dòng 'khoa chi o goc tam' mà E2 đòi làm bằng chứng luôn được in, bất kể kết quả. Vế «khoá chỉ ở gốc tạm» của AC-2 vì thế không có phép đo thật.

- **Phép kiểm «khoá chỉ ở gốc tạm» luôn đúng, không đo được gì**
  file: `pipeline/scripts/thu-duoi-nhuong-luot.test.mjs:51`
  severity: low
  AC: AC-2
  source: bugs
  detail: `khoaTam` chỉ được tính để in ra, không có assert nào dùng nó. Assert duy nhất kiểm `!existsSync(join(WORKTREE, "state", "thu-duoi-s06.lock"))`. Nhưng wrapper đã được chép sang `T/root/scripts/`, nên ROOT của nó là `T/root`. Thêm nữa test đặt `THU_DUOI_S06_GOC=goc`, nên KHOA luôn là `${goc}.lock`. Wrapper vì thế không bao giờ ghi khoá vào `WORKTREE/state`, và assert này không thể đỏ. Nếu khoá rơi ra chỗ khác (ví dụ gốc mặc định `T/root/state/thu-duoi-s06.lock`), test vẫn xanh. Dòng `khoa chi o goc tam` mà evals E2 lấy làm bằng chứng được in vô điều kiện, nên nó không chứng minh phần cách ly khoá của AC-2.

- **Assertion âm-tính-một-mình (hình 4): ca «khoá chỉ ở gốc tạm» không thể đỏ**
  file: `pipeline/scripts/thu-duoi-nhuong-luot.test.mjs:51`
  severity: medium
  AC: AC-2
  source: measurement
  detail: `assert.ok(!existsSync(join(WORKTREE, "state", "thu-duoi-s06.lock")), ...)` kiểm đường khoá dưới cây thật, nhưng wrapper đã chép sang `T/root/scripts` và tính `ROOT="$(cd "$(dirname "$0")/.." && pwd)"` (scripts/thu-duoi-s06.sh:20), lại còn được đặt `THU_DUOI_S06_GOC=T/goc`. Vì vậy wrapper không bao giờ tạo được khoá ở `WORKTREE/state`, và assertion luôn xanh, kể cả khi logic khoá hỏng. `khoaTam` được tính rồi chỉ đem in ra, không assert gì. Dòng `console.log(`khoa chi o goc tam ...`)` in ra vô điều kiện, cả khi khoá có hay đã nhả. Thế mà E2 trong evals.yaml lại lấy chuỗi 'khoa chi o goc tam' làm bằng chứng. Ca này không có đối chứng dương nào cho thấy khoá thật sự nằm ở `${goc}.lock`.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Tiến trình giả khớp mẫu pgrep toàn máy làm wrapper thu đuôi thật trên máy thu nhường lượt**
  Người dùng thấy gì: Khi chạy kiểm thử trên máy thu, một tiến trình giả sống tới vài phút có thể khiến vòng thu đuôi thật bị bỏ qua mà không báo lỗi. Một lượt thu bị lỡ, vòng sau tự chạy lại.
  Căn cứ: Hậu quả nhẹ: chỉ lỡ một vòng thu 5 phút, không mất dữ liệu, vòng kế tiếp tự bù, còn sửa thì phải đổi cách máy thu nhận biết lượt nạp.
  file: `_acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/e2e-khi-quet-du-song.mjs`
  severity: medium
  Đề xuất: known-limits

- **Probe ghi tệp test tạm vào pipeline/scripts/ của cây thật**
  Người dùng thấy gì: Nếu lượt chấm bị ngắt giữa chừng, một tệp kiểm thử tạm có thể còn sót trong thư mục làm việc và bị nhặt nhầm hoặc vào commit. Người dùng thấy tệp lạ và xoá tay là xong.
  Căn cứ: Hậu quả nhẹ và hiếm, chỉ là một tệp thừa dễ thấy và dễ xoá, không ảnh hưởng dữ liệu hay người dùng cuối.
  file: `_acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/e2e-khi-quet-du-song.mjs`
  severity: low
  Đề xuất: known-limits

- **Assertion âm-tính-một-mình (hình 4): «tự kiểm» của soat.mjs không chạy qua bước rút danh sách**
  Người dùng thấy gì: Bước tự kiểm của bảng soát có thể báo ổn dù cách rút danh sách tệp bị hỏng, nên bảng có thể thiếu dòng mà không ai biết. Hậu quả chỉ là hồ sơ soát chưa đầy đủ.
  Căn cứ: Ảnh hưởng nhẹ vì chỉ là hồ sơ soát nội bộ, không chạm người dùng hay dữ liệu, và bảng hiện đã khớp số đếm đo ngày 28/11.
  file: `_acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/soat.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
