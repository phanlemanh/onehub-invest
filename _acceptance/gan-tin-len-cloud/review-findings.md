## Trong hợp đồng

- **Hình dạng 3 (assert một phần trong khi lời hứa là quan hệ): đếm «loại trừ theo muc» không bao giờ được so với đếm thẳng**
  AC: AC-1
  file: `pipeline/scripts/do-gan-tin-cloud.mjs:90`
  severity: medium
  source: measurement
  detail: Theo evals.yaml E1, hai kiểu đếm của offer_registry_link («cộng dồn có ≥ mức X» và «loại trừ theo muc») đều phải bằng đếm thẳng từ offer_project/offer_building/offer_unit. E9 cũng hứa «số tin theo hai kiểu đếm của E1 trên cloud = máy thu». Nhưng `demThang` (dòng ~70–84) chỉ trả `{ congDon, xungDot }`, không có `loaiTru`. `soLech(a, b)` (dòng ~88–93) cũng chỉ lặp `a.congDon[m]` và `a.xungDot`. Vì vậy `chayDoiChieu` (E1), `chayHaiPhia` (E9) và ca itest `VT1-AC-1/khop-dem-thang` (`assert.deepEqual(soLech(a, b), [])`) không có phép so nào giữa `loaiTru.*` (cột `muc` của view) với nguồn độc lập. Kiểu đếm loại trừ chỉ được ca `VT1-AC-1/hai-kieu-dem` buộc với chính `congDon` của cùng view (congDon.toa = loaiTru.toa+truc+can…), tức view tự đối chiếu với chính nó. Ví dụ CASE `muc` gán sai mức (như đảo nhánh `phan_khu`/`du_an`) mà các cột giá trị vẫn đúng thì E1 và E9 vẫn xanh. Bảng nguồn × loại × mức được in ra cũng không được kiểm.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **registry_buildings đưa bảng danh bạ vật thể và tên toà S16 lên cloud, lách qua rào BANG_CAM_S16 bằng cách đổi tên**
  Người dùng thấy gì: Tên toà lấy từ một nguồn danh mục có thể lên máy chủ đám mây dù trước đây nguồn này bị chặn, và chưa có lời duyệt rõ ràng của chủ sản phẩm cho việc đó.
  Căn cứ: Đây là tên toà nhà công khai chứ không phải thông tin cá nhân, nhưng vẫn là một lần nới rào dữ liệu chưa có lời duyệt rõ; bảng chưa áp lên đám mây nên chưa lộ gì, và chờ lời duyệt trước lúc áp thì vẫn rẻ.
  file: `db/migrations/148_gan_tin_len_cloud.sql`
  severity: high
  Đề xuất: known-limits

- **--hai-phia luôn đọc ~/.oneinvest/cloud.env, nên vẫn chết vì ENOENT dù đã đặt SUPABASE_MGMT_TOKEN**
  Người dùng thấy gì: Lệnh đo hai phía báo lỗi khó hiểu trên máy không có tệp cấu hình, dù khoá đã được đặt bằng cách khác; người chạy phải tạo tệp đó.
  Căn cứ: Chỉ ảnh hưởng người chạy lệnh đo ở lượt áp, không mất hay lộ dữ liệu, và có cách tránh ngay là tạo tệp cấu hình.
  file: `pipeline/scripts/do-gan-tin-cloud.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
