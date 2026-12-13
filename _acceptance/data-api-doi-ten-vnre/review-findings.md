# Review findings: data-api-doi-ten-vnre (round 1)

## Trong hợp đồng

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ phủ một phần): soatAc6 chỉ soát dòng THÊM, dòng xoá thuần lọt qua**
  AC: AC-6
  file: `_acceptance/data-api-doi-ten-vnre/probes/pham-vi.mjs:56`
  severity: medium
  source: measurement
  detail: E7 và chú thích đầu probe khẳng định mọi dòng đổi dưới data-api/src (trừ chú thích, hằng khuôn khoá, chuỗi mang tên cũ) đều bị gọi tên tệp:dòng. Nhưng soatAc6 chỉ lặp `k.them.forEach(...)`. Khúc diff chỉ có dòng `-` (xoá một dòng logic, một nhánh route hay một lần kiểm ở middleware) có `them = []`, nên không sinh lỗi nào. Khúc có nhiều dòng xoá hơn dòng thêm cũng vậy: các dòng xoá dư không bao giờ được so (`k.bo.find(...)` chỉ chạy cho dòng thêm). Chiều đỏ DIFF_DO chỉ có hai khúc thay một-đổi-một, nên không chứng được chỗ hở này. Probe đo lớp «dòng thêm», trong khi lời hứa nói về mọi dòng đổi.
  rationale: AC-6 đòi soát mọi thay đổi dưới data-api/src chỉ nằm trong danh sách cho phép; phép kiểm bỏ sót dòng xoá nên không chứng minh được điều đó.

- **Hình dạng 4 (phủ định đứng một mình): «api_usage_daily không tăng» thiếu đối chứng dương**
  AC: AC-5
  file: `data-api/test/khoa-khach.test.ts:452`
  severity: medium
  source: measurement
  detail: Ca PB36-AC-5 đo `luotTang = luot(idCu[i]) - truoc` rồi soatHoCu đòi bằng 0. Không chỗ nào chứng hàm `luot()` thấy được một lượt tăng thật: lời gọi hợp lệ `goi("/v1/markets", moi.khoa)` trả 200 nhưng không đo `luot(moi.keyId)` trước và sau. Chiều đỏ còn truyền cứng `0` làm luotTang (`soatHoCu("khoá thật họ cũ", xHong.status, ..., 0)`). Nếu lượt được ghi bất đồng bộ hay ghi theo khoá khác, phép đo luôn ra 0 và nhánh «không tính lượt» xanh mà không chứng minh được gì.
  rationale: AC-5 đòi khoá họ cũ bị từ chối mà không tính lượt; phép đo số lượt chưa chứng minh được rằng nó thấy một lượt tăng thật nên kết quả bằng 0 chưa đáng tin.

- **Hình dạng 4 (phủ định đứng một mình): đếm khoá họ cũ bằng 0 không có đối chứng dương cho câu SQL; số cloud do người gõ tay**
  AC: AC-5
  file: `_acceptance/data-api-doi-ten-vnre/probes/dem-khoa-cu.mjs:28`
  severity: medium
  source: measurement
  detail: E13 xanh khi `quyet(mayThu, cloud) === 0`, tức cả hai số bằng 0. Phần `--tu-kiem` chỉ thử hàm quyết trên các bộ số viết tay (`[[0,0,0],[1,0,1],...]`). Không có lượt nào cấy một dòng api_keys họ cũ lên DB thử rồi xác nhận câu SQL (LIKE có thoát `\_`, lọc revoked_at, lọc expires_at) đếm ra 1. Câu đếm hỏng hay trỏ nhầm DB vẫn ra 0 và vẫn xanh. Vế cloud thì probe không đo: nó nhận nguyên số truyền qua `--cloud` hoặc `PB36_CLOUD_KHOA_CU`, nên một con số gõ tay được coi là phép đo.
  rationale: AC-5 đòi số khoá họ cũ còn hiệu lực trên máy thu và cloud bằng 0 trước khi gộp; số 0 chưa được chứng minh bằng phép đo có đối chứng và vế cloud chỉ là số gõ tay.

- **Hình dạng 4 (phủ định đứng một mình): rào khuôn khoá PB30 được viết lại tay nhưng không có chiều đỏ**
  AC: AC-1
  file: `data-api/test/docs-tham-chieu.test.ts:555`
  severity: low
  source: measurement
  detail: Diff đổi `const KHUON_KHOA = /ohk_[A-Za-z0-9]/` thành biểu thức chép tay `/vnre_(?:live|test)_[A-Za-z0-9]/`. Biểu thức này không dựng từ kk.KHUON_KHOA như docs.test.ts đã làm. Ca PB30-AC-9 chỉ đòi soatChuCam không ra «PB30 khuôn khoá trên trang». Chiều đỏ duy nhất của ca cấy «S08» chứ không cấy khoá vnre_live_ hay vnre_test_, nên rào khoá mới không bao giờ được chứng là đỏ được, và họ khoá có lệch tiếp thì cũng không ai biết.
  rationale: AC-1 đòi rào chống lộ khoá lấy khuôn từ KHUON_KHOA, không chép tay, và đỏ khi cấy cả khoá vnre_live_ lẫn vnre_test_; tệp này chép tay và chưa có chiều đỏ cho hai họ khoá.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Skill /sync-public vẫn tả đường đẩy cũ (subtree, onehub-data-api, force push) và không nhắc --lan-dau / DONG_Y_DAY_EP**
  Người dùng thấy gì: Hướng dẫn gọi lệnh đồng bộ kho công khai vẫn mô tả kho tên cũ và cách đẩy cũ. Nếu người dùng làm theo, lịch sử và tên OneHub cũ có thể còn trên kho công khai.
  Căn cứ: Chỉ lệch ở tài liệu hướng dẫn nên chưa gây hại ngay, nhưng sửa sau rất rẻ và nên làm trước lần đồng bộ thật đầu tiên.
  file: `.claude/skills/sync-public/SKILL.md`
  severity: medium
  Đề xuất: new-contract

- **Probe AC-10 chạy nhánh đẩy thật của tools/sync-public.sh, đi vòng qua luật ask dành cho sync-public**
  Người dùng thấy gì: Phép kiểm lịch sử kho công khai chạy script đồng bộ mà không hỏi ai. Hiện có chặn bằng địa chỉ chết nên chưa đẩy gì, nhưng nếu chặn này hỏng thì có thể đẩy nhầm lên kho công khai.
  Căn cứ: Rủi ro chỉ xảy ra khi công cụ kiểm bị đổi sau này, hiện chưa mất dữ liệu; ghi lại hạn chế là đủ cho tới khi có người sửa script.
  file: `_acceptance/data-api-doi-ten-vnre/probes/lich-su.mjs`
  severity: medium
  Đề xuất: known-limits

- **Đổi POSTGRES_DB onehub→vnre làm hỏng các bản docker compose đã chạy trước đó (volume pgdata cũ không có DB vnre)**
  Người dùng thấy gì: Ai đã tự dựng bản thử cũ trên máy mình rồi kéo bản mới sẽ gặp lỗi không tìm thấy cơ sở dữ liệu cho tới khi dựng lại từ đầu.
  Căn cứ: Chỉ ảnh hưởng bản thử trên máy cá nhân, không mất dữ liệu thật, và người dùng tự khắc phục được bằng cách dựng lại; thêm một dòng ghi chú là đủ.
  file: `data-api/docker-compose.yml`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 4/7 lỗi rơi vào file không bộ đo nào phủ (.claude/skills/sync-public/SKILL.md, _acceptance/data-api-doi-ten-vnre/probes/lich-su.mjs, _acceptance/data-api-doi-ten-vnre/probes/pham-vi.mjs, _acceptance/data-api-doi-ten-vnre/probes/dem-khoa-cu.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
